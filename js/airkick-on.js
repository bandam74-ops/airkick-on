/* AIRKICK ON (page 3) — member hub: grade, own homepage, member videos */
(function () {
  "use strict";

  var A = window.AIRKICK;
  var t = A.t;
  var videos = [];
  var me = null;
  var site = null;
  var unread = 0;

  function $(id) { return document.getElementById(id); }

  function draw() {
    if (!me) return;
    document.querySelectorAll('[data-me="name"]').forEach(function (el) { el.textContent = me.name; });
    var g = me.grade === "ambassador" ? "ambassador" : "premium";
    var badge = $("myGrade");
    badge.className = "grade-badge grade-badge--" + g;
    badge.textContent = t("grade." + g);
    document.querySelectorAll(".tier").forEach(function (li) {
      li.classList.toggle("is-mine", li.getAttribute("data-tier") === g);
    });

    $("siteNone").hidden = !!site;
    $("siteHas").hidden = !site;
    if (site) {
      var href = "/d/" + site.slug;
      $("siteLink").href = href;
      $("siteLink").textContent = location.host + href;
      $("siteView").href = href;
      var st = $("siteState");
      st.textContent = t(site.published ? "on.site.public" : "on.site.private");
      st.className = "pill" + (site.published ? " pill--on" : "");
      var inq = $("siteInquiries");
      inq.hidden = !unread;
      inq.textContent = t("on.site.unread").replace("{n}", unread);
    }
    window.AIRKICK_VIDEOS.render($("memberVideos"), videos, "videos.member.empty");
  }

  document.addEventListener("airkick:lang", draw);

  document.addEventListener("airkick:auth", function (e) {
    me = e.detail;
    $("onGate").hidden = !!me;
    $("onMember").hidden = !me;
    if (!me) return;
    A.applyLang();

    var siteReq = fetch("/api/site", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : { site: null }; })
      .then(function (d) { site = d.site; unread = d.unread || 0; }, function () {});
    var videoReq = window.AIRKICK_VIDEOS.load("members")
      .then(function (v) { videos = v; }, function () { videos = []; });
    Promise.all([siteReq, videoReq]).then(draw);
    draw();
  });
})();
