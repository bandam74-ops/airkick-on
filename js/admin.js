/* AIRKICK ON — admin member management (admin.html) */
(function () {
  "use strict";

  var A = window.AIRKICK;
  var t = A.t;
  var state = { me: null, page: 1, total: 0, pageSize: 50, users: [] };
  var rows = document.getElementById("memberRows");
  var filters = document.getElementById("filters");
  var msg = document.getElementById("adminMsg");

  function api(method, path, body) {
    var opts = { method: method, credentials: "same-origin", headers: {} };
    if (body) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
    return fetch("/api/admin/" + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || "server_error");
        return data;
      });
    }, function () { throw new Error("network"); });
  }

  function flash(key, isError) {
    msg.textContent = t(key);
    msg.classList.toggle("notice--error", !!isError);
    msg.hidden = false;
    clearTimeout(flash.timer);
    flash.timer = setTimeout(function () { msg.hidden = true; }, 4000);
  }
  function fail(err) {
    if (err.message === "unauthorized") { location.replace("login.html"); return; }
    flash(A.errKey(err.message), true);
  }
  /* DB stores UTC ("YYYY-MM-DD HH:MM:SS"); show it in the viewer's local time */
  function localTime(v, withTime) {
    if (!v) return t("admin.never");
    var d = new Date(v.replace(" ", "T") + "Z");
    if (isNaN(d)) return v;
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    var day = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
    return withTime ? day + " " + p(d.getHours()) + ":" + p(d.getMinutes()) : day;
  }
  function fill(template, u) {
    return template.replace("{name}", u.name).replace("{email}", u.email);
  }

  function query(extra) {
    var p = new URLSearchParams();
    new FormData(filters).forEach(function (v, k) { if (v) p.set(k, v); });
    if (extra) Object.keys(extra).forEach(function (k) { p.set(k, extra[k]); });
    return p.toString();
  }

  /* ---------- data ---------- */
  function loadStats() {
    return api("GET", "stats").then(function (s) {
      document.querySelectorAll("[data-stat]").forEach(function (el) {
        el.textContent = s[el.getAttribute("data-stat")];
      });
    }, fail);
  }
  function loadUsers() {
    document.getElementById("exportCsv").href = "/api/admin/users.csv?" + query();
    return api("GET", "users?" + query({ page: state.page })).then(function (d) {
      state.users = d.users; state.total = d.total; state.pageSize = d.pageSize;
      render();
    }, fail);
  }
  function refresh() { return Promise.all([loadStats(), loadUsers()]); }

  /* ---------- rendering (DOM APIs only: member data is user input) ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function select(name, options, value, label) {
    var s = el("select", "mini-select");
    s.name = name;
    s.setAttribute("aria-label", label);
    options.forEach(function (o) {
      var opt = el("option", null, t(o[1]));
      opt.value = o[0];
      if (o[0] === value) opt.selected = true;
      s.appendChild(opt);
    });
    return s;
  }
  function cell(row, label, content) {
    var td = el("td");
    td.setAttribute("data-label", label);
    if (typeof content === "string") td.textContent = content; else if (content) td.appendChild(content);
    row.appendChild(td);
    return td;
  }

  function render() {
    rows.textContent = "";
    document.getElementById("emptyMsg").hidden = state.users.length > 0;

    state.users.forEach(function (u) {
      var tr = el("tr");
      tr.dataset.id = u.id;
      var locked = u.id === state.me.id || u.bootstrapAdmin;

      var who = el("div", "who");
      var nm = el("strong", null, u.name);
      if (u.id === state.me.id) nm.appendChild(el("span", "tag", t("admin.you")));
      else if (u.bootstrapAdmin) nm.appendChild(el("span", "tag", t("admin.protected")));
      who.appendChild(nm);
      who.appendChild(el("span", "muted", u.email));
      cell(tr, t("admin.col.name"), who);

      var typeOpts = [["dojang", "join.dojang.title"], ["master", "join.master.title"]];
      cell(tr, t("admin.col.type"), locked ? t(u.memberType === "master" ? "join.master.title" : "join.dojang.title")
        : select("memberType", typeOpts, u.memberType, t("admin.col.type")));

      var org = el("div", "who");
      org.appendChild(el("span", null, u.orgName));
      org.appendChild(el("span", "muted", u.country));
      cell(tr, t("admin.col.org"), org);

      var statusOpts = [["active", "admin.status.active"], ["pending", "admin.status.pending"], ["suspended", "admin.status.suspended"]];
      if (locked) {
        cell(tr, t("admin.col.status"), el("span", "badge badge--" + u.status, t("admin.status." + u.status)));
      } else {
        var ss = select("status", statusOpts, u.status, t("admin.col.status"));
        ss.classList.add("mini-select--" + u.status);
        cell(tr, t("admin.col.status"), ss);
      }

      var gradeOpts = [["premium", "grade.premium"], ["ambassador", "grade.ambassador"]];
      cell(tr, t("admin.col.grade"), locked ? el("span", "grade-badge grade-badge--" + u.grade, t("grade." + u.grade))
        : select("grade", gradeOpts, u.grade, t("admin.col.grade")));

      var roleOpts = [["member", "admin.role.member"], ["admin", "admin.role.admin"]];
      cell(tr, t("admin.col.role"), locked ? t(u.isAdmin ? "admin.role.admin" : "admin.role.member")
        : select("role", roleOpts, u.role, t("admin.col.role")));

      cell(tr, t("admin.col.joined"), localTime(u.createdAt, false));
      cell(tr, t("admin.col.lastlogin"), localTime(u.lastLoginAt, true));

      var actions = null;
      if (!locked) {
        actions = el("div", "row-actions");
        if (u.status === "pending") {
          var ok = el("button", "btn btn--primary btn--sm", t("admin.approve"));
          ok.type = "button";
          ok.dataset.action = "approve";
          actions.appendChild(ok);
        }
        var del = el("button", "link-danger", t("admin.delete"));
        del.type = "button";
        del.dataset.action = "delete";
        actions.appendChild(del);
      }
      cell(tr, t("admin.col.actions"), actions);
      rows.appendChild(tr);
    });

    var pages = Math.max(1, Math.ceil(state.total / state.pageSize));
    document.getElementById("pageInfo").textContent = state.total + t("admin.count") + " · " + state.page + " / " + pages;
    document.getElementById("prevPage").disabled = state.page <= 1;
    document.getElementById("nextPage").disabled = state.page >= pages;
  }

  /* ---------- actions ---------- */
  function findUser(target) {
    var tr = target.closest("tr");
    var id = tr && Number(tr.dataset.id);
    return state.users.filter(function (u) { return u.id === id; })[0];
  }

  rows.addEventListener("change", function (e) {
    var s = e.target;
    if (s.tagName !== "SELECT") return;
    var u = findUser(s);
    if (!u) return;
    var body = {};
    body[s.name] = s.value;
    var ask = null;
    if (s.name === "status" && s.value === "suspended") ask = "admin.confirm.suspend";
    if (s.name === "role" && s.value === "admin") ask = "admin.confirm.admin";
    if (s.name === "grade" && s.value === "ambassador") ask = "admin.confirm.ambassador";
    if (ask && !window.confirm(fill(t(ask), u))) { render(); return; }
    s.disabled = true;
    api("POST", "users/" + u.id + "/update", body).then(function () {
      flash("admin.saved");
      return refresh();
    }, function (err) { fail(err); render(); });
  });

  rows.addEventListener("click", function (e) {
    var ok = e.target.closest('[data-action="approve"]');
    if (ok) {
      var pu = findUser(ok);
      if (!pu) return;
      ok.disabled = true;
      api("POST", "users/" + pu.id + "/update", { status: "active" }).then(function () {
        flash("admin.approved");
        return refresh();
      }, function (err) { fail(err); ok.disabled = false; });
      return;
    }
    var b = e.target.closest('[data-action="delete"]');
    if (!b) return;
    var u = findUser(b);
    if (!u || !window.confirm(fill(t("admin.confirm.delete"), u))) return;
    b.disabled = true;
    api("POST", "users/" + u.id + "/delete", {}).then(function () {
      flash("admin.deleted");
      return refresh();
    }, function (err) { fail(err); b.disabled = false; });
  });

  var searchTimer;
  filters.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { state.page = 1; loadUsers(); }, 250);
  });
  filters.addEventListener("submit", function (e) { e.preventDefault(); });

  document.querySelectorAll(".stat[data-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      filters.reset();
      var f = b.getAttribute("data-filter");
      if (f) { var kv = f.split("="); filters.elements[kv[0]].value = kv[1]; }
      state.page = 1;
      loadUsers();
    });
  });

  document.getElementById("prevPage").addEventListener("click", function () { state.page--; loadUsers(); });
  document.getElementById("nextPage").addEventListener("click", function () { state.page++; loadUsers(); });

  document.addEventListener("airkick:lang", function () { if (state.me) render(); });

  document.addEventListener("airkick:auth", function (e) {
    var me = e.detail;
    if (!me) return;
    if (!me.isAdmin) { document.getElementById("adminForbidden").hidden = false; document.getElementById("exportCsv").hidden = true; return; }
    state.me = me;
    document.getElementById("adminApp").hidden = false;
    A.applyLang();
    refresh();
  });
})();
