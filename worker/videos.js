/**
 * Education videos (YouTube).
 *  - access "public": shown to everyone on page 2 (CONTENTS) — public YouTube videos
 *  - access "premium" / "ambassador": page 3 (AIRKICK ON) — unlisted YouTube videos.
 *    Their YouTube IDs are only sent to members whose grade allows them.
 */
import { json, readJson, clean } from "./lib.js";

export const GRADES = ["premium", "ambassador"];          // low → high
const ACCESS = ["public", "premium", "ambassador"];

/** Which member-only access levels a user may watch */
function allowedFor(user) {
  if (!user) return [];
  if (user.isAdmin || user.grade === "ambassador") return ["premium", "ambassador"];
  return ["premium"];
}

const toVideo = (r, withId = true) => ({
  id: r.id, title: r.title, description: r.description, access: r.access,
  youtubeId: withId ? r.youtube_id : null, locked: !withId,
});

export async function listVideos(env, url, user) {
  const scope = url.searchParams.get("scope");
  if (scope === "public") {
    const { results } = await env.DB.prepare(
      "SELECT * FROM videos WHERE access = 'public' ORDER BY sort ASC, id DESC"
    ).all();
    return json({ videos: results.map((r) => toVideo(r)) });
  }
  if (!user) return json({ error: "unauthorized" }, 401);
  const allowed = allowedFor(user);
  const { results } = await env.DB.prepare(
    "SELECT * FROM videos WHERE access != 'public' ORDER BY sort ASC, id DESC"
  ).all();
  // Locked videos are listed by title only (no YouTube ID) so members can see what higher grades get
  return json({ videos: results.map((r) => toVideo(r, allowed.includes(r.access))) });
}

/** Accepts a YouTube URL (watch, youtu.be, shorts, embed, live) or a bare 11-character ID */
export function parseYouTubeId(input) {
  const s = clean(input, 300);
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    if (host === "youtu.be") return valid(u.pathname.slice(1));
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return valid(u.searchParams.get("v"));
      const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([^/?]+)/);
      if (m) return valid(m[2]);
    }
  } catch { /* not a URL */ }
  return null;
}
const valid = (id) => (/^[A-Za-z0-9_-]{11}$/.test(id || "") ? id : null);

export async function handleAdminVideos(request, env, url) {
  const p = url.pathname;
  if (request.method === "GET" && p === "/api/admin/videos") {
    const { results } = await env.DB.prepare("SELECT * FROM videos ORDER BY access, sort ASC, id DESC").all();
    return json({ videos: results.map((r) => ({ ...toVideo(r), sort: r.sort, createdAt: r.created_at })) });
  }
  if (request.method === "POST" && p === "/api/admin/videos") return saveVideo(request, env, null);
  const m = p.match(/^\/api\/admin\/videos\/(\d+)\/(update|delete)$/);
  if (request.method === "POST" && m) {
    if (m[2] === "delete") {
      await env.DB.prepare("DELETE FROM videos WHERE id = ?").bind(Number(m[1])).run();
      return json({ ok: true });
    }
    return saveVideo(request, env, Number(m[1]));
  }
  return json({ error: "not_found" }, 404);
}

async function saveVideo(request, env, id) {
  const b = await readJson(request);
  if (!b) return json({ error: "bad_request" }, 400);
  const title = clean(b.title, 120);
  const description = clean(b.description, 1000);
  const youtubeId = parseYouTubeId(b.youtube);
  const access = ACCESS.includes(b.access) ? b.access : null;
  const sort = Number.isFinite(Number(b.sort)) ? Math.trunc(Number(b.sort)) : 0;
  if (!title) return json({ error: "required", field: "title" }, 400);
  if (!youtubeId) return json({ error: "invalid_youtube", field: "youtube" }, 400);
  if (!access) return json({ error: "bad_request", field: "access" }, 400);

  if (id) {
    const r = await env.DB.prepare("UPDATE videos SET title = ?, description = ?, youtube_id = ?, access = ?, sort = ? WHERE id = ?")
      .bind(title, description, youtubeId, access, sort, id).run();
    if (!r.meta.changes) return json({ error: "not_found" }, 404);
  } else {
    await env.DB.prepare("INSERT INTO videos (title, description, youtube_id, access, sort) VALUES (?, ?, ?, ?, ?)")
      .bind(title, description, youtubeId, access, sort).run();
  }
  return json({ ok: true });
}
