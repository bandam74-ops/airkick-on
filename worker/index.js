/**
 * AIRKICK ON — Cloudflare Worker
 * Serves the static site (via the ASSETS binding) and the membership API under /api.
 *
 *   POST /api/auth/signup   { email, password, name, memberType, orgName, country }
 *   POST /api/auth/login    { email, password, remember }
 *   POST /api/auth/logout
 *   GET  /api/auth/me
 */

import { handleSite, serveDojangPage, serveImage, createInquiry, deleteUserImages } from "./site.js";
import { listVideos, handleAdminVideos, GRADES } from "./videos.js";
import { hashPassword, sha256, timingSafeEqual, randomBytes, toB64, fromB64, toB64Url, json, readJson, clean, isEmail, nowSec, getCookie } from "./lib.js";

const SESSION_COOKIE = "ak_session";
const SESSION_SHORT = 60 * 60 * 24;        // 1 day  (no "keep me signed in")
const SESSION_LONG = 60 * 60 * 24 * 30;    // 30 days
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
    try {
      if (url.pathname.startsWith("/img/")) return await serveImage(env, url);
      if (url.pathname.startsWith("/d/")) return await serveDojangPage(request, env, url, await currentUser(request, env));
    } catch (err) {
      console.error(err);
      return new Response("Server error", { status: 500 });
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
    const isUpload = url.pathname === "/api/site/upload";
    if (isUpload && origin !== url.origin) return json({ error: "forbidden" }, 403);
    if (!isUpload && !(request.headers.get("Content-Type") || "").includes("application/json")) {
      return json({ error: "bad_request" }, 400);
    }
  }

  switch (route) {
    case "POST /api/auth/signup": return signup(request, env);
    case "POST /api/auth/login":  return login(request, env);
    case "POST /api/auth/logout": return logout(request, env);
    case "GET /api/auth/me":      return me(request, env);
  }

  // Public
  const inq = url.pathname.match(/^\/api\/public\/site\/([^/]+)\/inquiry$/);
  if (inq && request.method === "POST") return createInquiry(request, env, decodeURIComponent(inq[1]));
  if (request.method === "GET" && url.pathname === "/api/videos") return listVideos(env, url, await currentUser(request, env));

  // Signed-in members
  if (url.pathname === "/api/site" || url.pathname.startsWith("/api/site/")) {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "unauthorized" }, 401);
    return handleSite(request, env, url, user);
  }

  if (url.pathname.startsWith("/api/admin/")) return handleAdmin(request, env, url);
  return json({ error: "not_found" }, 404);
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
  // Every new member waits for admin approval — except owner admins (ADMIN_EMAILS),
  // who would otherwise have nobody to approve them.
  const isOwner = adminEmails(env).includes(email);
  const status = isOwner ? "active" : "pending";
  const result = await env.DB.prepare(
    `INSERT INTO users (email, password_hash, password_salt, name, member_type, org_name, country, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(email, toB64(hash), toB64(salt), name, memberType, orgName, country, status).run();

  const userId = result.meta.last_row_id;
  if (status === "pending") return json({ pending: true }, 201);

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
  if (row.status === "pending") return json({ error: "account_pending" }, 403);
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
  if (!row) return null;
  const user = await getUser(env, row.user_id);
  return user && user.status === "active" ? user : null;
}

const USER_COLUMNS = "id, email, name, member_type, org_name, country, status, role, grade, created_at, last_login_at";

async function getUser(env, id) {
  const u = await env.DB.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).bind(id).first();
  return u ? toUser(u, env) : null;
}

/* Admins: role = 'admin' in the DB, or listed in the ADMIN_EMAILS secret (comma-separated) */
function adminEmails(env) {
  return (env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

function toUser(u, env) {
  const bootstrapAdmin = adminEmails(env).includes(String(u.email).toLowerCase());
  return {
    id: u.id, email: u.email, name: u.name, memberType: u.member_type,
    orgName: u.org_name, country: u.country, status: u.status,
    grade: u.grade, role: u.role, isAdmin: u.role === "admin" || bootstrapAdmin, bootstrapAdmin,
    createdAt: u.created_at, lastLoginAt: u.last_login_at,
  };
}

/* ---------------- admin ---------------- */

const STATUSES = ["active", "pending", "suspended"];
const ROLES = ["member", "admin"];
const PAGE_SIZE = 50;

async function handleAdmin(request, env, url) {
  const admin = await currentUser(request, env);
  if (!admin) return json({ error: "unauthorized" }, 401);
  if (!admin.isAdmin) return json({ error: "forbidden" }, 403);

  const path = url.pathname;
  if (path.startsWith("/api/admin/videos")) return handleAdminVideos(request, env, url);
  if (request.method === "GET" && path === "/api/admin/stats") return adminStats(env);
  if (request.method === "GET" && path === "/api/admin/users") return adminList(env, url);
  if (request.method === "GET" && path === "/api/admin/users.csv") return adminCsv(env, url);

  const m = path.match(/^\/api\/admin\/users\/(\d+)\/(update|delete)$/);
  if (request.method === "POST" && m) {
    const id = Number(m[1]);
    if (id === admin.id) return json({ error: "cannot_modify_self" }, 400);
    const target = await getUser(env, id);
    if (!target) return json({ error: "not_found" }, 404);
    if (target.bootstrapAdmin) return json({ error: "protected_admin" }, 400);
    return m[2] === "delete" ? adminDelete(env, id) : adminUpdate(request, env, target);
  }
  return json({ error: "not_found" }, 404);
}

async function adminStats(env) {
  const r = await env.DB.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(member_type = 'dojang') AS dojang,
      SUM(member_type = 'master') AS master,
      SUM(status = 'pending') AS pending,
      SUM(status = 'suspended') AS suspended,
      SUM(grade = 'ambassador') AS ambassador,
      SUM(created_at >= datetime('now', '-7 days')) AS recent
    FROM users`).first();
  const n = (v) => Number(v || 0);
  return json({ total: n(r.total), dojang: n(r.dojang), master: n(r.master), pending: n(r.pending), suspended: n(r.suspended), ambassador: n(r.ambassador), recent: n(r.recent) });
}

