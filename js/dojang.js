/* AIRKICK ON — public dojang homepage renderer (/d/<slug>)
   Content comes from the <script id="site-data"> block the worker embeds. All member
   content is inserted with textContent / attributes, never as HTML. */
(function () {
  "use strict";

  var LANGS = window.AIRKICK_LANGS || [];
  var I18N = window.AIRKICK_I18N || {};
  var lang = (function () {
    var ok = function (c) { return LANGS.some(function (l) { return l.code === c; }); };
    var saved = null;
    try { saved = localStorage.getItem("airkick.lang"); } catch (e) { /* ignore */ }
    if (saved && ok(saved)) return saved;
    var nav = (navigator.language || "").slice(0, 2).toLowerCase();
    return ok(nav) ? nav : window.AIRKICK_DEFAULT_LANG || "ko";
  })();
  document.documentElement.lang = lang;
  function t(k) {
    var d = I18N[lang] || {};
    return k in d ? d[k] : (I18N.ko || {})[k] || k;
  }

  var site = null;
  try { site = JSON.parse(document.getElementById("site-data").textContent); } catch (e) { site = null; }
  var main = document.getElementById("top");

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null && text !== "") e.textContent = text;
    return e;
  }
  function img(key, alt, cls) {
    var i = el("img", cls);
    i.src = "/img/" + key;
    i.alt = alt || "";
    i.loading = "lazy";
    i.decoding = "async";
    return i;
  }
  function section(id, titleKey, eyebrow) {
    var s = el("section", "dj-section");
    s.id = id;
    var w = el("div", "dj-wrap");
    if (eyebrow) w.appendChild(el("p", "dj-eyebrow", eyebrow));
    w.appendChild(el("h2", "dj-title", t(titleKey)));
    s.appendChild(w);
    main.appendChild(s);
    return w;
  }
  /* Paragraph text keeps the owner's line breaks */
  function para(text, cls) {
    var p = el("div", cls || "dj-text");
    String(text).split(/\n{2,}/).forEach(function (chunk) {
      var q = el("p");
      chunk.split("\n").forEach(function (line, i) {
        if (i) q.appendChild(document.createElement("br"));
        q.appendChild(document.createTextNode(line));
      });
      p.appendChild(q);
    });
    return p;
  }

  document.querySelectorAll("[data-i18n]").forEach(function (e) { e.textContent = t(e.getAttribute("data-i18n")); });

  /* ---------- not found ---------- */
  if (!site) {
    document.getElementById("djHeader").hidden = true;
    var nf = el("section", "dj-notfound");
    var w = el("div", "dj-wrap");
    w.appendChild(el("p", "dj-eyebrow", "404"));
    w.appendChild(el("h1", "dj-title", t("dj.notfound.title")));
    w.appendChild(el("p", "dj-text", t("dj.notfound.text")));
    var home = el("a", "dj-btn dj-btn--primary", t("dj.notfound.home"));
    home.href = "/";
    w.appendChild(home);
    nf.appendChild(w);
    main.appendChild(nf);
    document.getElementById("djFooterName").textContent = "AIRKICK ON";
    return;
  }

  var d = site.data;
  var c = d.contact || {};
  var nav = [];
  document.getElementById("djPreview").hidden = !site.preview;

  /* ---------- header ---------- */
  var brand = document.getElementById("djBrand");
  if (d.logo) brand.appendChild(img(d.logo, d.name, "dj-brand__logo"));
  brand.appendChild(el("span", "dj-brand__name", d.name));
  if (d.inquiryEnabled === false) document.getElementById("djHeaderCta").hidden = true;

  /* ---------- hero ---------- */
  var hero = el("section", "dj-hero" + (d.hero ? " has-image" : ""));
  if (d.hero) hero.appendChild(img(d.hero, "", "dj-hero__bg"));
  var hw = el("div", "dj-wrap dj-hero__inner");
  if (d.logo) hw.appendChild(img(d.logo, "", "dj-hero__logo"));
  hw.appendChild(el("h1", "dj-hero__title", d.name));
  if (d.tagline) hw.appendChild(el("p", "dj-hero__tagline", d.tagline));
  var ha = el("div", "dj-hero__actions");
  if (d.inquiryEnabled !== false) {
    var a1 = el("a", "dj-btn dj-btn--primary dj-btn--lg", t("dj.cta.inquiry")); a1.href = "#inquiry"; ha.appendChild(a1);
  }
  if (c.phone) {
    var a2 = el("a", "dj-btn dj-btn--light dj-btn--lg", t("dj.cta.call")); a2.href = "tel:" + c.phone.replace(/[^0-9+]/g, ""); ha.appendChild(a2);
  }
  hw.appendChild(ha);
  hero.appendChild(hw);
  main.appendChild(hero);

  /* ---------- about ---------- */
  if (d.description || d.interior.length) {
    var ab = section("about", "dj.about", "ABOUT");
    nav.push(["about", "dj.nav.about"]);
    if (d.description) ab.appendChild(para(d.description, "dj-text dj-text--lead"));
    if (d.interior.length) {
      var ig = el("div", "dj-photos");
      d.interior.forEach(function (k) { ig.appendChild(photoButton(k)); });
      ab.appendChild(ig);
    }
  }

  /* ---------- owner greeting ---------- */
  var o = d.owner || {};
  if (o.greeting || o.photo) {
    var ow = section("greeting", "dj.greeting", "GREETING");
    nav.push(["greeting", "dj.nav.greeting"]);
    var box = el("div", "dj-person dj-person--lead");
    if (o.photo) box.appendChild(img(o.photo, o.name, "dj-person__photo"));
    var txt = el("div", "dj-person__body");
    if (o.greeting) txt.appendChild(para(o.greeting));
    if (o.name) {
      var sig = el("p", "dj-person__sign");
      if (o.title) sig.appendChild(el("span", null, o.title + " "));
      sig.appendChild(el("strong", null, o.name));
      txt.appendChild(sig);
    }
    box.appendChild(txt);
    ow.appendChild(box);
  }

  /* ---------- instructors ---------- */
  if (d.instructors.length) {
    var ins = section("instructors", "dj.instructors", "INSTRUCTORS");
    nav.push(["instructors", "dj.nav.instructors"]);
    var grid = el("div", "dj-team");
    d.instructors.forEach(function (p) {
      var card = el("article", "dj-member");
      if (p.photo) card.appendChild(img(p.photo, p.name, "dj-member__photo"));
      else card.appendChild(el("div", "dj-member__photo dj-member__photo--empty", (p.name || "?").slice(0, 1)));
      var b = el("div", "dj-member__body");
      if (p.title) b.appendChild(el("span", "dj-member__role", p.title));
      b.appendChild(el("h3", "dj-member__name", p.name));
      if (p.greeting) b.appendChild(para(p.greeting, "dj-text dj-text--sm"));
      card.appendChild(b);
      grid.appendChild(card);
    });
    ins.appendChild(grid);
  }

  /* ---------- schedule & fees ---------- */
  function table(rows, cols, keyPrefix) {
    var wrap = el("div", "dj-table-wrap");
    var tb = el("table", "dj-table");
    var th = el("thead"); var tr = el("tr");
    cols.forEach(function (col) { tr.appendChild(el("th", null, t(keyPrefix + col))); });
    th.appendChild(tr); tb.appendChild(th);
    var body = el("tbody");
    rows.forEach(function (r) {
      var row = el("tr");
      cols.forEach(function (col) {
        var td = el("td", null, r[col] || "");
        td.setAttribute("data-label", t(keyPrefix + col));
        row.appendChild(td);
      });
      body.appendChild(row);
    });
    tb.appendChild(body); wrap.appendChild(tb);
    return wrap;
  }
  if (d.schedule.length || d.fees.length) {
    var sc = section("classes", "dj.classes", "CLASSES");
    nav.push(["classes", "dj.nav.classes"]);
    if (d.schedule.length) {
      sc.appendChild(el("h3", "dj-sub", t("dj.schedule")));
      sc.appendChild(table(d.schedule, ["name", "days", "time", "target"], "edit.schedule."));
    }
    if (d.fees.length) {
      sc.appendChild(el("h3", "dj-sub", t("dj.fees")));
      sc.appendChild(table(d.fees, ["name", "price", "note"], "edit.fees."));
    }
  }

  /* ---------- gallery + lightbox ---------- */
  var allPhotos = d.interior.concat(d.gallery);
  function photoButton(k) {
    var b = el("button", "dj-photo");
    b.type = "button";
    b.setAttribute("aria-label", t("dj.photo.open"));
    b.appendChild(img(k, ""));
    b.addEventListener("click", function () { openLightbox(allPhotos.indexOf(k)); });
    return b;
  }
  if (d.gallery.length) {
    var gl = section("gallery", "dj.gallery", "GALLERY");
    nav.push(["gallery", "dj.nav.gallery"]);
    var gg = el("div", "dj-gallery");
    d.gallery.forEach(function (k) { gg.appendChild(photoButton(k)); });
    gl.appendChild(gg);
  }
  var lb = el("div", "dj-lightbox");
  lb.hidden = true;
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  var lbImg = el("img");
  var lbIdx = 0;
  var btn = function (cls, label, fn) {
    var b = el("button", cls, label); b.type = "button"; b.addEventListener("click", function (e) { e.stopPropagation(); fn(); }); return b;
  };
  lb.appendChild(lbImg);
  lb.appendChild(btn("dj-lightbox__close", "✕", closeLightbox));
  lb.appendChild(btn("dj-lightbox__prev", "‹", function () { showPhoto(lbIdx - 1); }));
  lb.appendChild(btn("dj-lightbox__next", "›", function () { showPhoto(lbIdx + 1); }));
  lb.addEventListener("click", closeLightbox);
  document.body.appendChild(lb);
  function showPhoto(i) {
    lbIdx = (i + allPhotos.length) % allPhotos.length;
    lbImg.src = "/img/" + allPhotos[lbIdx];
  }
  function openLightbox(i) { showPhoto(i); lb.hidden = false; document.body.style.overflow = "hidden"; }
  function closeLightbox() { lb.hidden = true; document.body.style.overflow = ""; }
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showPhoto(lbIdx - 1);
    if (e.key === "ArrowRight") showPhoto(lbIdx + 1);
  });

  /* ---------- location & contact ---------- */
  var sns = d.sns || {};
  var snsKeys = ["instagram", "youtube", "facebook", "blog", "kakao", "website"].filter(function (k) { return sns[k]; });
  if (c.address || c.phone || c.hours || snsKeys.length) {
    var lc = section("location", "dj.location", "LOCATION");
    nav.push(["location", "dj.nav.location"]);
    var grid2 = el("div", "dj-contact");
    var info = el("dl", "dj-info");
    var row = function (labelKey, node) {
      var dv = el("div");
      dv.appendChild(el("dt", null, t(labelKey)));
      var dd = el("dd"); dd.appendChild(node); dv.appendChild(dd);
      info.appendChild(dv);
    };
    if (c.address) row("edit.address", document.createTextNode(c.address + (c.addressDetail ? " " + c.addressDetail : "")));
    if (c.phone) { var tel = el("a", null, c.phone); tel.href = "tel:" + c.phone.replace(/[^0-9+]/g, ""); row("edit.phone", tel); }
    if (c.hours) row("edit.hours", document.createTextNode(c.hours));
    if (snsKeys.length) {
      var ul = el("div", "dj-sns");
      snsKeys.forEach(function (k) {
        var a = el("a", "dj-sns__link dj-sns__link--" + k, t("dj.sns." + k));
        a.href = sns[k]; a.target = "_blank"; a.rel = "noopener nofollow";
        ul.appendChild(a);
      });
      row("edit.sns", ul);
    }
    grid2.appendChild(info);
    if (c.address) {
      var map = el("iframe", "dj-map");
      map.src = "https://maps.google.com/maps?q=" + encodeURIComponent(c.address) + "&z=16&output=embed&hl=" + lang;
      map.title = t("dj.map");
      map.loading = "lazy";
      map.referrerPolicy = "no-referrer-when-downgrade";
      grid2.appendChild(map);
    }
    lc.appendChild(grid2);
  }

  /* ---------- consultation form ---------- */
  if (d.inquiryEnabled !== false) {
    var iq = section("inquiry", "dj.inquiry", "CONTACT");
    nav.push(["inquiry", "dj.nav.inquiry"]);
    iq.appendChild(el("p", "dj-text", t("dj.inquiry.desc")));
    var f = el("form", "dj-form");
    f.noValidate = true;
    var field = function (name, labelKey, type, req) {
      var l = el("label", "dj-field");
      l.appendChild(el("span", null, t(labelKey) + (req ? " *" : "")));
      var i = type === "textarea" ? el("textarea") : el("input");
      if (type !== "textarea") i.type = type;
      i.name = name;
      if (type === "textarea") i.rows = 4;
      i.maxLength = name === "message" ? 1000 : name === "phone" ? 30 : 40;
      if (name === "phone") { i.inputMode = "tel"; i.autocomplete = "tel"; }
      if (name === "name") i.autocomplete = "name";
      l.appendChild(i);
      f.appendChild(l);
    };
    field("name", "dj.form.name", "text", true);
    field("phone", "dj.form.phone", "tel", true);
    field("message", "dj.form.message", "textarea", false);
    var hp = el("input", "dj-hp"); hp.name = "website"; hp.tabIndex = -1; hp.autocomplete = "off"; hp.setAttribute("aria-hidden", "true");
    f.appendChild(hp);
    var agree = el("p", "dj-form__note", t("dj.form.privacy"));
    f.appendChild(agree);
    var send = el("button", "dj-btn dj-btn--primary dj-btn--lg", t("dj.form.submit"));
    send.type = "submit";
    f.appendChild(send);
    var note = el("p", "dj-form__msg"); note.setAttribute("role", "status");
    f.appendChild(note);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var fv = function (n) { return f.elements.namedItem(n).value.trim(); };
      var body = { name: fv("name"), phone: fv("phone"), message: fv("message"), website: hp.value };
      var say = function (k, bad) { note.textContent = t(k); note.className = "dj-form__msg" + (bad ? " is-error" : " is-ok"); };
      if (!body.name || !body.phone) return say("dj.form.required", true);
      send.disabled = true;
      fetch("/api/public/site/" + encodeURIComponent(site.slug) + "/inquiry", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (res) {
          if (!r.ok) throw new Error(res.error || "server_error");
        });
      }).then(function () {
        f.reset();
        say("dj.form.sent");
      }, function (err) {
        say(err.message === "invalid_phone" ? "dj.form.badphone" : err.message === "too_many_attempts" ? "err.too_many_attempts" : "dj.form.error", true);
      }).then(function () { send.disabled = false; });
    });
    iq.appendChild(f);
  }

  /* ---------- nav + footer ---------- */
  var navEl = document.getElementById("djNav");
  nav.forEach(function (n) {
    var a = el("a", null, t(n[1]));
    a.href = "#" + n[0];
    navEl.appendChild(a);
  });
  document.getElementById("djFooterName").textContent = d.name;
  document.getElementById("djFooterInfo").textContent =
    [c.address ? c.address + (c.addressDetail ? " " + c.addressDetail : "") : "", c.phone].filter(Boolean).join(" · ");

  var header = document.getElementById("djHeader");
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 40); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();
