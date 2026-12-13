/* AIRKICK ON — YouTube video grid used on CONTENTS (public) and AIRKICK ON (members) */
(function () {
  "use strict";

  function t(k) { return window.AIRKICK ? window.AIRKICK.t(k) : k; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* Lightweight embed: show the thumbnail, load the YouTube player only on click */
  function playable(v) {
    var btn = el("button", "video__thumb");
    btn.type = "button";
    btn.setAttribute("aria-label", v.title);
    var img = el("img");
    img.src = "https://i.ytimg.com/vi/" + v.youtubeId + "/hqdefault.jpg";
    img.alt = "";
    img.loading = "lazy";
    btn.appendChild(img);
    btn.appendChild(el("span", "video__play"));
    btn.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + v.youtubeId + "?autoplay=1&rel=0&modestbranding=1";
      f.title = v.title;
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.className = "video__frame";
      btn.replaceWith(f);
    });
    return btn;
  }

  function locked(v) {
    var box = el("div", "video__thumb video__thumb--locked");
    box.appendChild(el("span", "video__lock"));
    box.appendChild(el("span", "video__lock-text", t("videos.locked." + v.access)));
    return box;
  }

  window.AIRKICK_VIDEOS = {
    render: function (container, videos, emptyKey) {
      container.textContent = "";
      if (!videos.length) {
        container.appendChild(el("p", "videos__empty", t(emptyKey || "videos.empty")));
        return;
      }
      videos.forEach(function (v) {
        var card = el("article", "video" + (v.locked ? " is-locked" : ""));
        card.appendChild(v.locked ? locked(v) : playable(v));
        var body = el("div", "video__body");
        if (v.access !== "public") body.appendChild(el("span", "grade-badge grade-badge--" + v.access, t("grade." + v.access)));
        body.appendChild(el("h3", "video__title", v.title));
        if (v.description) body.appendChild(el("p", "video__desc", v.description));
        card.appendChild(body);
        container.appendChild(card);
      });
    },
    load: function (scope) {
      return fetch("/api/videos?scope=" + scope, { credentials: "same-origin" }).then(function (r) {
        if (!r.ok) throw new Error("load_failed");
        return r.json();
      }).then(function (d) { return d.videos; });
    }
  };
})();
