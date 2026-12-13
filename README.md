# AIRKICK ON — Global Taekwondo Education Platform

KICK THE TIME. Static site (HTML/CSS/vanilla JS, no build step).

**Live:** https://airkick-on.airkick.workers.dev (Cloudflare Workers + D1).
The old GitHub Pages URL redirects there.

## Run locally
```
npm install
npm run db:migrate:local   # first time only
npm run dev                # http://localhost:8787
```

## Deploy
```
npx wrangler login         # once
npm run deploy
```
Schema: `worker/schema.sql` creates a fresh database. Changes to an existing database go in
`worker/migrations/` and are run once with
`npx wrangler d1 execute airkick-on-db --remote --file=worker/migrations/<file>.sql`.

## Storage
- D1 `airkick-on-db`: users, sessions, sites, images, inquiries, videos
- KV `IMAGES`: uploaded photos, served at `/img/<key>` (browser resizes before upload)
- Member-only videos are unlisted YouTube videos; their IDs are sent only to members whose grade allows them.

## Admins
- Owner admins come from the `ADMIN_EMAILS` secret (comma-separated, never committed):
  `npx wrangler secret put ADMIN_EMAILS`. They must sign up on the site with that email.
- Owner admins can grant the admin role to other members on `admin.html`.
- For local dev, put `ADMIN_EMAILS=you@example.com` in `.dev.vars` (git-ignored).

## Structure
- `index.html` — ABOUT AIRKICK (에어킥 소개)
- `contents.html` — CONTENTS (교육 콘텐츠)
- `airkick-on.html` — AIRKICK ON (에어킥 온)
- `login.html` — 로그인
- `join.html` — 회원가입 안내 (회원 도장 / 파견사범)
- `signup.html` — 회원가입 신청서
- `mypage.html` — 내 정보 (로그인 필요)
- `admin.html` + `js/admin.js` — 회원 관리 (승인, 등급: 프리미엄/엠버서더, 관리자 전용)
- `admin-videos.html` + `js/admin-videos.js` — 영상 관리 (전체공개 / 프리미엄 이상 / 엠버서더)
- `contents.html` — 2페이지: 전체공개 유튜브 영상 (로그인 불필요)
- `airkick-on.html` + `js/airkick-on.js` — 3페이지: 회원 전용 (내 홈페이지, 등급별 영상)
- `site-edit.html` + `js/site-edit.js` — 회원 도장 홈페이지 편집기, 상담 신청함
- `site/` — 회원 도장 홈페이지 템플릿 (`/d/<주소>`, TA-1 × AIRKICK 템플릿 기반). `site/js/config.js`가 서버가 넣어 준 도장 정보를 읽어 ABOUT 메뉴를 채우고, 협력·기술 교육 메뉴(`site/js/airkick-content.js`)는 모든 도장 공통
- `js/videos.js` — 유튜브 영상 카드 (클릭 시 플레이어 로드)
- `worker/site.js` — 홈페이지 저장, 사진 업로드(KV), `/d/*` 렌더링, 상담 신청
- `worker/videos.js` — 영상 목록(등급별 잠금), 관리자 영상 API
- `worker/index.js` — Cloudflare Worker: serves the site + membership API (`/api/auth/*`, `/api/admin/*`)
- `worker/schema.sql` — D1 database schema (users, sessions, login_attempts)
- `wrangler.jsonc` — Cloudflare config
- `js/main.js` — shared header/footer, language switching, hero video, scroll reveal
- `js/i18n/` — translations. Add a language: copy `en.js`, translate, register it in `languages.js`.
- `css/style.css` — design tokens (black / white / deep navy / electric blue) and all styles
- `assets/` — logo, hero video, photos (see `assets/README.md`)

Language order of precedence: `?lang=xx` URL param → saved choice → browser language → Korean.
