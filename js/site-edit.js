/* AIRKICK ON — dojang homepage editor (site-edit.html) */
(function () {
  "use strict";

  var A = window.AIRKICK;
  var t = A.t;
  var form = document.getElementById("siteForm");
  var data = emptyData();
  var slugOk = true;
  var dirty = false;
  var savedSlug = null;

  function emptyData() {
    return {
      name: "", shortName: "", brandColor: "", video: "", tagline: "", description: "", logo: null, hero: null,
      owner: { name: "", title: "", photo: null, greeting: "", career: "" },
      programs: [],
      instructors: [], interior: [], gallery: [], schedule: [], fees: [],
      contact: { address: "", addressDetail: "", phone: "", hours: "" },
      sns: { instagram: "", youtube: "", facebook: "", blog: "", kakao: "", website: "" },
      inquiryEnabled: true,
    };
  }

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function getPath(obj, path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var ks = path.split("."), last = ks.pop();
    var o = ks.reduce(function (o, k) { if (o[k] == null) o[k] = {}; return o[k]; }, obj);
    o[last] = val;
  }
  function touch() { dirty = true; msg("", false); }
  function msg(key, isError, raw) {
    var m = document.getElementById("saveMsg");
    m.textContent = raw || (key ? t(key) : "");
    m.classList.toggle("is-error", !!isError);
  }
  function apiJson(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: {} };
    if (body) { o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(body); }
    return fetch(path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.error || "server_error"); e.field = d.field; throw e; }
        return d;
      });
    }, function () { throw new Error("network"); });
  }

  /* ---------- image upload (resized in the browser; also strips photo GPS data) ---------- */
  function resize(file, max) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        var ctx = c.getContext("2d");
        var keepAlpha = file.type === "image/png" && max <= 600; // logos keep transparency
        if (!keepAlpha) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error("invalid_image")); },
          keepAlpha ? "image/png" : "image/jpeg", 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("invalid_image")); };
      img.src = url;
    });
  }
  function upload(file, max) {
    if (!/^image\//.test(file.type)) return Promise.reject(new Error("invalid_image"));
    return resize(file, max).then(function (blob) {
      return fetch("/api/site/upload", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": blob.type }, body: blob,
      }).then(function (r) {
        return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || "server_error"); return d.key; });
      });
    });
  }
  function pickFiles(multiple, cb) {
    var i = document.createElement("input");
    i.type = "file";
    i.accept = "image/jpeg,image/png,image/webp,image/heic";
    i.multiple = multiple;
    i.addEventListener("change", function () { cb(Array.prototype.slice.call(i.files)); });
    i.click();
  }
  function uploadError(err) { msg(A.errKey(err.message), true); }

  /* Single image slot */
  function renderImg(box) {
    var path = box.getAttribute("data-img");
    var max = Number(box.getAttribute("data-max")) || 1600;
    var key = getPath(data, path);
    box.textContent = "";
    if (key) {
      var im = el("img"); im.src = "/img/" + key; im.alt = "";
      box.appendChild(im);
    } else {
      box.appendChild(el("span", "img-field__empty", t("edit.img.empty")));
    }
    var bar = el("div", "img-field__bar");
    var up = el("button", "img-btn", t(key ? "edit.img.change" : "edit.img.upload"));
    up.type = "button";
    up.addEventListener("click", function () {
      pickFiles(false, function (files) {
        if (!files[0]) return;
        box.classList.add("is-busy");
        upload(files[0], max).then(function (k) { setPath(data, path, k); touch(); renderImg(box); },
          uploadError).then(function () { box.classList.remove("is-busy"); });
      });
    });
    bar.appendChild(up);
    if (key) {
      var rm = el("button", "img-btn img-btn--danger", t("edit.img.remove"));
      rm.type = "button";
      rm.addEventListener("click", function () { setPath(data, path, null); touch(); renderImg(box); });
      bar.appendChild(rm);
    }
    box.appendChild(bar);
  }

  /* Multi image list (interior photos, gallery) */
  function renderImgList(box) {
    var name = box.getAttribute("data-imgs");
    var limit = Number(box.getAttribute("data-limit"));
    var list = data[name];
    box.textContent = "";
    list.forEach(function (key, i) {
      var cell = el("div", "img-thumb");
      var im = el("img"); im.src = "/img/" + key; im.alt = ""; im.loading = "lazy";
      cell.appendChild(im);
      var ctr = el("div", "img-thumb__ctr");
      [["‹", -1, "edit.img.left"], ["›", 1, "edit.img.right"]].forEach(function (b) {
        var mv = el("button", "img-mini", b[0]); mv.type = "button";
        mv.setAttribute("aria-label", t(b[2]));
        mv.disabled = (b[1] < 0 && i === 0) || (b[1] > 0 && i === list.length - 1);
        mv.addEventListener("click", function () {
          var j = i + b[1]; var tmp = list[j]; list[j] = list[i]; list[i] = tmp; touch(); renderImgList(box);
        });
        ctr.appendChild(mv);
      });
      var rm = el("button", "img-mini img-mini--danger", "✕"); rm.type = "button";
      rm.setAttribute("aria-label", t("edit.img.remove"));
      rm.addEventListener("click", function () { list.splice(i, 1); touch(); renderImgList(box); });
      ctr.appendChild(rm);
      cell.appendChild(ctr);
      box.appendChild(cell);
    });
    if (list.length < limit) {
      var add = el("button", "img-add");
      add.type = "button";
      add.appendChild(el("span", "img-add__plus", "+"));
      add.appendChild(el("span", null, t("edit.img.add")));
      add.addEventListener("click", function () {
        pickFiles(true, function (files) {
          files = files.slice(0, limit - list.length);
          if (!files.length) return;
          add.disabled = true;
          add.lastChild.textContent = t("edit.img.uploading");
          files.reduce(function (p, f) {
            return p.then(function () { return upload(f, 1600).then(function (k) { list.push(k); touch(); }); });
          }, Promise.resolve()).catch(uploadError).then(function () { renderImgList(box); });
        });
      });
      box.appendChild(add);
    }
  }

  /* ---------- instructors ---------- */
  function renderInstructors() {
    var box = document.getElementById("instructors");
    box.textContent = "";
    data.instructors.forEach(function (p, i) {
      var card = el("div", "person person--card");
      var ph = el("div", "img-field img-field--person");
      ph.setAttribute("data-img", "instructors." + i + ".photo");
      ph.setAttribute("data-max", "900");
      card.appendChild(ph);
      var f = el("div", "person__fields");
      var row = el("div", "row-2");
      [["name", "edit.person.name", 40], ["title", "edit.person.title", 40]].forEach(function (c) {
        var lb = el("label", "field"); lb.appendChild(el("span", null, t(c[1])));
        var inp = el("input"); inp.maxLength = c[2]; inp.value = p[c[0]] || "";
        if (c[0] === "title") inp.placeholder = t("edit.instructor.title.ph");
        inp.addEventListener("input", function () { p[c[0]] = inp.value; touch(); });
        lb.appendChild(inp); row.appendChild(lb);
      });
      f.appendChild(row);
      var lb = el("label", "field"); lb.appendChild(el("span", null, t("edit.instructor.greeting")));
      var ta = el("textarea"); ta.rows = 4; ta.maxLength = 3000; ta.value = p.greeting || "";
      ta.addEventListener("input", function () { p.greeting = ta.value; touch(); });
      lb.appendChild(ta); f.appendChild(lb);
      var rm = el("button", "link-danger", t("edit.instructors.remove")); rm.type = "button";
      rm.addEventListener("click", function () { data.instructors.splice(i, 1); touch(); renderInstructors(); });
      f.appendChild(rm);
      card.appendChild(f);
      box.appendChild(card);
      renderImg(ph);
    });
    document.getElementById("addInstructor").hidden = data.instructors.length >= 12;
  }

  /* ---------- schedule / fees rows ---------- */
  function renderRows(id) {
    var box = document.getElementById(id);
    var cols = box.getAttribute("data-cols").split(",");
    var list = data[id];
    box.textContent = "";
    if (list.length) {
      var head = el("div", "rows__head");
      cols.forEach(function (c) { head.appendChild(el("span", null, t("edit." + id + "." + c))); });
      head.appendChild(el("span"));
      box.appendChild(head);
    }
    list.forEach(function (r, i) {
      var row = el("div", "rows__row");
      cols.forEach(function (c) {
        var inp = el("input"); inp.value = r[c] || ""; inp.maxLength = c === "desc" ? 200 : c === "note" || c === "target" ? 100 : 40;
        inp.placeholder = t("edit." + id + "." + c + ".ph");
        inp.setAttribute("aria-label", t("edit." + id + "." + c));
        inp.addEventListener("input", function () { r[c] = inp.value; touch(); });
        row.appendChild(inp);
      });
      var rm = el("button", "img-mini img-mini--danger", "✕"); rm.type = "button";
      rm.setAttribute("aria-label", t("edit.row.remove"));
      rm.addEventListener("click", function () { list.splice(i, 1); touch(); renderRows(id); });
      row.appendChild(rm);
      box.appendChild(row);
    });
  }

  /* ---------- fill / bind ---------- */
  function renderAll() {
    form.querySelectorAll("[data-field]").forEach(function (inp) {
      var v = getPath(data, inp.getAttribute("data-field"));
      if (inp.type === "checkbox") inp.checked = v !== false;
      else if (inp.type === "color") inp.value = v || "#1e6bff";
      else inp.value = v || "";
    });
    form.querySelectorAll("[data-img]").forEach(function (b) { if (!b.closest("#instructors")) renderImg(b); });
    form.querySelectorAll("[data-imgs]").forEach(renderImgList);
    renderInstructors();
    renderRows("programs");
    renderRows("schedule");
    renderRows("fees");
    document.getElementById("slugPrefix").textContent = location.host + "/d/";
  }

  form.addEventListener("input", function (e) {
    var path = e.target.getAttribute("data-field");
    if (!path) return;
    setPath(data, path, e.target.type === "checkbox" ? e.target.checked : e.target.value);
    touch();
  });
  document.getElementById("published").addEventListener("change", touch);

  document.getElementById("addInstructor").addEventListener("click", function () {
    data.instructors.push({ name: "", title: "", photo: null, greeting: "" }); touch(); renderInstructors();
  });
  document.querySelectorAll("[data-add-row]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-add-row");
      if (data[id].length >= ({ fees: 20, programs: 8 }[id] || 30)) return;
      data[id].push({}); touch(); renderRows(id);
      var rows = document.getElementById(id).querySelectorAll(".rows__row input");
      if (rows.length) rows[rows.length - document.getElementById(id).getAttribute("data-cols").split(",").length].focus();
    });
  });

  /* slug: lowercase letters, numbers and hyphens */
  var slugInput = document.getElementById("slug");
  var slugTimer;
  slugInput.addEventListener("input", function () {
    var v = slugInput.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (v !== slugInput.value) slugInput.value = v;
    touch();
    clearTimeout(slugTimer);
    slugTimer = setTimeout(checkSlug, 350);
  });
  function slugHint(key, state) {
    var h = document.getElementById("slugHint");
    h.setAttribute("data-i18n", key);
    h.textContent = t(key);
    h.className = "hint" + (state ? " hint--" + state : "");
  }
  function checkSlug() {
    var v = slugInput.value;
    if (!v) { slugOk = false; return slugHint("edit.slug.hint"); }
    apiJson("GET", "/api/site/slug-check?slug=" + encodeURIComponent(v)).then(function (d) {
      if (slugInput.value !== v) return;
      slugOk = d.available;
      slugHint(d.error ? "err.invalid_slug" : d.available ? "edit.slug.ok" : "err.slug_taken", d.available ? "ok" : "error");
    }, function () {});
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!data.name.trim()) { msg("edit.err.name", true); form.querySelector('[data-field="name"]').focus(); return; }
    if (!slugInput.value || !slugOk) { msg(slugInput.value ? "err.slug_taken" : "edit.err.slug", true); slugInput.focus(); return; }
    var btn = document.getElementById("saveBtn");
    btn.disabled = true;
    msg("edit.saving");
    apiJson("POST", "/api/site", { slug: slugInput.value, published: document.getElementById("published").checked, data: data })
      .then(function (d) {
        data = Object.assign(emptyData(), d.site.data);
        savedSlug = d.site.slug;
        dirty = false;
        renderAll();
        showView();
        msg(d.site.published ? "edit.saved.public" : "edit.saved.private");
      }, function (err) {
        msg(A.errKey(err.message), true);
        if (err.field === "slug") slugInput.focus();
      }).then(function () { btn.disabled = false; });
  });

  function showView() {
    var v = document.getElementById("viewSite");
    v.hidden = !savedSlug;
    if (savedSlug) v.href = "/d/" + savedSlug;
  }

  window.addEventListener("beforeunload", function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- inquiries ---------- */
  function setUnread(n) {
    var c = document.getElementById("unreadCount");
    c.hidden = !n;
    c.textContent = n;
  }
  function loadInquiries() {
    var box = document.getElementById("inquiryList");
    apiJson("GET", "/api/site/inquiries").then(function (d) {
      box.textContent = "";
      setUnread(d.inquiries.filter(function (q) { return !q.read; }).length);
      if (!d.inquiries.length) { box.appendChild(el("p", "videos__empty", t("edit.inq.empty"))); return; }
      d.inquiries.forEach(function (q) {
        var card = el("article", "inquiry" + (q.read ? "" : " is-new"));
        var top = el("div", "inquiry__top");
        var who = el("div");
        who.appendChild(el("strong", null, q.name));
        var tel = el("a", "inquiry__phone", q.phone); tel.href = "tel:" + q.phone.replace(/[^0-9+]/g, "");
        who.appendChild(tel);
        top.appendChild(who);
        var d0 = new Date(q.createdAt.replace(" ", "T") + "Z");
        top.appendChild(el("time", "muted", isNaN(d0) ? q.createdAt : d0.toLocaleString()));
        card.appendChild(top);
        if (q.message) card.appendChild(el("p", "inquiry__msg", q.message));
        var act = el("div", "row-actions");
        if (!q.read) {
          var rd = el("button", "btn btn--primary btn--sm", t("edit.inq.read")); rd.type = "button";
          rd.addEventListener("click", function () { apiJson("POST", "/api/site/inquiries/" + q.id + "/read", {}).then(loadInquiries); });
          act.appendChild(rd);
        }
        var del = el("button", "link-danger", t("admin.delete")); del.type = "button";
        del.addEventListener("click", function () {
          if (window.confirm(t("edit.inq.confirm"))) apiJson("POST", "/api/site/inquiries/" + q.id + "/delete", {}).then(loadInquiries);
        });
        act.appendChild(del);
        card.appendChild(act);
        box.appendChild(card);
      });
    });
  }

  function showTab(name) {
    document.querySelectorAll(".tab").forEach(function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll("[data-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== name; });
    if (name === "inquiries") loadInquiries();
  }
  document.querySelectorAll(".tab").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-tab");
      history.replaceState(null, "", name === "inquiries" ? "#inquiries" : location.pathname);
      showTab(name);
    });
  });

  document.addEventListener("airkick:lang", function () { if (form.dataset.ready) renderAll(); });

  /* ---------- boot ---------- */
  document.addEventListener("airkick:auth", function (e) {
    if (!e.detail) return;
    apiJson("GET", "/api/site").then(function (d) {
      if (d.site) {
        data = Object.assign(emptyData(), d.site.data);
        slugInput.value = d.site.slug;
        savedSlug = d.site.slug;
        document.getElementById("published").checked = d.site.published;
      } else {
        data.name = d.defaults.name || "";
        data.owner.name = d.defaults.owner.name || "";
        data.owner.title = A.lang() === "ko" ? "관장" : "Master";
        slugOk = false;
      }
      setUnread(d.unread);
      form.dataset.ready = "1";
      renderAll();
      showView();
      if (location.hash === "#inquiries") showTab("inquiries");
    }, function (err) { msg(A.errKey(err.message), true); });
  });
})();