function buildFilter(url) {
  const where = [];
  const args = [];
  const q = clean(url.searchParams.get("q"), 100);
  const type = url.searchParams.get("type");
  const status = url.searchParams.get("status");
  if (q) {
    where.push("(name LIKE ? OR email LIKE ? OR org_name LIKE ? OR country LIKE ?)");
    const like = `%${q.replace(/[%_]/g, "")}%`;
    args.push(like, like, like, like);
  }
  if (MEMBER_TYPES.includes(type)) { where.push("member_type = ?"); args.push(type); }
  if (STATUSES.includes(status)) { where.push("status = ?"); args.push(status); }
  const grade = url.searchParams.get("grade");
  if (GRADES.includes(grade)) { where.push("grade = ?"); args.push(grade); }
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", args };
}

async function adminList(env, url) {
  const { sql, args } = buildFilter(url);
  const page = Math.max(1, parseInt(url.searchParams.get("page"), 10) || 1);
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS c FROM users ${sql}`).bind(...args).first()).c;
  const { results } = await env.DB.prepare(
    `SELECT ${USER_COLUMNS} FROM users ${sql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).bind(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE).all();
  return json({ users: results.map((u) => toUser(u, env)), total, page, pageSize: PAGE_SIZE });
}

async function adminCsv(env, url) {
  const { sql, args } = buildFilter(url);
  const { results } = await env.DB.prepare(
    `SELECT ${USER_COLUMNS} FROM users ${sql} ORDER BY created_at DESC, id DESC`
  ).bind(...args).all();
  const cell = (v) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // prevent spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ["ID", "이름", "이메일", "회원유형", "도장명/소속", "국가", "상태", "등급", "권한", "가입일", "최근 로그인"];
  const typeKo = { dojang: "회원 도장", master: "파견사범" };
  const statusKo = { active: "활성", pending: "승인 대기", suspended: "정지" };
  const rows = results.map((u) => [
    u.id, u.name, u.email, typeKo[u.member_type] || u.member_type, u.org_name, u.country,
    statusKo[u.status] || u.status, u.grade === "ambassador" ? "엠버서더" : "프리미엄", u.role === "admin" ? "관리자" : "회원", u.created_at, u.last_login_at || "",
  ].map(cell).join(","));
  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + [head.map(cell).join(","), ...rows].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="airkick-members-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

async function adminUpdate(request, env, target) {
  const body = await readJson(request);
  if (!body) return json({ error: "bad_request" }, 400);
  const sets = [];
  const args = [];
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return json({ error: "bad_request" }, 400);
    sets.push("status = ?"); args.push(body.status);
  }
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) return json({ error: "bad_request" }, 400);
    sets.push("role = ?"); args.push(body.role);
  }
  if (body.grade !== undefined) {
    if (!GRADES.includes(body.grade)) return json({ error: "bad_request" }, 400);
    sets.push("grade = ?"); args.push(body.grade);
  }
  if (body.memberType !== undefined) {
    if (!MEMBER_TYPES.includes(body.memberType)) return json({ error: "bad_request" }, 400);
    sets.push("member_type = ?"); args.push(body.memberType);
  }
  if (!sets.length) return json({ error: "bad_request" }, 400);

  const stmts = [env.DB.prepare(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`).bind(...args, target.id)];
  // Anyone no longer active is signed out everywhere
  if (body.status && body.status !== "active") {
    stmts.push(env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(target.id));
  }
  await env.DB.batch(stmts);
  return json({ user: await getUser(env, target.id) });
}

async function adminDelete(env, id) {
  await deleteUserImages(env, id);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM images WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM inquiries WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM sites WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id),
  ]);
  return json({ ok: true });
}

