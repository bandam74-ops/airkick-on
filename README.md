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
Schema changes: edit `worker/schema.sql`, then `npm run db:migrate`.

## Structure
- `index.html` — ABOUT AIRKICK (에어킥 소개)
- `contents.html` — CONTENTS (교육 콘텐츠)
- `airkick-on.html` — AIRKICK ON (에어킥 온)
- `login.html` — 로그인
- `join.html` — 회원가입 안내 (회원 도장 / 파견사범)
- `signup.html` — 회원가입 신청서
- `mypage.html` — 내 정보 (로그인 필요)
- `worker/index.js` — Cloudflare Worker: serves the site + membership API (`/api/auth/signup|login|logout|me`)
- `worker/schema.sql` — D1 database schema (users, sessions, login_attempts)
- `wrangler.jsonc` — Cloudflare config
- `js/main.js` — shared header/footer, language switching, hero video, scroll reveal
- `js/i18n/` — translations. Add a language: copy `en.js`, translate, register it in `languages.js`.
- `css/style.css` — design tokens (black / white / deep navy / electric blue) and all styles
- `assets/` — logo, hero video, photos (see `assets/README.md`)

Language order of precedence: `?lang=xx` URL param → saved choice → browser language → Korean.
