/**
 * Member dojang homepages (/d/<slug>), image uploads and consultation inquiries.
 */
import { json, readJson, clean, nowSec, toB64Url, randomBytes } from "./lib.js";
import { parseYouTubeId } from "./videos.js";

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_IMAGES_PER_USER = 150;
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const RESERVED_SLUGS = new Set([
  "admin", "api", "img", "d", "login", "join", "signup", "mypage", "airkick", "airkick-on", "airkickon",
  "contents", "about", "www", "static", "assets", "help", "support", "edit", "new",
]);
const INQUIRY_LIMIT = 5;          // per IP…
const INQUIRY_WINDOW = 10 * 60;   // …per 10 minutes

/* ---------------- sanitizing homepage content ---------------- */

function str(v, max) { return clean(v, max); }
function url(v) {
  const s = clean(v, 300);
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch { return ""; }
}
function list(v, max, map) { return Array.isArray(v) ? v.slice(0, max).map(map).filter(Boolean) : []; }

/** Keep only known fields, trimmed and length-limited; image keys must belong to the user. */
function sanitizeSite(input, ownedKeys) {
  const d = input && typeof input === "object" ? input : {};
  const img = (k) => (typeof k === "string" && ownedKeys.has(k) ? k : null);
  const person = (p) => {
    if (!p || typeof p !== "object") return null;
    const o = { name: str(p.name, 40), title: str(p.title, 40), photo: img(p.photo), greeting: str(p.greeting, 3000) };
    return o.name || o.greeting || o.photo ? o : null;
  };
  const c = d.contact || {};
  const s = d.sns || {};
  const owner = person(d.owner) || { name: "", title: "", photo: null, greeting: "" };
  owner.career = str(d.owner && d.owner.career, 2000);
  return {
    name: str(d.name, 60),
    shortName: str(d.shortName, 20),
    brandColor: /^#[0-9a-f]{6}$/i.test(String(d.brandColor || "")) ? String(d.brandColor).toLowerCase() : "",
    video: parseYouTubeId(clean(d.video, 300)) || "",
    programs: list(d.programs, 8, (r) => {
      if (!r || typeof r !== "object") return null;
      const o = { title: str(r.title, 40), desc: str(r.desc, 200) };
      return o.title ? o : null;
    }),
    tagline: str(d.tagline, 120),
    description: str(d.description, 5000),
    logo: img(d.logo),
    hero: img(d.hero),
    owner,
    instructors: list(d.instructors, 12, person),
    interior: list(d.interior, 12, img),
    gallery: list(d.gallery, 40, img),
    schedule: list(d.schedule, 30, (r) => {
      if (!r || typeof r !== "object") return null;
      const o = { name: str(r.name, 40), days: str(r.days, 40), time: str(r.time, 40), target: str(r.target, 60) };
      return o.name || o.time ? o : null;
    }),
    fees: list(d.fees, 20, (r) => {
      if (!r || typeof r !== "object") return null;
      const o = { name: str(r.name, 40), price: str(r.price, 40), note: str(r.note, 100) };
      return o.name || o.price ? o : null;
    }),
    contact: {
      address: str(c.address, 200), addressDetail: str(c.addressDetail, 100),
      phone: str(c.phone, 30), hours: str(c.hours, 200),
    },
    sns: {
      instagram: url(s.instagram), youtube: url(s.youtube), facebook: url(s.facebook),
      blog: url(s.blog), kakao: url(s.kakao), website: url(s.website),
    },
    inquiryEnabled: d.inquiryEnabled !== false,
  };
}

function referencedKeys(data) {
  const keys = [data.logo, data.hero, data.owner && data.owner.photo, ...data.interior, ...data.gallery,
    ...data.instructors.map((p) => p.photo)];
  return new Set(keys.filter(Boolean));
}

function normalizeSlug(v) {
  return clean(v, 40).toLowerCase();
}
function slugError(slug) {
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(slug)) return "invalid_slug";
  if (slug.includes("--") || RESERVED_SLUGS.has(slug)) return "invalid_slug";
  return null;
}

/* ---------------- owner API (/api/site…) ---------------- */

export async function handleSite(request, env, url, user) {
  const p = url.pathname;
  if (request.method === "GET" && p === "/api/site") return getMySite(env, user);
  if (request.method === "POST" && p === "/api/site") return saveMySite(request, env, user);
  if (request.method === "GET" && p === "/api/site/slug-check") return slugCheck(env, url, user);
  if (request.method === "POST" && p === "/api/site/upload") return upload(request, env, user);
  if (request.method === "GET" && p === "/api/site/inquiries") return listInquiries(env, user);
  const m = p.match(/^\/api\/site\/inquiries\/(\d+)\/(read|delete)$/);
  if (request.method === "POST" && m) return updateInquiry(env, user, Number(m[1]), m[2]);
  return json({ error: "not_found" }, 404);
}

