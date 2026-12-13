/* =========================================================================
 * DOJANG CONFIG — 회원 도장별 설정
 * -------------------------------------------------------------------------
 * 서버(/d/<주소>)가 페이지에 넣어 준 <script id="site-data">(회원이 AIRKICK ON
 * 홈페이지 편집 화면에서 입력한 내용)를 템플릿이 쓰는 형태로 바꿉니다.
 * ABOUT(도장 소개)만 도장마다 달라지고, 협력·기술 교육은 본사 공통입니다.
 * ========================================================================= */
(() => {
  let site = null;
  try { site = JSON.parse(document.getElementById("site-data").textContent); } catch { site = null; }
  window.SITE = site;

  const d = (site && site.data) || {};
  const img = (k) => (k ? "/img/" + k : "");
  const o = d.owner || {};
  const c = d.contact || {};
  const s = d.sns || {};
  const name = d.name || "AIRKICK ON";

  window.DOJANG_CONFIG = {
    id: (site && site.slug) || "_",
    shortName: d.shortName || name,
    name,
    brand: {
      primary: /^#[0-9a-f]{6}$/i.test(d.brandColor || "") ? d.brandColor : "#1E6BFF",
      accent: "#00D4FF",
      logo: img(d.logo),
    },
    hero: { tagline: d.tagline || "", description: d.description || "", image: img(d.hero), video: d.video || "" },
    master: { name: o.name || "", title: o.title || "", photo: img(o.photo), bio: o.greeting || "", career: o.career || "" },
    instructors: (d.instructors || []).map((p) => ({ name: p.name || "", title: p.title || "", photo: img(p.photo), greeting: p.greeting || "" })),
    programs: d.programs || [],
    interior: (d.interior || []).map(img),
    gallery: (d.gallery || []).map(img),
    schedule: d.schedule || [],
    fees: d.fees || [],
    contact: {
      address: [c.address, c.addressDetail].filter(Boolean).join(" "),
      mapQuery: c.address || "",
      phone: c.phone || "",
      hours: c.hours || "",
    },
    links: {
      youtube: s.youtube || "", instagram: s.instagram || "", facebook: s.facebook || "",
      blog: s.blog || "", kakao: s.kakao || "", website: s.website || "",
    },
    inquiryEnabled: d.inquiryEnabled !== false,
    collab: window.AIRKICK_COLLAB,
  };
})();
