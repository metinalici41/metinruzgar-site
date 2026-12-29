/*
 * Metin Rüzgar — Birleşik Trafik, Isı Haritası ve Reklam Pikseli Altyapısı
 *
 * Kurulum (30 saniye):
 * Aşağıdaki boş tırnaklara kendi panelinizden aldığınız ID değerlerini yapıştırmanız yeterlidir.
 * Boş bırakılan servisler için dış ağ isteği yapılmaz (sıfır hata, sıfır yavaşlama).
 */
(function (global) {
  "use strict";

  var DEFAULT_CONFIG = {
    googleTagId: "GTM-M7W952G2", // Google Etiketi    Örn: "GTM-XXXXXXXX"
    ga4MeasurementId: "G-Q6R6JS9K2B", // Google Analytics 4 Örn: "G-XXXXXXXXXX"
    clarityProjectId: "zvhzib1btn", // Microsoft Clarity  Örn: "abc123def4"
    metaPixelId: "",        // Meta / Instagram   Örn: "123456789012345"
    googleAdsId: "",        // Google Ads         Örn: "AW-123456789"
    googleAdsDemoLabel: ""  // Google Ads Dönüşüm Örn: "AbCdEfGhIjKlMnOpQr"
  };

  var override = global.MR_TRACKING_CONFIG && typeof global.MR_TRACKING_CONFIG === "object"
    ? global.MR_TRACKING_CONFIG
    : {};

  var CONFIG = {
    googleTagId: String(override.googleTagId !== undefined ? override.googleTagId : DEFAULT_CONFIG.googleTagId).trim(),
    ga4MeasurementId: String(override.ga4MeasurementId !== undefined ? override.ga4MeasurementId : DEFAULT_CONFIG.ga4MeasurementId).trim(),
    clarityProjectId: String(override.clarityProjectId !== undefined ? override.clarityProjectId : DEFAULT_CONFIG.clarityProjectId).trim(),
    metaPixelId: String(override.metaPixelId !== undefined ? override.metaPixelId : DEFAULT_CONFIG.metaPixelId).trim(),
    googleAdsId: String(override.googleAdsId !== undefined ? override.googleAdsId : DEFAULT_CONFIG.googleAdsId).trim(),
    googleAdsDemoLabel: String(override.googleAdsDemoLabel !== undefined ? override.googleAdsDemoLabel : DEFAULT_CONFIG.googleAdsDemoLabel).trim()
  };

  var ATTRIBUTION_KEY = "mr_attribution";
  var ROI_TRACKED = false;
  var VIDEO_TRACKED = false;

  function safeSessionGet(key) {
    try {
      return global.sessionStorage ? global.sessionStorage.getItem(key) : null;
    } catch (_e) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      if (global.sessionStorage) global.sessionStorage.setItem(key, val);
    } catch (_e) {}
  }

  function parseQueryParams(search) {
    var out = {};
    var raw = String(search || "").replace(/^\?/, "");
    if (!raw) return out;
    raw.split("&").forEach(function (pair) {
      if (!pair) return;
      var idx = pair.indexOf("=");
      var k = idx === -1 ? pair : pair.slice(0, idx);
      var v = idx === -1 ? "" : pair.slice(idx + 1);
      try {
        out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, " "));
      } catch (_e) {
        out[k] = v;
      }
    });
    return out;
  }

  function captureAttribution() {
    var existing = null;
    try {
      var raw = safeSessionGet(ATTRIBUTION_KEY);
      if (raw) existing = JSON.parse(raw);
    } catch (_e) {}

    var q = parseQueryParams(global.location && global.location.search);
    var trackedKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"];
    var hasFresh = trackedKeys.some(function (k) { return Boolean(q[k]); });

    if (existing && !hasFresh) {
      return existing;
    }

    var record = existing ? Object.assign({}, existing) : {
      landing_page: (global.location && global.location.pathname) || "/",
      referrer: (global.document && global.document.referrer) || "",
      first_seen_at: new Date().toISOString()
    };

    trackedKeys.forEach(function (k) {
      if (q[k]) record[k] = q[k];
    });

    if (hasFresh && global.location && global.location.pathname) {
      record.landing_page = global.location.pathname;
    }

    safeSessionSet(ATTRIBUTION_KEY, JSON.stringify(record));
    return record;
  }

  function detectSector() {
    var doc = global.document;
    if (doc && doc.body && doc.body.getAttribute) {
      var explicit = doc.body.getAttribute("data-sector");
      if (explicit) return explicit;
    }
    var path = ((global.location && global.location.pathname) || "/").toLowerCase();
    if (path.indexOf("restoran") !== -1) return "restoran";
    if (path.indexOf("guzellik") !== -1) return "guzellik";
    if (path.indexOf("kuafor") !== -1) return "kuafor";
    if (path.indexOf("erp") !== -1) return "erp";
    return "genel";
  }

  function injectScript(src, asyncFlag) {
    var doc = global.document;
    if (!doc || !doc.createElement) return false;
    var s = doc.createElement("script");
    s.async = asyncFlag !== false;
    s.src = src;
    var parent = doc.head || doc.getElementsByTagName("head")[0] || doc.body;
    if (parent && parent.appendChild) {
      parent.appendChild(s);
      return true;
    }
    return false;
  }

  var attribution = captureAttribution();
  var pageSector = detectSector();
  var hasGtag = false;
  var hasClarity = false;
  var hasFbq = false;

  function hasScriptMatching(needle) {
    var doc = global.document;
    if (!doc || !doc.querySelectorAll || !needle) return false;
    var scripts = doc.querySelectorAll("script[src]");
    for (var i = 0; i < scripts.length; i++) {
      var src = (scripts[i].getAttribute && scripts[i].getAttribute("src")) || scripts[i].src || "";
      if (src.indexOf(needle) !== -1) return true;
    }
    return false;
  }

  /* 1. Google Etiketi (GTM / GA4) & Google Ads */
  if (CONFIG.googleTagId || CONFIG.ga4MeasurementId || CONFIG.googleAdsId) {
    var primaryId = CONFIG.googleTagId || CONFIG.ga4MeasurementId || CONFIG.googleAdsId;
    global.dataLayer = global.dataLayer || [];
    global.gtag = global.gtag || function () {
      global.dataLayer.push(arguments);
    };
    global.gtag("js", new Date());
    if (!CONFIG.googleTagId && CONFIG.ga4MeasurementId) {
      global.gtag("config", CONFIG.ga4MeasurementId, {
        send_page_view: true,
        content_group: pageSector
      });
    }
    if (CONFIG.googleAdsId) {
      global.gtag("config", CONFIG.googleAdsId);
    }
    var alreadyLoaded = hasScriptMatching(primaryId) || hasScriptMatching("googletagmanager.com/");
    if (!alreadyLoaded) {
      var tagUrl = /^GTM-/i.test(primaryId)
        ? "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(primaryId)
        : "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(primaryId);
      injectScript(tagUrl, true);
    }
    hasGtag = true;
  }

  /* 2. Microsoft Clarity (Canlı Isı Haritası & Ekran Kaydı) */
  if (CONFIG.clarityProjectId) {
    global.clarity = global.clarity || function () {
      (global.clarity.q = global.clarity.q || []).push(arguments);
    };
    injectScript("https://www.clarity.ms/tag/" + encodeURIComponent(CONFIG.clarityProjectId), true);
    global.clarity("set", "sector", pageSector);
    if (attribution.utm_source) global.clarity("set", "utm_source", attribution.utm_source);
    if (attribution.utm_campaign) global.clarity("set", "utm_campaign", attribution.utm_campaign);
    hasClarity = true;
  }

  /* 3. Meta / Instagram Pixel */
  if (CONFIG.metaPixelId) {
    if (!global.fbq) {
      var n = global.fbq = function () {
        if (n.callMethod) {
          n.callMethod.apply(n, arguments);
        } else {
          n.queue.push(arguments);
        }
      };
      if (!global._fbq) global._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
    }
    injectScript("https://connect.facebook.net/en_US/fbevents.js", true);
    global.fbq("init", CONFIG.metaPixelId);
    global.fbq("track", "PageView");
    if (pageSector !== "genel") {
      global.fbq("track", "ViewContent", {
        content_category: pageSector,
        content_name: (global.document && global.document.title) || pageSector
      });
    }
    hasFbq = true;
  }

  function track(eventName, params) {
    var payload = Object.assign({
      sector: pageSector,
      utm_source: attribution.utm_source || "",
      utm_campaign: attribution.utm_campaign || ""
    }, params || {});

    if (hasGtag && typeof global.gtag === "function") {
      global.gtag("event", eventName, payload);
    }
    if (hasClarity && typeof global.clarity === "function") {
      global.clarity("event", eventName);
    }
    if (hasFbq && typeof global.fbq === "function") {
      global.fbq("trackCustom", eventName, payload);
    }
  }

  function trackLead(sector, demoType) {
    var finalSector = sector || pageSector || "genel";
    var payload = {
      sector: finalSector,
      demo_type: demoType || finalSector,
      utm_source: attribution.utm_source || "",
      utm_medium: attribution.utm_medium || "",
      utm_campaign: attribution.utm_campaign || ""
    };

    if (hasGtag && typeof global.gtag === "function") {
      global.gtag("event", "generate_lead", payload);
      if (CONFIG.googleAdsId && CONFIG.googleAdsDemoLabel) {
        global.gtag("event", "conversion", {
          send_to: CONFIG.googleAdsId + "/" + CONFIG.googleAdsDemoLabel
        });
      }
    }
    if (hasClarity && typeof global.clarity === "function") {
      global.clarity("event", "demo_lead");
      global.clarity("set", "lead_sector", finalSector);
    }
    if (hasFbq && typeof global.fbq === "function") {
      global.fbq("track", "Lead", {
        content_category: finalSector,
        content_name: demoType || finalSector
      });
    }
  }

  function bindAutoEvents() {
    var doc = global.document;
    if (!doc || !doc.getElementById) return;

    // 1. Tanıtım videosu oynatma
    var video = doc.getElementById("promo-video");
    if (video && video.addEventListener) {
      video.addEventListener("play", function () {
        if (VIDEO_TRACKED) return;
        VIDEO_TRACKED = true;
        track("video_play", { video_id: "tanitim_video" });
      });
    }

    // 2. Kayıp Ciro / ROI hesaplayıcı etkileşimi
    ["roi-missed", "roi-noshow", "roi-ticket"].forEach(function (id) {
      var el = doc.getElementById(id);
      if (el && el.addEventListener) {
        el.addEventListener("change", function () {
          if (ROI_TRACKED) return;
          ROI_TRACKED = true;
          track("roi_calculator_use", { field: id });
        });
      }
    });

    // 3. CTA tıklamaları
    var ctaIds = ["roi-cta-btn", "restoran-open-demo-btn"];
    ctaIds.forEach(function (id) {
      var el = doc.getElementById(id);
      if (el && el.addEventListener) {
        el.addEventListener("click", function () {
          track("cta_click", { cta_id: id });
        });
      }
    });

    if (doc.querySelectorAll) {
      var dataCtas = doc.querySelectorAll("[data-track-cta]");
      for (var i = 0; i < dataCtas.length; i++) {
        (function (node) {
          node.addEventListener("click", function () {
            track("cta_click", { cta_id: node.getAttribute("data-track-cta") || "cta" });
          });
        })(dataCtas[i]);
      }
    }

    // 4. Canlı sohbet açma
    ["chat-launcher", "section-open-chat", "hero-open-chat"].forEach(function (id) {
      var el = doc.getElementById(id);
      if (el && el.addEventListener) {
        el.addEventListener("click", function () {
          track("chat_open", { trigger_id: id });
        });
      }
    });
  }

  global.MRGetAttribution = function () {
    return Object.assign({}, attribution);
  };
  global.MRTrack = track;
  global.MRTrackLead = trackLead;

  if (global.document && global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", bindAutoEvents);
  } else {
    bindAutoEvents();
  }
})(window);
