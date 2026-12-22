/* 1261: Dawn of a Fractured World — Auto-Language Engine & Interactive UI */

(function () {
  "use strict";

  var DATA = window.PORTAL_DATA;
  if (!DATA) return;

  var STORAGE_KEY = "eu5_1261_lang_pref";
  var SUPPORTED = DATA.languages.map(function (l) { return l.code; });
  var LANG_META = {};
  DATA.languages.forEach(function (l) { LANG_META[l.code] = l; });

  var DEFAULT_FLAGS = {
    "zh-CN": "cn",
    "zh-HK": "hk",
    "zh-TW": "tw",
    "en-US": "us",
    "en-GB": "gb",
    "en": "us",
    "ja": "jp",
    "ko": "kr",
    "de": "de",
    "fr": "fr",
    "es": "es",
    "pt": "pt",
    "ru": "ru",
    "pl": "pl",
    "tr": "tr"
  };

  function getDefaultLang() {
    if (DATA.i18n && DATA.i18n["en-US"]) return "en-US";
    var keys = DATA.i18n ? Object.keys(DATA.i18n) : [];
    return keys.length ? keys[0] : "en-US";
  }

  function getFlagCode(langMeta) {
    if (langMeta && langMeta.flag) return langMeta.flag;
    if (langMeta && langMeta.code && DEFAULT_FLAGS[langMeta.code]) {
      return DEFAULT_FLAGS[langMeta.code];
    }
    return "us";
  }

  function resolveAvailable(code) {
    if (code && DATA.i18n && DATA.i18n[code]) return code;
    return null;
  }

  var state = {
    lang: getDefaultLang(),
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

  /* Language matching: ?lang= -> localStorage -> navigator.languages -> en-US */
  function matchLocaleTag(rawTag) {
    if (!rawTag) return null;
    var tag = String(rawTag).trim().toLowerCase().replace(/_/g, "-");
    if (!tag) return null;

    /* 1. Exact match against SUPPORTED (case-insensitive) */
    for (var i = 0; i < SUPPORTED.length; i++) {
      if (SUPPORTED[i].toLowerCase() === tag) {
        return resolveAvailable(SUPPORTED[i]);
      }
    }

    /* 2. Legacy ?lang=en compatibility -> en-US */
    if (tag === "en") {
      return resolveAvailable("en-US") || resolveAvailable("en");
    }

    /* 3. Chinese script/region precision */
    if (tag === "zh-tw" || tag.indexOf("hant-tw") !== -1) {
      return resolveAvailable("zh-TW") || resolveAvailable("zh-HK") || resolveAvailable("zh-CN");
    }
    if (tag === "zh-hk" || tag === "zh-mo" || tag.indexOf("zh-hant") === 0) {
      return resolveAvailable("zh-HK") || resolveAvailable("zh-TW") || resolveAvailable("zh-CN");
    }
    if (tag === "zh" || tag === "zh-cn" || tag === "zh-sg" || tag.indexOf("zh-hans") === 0 || tag.indexOf("zh-") === 0) {
      return resolveAvailable("zh-CN");
    }

    /* 4. English regional precision */
    if (
      tag === "en-gb" ||
      tag === "en-uk" ||
      tag === "en-au" ||
      tag === "en-nz" ||
      tag === "en-ie" ||
      tag === "en-za"
    ) {
      return resolveAvailable("en-GB") || resolveAvailable("en-US") || resolveAvailable("en");
    }
    if (tag === "en-us" || tag === "en-ca" || tag.indexOf("en-") === 0) {
      return resolveAvailable("en-US") || resolveAvailable("en");
    }

    /* 5. Other languages by primary subtag */
    var primary = tag.split("-")[0];
    var map = {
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
    return map[primary] ? resolveAvailable(map[primary]) : null;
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

    return getDefaultLang();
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

  /* Custom Flag Language Dropdown */
  function isLangMenuOpen() {
    var menu = el("lang-menu");
    return menu && !menu.hidden;
  }

  function closeLangMenu() {
    var menu = el("lang-menu");
    var trigger = el("lang-trigger");
    if (menu) menu.hidden = true;
    if (trigger) trigger.setAttribute("aria-expanded", "false");
  }

  function openLangMenu() {
    var menu = el("lang-menu");
    var trigger = el("lang-trigger");
    if (menu) menu.hidden = false;
    if (trigger) trigger.setAttribute("aria-expanded", "true");
  }

  function renderLangDropdown(activeCode) {
    var activeMeta = LANG_META[activeCode] || DATA.languages[0];
    var flagCode = getFlagCode(activeMeta);

    var triggerFlag = el("lang-trigger-flag");
    var triggerLabel = el("lang-trigger-label");
    if (triggerFlag) triggerFlag.src = "assets/flags/" + flagCode + ".svg";
    if (triggerLabel) triggerLabel.textContent = activeMeta ? activeMeta.label : activeCode;

    var menu = el("lang-menu");
    if (!menu) return;
    menu.innerHTML = DATA.languages.map(function (l) {
      var isCurrent = l.code === activeCode;
      var f = getFlagCode(l);
      return (
        '<li role="none">' +
          '<button type="button" class="lang-option' + (isCurrent ? " active" : "") + '" role="option" aria-selected="' + (isCurrent ? "true" : "false") + '" data-lang-code="' + escapeHtml(l.code) + '">' +
            '<img class="flag-icon" src="assets/flags/' + escapeHtml(f) + '.svg" alt="" width="20" height="14" />' +
            '<span class="lang-option-label">' + escapeHtml(l.label) + '</span>' +
            (isCurrent ? '<span class="lang-check" aria-hidden="true">&#10003;</span>' : "") +
          '</button>' +
        '</li>'
      );
    }).join("");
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
    var meta = LANG_META[langCode] || DATA.languages[0];

    document.documentElement.lang = (meta && meta.html_lang) ? meta.html_lang : langCode;
    document.title = d.title + " — Europa Universalis V";
    el("brand-title").textContent = d.title;

    renderLangDropdown(langCode);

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

    var heroQqBtn = el("hero-btn-qq");
    var heroDiscordBtn = el("hero-btn-discord");
    if (d.community && d.community.show_qq && d.community.qq_label) {
      if (heroQqBtn) {
        heroQqBtn.textContent = d.community.qq_label;
        heroQqBtn.hidden = false;
      }
      if (heroDiscordBtn) {
        heroDiscordBtn.hidden = true;
      }
    } else if (d.community && d.community.show_discord && d.community.discord_label) {
      if (heroQqBtn) {
        heroQqBtn.hidden = true;
      }
      if (heroDiscordBtn) {
        heroDiscordBtn.href = (DATA.meta && DATA.meta.discordUrl) || "https://discord.gg/bcSsCUYWF";
        heroDiscordBtn.textContent = d.community.discord_label;
        heroDiscordBtn.hidden = false;
      }
    } else {
      if (heroQqBtn) heroQqBtn.hidden = true;
      if (heroDiscordBtn) heroDiscordBtn.hidden = true;
    }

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

    /* Systems (clean cards without decorative icon boxes) */
    el("systems-title").textContent = d.sections.systems_title;
    el("systems-desc").textContent = d.sections.systems_desc;
    el("systems-grid").innerHTML = d.systems.map(function (s) {
      return (
        '<article class="system-card">' +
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

    var commLinks = [];
    if (d.community.show_discord && d.community.discord_label) {
      var discordUrl = (DATA.meta && DATA.meta.discordUrl) || "https://discord.gg/bcSsCUYWF";
      commLinks.push('<a class="btn btn-outline" href="' + discordUrl + '" target="_blank" rel="noopener">' + escapeHtml(d.community.discord_label) + "</a>");
    }
    commLinks.push('<a class="btn btn-outline" href="' + DATA.meta.workshopUrl + '" target="_blank" rel="noopener">' + escapeHtml(d.community.workshop_label) + "</a>");
    commLinks.push('<a class="btn btn-outline" href="' + DATA.meta.repoUrl + '/releases" target="_blank" rel="noopener">' + escapeHtml(d.community.releases_label) + "</a>");
    if (d.community.show_hk_patch && d.community.hk_patch_label) {
      commLinks.push('<a class="btn btn-outline" href="' + DATA.meta.zhHkPatchUrl + '" target="_blank" rel="noopener">' + escapeHtml(d.community.hk_patch_label) + "</a>");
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
      var flag = getFlagCode(l);
      return (
        '<a href="?lang=' + escapeHtml(l.code) + '"' + cls + ' data-switch-lang="' + escapeHtml(l.code) + '">' +
          '<img class="flag-icon-sm" src="assets/flags/' + escapeHtml(flag) + '.svg" alt="" width="16" height="11" />' +
          '<span>' + escapeHtml(l.label) + '</span>' +
        '</a>'
      );
    }).join("");

    /* If lightbox is open while switching language, refresh its text */
    if (state.lightboxIndex >= 0) {
      openLightbox(state.lightboxIndex);
    }
  }

  function setLanguage(code, persist) {
    if (!DATA.i18n[code]) code = getDefaultLang();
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
    /* Custom language dropdown events */
    var dropdown = el("lang-dropdown");
    var trigger = el("lang-trigger");
    var menu = el("lang-menu");

    if (trigger && menu) {
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();
        if (isLangMenuOpen()) closeLangMenu();
        else openLangMenu();
      });

      menu.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-lang-code]");
        if (!btn) return;
        var code = btn.getAttribute("data-lang-code");
        closeLangMenu();
        setLanguage(code, true);
      });

      document.addEventListener("click", function (e) {
        if (isLangMenuOpen() && dropdown && !dropdown.contains(e.target)) {
          closeLangMenu();
        }
      });
    }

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
      if (e.key === "Escape") {
        if (isLangMenuOpen()) {
          closeLangMenu();
          if (trigger) trigger.focus();
          return;
        }
        if (state.lightboxIndex >= 0) {
          closeLightbox();
          return;
        }
      }
      if (state.lightboxIndex < 0) return;
      if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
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

    var heroQqBtn = el("hero-btn-qq");
    if (heroQqBtn) {
      heroQqBtn.addEventListener("click", function () {
        copyText("789302647", "已复制 QQ 群号：789302647");
      });
    }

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
