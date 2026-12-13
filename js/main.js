/* AIRKICK ON — shared layout, i18n and interactions */
(function () {
  "use strict";

  /* The site (with membership server) lives on Cloudflare; send old GitHub Pages visitors there */
  var CANONICAL = "https://airkick-on.airkick.workers.dev";
  if (/\.github\.io$/.test(location.hostname)) {
    location.replace(CANONICAL + location.pathname.replace(/^\/airkick-on/, "") + location.search + location.hash);
    return;
  }

  var LANGS = window.AIRKICK_LANGS;
  var DEFAULT_LANG = window.AIRKICK_DEFAULT_LANG;
  var I18N = window.AIRKICK_I18N;
  var STORAGE_KEY = "airkick.lang";
  var page = document.body.getAttribute("data-page"); // about | contents | on

  var NAV = [
    { id: "about", href: "index.html", key: "nav.about" },
    { id: "contents", href: "contents.html", key: "nav.contents" },
    { id: "on", href: "airkick-on.html", key: "nav.on" }
  ];

  var ICON_GLOBE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>';

  /* ---------------- storage (never required) ---------------- */
  function readLang() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function writeLang(code) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) { /* ignore */ }
  }
  function isSupported(code) {
    return LANGS.some(function (l) { return l.code === code; });
  }
  function initialLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q && isSupported(q)) return q;
    var saved = readLang();
    if (saved && isSupported(saved)) return saved;
    var nav = (navigator.language || "").slice(0, 2).toLowerCase();
    if (isSupported(nav)) return nav;
    return DEFAULT_LANG;
  }

  /* ---------------- dictionary loading ---------------- */
  function loadDict(code) {
    if (I18N[code]) return Promise.resolve();
    return new Promise(function (resolve) {
      var s = document.createElement("script");
      s.src = "js/i18n/" + code + ".js";
      s.onload = s.onerror = function () { resolve(); };
      document.head.appendChild(s);
    });
  }
  function t(key) {
    var d = I18N[currentLang] || {};
    if (key in d) return d[key];
    var f = I18N[DEFAULT_LANG] || {};
    return key in f ? f[key] : key;
  }

  /* ---------------- layout ---------------- */
  function navLinks(cls) {
    return NAV.map(function (n) {
      var cur = n.id === page ? ' aria-current="page"' : "";
      return '<li><a class="' + cls + '" href="' + n.href + '"' + cur + ' data-i18n="' + n.key + '"></a></li>';
    }).join("");
  }
  function langOptions() {
    return LANGS.map(function (l) {
      return '<li><button type="button" role="menuitemradio" data-lang="' + l.code + '"><span>' + l.label + "</span><small>" + l.short + "</small></button></li>";
    }).join("");
  }

  function renderHeader() {
    var header = document.createElement("header");
    header.className = "site-header" + (page === "about" ? "" : " is-solid");
    header.innerHTML =
      '<div class="container site-header__inner">' +
        '<a class="logo" href="index.html" aria-label="AIRKICK ON home">' +
          '<img src="assets/img/logo.svg" alt="AIRKICK ON" hidden onload="this.hidden=false;this.nextElementSibling.hidden=true">' +
          '<span class="logo__mark">AIRKICK <em>ON</em></span>' +
        "</a>" +
        '<nav class="gnb" aria-label="Main"><ul>' + navLinks("") + "</ul></nav>" +
        '<div class="util">' +
          '<div class="lang">' +
            '<button type="button" class="lang__btn" aria-haspopup="true" aria-expanded="false" data-i18n-attr="aria-label:util.language">' +
              ICON_GLOBE + '<span class="lang__current"></span></button>' +
            '<ul class="lang__menu" role="menu">' + langOptions() + "</ul>" +
          "</div>" +
          '<a class="btn btn--ghost" href="login.html"' + (page === "login" ? ' aria-current="page"' : "") + ' data-i18n="util.login"></a>' +
          '<a class="btn btn--primary" href="join.html"' + (page === "join" ? ' aria-current="page"' : "") + ' data-i18n="util.join"></a>' +
          '<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="drawer" data-i18n-attr="aria-label:nav.menu"><span></span><span></span><span></span></button>' +
        "</div>" +
      "</div>";

    var drawer = document.createElement("div");
    drawer.className = "drawer";
    drawer.id = "drawer";
    drawer.innerHTML =
      "<ul>" +
        NAV.map(function (n) {
          var cur = n.id === page ? ' aria-current="page"' : "";
          return '<li><a class="drawer__link" href="' + n.href + '"' + cur + '><strong data-i18n="' + n.key + '"></strong><span data-i18n="' + n.key + '.sub"></span></a></li>';
        }).join("") +
      "</ul>" +
      '<div class="drawer__actions">' +
        '<a class="btn btn--ghost" href="login.html"' + (page === "login" ? ' aria-current="page"' : "") + ' data-i18n="util.login"></a>' +
        '<a class="btn btn--primary" href="join.html"' + (page === "join" ? ' aria-current="page"' : "") + ' data-i18n="util.join"></a>' +
      "</div>" +
      '<div class="drawer__langs" role="radiogroup">' +
        LANGS.map(function (l) {
          return '<button type="button" role="radio" data-lang="' + l.code + '">' + l.short + "</button>";
        }).join("") +
      "</div>";

    document.body.insertBefore(drawer, document.body.firstChild);
    document.body.insertBefore(header, document.body.firstChild);
  }

  function renderFooter() {
    var footer = document.createElement("footer");
    footer.className = "site-footer";
    footer.innerHTML =
      '<div class="container">' +
        '<div class="site-footer__top">' +
          '<div class="site-footer__brand"><span class="logo__mark">AIRKICK <em>ON</em></span><p data-i18n="footer.tagline"></p></div>' +
          '<nav class="site-footer__nav" aria-label="Footer">' +
            NAV.map(function (n) { return '<a href="' + n.href + '" data-i18n="' + n.key + '"></a>'; }).join("") +
          "</nav>" +
        "</div>" +
        '<div class="site-footer__bottom"><span data-i18n="footer.copy"></span><span>KICK THE TIME</span></div>' +
      "</div>";
    document.body.appendChild(footer);
  }

  /* ---------------- i18n apply ---------------- */
  var currentLang = DEFAULT_LANG;

  function applyLang(code) {
    currentLang = code;
    document.documentElement.lang = code;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":");
        if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
    var titleKey = document.body.getAttribute("data-title-key");
    if (titleKey) document.title = t(titleKey);
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", t("meta.description"));

    var info = LANGS.filter(function (l) { return l.code === code; })[0];
    document.querySelectorAll(".lang__current").forEach(function (el) { el.textContent = info.short; });
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-lang") === code));
    });
    updateVideoLabel();
    document.dispatchEvent(new CustomEvent("airkick:lang", { detail: code }));
  }

  function setLang(code) {
    if (!isSupported(code)) return;
    loadDict(code).then(function () {
      writeLang(code);
      applyLang(code);
    });
  }

  /* ---------------- interactions ---------------- */
  function bindHeader() {
    var header = document.querySelector(".site-header");
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 24); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var lang = document.querySelector(".lang");
    var langBtn = lang.querySelector(".lang__btn");
    langBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = lang.classList.toggle("is-open");
      langBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", function () {
      lang.classList.remove("is-open");
      langBtn.setAttribute("aria-expanded", "false");
    });
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () {
        setLang(b.getAttribute("data-lang"));
        lang.classList.remove("is-open");
        langBtn.setAttribute("aria-expanded", "false");
      });
    });

    var toggle = document.querySelector(".menu-toggle");
    var setNav = function (open) {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { setNav(false); lang.classList.remove("is-open"); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1024) setNav(false); });
  }

  /* Hero background video: muted autoplay loop, fallback backdrop until a file exists */
  var heroVideo, videoToggle;
  function updateVideoLabel() {
    if (!videoToggle || !heroVideo) return;
    videoToggle.querySelector("span").textContent = t(heroVideo.paused ? "hero.video.play" : "hero.video.pause");
    videoToggle.querySelector("svg").innerHTML = heroVideo.paused
      ? '<path d="M7 4l13 8-13 8z" fill="currentColor"/>'
      : '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor"/>';
  }
  function bindHero() {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    heroVideo = hero.querySelector("video");
    videoToggle = hero.querySelector(".video-toggle");
    if (!heroVideo) return;
    heroVideo.muted = true;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ready = function () {
      hero.classList.add("has-video");
      if (reduce) heroVideo.pause();
      else { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
      updateVideoLabel();
    };
    if (heroVideo.readyState >= 2) ready();
    else heroVideo.addEventListener("loadeddata", ready, { once: true });
    heroVideo.addEventListener("play", updateVideoLabel);
    heroVideo.addEventListener("pause", updateVideoLabel);
    if (videoToggle) {
      videoToggle.addEventListener("click", function () {
        if (heroVideo.paused) heroVideo.play(); else heroVideo.pause();
      });
    }
  }

  function bindReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- membership (Cloudflare Worker /api) ---------------- */
  var me = null;

  function api(path, body) {
    var opts = { method: body ? "POST" : "GET", credentials: "same-origin", headers: {} };
    if (body) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
    return fetch("/api/auth/" + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || "server_error");
        return data;
      });
    }, function () { throw new Error("network"); });
  }

  function showNotice(scope, key, isError) {
    var box = scope.querySelector(".notice");
    if (!box) return;
    box.setAttribute("data-i18n", key);
    box.textContent = t(key);
    box.classList.toggle("notice--error", !!isError);
    box.hidden = false;
  }
  function errKey(code) {
    var key = "err." + code;
    return I18N[DEFAULT_LANG][key] ? key : "err.server_error";
  }

  /* Swap LOGIN / JOIN US for MY PAGE / LOGOUT once signed in */
  function renderAuthState() {
    document.querySelectorAll(".util .btn--ghost, .drawer__actions .btn--ghost").forEach(function (a) {
      a.setAttribute("href", me ? "mypage.html" : "login.html");
      a.setAttribute("data-i18n", me ? "util.mypage" : "util.login");
      if (me && page === "mypage") a.setAttribute("aria-current", "page");
    });
    document.querySelectorAll(".util .btn--primary, .drawer__actions .btn--primary").forEach(function (a) {
      a.setAttribute("href", me ? "#logout" : "join.html");
      a.setAttribute("data-i18n", me ? "util.logout" : "util.join");
      if (me) { a.setAttribute("data-logout", ""); a.removeAttribute("aria-current"); }
      else a.removeAttribute("data-logout");
    });
    document.querySelectorAll("[data-admin-only]").forEach(function (el) { el.hidden = !(me && me.isAdmin); });
    if (page === "mypage" && me) {
      var typeKey = me.memberType === "master" ? "join.master.title" : "join.dojang.title";
      document.querySelectorAll("[data-me]").forEach(function (el) {
        var f = el.getAttribute("data-me");
        if (f === "memberTypeLabel") { el.setAttribute("data-i18n", typeKey); el.textContent = t(typeKey); }
        else if (f === "createdAt") el.textContent = (me.createdAt || "").slice(0, 10);
        else el.textContent = me[f] || "";
      });
      var hello = document.querySelector('[data-i18n^="mypage.hello"]');
      if (hello) { var hk = me.memberType === "master" ? "mypage.hello.master" : "mypage.hello"; hello.setAttribute("data-i18n", hk); hello.textContent = t(hk); }
    }
    applyLang(currentLang);
  }

  /* Signup received: account waits for admin approval */
  function showPendingDone(form) {
    form.textContent = "";
    form.classList.add("auth__card--done");
    var mk = function (tag, cls, key) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      e.setAttribute("data-i18n", key);
      e.textContent = t(key);
      form.appendChild(e);
      return e;
    };
    mk("p", "done__mark", "signup.pending.mark");
    mk("h2", "done__title", "signup.pending.title");
    mk("p", "done__text", "signup.pending.text");
    mk("a", "btn btn--primary btn--lg auth__submit", "signup.pending.home").setAttribute("href", "index.html");
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function bindAuth() {
    // Logout (header button or my page button)
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-logout]");
      if (!el) return;
      e.preventDefault();
      api("logout", {}).catch(function () {}).then(function () { location.href = "index.html"; });
    });

    // Plain notices (e.g. "forgot password")
    document.querySelectorAll("a[data-notice], button[data-notice]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        showNotice(el.closest("form") || document, el.getAttribute("data-notice"));
      });
    });

    var form = document.querySelector("form[data-auth]");
    if (form) {
      var mode = form.getAttribute("data-auth");
      var submit = form.querySelector('[type="submit"]');

      if (mode === "signup") {
        var type = new URLSearchParams(location.search).get("type");
        var radio = type && form.querySelector('input[name="memberType"][value="' + type + '"]');
        if (radio) radio.checked = true;
        var syncOrg = function () {
          var v = form.querySelector('input[name="memberType"]:checked').value;
          var lbl = form.querySelector("[data-org-label]");
          lbl.setAttribute("data-i18n", "signup.org." + v);
          lbl.textContent = t("signup.org." + v);
        };
        form.querySelectorAll('input[name="memberType"]').forEach(function (r) { r.addEventListener("change", syncOrg); });
        syncOrg();
      }

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var d = {};
        new FormData(form).forEach(function (v, k) { d[k] = typeof v === "string" ? v.trim() : v; });
        var body;
        if (mode === "login") {
          if (!d.email || !d.password) return showNotice(form, "err.invalid_credentials", true);
          body = { email: d.email, password: form.password.value, remember: !!d.remember };
        } else {
          if (!d.name || !d.orgName || !d.country || !d.email || !form.password.value) return showNotice(form, "err.required", true);
          if (form.password.value.length < 8) return showNotice(form, "err.weak_password", true);
          if (form.password.value !== form.password2.value) return showNotice(form, "err.password_mismatch", true);
          body = { memberType: d.memberType, name: d.name, orgName: d.orgName, country: d.country, email: d.email, password: form.password.value };
        }
        submit.disabled = true;
        showNotice(form, "auth.loading");
        api(mode, body).then(function (data) {
          if (data.pending) return showPendingDone(form);
          location.href = "mypage.html";
        }, function (err) {
          submit.disabled = false;
          form.password.value = "";
          if (form.password2) form.password2.value = "";
          showNotice(form, errKey(err.message), true);
        });
      });
    }

    api("me").then(function (data) {
      me = data.user;
      if (me && (page === "login" || page === "join")) { location.replace("mypage.html"); return; }
      if (!me && (page === "mypage" || page === "admin" || page === "siteedit")) { location.replace("login.html"); return; }
      renderAuthState();
      document.dispatchEvent(new CustomEvent("airkick:auth", { detail: me }));
    }, function () {
      if (page === "mypage" || page === "admin" || page === "siteedit") location.replace("login.html");
    });
  }

  window.AIRKICK = { t: t, errKey: errKey, lang: function () { return currentLang; }, applyLang: function () { applyLang(currentLang); } };

  /* ---------------- boot ---------------- */
  renderHeader();
  renderFooter();
  bindHeader();
  bindHero();
  var lang = initialLang();
  Promise.all([loadDict(DEFAULT_LANG), loadDict(lang)]).then(function () {
    applyLang(lang);
    bindAuth();
    document.documentElement.classList.add("i18n-ready");
    bindReveal();
  });
})();
