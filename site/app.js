/* 1261: Dawn of a Fractured World — Auto-Language Engine & Interactive UI */

(function () {
  "use strict";

  var DATA = window.PORTAL_DATA;
  if (!DATA) return;

  var STORAGE_KEY = "eu5_1261_lang_pref";
  var SUPPORTED = DATA.languages.map(function (l) { return l.code; });
  var LANG_META = {};
  DATA.languages.forEach(function (l) { LANG_META[l.code] = l; });

  var SYSTEM_ICONS = [
    /* Constantinople / Dome */
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20h16M6 20v-7a6 6 0 0 1 12 0v7"/><path d="M12 3v4M10 5h4M9 20v-4a3 3 0 0 1 6 0v4"/></svg>',
    /* Mercenaries / Crossed Swords */
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6M8 16l-4 4"/></svg>',
    /* Cilicia & John IV / Crown */
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m3 18 2-10 5 4 2-7 2 7 5-4 2 10H3z"/><path d="M5 21h14"/></svg>',
    /* Nine Cauldrons / Vessel */
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 9h14l-1.5 7.5a3 3 0 0 1-3 2.5h-5a3 3 0 0 1-3-2.5L5 9z"/><path d="M7 9V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3M8 19l-1 3M16 19l1 3M12 19v3"/></svg>',
    /* Global Mechanics / Compass */
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>',
    /* Campaign Guide / Scroll */
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h2z"/><path d="M9 8h8M9 12h8M9 16h5"/></svg>'
  ];

  var state = {
    lang: "en",
    theater: "all",
    lightboxIndex: -1
  };

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInlineCode(str) {
    return escapeHtml(str)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  /* Language matching: ?lang= -> localStorage -> navigator.languages -> en */
  function matchLocaleTag(rawTag) {
    if (!rawTag) return null;
    var tag = String(rawTag).trim().toLowerCase().replace(/_/g, "-");
    if (!tag) return null;

    /* Exact match against supported codes */
    for (var i = 0; i < SUPPORTED.length; i++) {
      if (SUPPORTED[i].toLowerCase() === tag) return SUPPORTED[i];
    }

    /* Chinese script/region precision */
    if (tag === "zh-hk" || tag === "zh-tw" || tag === "zh-mo" || tag.indexOf("zh-hant") === 0) {
      return "zh-HK";
    }
    if (tag === "zh" || tag === "zh-cn" || tag === "zh-sg" || tag.indexOf("zh-hans") === 0 || tag.indexOf("zh-") === 0) {
      return "zh-CN";
    }

    var primary = tag.split("-")[0];
    var map = {
      en: "en",
      ja: "ja",
      ko: "ko",
      de: "de",
      fr: "fr",
      es: "es",
      pt: "pt",
      ru: "ru",
      pl: "pl",
      tr: "tr"
    };
    return map[primary] || null;
  }

  function detectInitialLang() {
    /* 1. URL ?lang= */
    try {
      var params = new URLSearchParams(window.location.search);
      var fromUrl = matchLocaleTag(params.get("lang"));
      if (fromUrl) return fromUrl;
    } catch (e) {}

    /* 2. localStorage manual preference */
    try {
      var saved = matchLocaleTag(window.localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch (e) {}

    /* 3. Browser navigator.languages / navigator.language */
    var navList = [];
    if (Array.isArray(navigator.languages) && navigator.languages.length) {
      navList = navigator.languages;
    } else if (navigator.language) {
      navList = [navigator.language];
    }
    for (var i = 0; i < navList.length; i++) {
      var matched = matchLocaleTag(navList[i]);
      if (matched) return matched;
    }

    return "en";
  }

  var toastTimer = null;
  function showToast(msg) {
    var t = el("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove("show");
    }, 2000);
  }

  function copyText(text, okLabel) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okLabel);
      }).catch(function () {
        fallbackCopy(text, okLabel);
      });
    } else {
      fallbackCopy(text, okLabel);
    }
  }

  function fallbackCopy(text, okLabel) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    showToast(okLabel);
  }

  function renderSituations() {
    var d = DATA.i18n[state.lang];
    var tabsEl = el("theater-tabs");
    var gridEl = el("situations-grid");
    var theaters = ["all", "med", "europe", "steppe", "asia"];

    tabsEl.innerHTML = theaters.map(function (key) {
      var active = state.theater === key ? " active" : "";
      return '<button type="button" class="tab-btn' + active + '" data-theater="' + key + '" role="tab" aria-selected="' + (state.theater === key) + '">' + escapeHtml(d.theaters[key]) + "</button>";
    }).join("");

    var cards = [];
    d.situations.forEach(function (sit, idx) {
      var region = DATA.situationRegions[sit.id];
      if (state.theater !== "all" && region !== state.theater) return;
      var numStr = (idx + 1 < 10 ? "0" : "") + (idx + 1);
      var tagLabel = d.theaters[region].replace(/\s*\(\d+\)\s*$/, "");
      cards.push(
        '<article class="situation-card">' +
          '<div class="sit-meta">' +
            '<span class="sit-num">' + numStr + '</span>' +
            '<span class="sit-tag">' + escapeHtml(tagLabel) + '</span>' +
          '</div>' +
          '<h3>' + escapeHtml(sit.title) + '</h3>' +
          '<p>' + escapeHtml(sit.desc) + '</p>' +
        '</article>'
      );
    });
    gridEl.innerHTML = cards.join("");
  }

  function openLightbox(index) {
    var d = DATA.i18n[state.lang];
    var total = DATA.screenshots.length;
    state.lightboxIndex = (index + total) % total;
    var shotMeta = DATA.screenshots[state.lightboxIndex];
    var shotText = d.screenshots[state.lightboxIndex];
    el("lightbox-img").src = shotMeta.file;
    el("lightbox-img").alt = shotText.title;
    el("lightbox-title").textContent = shotText.title;
    el("lightbox-caption").textContent = shotText.caption;
    el("lightbox-counter").textContent = (state.lightboxIndex + 1) + " / " + total;
    el("lightbox").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    el("lightbox").hidden = true;
    state.lightboxIndex = -1;
    document.body.style.overflow = "";
  }

  function renderAll(langCode) {
    state.lang = langCode;
    var d = DATA.i18n[langCode];
    var meta = LANG_META[langCode];

    document.documentElement.lang = meta.html_lang;
    document.title = d.title + " — Europa Universalis V";
    el("lang-select").value = langCode;
    el("brand-title").textContent = d.title;

    /* Nav */
    var navLinks = document.querySelectorAll("[data-nav]");
    for (var i = 0; i < navLinks.length; i++) {
      var k = navLinks[i].getAttribute("data-nav");
      if (d.nav[k]) navLinks[i].textContent = d.nav[k];
    }

    /* Hero */
    el("hero-eyebrow").textContent = d.hero.eyebrow;
    el("hero-version-badge").textContent = d.meta_badge;
    el("hero-title").textContent = d.title;
    el("hero-subtitle").textContent = d.subtitle;
    el("hero-quote").textContent = d.hero.quote;
    el("hero-lead").textContent = d.hero.lead;
    el("hero-btn-download-text").textContent = d.hero.btn_download;
    el("hero-btn-workshop-text").textContent = d.hero.btn_workshop;
    el("hero-btn-github-text").textContent = d.hero.btn_github;

    /* Stats */
    el("stats-strip").innerHTML = d.stats.map(function (s) {
      return (
        '<div class="stat-card">' +
          '<div class="stat-num">' + escapeHtml(s.num) + '</div>' +
          '<div class="stat-label">' + escapeHtml(s.label) + '</div>' +
          '<div class="stat-sub">' + escapeHtml(s.sub) + '</div>' +
        '</div>'
      );
    }).join("");

    /* World of 1261 */
    el("world-title").textContent = d.sections.world_title;
    el("world-desc").textContent = d.sections.world_desc;
    el("world-grid").innerHTML = d.world_cards.map(function (c) {
      return (
        '<article class="info-card">' +
          '<h3>' + escapeHtml(c.title) + '</h3>' +
          '<p>' + escapeHtml(c.body) + '</p>' +
        '</article>'
      );
    }).join("");

    /* Situations */
    el("situations-title").textContent = d.sections.situations_title;
    el("situations-desc").textContent = d.sections.situations_desc;
    renderSituations();

    /* Systems */
    el("systems-title").textContent = d.sections.systems_title;
    el("systems-desc").textContent = d.sections.systems_desc;
    el("systems-grid").innerHTML = d.systems.map(function (s, idx) {
      return (
        '<article class="system-card">' +
          '<div class="system-icon" aria-hidden="true">' + SYSTEM_ICONS[idx % SYSTEM_ICONS.length] + '</div>' +
          '<h3>' + escapeHtml(s.title) + '</h3>' +
          '<p>' + escapeHtml(s.body) + '</p>' +
        '</article>'
      );
    }).join("");

    /* Recommended Nations */
    el("nations-title").textContent = d.sections.nations_title;
    el("nations-desc").textContent = d.sections.nations_desc;
    el("nations-grid").innerHTML = d.nations.map(function (n) {
      return (
        '<article class="nation-card">' +
          '<div class="nation-top">' +
            '<h3>' + escapeHtml(n.name) + '</h3>' +
            '<span class="nation-region">' + escapeHtml(n.region) + '</span>' +
          '</div>' +
          '<div class="nation-ruler">' + escapeHtml(n.ruler) + '</div>' +
          '<p>' + escapeHtml(n.desc) + '</p>' +
        '</article>'
      );
    }).join("");

    /* Gallery */
    el("gallery-title").textContent = d.sections.gallery_title;
    el("gallery-desc").textContent = d.sections.gallery_desc;
    el("gallery-grid").innerHTML = DATA.screenshots.map(function (shot, idx) {
      var info = d.screenshots[idx];
      return (
        '<figure class="shot-card" data-shot="' + idx + '" tabindex="0" role="button">' +
          '<div class="shot-media">' +
            '<img src="' + shot.file + '" alt="' + escapeHtml(info.title) + '" loading="lazy" />' +
            '<span class="shot-zoom" aria-hidden="true">&#x2922;</span>' +
          '</div>' +
          '<figcaption>' +
            '<strong>' + escapeHtml(info.title) + '</strong>' +
            '<span>' + escapeHtml(info.caption) + '</span>' +
          '</figcaption>' +
        '</figure>'
      );
    }).join("");

    /* Downloads */
    el("downloads-title").textContent = d.sections.downloads_title;
    el("downloads-desc").textContent = d.sections.downloads_desc;
    el("downloads-warn").textContent = d.sections.downloads_warn;
    el("th-version").textContent = d.table.version;
    el("th-highlights").textContent = d.table.highlights;
    el("th-size").textContent = d.table.size;
    el("th-sha").textContent = d.table.sha256;
    el("th-download").textContent = d.table.download;
    el("checksums-link").textContent = d.table.checksums_link;

    el("releases-tbody").innerHTML = DATA.releases.map(function (r) {
      var trClass = r.recommended ? ' class="is-recommended"' : "";
      var badge = "";
      if (r.recommended) {
        badge = '<span class="tag-badge tag-rec">' + escapeHtml(d.table.recommended) + "</span>";
      } else if (r.warning) {
        badge = '<span class="tag-badge tag-warn">' + escapeHtml(d.table.caution) + "</span>";
      }
      var note = d.release_notes[r.version] || "";
      return (
        "<tr" + trClass + ">" +
          '<td class="ver-cell"><a class="ver-link" href="' + r.tag_url + '" target="_blank" rel="noopener">' + escapeHtml(r.version) + "</a>" + badge + "</td>" +
          "<td>" + escapeHtml(note) + "</td>" +
          '<td style="white-space:nowrap">' + escapeHtml(r.size) + "</td>" +
          '<td class="sha-cell"><code class="sha-code" title="' + r.sha256 + '">' + r.sha256.slice(0, 12) + '…</code><button type="button" class="btn-mini" data-copy-sha="' + r.sha256 + '">' + escapeHtml(d.table.copy) + "</button></td>" +
          '<td><a class="btn-zip" href="' + r.zip_url + '">ZIP</a></td>' +
        "</tr>"
      );
    }).join("");

    /* Installation */
    el("install-title").textContent = d.sections.install_title;
    el("install-steps").innerHTML = d.install.steps.map(function (step) {
      return "<li>" + formatInlineCode(step) + "</li>";
    }).join("");
    el("path-label").textContent = d.install.path_label;
    el("btn-copy-path").textContent = d.table.copy;
    el("compat-title").textContent = d.install.compat_title;
    el("compat-list").innerHTML = d.install.compat_items.map(function (item) {
      return "<li>" + formatInlineCode(item) + "</li>";
    }).join("");

    /* Companions & Community */
    el("ecosystem-title").textContent = d.sections.ecosystem_title;
    el("ecosystem-desc").textContent = d.sections.ecosystem_desc;
    el("companions-grid").innerHTML = d.companions.map(function (c) {
      var url = DATA.companionUrls[c.id];
      return (
        '<a class="companion-card" href="' + url + '" target="_blank" rel="noopener">' +
          '<h3>' + escapeHtml(c.name) + " &#8599;</h3>" +
          "<p>" + escapeHtml(c.desc) + "</p>" +
        "</a>"
      );
    }).join("");

    var commLinks = [
      '<a class="btn btn-secondary" href="' + DATA.meta.workshopUrl + '" target="_blank" rel="noopener">' + escapeHtml(d.community.workshop_label) + "</a>",
      '<a class="btn btn-ghost" href="' + DATA.meta.repoUrl + '/releases" target="_blank" rel="noopener">' + escapeHtml(d.community.releases_label) + "</a>"
    ];
    if (d.community.show_hk_patch && d.community.hk_patch_label) {
      commLinks.push('<a class="btn btn-ghost" href="' + DATA.meta.zhHkPatchUrl + '" target="_blank" rel="noopener">' + escapeHtml(d.community.hk_patch_label) + "</a>");
    }
    if (d.community.show_qq && d.community.qq_label) {
      commLinks.push('<span class="qq-badge">' + escapeHtml(d.community.qq_label) + "</span>");
    }
    el("community-card").innerHTML =
      "<h3>" + escapeHtml(d.community.title) + "</h3>" +
      '<div class="community-links">' + commLinks.join("") + "</div>";

    /* Footer */
    el("footer-note").textContent = d.footer;
    el("footer-langs").innerHTML = DATA.languages.map(function (l) {
      var cls = l.code === langCode ? ' class="active"' : "";
      return '<a href="lang/' + l.file + '"' + cls + ' data-switch-lang="' + l.code + '">' + escapeHtml(l.label) + "</a>";
    }).join("");

    /* If lightbox is open while switching language, refresh its text */
    if (state.lightboxIndex >= 0) {
      openLightbox(state.lightboxIndex);
    }
  }

  function setLanguage(code, persist) {
    if (!DATA.i18n[code]) code = "en";
    if (persist) {
      try { window.localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("lang", code);
        window.history.replaceState(null, "", url.toString());
      } catch (e) {}
    }
    renderAll(code);
  }

  function init() {
    /* Populate language dropdown */
    var sel = el("lang-select");
    sel.innerHTML = DATA.languages.map(function (l) {
      return '<option value="' + l.code + '">' + escapeHtml(l.label) + "</option>";
    }).join("");

    sel.addEventListener("change", function () {
      setLanguage(sel.value, true);
    });

    /* Mobile nav */
    var toggle = el("menu-toggle");
    var nav = el("main-nav");
    toggle.addEventListener("click", function () {
      var isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    /* Theater filter */
    el("theater-tabs").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-theater]");
      if (!btn) return;
      state.theater = btn.getAttribute("data-theater");
      renderSituations();
    });

    /* Gallery & Lightbox */
    el("gallery-grid").addEventListener("click", function (e) {
      var card = e.target.closest("[data-shot]");
      if (!card) return;
      openLightbox(parseInt(card.getAttribute("data-shot"), 10));
    });
    el("gallery-grid").addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        var card = e.target.closest("[data-shot]");
        if (!card) return;
        e.preventDefault();
        openLightbox(parseInt(card.getAttribute("data-shot"), 10));
      }
    });
    el("lightbox-close").addEventListener("click", closeLightbox);
    el("lightbox-backdrop").addEventListener("click", closeLightbox);
    el("lightbox-prev").addEventListener("click", function () {
      if (state.lightboxIndex >= 0) openLightbox(state.lightboxIndex - 1);
    });
    el("lightbox-next").addEventListener("click", function () {
      if (state.lightboxIndex >= 0) openLightbox(state.lightboxIndex + 1);
    });
    document.addEventListener("keydown", function (e) {
      if (state.lightboxIndex < 0) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
      else if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
    });

    /* Copy SHA-256 & Copy Path */
    el("releases-tbody").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-copy-sha]");
      if (!btn) return;
      var sha = btn.getAttribute("data-copy-sha");
      var d = DATA.i18n[state.lang];
      copyText(sha, d.table.copied + ": " + sha.slice(0, 12) + "…");
    });

    el("btn-copy-path").addEventListener("click", function () {
      var d = DATA.i18n[state.lang];
      copyText("Documents/Paradox Interactive/Europa Universalis V/mod/", d.table.copied);
    });

    /* Footer quick language switch */
    el("footer-langs").addEventListener("click", function (e) {
      var link = e.target.closest("[data-switch-lang]");
      if (!link) return;
      e.preventDefault();
      setLanguage(link.getAttribute("data-switch-lang"), true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    /* Initial auto-detected render */
    setLanguage(detectInitialLang(), false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
