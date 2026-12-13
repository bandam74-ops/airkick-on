/* AIRKICK ON — admin: education video management (admin-videos.html) */
(function () {
  "use strict";

  var A = window.AIRKICK;
  var t = A.t;
  var form = document.getElementById("videoForm");
  var groups = document.getElementById("videoGroups");
  var videos = [];
  var editing = null;
  var GROUPS = ["public", "premium", "ambassador"];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function api(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: {} };
    if (body) { o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(body); }
    return fetch("/api/admin/" + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.error || "server_error");
        return d;
      });
    }, function () { throw new Error("network"); });
  }
  function say(key, bad) {
    var m = document.getElementById("videoMsg");
    m.textContent = key ? t(key) : "";
    m.classList.toggle("is-error", !!bad);
  }

  function load() {
    return api("GET", "videos").then(function (d) { videos = d.videos; render(); }, function (e) { say(A.errKey(e.message), true); });
  }

  function render() {
    groups.textContent = "";
    GROUPS.forEach(function (g) {
      var list = videos.filter(function (v) { return v.access === g; });
      var sec = el("section", "video-group");
      var head = el("div", "video-group__head");
      head.appendChild(el("h2", "ed-section__title", t("admin.videos.group." + g)));
      head.appendChild(el("span", "muted", t("admin.videos.where." + g) + " · " + list.length));
      sec.appendChild(head);
      if (!list.length) sec.appendChild(el("p", "muted", t("admin.videos.none")));
      list.forEach(function (v) {
        var row = el("div", "vrow");
        var th = el("img", "vrow__thumb");
        th.src = "https://i.ytimg.com/vi/" + v.youtubeId + "/mqdefault.jpg";
        th.alt = "";
        th.loading = "lazy";
        row.appendChild(th);
        var body = el("div", "vrow__body");
        body.appendChild(el("strong", null, v.title));
        if (v.description) body.appendChild(el("span", "muted", v.description));
        var link = el("a", "vrow__link", "youtu.be/" + v.youtubeId);
        link.href = "https://youtu.be/" + v.youtubeId;
        link.target = "_blank";
        link.rel = "noopener";
        body.appendChild(link);
        row.appendChild(body);
        var act = el("div", "row-actions");
        var ed = el("button", "btn btn--ghost btn--sm", t("admin.videos.edit"));
        ed.type = "button";
        ed.addEventListener("click", function () { startEdit(v); });
        act.appendChild(ed);
        var del = el("button", "link-danger", t("admin.delete"));
        del.type = "button";
        del.addEventListener("click", function () {
          if (!window.confirm(t("admin.videos.confirmDelete").replace("{title}", v.title))) return;
          api("POST", "videos/" + v.id + "/delete", {}).then(function () { say("admin.deleted.video"); if (editing === v.id) reset(); load(); },
            function (e) { say(A.errKey(e.message), true); });
        });
        act.appendChild(del);
        row.appendChild(act);
        sec.appendChild(row);
      });
      groups.appendChild(sec);
    });
  }

  function accessHint() {
    var v = form.querySelector('input[name="access"]:checked').value;
    var h = document.getElementById("accessHint");
    h.setAttribute("data-i18n", "admin.videos.hint." + v);
    h.textContent = t("admin.videos.hint." + v);
  }
  form.querySelectorAll('input[name="access"]').forEach(function (r) { r.addEventListener("change", accessHint); });

  function startEdit(v) {
    editing = v.id;
    form.elements.namedItem("youtube").value = "https://youtu.be/" + v.youtubeId;
    form.elements.namedItem("title").value = v.title;
    form.elements.namedItem("description").value = v.description || "";
    form.elements.namedItem("sort").value = v.sort || 0;
    form.querySelector('input[name="access"][value="' + v.access + '"]').checked = true;
    accessHint();
    setFormMode();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function reset() {
    editing = null;
    form.reset();
    accessHint();
    setFormMode();
  }
  function setFormMode() {
    var title = document.getElementById("videoFormTitle");
    var key = editing ? "admin.videos.editing" : "admin.videos.add";
    title.setAttribute("data-i18n", key);
    title.textContent = t(key);
    document.getElementById("videoCancel").hidden = !editing;
  }
  document.getElementById("videoCancel").addEventListener("click", function () { reset(); say(""); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = function (n) { return form.elements.namedItem(n).value.trim(); };
    var body = {
      youtube: f("youtube"), title: f("title"), description: f("description"), sort: Number(f("sort")) || 0,
      access: form.querySelector('input[name="access"]:checked').value,
    };
    if (!body.youtube || !body.title) { say("err.required", true); return; }
    var btn = document.getElementById("videoSave");
    btn.disabled = true;
    api("POST", editing ? "videos/" + editing + "/update" : "videos", body).then(function () {
      say(editing ? "admin.saved" : "admin.videos.added");
      reset();
      return load();
    }, function (err) { say(A.errKey(err.message), true); }).then(function () { btn.disabled = false; });
  });

  document.addEventListener("airkick:lang", function () { if (videos.length || groups.childNodes.length) render(); });

  document.addEventListener("airkick:auth", function (e) {
    var me = e.detail;
    if (!me) return;
    if (!me.isAdmin) { document.getElementById("adminForbidden").hidden = false; return; }
    document.getElementById("adminApp").hidden = false;
    A.applyLang();
    load();
  });
})();
