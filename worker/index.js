/**
 * AIRKICK ON — Cloudflare Worker
 * Serves the static site (via the ASSETS binding) and the membership API under /api.
 *
 *   POST /api/auth/signup   { email, password, name, memberType, orgName, country }
 *   POST /api/auth/login    { email, password, remember }
 *   POST /api/auth/logout
 *   GET  /api/auth/me
 */

const SESSION_COOKIE = "ak_session";
const SESSION_SHORT = 60 * 60 * 24;        // 1 day  (no "keep me signed in")
const SESSION_LONG = 60 * 60 * 24 * 30;    // 30 days
const PBKDF2_ITERATIONS = 100000;          // Workers' maximum for PBKDF2
const MAX_FAILED = 5;                      // failed logins per email…
const FAIL_WINDOW = 15 * 60;               // …within 15 minutes
const MEMBER_TYPES = ["dojang", "master"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        console.error(err);
        return json({ error: "server_error" }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleApi(request, env, url) {
  const route = `${request.method} ${url.pathname}`;

  if (request.method === "POST") {
    // CSRF protection: same-origin JSON requests only
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return json({ error: "forbidden" }, 403);
    if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
      return json({ error: "bad_request" }, 400);
    }
  }

  switch (route) {
    case "POST /api/auth/signup": return signup(request, env);
    case "POST /api/auth/login":  return login(request, env);
    case "POST /api/auth/logout": return logout(request, env);
    case "GET /api/auth/me":      return me(request, env);
    default: return json({ error: "not_found" }, 404);
  }
}

/* ---------------- handlers ---------------- */

async function signup(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: "bad_request" }, 400);

  const email = clean(body.email, 254).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const name = clean(body.name, 60);
  const memberType = clean(body.memberType, 20);
  const orgName = clean(body.orgName, 100);
  const country = clean(body.country, 60);

  if (!isEmail(email)) return json({ error: "invalid_email", field: "email" }, 400);
  if (password.length < 8 || password.length > 128) return json({ error: "weak_password", field: "password" }, 400);
  if (!name) return json({ error: "required", field: "name" }, 400);
  if (!MEMBER_TYPES.includes(memberType)) return json({ error: "required", field: "memberType" }, 400);
  if (!orgName) return json({ error: "required", field: "orgName" }, 400);
  if (!country) return json({ error: "required", field: "country" }, 400);

  const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (existing) return json({ error: "email_taken", field: "email" }, 409);

  const salt = randomBytes(16);
  const hash = await hashPassword(password, salt);
  const result = await env.DB.prepare(
    `INSERT INTO users (email, password_hash, password_salt, name, member_type, org_name, country)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(email, toB64(hash), toB64(salt), name, memberType, orgName, country).run();

  const userId = result.meta.last_row_id;
  const cookie = await createSession(env, userId, false);
  const user = await getUser(env, userId);
  return json({ user }, 201, { "Set-Cookie": cookie });
}

async function login(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: "bad_request" }, 400);
  const email = clean(body.email, 254).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const remember = body.remember === true;
  if (!email || !password) return json({ error: "invalid_credentials" }, 401);

  const now = nowSec();
  const attemptKey = `email:${email}`;
  const attempt = await env.DB.prepare("SELECT count, window_start FROM login_attempts WHERE key = ?")
    .bind(attemptKey).first();
  if (attempt && now - attempt.window_start < FAIL_WINDOW && attempt.count >= MAX_FAILED) {
    return json({ error: "too_many_attempts" }, 429);
  }

  const row = await env.DB.prepare(
    "SELECT id, password_hash, password_salt, status FROM users WHERE email = ?"
  ).bind(email).first();

  let ok = false;
  if (row) {
    const hash = await hashPassword(password, fromB64(row.password_salt));
    ok = timingSafeEqual(hash, fromB64(row.password_hash));
  } else {
    // Spend the same time as a real check so response time doesn't reveal which emails exist
    await hashPassword(password, randomBytes(16));
  }

  if (!ok) {
    if (!attempt || now - attempt.window_start >= FAIL_WINDOW) {
      await env.DB.prepare(
        "INSERT INTO login_attempts (key, count, window_start) VALUES (?, 1, ?) " +
        "ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start"
      ).bind(attemptKey, now).run();
    } else {
      await env.DB.prepare("UPDATE login_attempts SET count = count + 1 WHERE key = ?").bind(attemptKey).run();
    }
    return json({ error: "invalid_credentials" }, 401);
  }
  if (row.status !== "active") return json({ error: "account_inactive" }, 403);

  await env.DB.batch([
    env.DB.prepare("DELETE FROM login_attempts WHERE key = ?").bind(attemptKey),
    env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").bind(row.id),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
  ]);

  const cookie = await createSession(env, row.id, remember);
  const user = await getUser(env, row.id);
  return json({ user }, 200, { "Set-Cookie": cookie });
}

async function logout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  return json({ ok: true }, 200, { "Set-Cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
}

async function me(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ user: null }, 200);
  return json({ user }, 200);
}

/* ---------------- sessions & users ---------------- */

async function createSession(env, userId, remember) {
  const token = toB64Url(randomBytes(32));
  const ttl = remember ? SESSION_LONG : SESSION_SHORT;
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(token), userId, nowSec() + ttl).run();
  const maxAge = remember ? `; Max-Age=${ttl}` : ""; // session cookie unless "keep me signed in"
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax${maxAge}`;
}

async function currentUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?"
  ).bind(await sha256(token), nowSec()).first();
  return row ? getUser(env, row.user_id) : null;
}

async function getUser(env, id) {
  const u = await env.DB.prepare(
    "SELECT id, email, name, member_type, org_name, country, status, created_at FROM users WHERE id = ?"
  ).bind(id).first();
  if (!u) return null;
  return {
    id: u.id, email: u.email, name: u.name, memberType: u.member_type,
    orgName: u.org_name, country: u.country, status: u.status, createdAt: u.created_at,
  };
}

/* ---------------- crypto ---------------- */

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS }, key, 256
  );
  return new Uint8Array(bits);
}

async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toB64(new Uint8Array(d));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function randomBytes(n) { return crypto.getRandomValues(new Uint8Array(n)); }
function toB64(bytes) { let s = ""; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s); }
function fromB64(str) { return Uint8Array.from(atob(str), (c) => c.charCodeAt(0)); }
function toB64Url(bytes) { return toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }

/* ---------------- helpers ---------------- */

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

async function readJson(request) {
  try {
    const b = await request.json();
    return b && typeof b === "object" ? b : null;
  } catch {
    return null;
  }
}

function clean(v, max) { return typeof v === "string" ? v.trim().slice(0, max) : ""; }
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
function nowSec() { return Math.floor(Date.now() / 1000); }

function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}
