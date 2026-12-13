(() => {
  "use strict";

  /* ======================= State ======================= */
  // 도장별 내용은 서버가 넣어 준 site-data → config.js 에서 만들어집니다 (편집은 AIRKICK ON 홈페이지 편집 화면).
  const SITE = window.SITE;
  const cfg = window.DOJANG_CONFIG;
  const NS = `ak:${cfg.id}:`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch {} },
  };

  let content = window.AIRKICK_CONTENT;
  let lang = (() => {
    let saved = store.get("lang", null);
    try { saved = saved || localStorage.getItem("airkick.lang"); } catch {}
    if (saved === "ko" || saved === "en") return saved;
    return (navigator.language || "ko").startsWith("ko") ? "ko" : "en";
  })();

  /* ======================= Helpers ======================= */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[lang] ?? v.ko ?? "" : v ?? "");
  const fill = (s) => String(s ?? "").replaceAll("{short}", cfg.shortName).replaceAll("{dojang}", L(cfg.name));
  const t = (key, lng = lang) => fill(I18N[lng][key] ?? I18N.ko[key] ?? key);
  const safeUrl = (u) => (/^(https?:|tel:|mailto:)/i.test(String(u || "").trim()) ? String(u).trim() : "");
  const safeImg = (u) => {
    u = String(u || "").trim();
    return /^(https?:|data:image\/|assets\/|\.\/|\/)/i.test(u) || /^[\w\-./]+\.(png|jpe?g|webp|gif|svg|avif)$/i.test(u) ? u : "";
  };
  const ytId = (v) => {
    v = String(v || "").trim();
    if (!v) return "";
    const m = v.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : /^[\w-]{11}$/.test(v) ? v : "";
  };
  const progressKey = () => "progress:_";
  const getProgress = () => store.get(progressKey(), {});
  const pkey = (c, i, s) => `${c}/${i}/${s}`;

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ======================= Icons ======================= */
  const I = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9L15.2 12l-5.4 3.1z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7L5.8 21l4-2.6c.7.1 1.4.2 2.2.2 5.5 0 10-3.6 10-8s-4.5-8-10-8z"/></svg>',
  };

  const photo = (src, label, cls = "") => {
    const s = safeImg(src);
    const lab = label ? `<span class="ph__label">${esc(label)}</span>` : "";
    return s
      ? `<div class="ph ${cls}"><img src="${esc(s)}" alt="${esc(label || "")}" loading="lazy">${lab}</div>`
      : `<div class="ph ph--empty ${cls}"><div>${I.photo}${esc(t("photo.pending"))}</div>${lab}</div>`;
  };
  const dojangLogo = (big = false) => {
    const s = safeImg(cfg.brand.logo);
    if (s) return `<img src="${esc(s)}" alt="${esc(L(cfg.name))}">`;
    return big ? esc(cfg.shortName) : `<span class="logo__mark">${esc(cfg.shortName.slice(0, 4))}</span><span>${esc(cfg.shortName)}</span>`;
  };
  const AK_LOGO = '<img src="/site/assets/img/airkick-white.png" alt="AIRKICK">';

  const videoBox = (v, title = "", autoplay = false) => {
    const id = ytId(v);
    return `<div class="video">${id
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0${autoplay ? "&autoplay=1" : ""}" title="${esc(title)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`
      : `<div class="preparing"><div>${I.play}<b>${esc(t("train.preparing"))}</b><span>${esc(t("train.preparingSub"))}</span></div></div>`}</div>`;
  };

  const crumbs = (items) => `
    <nav class="crumbs" aria-label="breadcrumb">
      <a href="${esc(items.length > 1 ? items[items.length - 2].href : "#/about")}" class="crumbs__back" aria-label="${esc(t("back"))}">${I.left}</a>
      <ol>${items.map((it, i) => i === items.length - 1
        ? `<li aria-current="page">${esc(it.label)}</li>`
        : `<li><a href="${esc(it.href)}">${esc(it.label)}</a></li>`).join("")}</ol>
    </nav>`;

  /* ======================= Routing ======================= */
  const ROUTES = ["about", "collab", "training"];
  const parts = () => {
    const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    if (!ROUTES.includes(p[0])) p.splice(0, p.length, "about");
    return p;
  };

  /* ======================= Brand & chrome ======================= */
  function applyBrand() {
    const r = document.documentElement.style;
    r.setProperty("--brand", cfg.brand.primary || "#1E6BFF");
    r.setProperty("--accent", cfg.brand.accent || "#00D4FF");
    document.documentElement.lang = lang;
    document.title = SITE ? `${L(cfg.name)} × AIRKICK` : "AIRKICK ON";
    const logo = safeImg(cfg.brand.logo);
    if (logo) $("#favicon").href = logo;
  }

  function renderChrome() {
    const cur = parts()[0];
    $("#logo").innerHTML = dojangLogo();
    const navLabel = (k) => esc(t(`nav.${k}`, "en")) + (lang === "ko" ? `<small>${esc(t(`nav.${k}`, "ko"))}</small>` : "");
    $("#nav").innerHTML = ROUTES.map((k) =>
      `<a href="#/${k}" class="${cur === k ? "active" : ""} ${k === "training" ? "nav--training" : ""}" ${cur === k ? 'aria-current="page"' : ""}>${navLabel(k)}</a>`).join("");
    const tabIc = { about: I.home, collab: I.globe, training: I.play };
    $("#tabbar").innerHTML = ROUTES.map((k) =>
      `<a href="#/${k}" class="${cur === k ? "active" : ""} ${k === "training" ? "tab--training" : ""}"><span class="tab__ic">${tabIc[k]}</span>${esc(t(`nav.${k}`))}</a>`).join("");
    $("#langBtn").textContent = lang === "ko" ? "EN" : "KO";
    const edit = $("#editBtn");
    edit.hidden = !(SITE && SITE.isOwner);
    edit.textContent = t("nav.edit");
    const bar = $("#previewBar");
    bar.hidden = !(SITE && SITE.preview);
    bar.textContent = t("preview");

    const foot = [L(cfg.name), cfg.contact.address, cfg.contact.phone].filter(Boolean).map(esc).join(" · ");
    $("#footer").innerHTML = `
      <div class="wrap">
        <div class="footer__top">
          <div class="footer__logos">
            <span class="footer__ta1">${dojangLogo(true)}</span><span class="footer__x">×</span><span class="footer__ak">${AK_LOGO}</span>
          </div>
          <div class="footer__slogans">
            <div><b>${esc(t("footer.slogan1"))}</b><span>${esc(t("footer.slogan1d"))}</span></div>
            <div><b>${esc(t("footer.slogan2"))}</b><span>${esc(t("footer.slogan2d"))}</span></div>
          </div>
        </div>
        <div class="footer__bottom">
          <div>© ${new Date().getFullYear()} ${foot}</div>
          <div class="footer__right">
            <a class="powered" href="/" target="_blank" rel="noopener">POWERED BY <em>AIRKICK ON</em></a>
          </div>
        </div>
      </div>`;
  }

  /* ======================= 1P — ABOUT (도장마다 다른 부분) ======================= */
  const firstPara = (s) => {
    const p = String(s || "").trim().split(/\n{2,}/)[0];
    return p.length > 220 ? p.slice(0, 210).trimEnd() + "…" : p;
  };
  const table = (cols, rows) => `
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr>${cols.map(([, label]) => `<th scope="col">${esc(label)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${cols.map(([k]) => `<td>${esc(r[k] || "")}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;

  function pageAbout() {
    const heroImg = safeImg(cfg.hero.image);
    const phone = cfg.contact.phone;
    const tel = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "";
    const addr = encodeURIComponent(cfg.contact.mapQuery || cfg.contact.address);
    const desc = String(cfg.hero.description || "").trim();
    const heroBody = firstPara(desc);
    // 히어로에 첫 문단을 다 보여줬으면 도장 소개에는 나머지 문단만
    const storyText = desc.startsWith(heroBody) && !heroBody.endsWith("…") ? desc.slice(heroBody.length).trim() : desc;
    const showStory = storyText || cfg.interior.length;
    const main = [
      { key: "youtube", url: safeUrl(cfg.links.youtube), ic: I.youtube, c: "#FF0033" },
      { key: "instagram", url: safeUrl(cfg.links.instagram), ic: I.instagram, c: "linear-gradient(45deg,#F9A825,#E1306C,#833AB4)" },
    ];
    const sub = [
      { key: "call", url: tel, ic: I.phone, c: "var(--ok)" },
      ...(addr ? [
        { key: "naver", url: `https://map.naver.com/p/search/${addr}`, ic: I.pin, c: "#03C75A" },
        { key: "kakao", url: `https://map.kakao.com/link/search/${addr}`, ic: I.pin, c: "#FEE500;color:#191919" },
      ] : []),
      { key: "share", url: "#share", ic: I.share, c: "var(--brand)" },
    ];
    const extra = [
      { key: "facebook", url: safeUrl(cfg.links.facebook), ic: I.globe, c: "#1877F2" },
      { key: "blog", url: safeUrl(cfg.links.blog), ic: I.globe, c: "#03C75A" },
      { key: "kakaoCh", url: safeUrl(cfg.links.kakao), ic: I.chat, c: "#FEE500;color:#191919" },
      { key: "website", url: safeUrl(cfg.links.website), ic: I.globe, c: "var(--navy-3)" },
    ].filter((l) => l.url);
    const linkLabel = (l) => t("link." + l.key);
    const linkEl = (l, big) => l.url
      ? `<a class="link ${big ? "link--big" : ""}" href="${esc(l.url)}" ${l.url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} ${l.key === "share" ? "data-share" : ""}><span class="link__ic" style="background:${l.c}">${l.ic}</span><span>${esc(linkLabel(l))}</span></a>`
      : `<span class="link link--pending ${big ? "link--big" : ""}"><span class="link__ic" style="background:${l.c}">${l.ic}</span><span>${esc(linkLabel(l))}<small>${esc(t("link.pending"))}</small></span></span>`;
    const vid = ytId(cfg.hero.video);
    const m = cfg.master;
    const hasMaster = m.name || m.photo || m.bio;
    const photos = [...cfg.gallery];
    let alt = false;
    const sec = (id, inner) => { alt = !alt; return `<section class="section ${alt ? "section--alt" : ""}" ${id ? `id="${id}"` : ""}><div class="wrap">${inner}</div></section>`; };
    const head = (eyebrow, title, lead) => `<div class="sec-head"><div class="eyebrow">${esc(eyebrow)}</div><h2 class="h2">${esc(title)}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ""}</div>`;

    let html = `
    <section class="hero">
      <div class="hero__bg" ${heroImg ? `style="background-image:url('${esc(heroImg)}')"` : ""}></div>
      <div class="wrap">
        <div class="hero__logo">${dojangLogo(true)}</div>
        <h1 class="hero__title">${esc(L(cfg.name)).replace(/\s+(\S+)$/, " <span>$1</span>")}</h1>
        ${cfg.hero.tagline ? `<p class="hero__tag">${esc(L(cfg.hero.tagline))}</p>` : ""}
        ${heroBody ? `<p class="hero__body">${esc(heroBody)}</p>` : ""}
        <div class="hero__ctas">
          <a href="#/training" class="btn btn--brand btn--xl">${I.play}${esc(t("hero.cta"))}</a>
          ${hasMaster ? `<a href="#/about/master" class="btn btn--ghost btn--xl">${esc(t("hero.cta2"))} ${I.arrow}</a>` : ""}
        </div>
      </div>
      <div class="hero__badge">POWERED BY AIRKICK</div>
    </section>`;

    if (showStory) {
      html += sec("story", `
        ${head("About", t("about.story"))}
        ${storyText ? `<p class="story">${esc(storyText)}</p>` : ""}
        ${cfg.interior.length ? `<div class="photos">${cfg.interior.map((src, i) => `<button type="button" class="photos__item" data-photo="interior:${i}">${photo(src, "")}</button>`).join("")}</div>` : ""}`);
    }

    if (cfg.programs.length) {
      html += sec("programs", `
        ${head("Programs", t("about.programs"), t("about.programsSub"))}
        <div class="cards">
          ${cfg.programs.map((p, i) => `
            <article class="card">
              <div class="card__num">${String(i + 1).padStart(2, "0")}</div>
              <h3 class="card__title">${esc(L(p.title))}</h3>
              ${p.desc ? `<p class="card__desc">${esc(L(p.desc))}</p>` : ""}
            </article>`).join("")}
        </div>`);
    }

    if (hasMaster) {
      html += sec("", `
        <a class="master-teaser" href="#/about/master">
          <div class="master-teaser__photo">${photo(m.photo, "")}</div>
          <div class="master-teaser__body">
            <div class="eyebrow">${esc(t("about.master"))}</div>
            <h2 class="master__name">${esc(L(m.name))}</h2>
            <div class="master__title">${esc(L(m.title))}</div>
            <span class="btn btn--ghost" style="margin-top:24px">${esc(t("about.masterMore"))} ${I.arrow}</span>
          </div>
        </a>`);
    }

    if (cfg.instructors.length) {
      html += sec("instructors", `
        ${head("Instructors", t("about.instructors"))}
        <div class="coaches">
          ${cfg.instructors.map((p) => `
            <article class="coach">
              ${photo(p.photo, "")}
              <div class="coach__body">
                <h3>${esc(p.name)}</h3>
                ${p.title ? `<div class="master__title">${esc(p.title)}</div>` : ""}
                ${p.greeting ? `<p>${esc(p.greeting)}</p>` : ""}
              </div>
            </article>`).join("")}
        </div>`);
    }

    if (cfg.schedule.length || cfg.fees.length) {
      html += sec("classes", `
        ${head("Classes", t("about.classes"))}
        ${cfg.schedule.length ? `<h3 class="h3">${esc(t("about.schedule"))}</h3>${table([["name", t("col.class")], ["days", t("col.days")], ["time", t("col.time")], ["target", t("col.target")]], cfg.schedule)}` : ""}
        ${cfg.fees.length ? `<h3 class="h3" style="margin-top:36px">${esc(t("about.fees"))}</h3>${table([["name", t("col.item")], ["price", t("col.price")], ["note", t("col.note")]], cfg.fees)}` : ""}`);
    }

    if (photos.length) {
      html += sec("gallery", `
        ${head("Gallery", t("about.gallery"))}
        <div class="photos photos--gallery">${photos.map((src, i) => `<button type="button" class="photos__item" data-photo="gallery:${i}">${photo(src, "")}</button>`).join("")}</div>`);
    }

    if (vid) html += sec("", `${head("Video", t("about.video"))}${videoBox(vid)}`);

    html += sec("info", `
        ${head("Contact", t("about.info"))}
        <div class="info">
          <dl class="panel" style="margin:0">
            <div class="info__row"><dt>${esc(t("about.name"))}</dt><dd>${esc(L(cfg.name))}</dd></div>
            ${cfg.contact.address ? `<div class="info__row"><dt>${esc(t("about.address"))}</dt><dd>${esc(cfg.contact.address)}</dd></div>` : ""}
            ${phone ? `<div class="info__row"><dt>${esc(t("about.phone"))}</dt><dd><a href="${esc(tel)}">${esc(phone)}</a></dd></div>` : ""}
            ${cfg.contact.hours ? `<div class="info__row"><dt>${esc(t("about.hours"))}</dt><dd>${esc(cfg.contact.hours)}</dd></div>` : ""}
          </dl>
          <div class="panel">
            <h3 style="font-size:18px;margin-bottom:16px">${esc(t("about.connect"))}</h3>
            <div class="links links--main">${main.map((l) => linkEl(l, true)).join("")}</div>
            <div class="links">${[...sub, ...extra].map((l) => linkEl(l)).join("")}</div>
          </div>
        </div>
        ${cfg.contact.mapQuery ? `<div class="map"><iframe title="map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${addr}&output=embed"></iframe></div>` : ""}`);

    if (cfg.inquiryEnabled && SITE) {
      html += sec("inquiry", `
        ${head("Consultation", t("inq.title"), t("inq.sub"))}
        <form class="form inq panel" id="inqForm" novalidate>
          <div class="grid2">
            <label>${esc(t("inq.name"))}<input name="name" required maxlength="40" autocomplete="name"></label>
            <label>${esc(t("inq.phone"))}<input name="phone" required maxlength="30" inputmode="tel" autocomplete="tel"></label>
          </div>
          <label>${esc(t("inq.message"))}<textarea name="message" maxlength="1000"></textarea></label>
          <label class="hp" aria-hidden="true">website<input name="website" tabindex="-1" autocomplete="off"></label>
          <div class="err" id="inqMsg" role="status"></div>
          <button class="btn btn--brand" type="submit">${esc(t("inq.submit"))}</button>
        </form>`);
    }
    return html;
  }

  function pageMaster() {
    const m = cfg.master;
    return `
    <section class="section section--top">
      <div class="wrap">
        ${crumbs([{ label: t("nav.about"), href: "#/about" }, { label: t("about.master"), href: "#/about/master" }])}
        <div class="master">
          <div class="master__photo">${photo(m.photo, "")}</div>
          <div>
            <div class="eyebrow">${esc(t("about.master"))}</div>
            <h1 class="master__name">${esc(L(m.name))}</h1>
            <div class="master__title">${esc(L(m.title))}</div>
            ${m.bio ? `<p class="master__bio">${esc(L(m.bio))}</p>` : ""}
            ${L(m.career) ? `<h3 class="master__h3">${esc(t("about.career"))}</h3><p class="master__bio">${esc(L(m.career))}</p>` : ""}
            <div class="hero__ctas" style="margin-top:32px">
              <a href="#/about" class="btn btn--ghost">${I.left} ${esc(t("nav.about"))}</a>
              <a href="#/training" class="btn btn--brand">${I.play}${esc(t("hero.cta"))}</a>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  }

  function pageNotFound() {
    return `
    <section class="section section--top nf">
      <div class="wrap">
        <div class="eyebrow">404</div>
        <h1 class="h2">${esc(t("nf.title"))}</h1>
        <p class="lead">${esc(t("nf.text"))}</p>
        <div style="margin-top:32px"><a class="btn btn--brand" href="/">${esc(t("nf.home"))} ${I.arrow}</a></div>
      </div>
    </section>`;
  }

  /* ======================= 2P — COLLAB ======================= */
  function pageCollab() {
    const cards = [
      { name: "AIRKICK BREAKING", img: "/site/assets/img/mark-demo.png", text: t("collab.breaking"), href: "#/training/demo", c: "#E63946" },
      { name: "AIRKICK TRICKING", img: "/site/assets/img/airkick-white.png", text: t("collab.tricking"), href: "", c: "#B44DFF", logo: true },
      { name: "AK FORM", img: "/site/assets/img/mark-freestyle.png", text: t("collab.akform"), href: "#/training/akform", c: "#2F6BFF" },
    ];
    const s = cfg.collab.signing;
    return `
    <section class="collab-hero">
      <div class="wrap">
        <div class="duo">
          <div class="duo__logo">${dojangLogo(true)}</div>
          <div class="duo__x">×</div>
          <div class="duo__logo duo__logo--ak">${AK_LOGO}</div>
        </div>
        <h1>${esc(cfg.shortName)} × AIRKICK</h1>
        <div class="slogan">LOCAL DOJANG, GLOBAL EDUCATION</div>
        <p>${esc(t("collab.sub"))}</p>
      </div>
    </section>

    <section class="section section--alt">
      <div class="wrap split">
        <div>
          <div class="eyebrow">About AIRKICK</div>
          <h2 class="h2">${esc(t("collab.aboutTitle"))}</h2>
          <p>${esc(t("collab.about1"))}</p>
          <p>${esc(t("collab.about2"))}</p>
        </div>
        <ol class="facts">
          ${[1, 2, 3, 4].map((n) => `<li><span>0${n}</span>${esc(t("collab.fact" + n))}</li>`).join("")}
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="sec-head"><div class="eyebrow">Programs</div><h2 class="h2">${esc(t("collab.contents"))}</h2></div>
        <div class="programs-ak">
          ${cards.map((p) => `
            <${p.href ? `a href="${p.href}"` : "div"} class="ak-card" style="--c:${p.c}">
              <div class="ak-card__mark ${p.logo ? "ak-card__mark--logo" : ""}"><img src="${p.img}" alt="${esc(p.name)}"></div>
              <h3>${esc(p.name)}</h3>
              <p>${esc(p.text)}</p>
              <span class="ak-card__go">${p.href ? `${esc(t("collab.go"))} ${I.arrow}` : esc(t("train.locked"))}</span>
            </${p.href ? "a" : "div"}>`).join("")}
        </div>
      </div>
    </section>

    <section class="section section--alt">
      <div class="wrap">
        <div class="eyebrow">Partnership</div>
        <h2 class="h2">${esc(t("collab.together"))}</h2>
        <p class="lead">${esc(t("collab.together1"))}</p>
        <p class="lead">${esc(t("collab.together2"))}</p>

        <div class="signing">
          ${photo(s.image, t("collab.signing"))}
          <div>
            <div class="eyebrow">${esc(t("collab.signing"))}</div>
            <h3>${esc(fill(L(s.title)))}</h3>
            <p>${esc(fill(L(s.text)))}</p>
          </div>
        </div>

        <h3 class="h3">${esc(t("collab.news"))}</h3>
        <div class="news">
          ${cfg.collab.posts.map((p) => `
            <article class="news__item">${photo(p.image, "")}<div class="news__body"><h4>${esc(fill(L(p.title)))}</h4><p>${esc(fill(L(p.text)))}</p></div></article>`).join("")}
        </div>
        <div style="margin-top:40px"><a href="#/training" class="btn btn--brand btn--xl">${I.play}${esc(t("hero.cta"))}</a></div>
      </div>
    </section>`;
  }

  /* ======================= 3P — TRAINING ======================= */
  const findCat = (id) => content.categories.find((c) => c.id === id);
  const itemProgress = (cat, item) => {
    const prog = getProgress();
    const done = item.steps.filter((s) => prog[pkey(cat.id, item.id, s.id)]).length;
    return { done, total: item.steps.length };
  };
  const catProgress = (cat) => cat.items.reduce((a, it) => { const p = itemProgress(cat, it); a.done += p.done; a.total += p.total; return a; }, { done: 0, total: 0 });
  const bar = (p) => `<div class="bar"><i style="width:${p.total ? Math.round((p.done / p.total) * 100) : 0}%"></i></div>`;

  const trainHead = (eyebrow, title, sub, mark) => `
    <div class="train-head">
      ${mark ? `<img class="train-head__mark" src="${esc(mark)}" alt="">` : ""}
      <div>
        <div class="eyebrow">${esc(eyebrow)}</div>
        <h1>${esc(title)}</h1>
        ${sub ? `<p>${esc(sub)}</p>` : ""}
      </div>
    </div>`;

  function pageTrainingHome() {
    return `
    <section class="train-hero">
      <div class="wrap">
        ${trainHead(`AIRKICK × ${cfg.shortName}`, t("train.title"), t("train.sub"))}
        <h2 class="choose">${esc(t("train.choose"))}</h2>
        <div class="cat-cards">
          ${content.categories.map((c, i) => {
            const p = catProgress(c);
            return `<a class="cat-card" href="#/training/${c.id}" style="--c:${c.color}">
              <span class="cat-card__num">0${i + 1}</span>
              <img class="cat-card__mark" src="${esc(c.mark)}" alt="">
              <div class="cat-card__body">
                <small>${esc(c.sub)}</small>
                <h3>${esc(L(c.name))}</h3>
                <p>${c.items.filter((x) => !x.locked).map((x) => esc(L(x.name))).join(" · ")}</p>
                <div class="cat-card__prog"><span>${esc(t("train.progress"))} ${p.done}/${p.total}</span>${bar(p)}</div>
              </div>
              <span class="cat-card__go">${I.arrow}</span>
            </a>`;
          }).join("")}
        </div>
      </div>
    </section>`;
  }

  const itemCard = (cat, it, i) => {
    if (it.locked) {
      return `<div class="tech-card tech-card--locked" style="--c:${cat.color}">
        ${it.mark ? `<img class="tech-card__mark" src="${esc(it.mark)}" alt="">` : `<span class="tech-card__num">${i + 1}</span>`}
        <div class="tech-card__body"><h3>${esc(L(it.name))}</h3><p>${esc(L(it.summary))}</p></div>
        <span class="tech-card__lock">${I.lock} ${esc(t("train.locked"))}</span>
      </div>`;
    }
    const p = itemProgress(cat, it);
    const prog = getProgress();
    return `<a class="tech-card" href="#/training/${cat.id}/${it.id}" style="--c:${cat.color}">
      ${it.mark ? `<img class="tech-card__mark" src="${esc(it.mark)}" alt="">` : `<span class="tech-card__num">${i + 1}</span>`}
      <div class="tech-card__body">
        <h3>${esc(L(it.name))}</h3>
        <p>${esc(L(it.summary))}</p>
        <ol class="mini-steps">${it.steps.map((s, k) => `<li class="${prog[pkey(cat.id, it.id, s.id)] ? "done" : ""}"><b>${k + 1}</b>${esc(L(s.title))}</li>`).join("")}</ol>
      </div>
      <span class="tech-card__cta">${p.done ? `${esc(t("train.continue"))} ${p.done}/${p.total}` : esc(t("train.start"))} ${I.arrow}</span>
    </a>`;
  };

  function pageCategory(cat) {
    const base = [{ label: t("nav.training"), href: "#/training" }, { label: L(cat.name), href: `#/training/${cat.id}` }];
    let intro = "";
    if (cat.guide) {
      intro = `<div class="guide"><span class="guide__tag">${lang === "ko" ? "안내" : "GUIDE"}</span><h2>${esc(L(cat.guide))}</h2><p>${esc(L(cat.guideText))}</p></div>`;
    }
    if (cat.about) {
      intro = `<div class="akabout">
        <div class="akabout__video"><div class="label">${esc(t("train.introVideo"))}</div>${videoBox(cat.about.video, L(cat.about.title))}</div>
        <div class="akabout__text">
          <span class="guide__tag">AK FORM</span>
          <h2>${esc(L(cat.about.title))}</h2>
          <ul class="phrases">${cat.about.phrases.map((p) => `<li>${esc(L(p))}</li>`).join("")}</ul>
        </div>
      </div>`;
    }
    return `
    <section class="train-hero train-hero--sub" style="--c:${cat.color}">
      <div class="wrap">
        ${crumbs(base)}
        ${trainHead(cat.sub, L(cat.name), "", cat.mark)}
      </div>
    </section>
    <section class="section--tight">
      <div class="wrap">
        ${intro}
        <h2 class="choose">${esc(cat.about ? t("train.courses") : t("train.techniques"))}</h2>
        <div class="tech-cards ${cat.items.length > 3 ? "tech-cards--4" : ""}">${cat.items.map((it, i) => itemCard(cat, it, i)).join("")}</div>
        <div class="notice">⚠ ${esc(t("train.safety"))}</div>
      </div>
    </section>`;
  }

  function pageLesson(cat, item, stepId, clipIdx) {
    const si = Math.max(0, item.steps.findIndex((s) => s.id === stepId));
    const step = item.steps[si];
    const ci = Math.min(Math.max(0, clipIdx | 0), step.clips.length - 1);
    const clip = step.clips[ci];
    const prog = getProgress();
    const isDone = !!prog[pkey(cat.id, item.id, step.id)];
    const href = (s, c) => `#/training/${cat.id}/${item.id}/${s}${c ? "/" + c : ""}`;
    const prev = item.steps[si - 1], next = item.steps[si + 1];

    return `
    <section class="lesson-page" style="--c:${cat.color}">
      <div class="wrap">
        ${crumbs([
          { label: t("nav.training"), href: "#/training" },
          { label: L(cat.name), href: `#/training/${cat.id}` },
          { label: L(item.name), href: href(item.steps[0].id) },
          { label: L(step.title), href: href(step.id) },
        ])}
        <div class="lesson-title">
          ${item.mark ? `<img src="${esc(item.mark)}" alt="">` : `<img src="${esc(cat.mark)}" alt="">`}
          <div><small>${esc(cat.sub)} · ${esc(L(cat.name))}</small><h1>${esc(L(item.name))}</h1></div>
        </div>

        <ol class="stepper" style="--n:${item.steps.length}">
          ${item.steps.map((s, k) => {
            const d = prog[pkey(cat.id, item.id, s.id)];
            return `<li><a href="${href(s.id)}" class="${k === si ? "active" : ""} ${d ? "done" : ""}" ${k === si ? 'aria-current="step"' : ""}>
              <span class="stepper__n">${d ? I.check : k + 1}</span><span class="stepper__t"><small>${esc(t("train.step"))} ${k + 1}</small>${esc(L(s.title))}</span></a></li>`;
          }).join("")}
        </ol>

        <div class="viewer">
          <div class="viewer__video">${videoBox(clip.video, L(clip.title))}</div>
          <div class="viewer__text">
            <div class="viewer__meta"><span class="tag">${esc(t("train.step"))} ${si + 1}</span>${esc(L(step.title))}${step.clips.length > 1 ? ` · ${ci + 1}/${step.clips.length}` : ""}</div>
            <h2>${esc(L(clip.title))}</h2>
            <div class="viewer__body">${esc(L(clip.text))}</div>
            ${step.clips.length > 1 ? `
              <h3 class="viewer__h3">${esc(t("train.clips"))}</h3>
              <ol class="clips">${step.clips.map((c, k) => `<li><a href="${href(step.id, k)}" class="${k === ci ? "active" : ""}"><span>${k + 1}</span>${esc(L(c.title))}${I.play}</a></li>`).join("")}</ol>` : ""}
          </div>
        </div>

        <div class="lesson-nav">
          ${prev ? `<a class="btn btn--ghost" href="${href(prev.id)}">${I.left} ${esc(t("train.prev"))}</a>` : `<a class="btn btn--ghost" href="#/training/${cat.id}">${I.left} ${esc(t("train.finish"))}</a>`}
          <button class="btn ${isDone ? "btn--ghost" : "btn--ok"}" data-done="${esc(pkey(cat.id, item.id, step.id))}">${isDone ? esc(t("train.markUndo")) : `${I.check} ${esc(t("train.markDone"))}`}</button>
          ${next ? `<a class="btn btn--brand" href="${href(next.id)}">${esc(t("train.next"))} ${I.arrow}</a>` : `<a class="btn btn--brand" href="#/training/${cat.id}">${esc(t("train.finish"))} ${I.arrow}</a>`}
        </div>
        <div class="notice">⚠ ${esc(t("train.safety"))}</div>
      </div>
    </section>`;
  }

  function pageTraining(p) {
    const cat = findCat(p[1]);
    if (!cat) return pageTrainingHome();
    const item = cat.items.find((x) => x.id === p[2] && !x.locked);
    if (!item) return pageCategory(cat);
    return pageLesson(cat, item, p[3], p[4]);
  }

  /* ======================= Render ======================= */
  function render() {
    const p = parts();
    let html;
    if (!SITE) html = pageNotFound();
    else if (p[0] === "collab") html = pageCollab();
    else if (p[0] === "training") html = pageTraining(p);
    else html = p[1] === "master" ? pageMaster() : pageAbout();
    $("#main").innerHTML = `<div class="page">${html}</div>`;
    renderChrome();
    applyBrand();
    document.body.classList.toggle("is-404", !SITE);
  }

  /* ======================= Modals (사진 크게 보기) ======================= */
  let lastFocus = null;
  function openModal(html, wide = false) {
    lastFocus = document.activeElement;
    const panel = $("#modalPanel");
    panel.className = "modal__panel" + (wide ? " modal__panel--wide" : "");
    panel.innerHTML = `<button class="modal__close" data-close aria-label="${esc(t("close"))}">×</button>${html}`;
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    (panel.querySelector("input, button:not(.modal__close)") || panel.querySelector(".modal__close")).focus();
  }
  function closeModal() {
    $("#modal").hidden = true;
    $("#modalPanel").innerHTML = "";
    document.body.style.overflow = "";
    lastFocus?.focus?.();
  }

  let lightbox = null;
  function showPhoto(list, i) {
    lightbox = { list, i: (i + list.length) % list.length };
    const src = safeImg(list[lightbox.i]);
    openModal(`
      <div class="lightbox">
        <img src="${esc(src)}" alt="">
        ${list.length > 1 ? `<button type="button" class="lightbox__nav lightbox__nav--prev" data-lb="-1" aria-label="prev">${I.left}</button>
        <button type="button" class="lightbox__nav lightbox__nav--next" data-lb="1" aria-label="next">${I.arrow}</button>
        <div class="lightbox__count">${lightbox.i + 1} / ${list.length}</div>` : ""}
      </div>`, true);
  }

  async function share() {
    const data = { title: document.title, text: L(cfg.hero.tagline), url: location.href.split("#")[0] };
    if (navigator.share) { try { await navigator.share(data); } catch {} return; }
    try { await navigator.clipboard.writeText(data.url); toast(t("share.copied")); } catch { prompt("URL", data.url); }
  }

  /* ======================= 상담 신청 ======================= */
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "inqForm") return;
    e.preventDefault();
    const f = e.target;
    const out = $("#inqMsg");
    const val = (n) => String(f.elements.namedItem(n).value || "").trim();
    const body = { name: val("name"), phone: val("phone"), message: val("message"), website: val("website") };
    out.classList.remove("ok");
    if (!body.name) { out.textContent = t("inq.name"); f.elements.namedItem("name").focus(); return; }
    if (!/^[0-9+\-() .]{7,30}$/.test(body.phone)) { out.textContent = t("inq.errPhone"); f.elements.namedItem("phone").focus(); return; }
    const btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    out.textContent = t("inq.sending");
    try {
      const r = await fetch(`/api/public/site/${encodeURIComponent(SITE.slug)}/inquiry`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "x");
      f.reset();
      out.textContent = t("inq.done");
      out.classList.add("ok");
    } catch (err) {
      out.textContent = t(err.message === "invalid_phone" ? "inq.errPhone" : err.message === "too_many_attempts" ? "inq.errMany" : "inq.err");
    } finally {
      btn.disabled = false;
    }
  });

  /* ======================= Events ======================= */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-close],[data-share],[data-done],[data-photo],[data-lb]");
    if (!el) return;
    if (el.hasAttribute("data-close")) return closeModal();
    if (el.hasAttribute("data-share")) { e.preventDefault(); return share(); }
    if (el.dataset.photo) {
      const [which, i] = el.dataset.photo.split(":");
      return showPhoto(which === "interior" ? cfg.interior : cfg.gallery, Number(i));
    }
    if (el.dataset.lb && lightbox) return showPhoto(lightbox.list, lightbox.i + Number(el.dataset.lb));
    if (el.dataset.done) {
      const prog = getProgress();
      const k = el.dataset.done;
      const wasDone = !!prog[k];
      if (wasDone) delete prog[k]; else prog[k] = Date.now();
      store.set(progressKey(), prog);
      if (!wasDone) {
        // 완료하면 자동으로 다음 단계로 이동
        const next = document.querySelector(".lesson-nav .btn--brand");
        if (next && next.getAttribute("href")) { location.hash = next.getAttribute("href"); return; }
      }
      render();
    }
  });
  document.addEventListener("keydown", (e) => {
    if ($("#modal").hidden) return;
    if (e.key === "Escape") closeModal();
    else if (lightbox && (e.key === "ArrowLeft" || e.key === "ArrowRight")) showPhoto(lightbox.list, lightbox.i + (e.key === "ArrowLeft" ? -1 : 1));
  });

  $("#langBtn").addEventListener("click", () => {
    lang = lang === "ko" ? "en" : "ko";
    store.set("lang", lang);
    try { localStorage.setItem("airkick.lang", lang); } catch {}
    render();
  });

  window.addEventListener("hashchange", () => {
    if (!/^#\//.test(location.hash)) return;
    render();
    window.scrollTo({ top: 0 });
  });

  /* ======================= Boot ======================= */
  (async () => {
    try { content = await window.loadAirkickContent(); } catch {}
    if (!location.hash) history.replaceState(null, "", "#/about");
    render();
  })();
})();