async function getMySite(env, user) {
  const row = await env.DB.prepare("SELECT slug, published, data, updated_at FROM sites WHERE user_id = ?").bind(user.id).first();
  const unread = await env.DB.prepare("SELECT COUNT(*) AS c FROM inquiries WHERE user_id = ? AND is_read = 0").bind(user.id).first();
  if (!row) {
    return json({ site: null, defaults: { name: user.orgName, owner: { name: user.name, title: "관장" } }, unread: unread.c });
  }
  return json({ site: { slug: row.slug, published: !!row.published, data: JSON.parse(row.data), updatedAt: row.updated_at }, unread: unread.c });
}

async function slugCheck(env, url, user) {
  const slug = normalizeSlug(url.searchParams.get("slug"));
  const err = slugError(slug);
  if (err) return json({ slug, available: false, error: err });
  const row = await env.DB.prepare("SELECT user_id FROM sites WHERE slug = ?").bind(slug).first();
  return json({ slug, available: !row || row.user_id === user.id });
}

async function saveMySite(request, env, user) {
  const body = await readJson(request);
  if (!body) return json({ error: "bad_request" }, 400);
  const slug = normalizeSlug(body.slug);
  const err = slugError(slug);
  if (err) return json({ error: err, field: "slug" }, 400);
  const taken = await env.DB.prepare("SELECT user_id FROM sites WHERE slug = ?").bind(slug).first();
  if (taken && taken.user_id !== user.id) return json({ error: "slug_taken", field: "slug" }, 409);

  const { results } = await env.DB.prepare("SELECT key, created_at FROM images WHERE user_id = ?").bind(user.id).all();
  const owned = new Set(results.map((r) => r.key));
  const data = sanitizeSite(body.data, owned);
  if (!data.name) return json({ error: "required", field: "name" }, 400);

  await env.DB.prepare(
    `INSERT INTO sites (user_id, slug, published, data, updated_at) VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET slug = excluded.slug, published = excluded.published,
       data = excluded.data, updated_at = excluded.updated_at`
  ).bind(user.id, slug, body.published ? 1 : 0, JSON.stringify(data)).run();

  // Remove images that are no longer used (older than an hour, so in-progress uploads survive)
  const used = referencedKeys(data);
  const cutoff = new Date(Date.now() - 3600 * 1000).toISOString().replace("T", " ").slice(0, 19);
  const stale = results.filter((r) => !used.has(r.key) && r.created_at < cutoff).map((r) => r.key);
  if (stale.length) {
    await Promise.all(stale.map((k) => env.IMAGES.delete(k)));
    await env.DB.batch(stale.map((k) => env.DB.prepare("DELETE FROM images WHERE key = ?").bind(k)));
  }
  return json({ site: { slug, published: !!body.published, data } });
}

async function upload(request, env, user) {
  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim();
  const ext = IMAGE_TYPES[type];
  if (!ext) return json({ error: "invalid_image" }, 400);
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > MAX_IMAGE_BYTES) return json({ error: "image_too_large" }, 413);
  const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM images WHERE user_id = ?").bind(user.id).first();
  if (count.c >= MAX_IMAGES_PER_USER) return json({ error: "image_quota" }, 400);

  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_IMAGE_BYTES) return json({ error: "image_too_large" }, 413);
  if (!looksLikeImage(new Uint8Array(buf.slice(0, 12)), ext)) return json({ error: "invalid_image" }, 400);

  const key = `u${user.id}/${toB64Url(randomBytes(12))}.${ext}`;
  await env.IMAGES.put(key, buf, { metadata: { type } });
  await env.DB.prepare("INSERT INTO images (key, user_id, content_type, size) VALUES (?, ?, ?, ?)")
    .bind(key, user.id, type, buf.byteLength).run();
  return json({ key, url: `/img/${key}` }, 201);
}

/** Check magic bytes so only real images are stored */
function looksLikeImage(b, ext) {
  if (ext === "jpg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === "png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (ext === "webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return false;
}

async function listInquiries(env, user) {
  const { results } = await env.DB.prepare(
    "SELECT id, name, phone, message, is_read, created_at FROM inquiries WHERE user_id = ? ORDER BY id DESC LIMIT 200"
  ).bind(user.id).all();
  return json({ inquiries: results.map((r) => ({ id: r.id, name: r.name, phone: r.phone, message: r.message, read: !!r.is_read, createdAt: r.created_at })) });
}

async function updateInquiry(env, user, id, action) {
  const sql = action === "delete"
    ? "DELETE FROM inquiries WHERE id = ? AND user_id = ?"
    : "UPDATE inquiries SET is_read = 1 WHERE id = ? AND user_id = ?";
  await env.DB.prepare(sql).bind(id, user.id).run();
  return json({ ok: true });
}

/* ---------------- public: /d/<slug>, /img/<key>, inquiries ---------------- */

async function loadPublicSite(env, slug, viewer) {
  const row = await env.DB.prepare(
    `SELECT s.user_id, s.slug, s.published, s.data, u.status
       FROM sites s JOIN users u ON u.id = s.user_id WHERE s.slug = ?`
  ).bind(slug).first();
  if (!row) return null;
  const isOwner = viewer && viewer.id === row.user_id;
  if (!isOwner && (!row.published || row.status !== "active")) return null;
  return { slug: row.slug, published: !!row.published, preview: isOwner && !row.published, isOwner: !!isOwner, data: JSON.parse(row.data) };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Serve the dojang homepage template (site/index.html) with the site's data and meta tags embedded (good for link previews) */
export async function serveDojangPage(request, env, url, viewer) {
  const slug = normalizeSlug(decodeURIComponent(url.pathname.split("/")[2] || ""));
  const site = slugError(slug) ? null : await loadPublicSite(env, slug, viewer);
  const tpl = await env.ASSETS.fetch(new Request(new URL("/site/", url.origin)));
  const payload = JSON.stringify(site).replace(/</g, "\\u003c");
  const title = site ? `${site.data.name} | AIRKICK ON` : "AIRKICK ON";
  const desc = site ? (site.data.tagline || site.data.description || "").slice(0, 160) : "";
  const ogImage = site && (site.data.hero || site.data.logo) ? `${url.origin}/img/${site.data.hero || site.data.logo}` : "";

  const res = new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(title); } })
    .on("head", {
      element(e) {
        e.append(
          `<meta property="og:title" content="${esc(title)}">` +
          (desc ? `<meta name="description" content="${esc(desc)}"><meta property="og:description" content="${esc(desc)}">` : "") +
          (ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : "") +
          `<script id="site-data" type="application/json">${payload}</script>`,
          { html: true }
        );
      },
    })
    .transform(tpl);
  return new Response(res.body, {
    status: site ? 200 : 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function serveImage(env, url) {
  const key = decodeURIComponent(url.pathname.slice("/img/".length));
  if (!/^u\d+\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/.test(key)) return new Response("Not found", { status: 404 });
  const { value, metadata } = await env.IMAGES.getWithMetadata(key, { type: "stream" });
  if (!value) return new Response("Not found", { status: 404 });
  return new Response(value, {
    headers: {
      "Content-Type": (metadata && metadata.type) || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function createInquiry(request, env, slug) {
  const body = await readJson(request);
  if (!body) return json({ error: "bad_request" }, 400);
  if (body.website) return json({ ok: true }); // honeypot: bots fill hidden fields

  const site = await loadPublicSite(env, normalizeSlug(slug), null);
  if (!site || site.data.inquiryEnabled === false) return json({ error: "not_found" }, 404);
  const owner = await env.DB.prepare("SELECT user_id FROM sites WHERE slug = ?").bind(site.slug).first();

  const name = clean(body.name, 40);
  const phone = clean(body.phone, 30);
  const message = clean(body.message, 1000);
  if (!name || !phone) return json({ error: "required" }, 400);
  if (!/^[0-9+\-() .]{7,30}$/.test(phone)) return json({ error: "invalid_phone" }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = `inq:${ip}`;
  const now = nowSec();
  const a = await env.DB.prepare("SELECT count, window_start FROM login_attempts WHERE key = ?").bind(key).first();
  if (a && now - a.window_start < INQUIRY_WINDOW && a.count >= INQUIRY_LIMIT) return json({ error: "too_many_attempts" }, 429);

  await env.DB.batch([
    env.DB.prepare("INSERT INTO inquiries (user_id, name, phone, message) VALUES (?, ?, ?, ?)").bind(owner.user_id, name, phone, message),
    !a || now - a.window_start >= INQUIRY_WINDOW
      ? env.DB.prepare("INSERT INTO login_attempts (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start").bind(key, now)
      : env.DB.prepare("UPDATE login_attempts SET count = count + 1 WHERE key = ?").bind(key),
  ]);
  return json({ ok: true }, 201);
}

/** Delete every stored image of a user (used when an admin deletes a member) */
export async function deleteUserImages(env, userId) {
  const { results } = await env.DB.prepare("SELECT key FROM images WHERE user_id = ?").bind(userId).all();
  await Promise.all(results.map((r) => env.IMAGES.delete(r.key)));
}
