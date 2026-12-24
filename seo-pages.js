(function () {
  "use strict";

  var DEMO_API_URL = "https://n8n.metinruzgar.com/webhook/metinruzgar-demo-talep";
  var CHAT_SEND_URL = "https://n8n.metinruzgar.com/webhook/metinruzgar-chat-gonder";
  var CHAT_POLL_URL = "https://n8n.metinruzgar.com/webhook/metinruzgar-chat-mesajlar";
  var STORAGE_KEY = "mr_live_chat_v1";

  var pageSector = (document.body && document.body.getAttribute("data-sector")) || "genel";

  /* 1. Tanıtım Videosu (Kuaför, Restoran ve İzleme Sayfaları + Bölüm/Zaman Damgası Bağlantıları) */
  var promoVideo = document.getElementById("promo-video");
  var videoOverlay = document.getElementById("video-play-overlay");
  var chapterLinks = Array.prototype.slice.call(document.querySelectorAll("[data-video-seek]"));

  function showSpokeOverlay() {
    if (!promoVideo || !videoOverlay) return;
    promoVideo.removeAttribute("controls");
    promoVideo.controls = false;
    videoOverlay.hidden = false;
  }
  function hideSpokeOverlay() {
    if (!promoVideo || !videoOverlay) return;
    promoVideo.setAttribute("controls", "controls");
    promoVideo.controls = true;
    videoOverlay.hidden = true;
  }
  function setActiveChapterByTime(sec) {
    if (!chapterLinks.length) return;
    var activeLink = null;
    chapterLinks.forEach(function (link) {
      var start = Number(link.getAttribute("data-video-seek"));
      if (!isNaN(start) && sec >= start - 0.1) {
        activeLink = link;
      }
    });
    chapterLinks.forEach(function (link) {
      link.classList.toggle("is-active", link === activeLink);
    });
  }
  if (promoVideo && videoOverlay) {
    videoOverlay.addEventListener("click", function () {
      hideSpokeOverlay();
      promoVideo.play().catch(function () {
        showSpokeOverlay();
      });
    });
    promoVideo.addEventListener("play", hideSpokeOverlay);
    promoVideo.addEventListener("pause", function () {
      if (promoVideo.ended) showSpokeOverlay();
    });
    promoVideo.addEventListener("ended", showSpokeOverlay);
  }
  if (promoVideo && chapterLinks.length) {
    var applyInitialSeek = function () {
      var params = new URLSearchParams(window.location.search || "");
      var rawT = params.get("t");
      if (rawT === null || rawT === "") {
        setActiveChapterByTime(0);
        return;
      }
      var targetSec = parseFloat(rawT);
      if (isNaN(targetSec) || targetSec < 0) return;
      if (promoVideo.duration && !isNaN(promoVideo.duration)) {
        targetSec = Math.min(targetSec, Math.max(0, promoVideo.duration - 0.25));
      }
      try {
        promoVideo.currentTime = targetSec;
      } catch (_e) {}
      setActiveChapterByTime(targetSec);
    };
    if (promoVideo.readyState >= 1) {
      applyInitialSeek();
    } else {
      promoVideo.addEventListener("loadedmetadata", applyInitialSeek, { once: true });
    }
    promoVideo.addEventListener("timeupdate", function () {
      setActiveChapterByTime(promoVideo.currentTime || 0);
    });
    chapterLinks.forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        var sec = parseFloat(link.getAttribute("data-video-seek"));
        if (isNaN(sec) || sec < 0) return;
        hideSpokeOverlay();
        try {
          promoVideo.currentTime = sec;
        } catch (_e) {}
        setActiveChapterByTime(sec);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", "?t=" + Math.round(sec));
        }
        promoVideo.play().catch(function () {});
      });
    });
  }

  /* 2. Sektörel Kayıp Ciro / ROI Hesaplayıcı */
  var roiPresets = {
    restoran: {
      missedUnit: "talep",
      noshowUnit: "masa",
      lossSub: "Yoğun saatte açılmayan telefonlar, cevapsız DM'ler ve boş kalan masaların aylık toplam kaybı",
      itemWord: "masa"
    },
    "restoran-sesli": {
      missedUnit: "çağrı",
      noshowUnit: "masa",
      lossSub: "Cumartesi akşamı yoğun serviste açılmayan telefonlar, meşgule düşen aramalar ve boş kalan masaların aylık toplam kaybı",
      itemWord: "masa"
    },
    kuafor: {
      missedUnit: "talep",
      noshowUnit: "randevu",
      lossSub: "Yoğun saatte kaçan telefonlar, unutulan mesajlar ve gelmeyen randevuların aylık toplam kaybı",
      itemWord: "randevu"
    },
    whatsapp: {
      missedUnit: "mesaj",
      noshowUnit: "randevu",
      lossSub: "Mesai dışında yanıtlanamayan WhatsApp ve Instagram mesajları ile gelmeyen randevu ve masaların aylık toplam kaybı",
      itemWord: "kayıt"
    }
  };

  var roiMissedEl = document.getElementById("roi-missed");
  var roiNoshowEl = document.getElementById("roi-noshow");
  var roiTicketEl = document.getElementById("roi-ticket");
  var roiMissedValEl = document.getElementById("roi-missed-val");
  var roiNoshowValEl = document.getElementById("roi-noshow-val");
  var roiTicketValEl = document.getElementById("roi-ticket-val");
  var roiLossNumEl = document.getElementById("roi-loss-num");
  var roiLossSubEl = document.getElementById("roi-loss-sub");
  var roiGainNumEl = document.getElementById("roi-gain-num");
  var roiGainSubEl = document.getElementById("roi-gain-sub");

  function formatTL(val) {
    return Math.round(Number(val) || 0).toLocaleString("tr-TR") + " ₺";
  }

  function renderRoi() {
    if (!roiMissedEl || !roiNoshowEl || !roiTicketEl) return;
    var p = roiPresets[pageSector] || roiPresets.restoran;
    var weeklyMissed = Number(roiMissedEl.value) || 0;
    var weeklyNoShow = Number(roiNoshowEl.value) || 0;
    var ticket = Number(roiTicketEl.value) || 0;

    if (roiMissedValEl) roiMissedValEl.textContent = weeklyMissed + " " + p.missedUnit;
    if (roiNoshowValEl) roiNoshowValEl.textContent = weeklyNoShow + " " + p.noshowUnit;
    if (roiTicketValEl) roiTicketValEl.textContent = formatTL(ticket);

    var missedBookingsPerMonth = weeklyMissed * 4.3 * 0.60;
    var noShowPerMonth = weeklyNoShow * 4.3;
    var lostMissed = Math.round(missedBookingsPerMonth * ticket);
    var lostNoShow = Math.round(noShowPerMonth * ticket);
    var monthlyLoss = lostMissed + lostNoShow;
    var monthlyRecovered = Math.round(lostMissed * 0.80 + lostNoShow * 0.70);
    var recoveredCount = Math.max(1, Math.round(missedBookingsPerMonth * 0.80 + noShowPerMonth * 0.70));

    if (roiLossNumEl) roiLossNumEl.textContent = formatTL(monthlyLoss);
    if (roiLossSubEl) roiLossSubEl.textContent = p.lossSub;
    if (roiGainNumEl) roiGainNumEl.textContent = formatTL(monthlyRecovered);
    if (roiGainSubEl) {
      roiGainSubEl.textContent = "Yıllık ~" + formatTL(monthlyRecovered * 12) + " ek ciro · Ayda ~" + recoveredCount + " kurtarılan " + p.itemWord;
    }
  }

  if (roiMissedEl && roiNoshowEl && roiTicketEl) {
    [roiMissedEl, roiNoshowEl, roiTicketEl].forEach(function (input) {
      input.addEventListener("input", renderRoi);
    });
    renderRoi();
  }

  /* 2b. Örnek Telefon Görüşmesi Sekmeleri */
  var voiceTabs = document.querySelectorAll("[data-voice-tab]");
  var voicePanels = document.querySelectorAll("[data-voice-panel]");
  if (voiceTabs.length && voicePanels.length) {
    voiceTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var targetKey = tab.getAttribute("data-voice-tab");
        voiceTabs.forEach(function (btn) {
          var active = btn === tab;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        voicePanels.forEach(function (panel) {
          panel.hidden = panel.getAttribute("data-voice-panel") !== targetKey;
        });
      });
    });
  }

  /* 2c. Paket / Sektör Seçimi -> Demo Formu Ön Doldurma */
  var pkgButtons = document.querySelectorAll("[data-select-package]");
  pkgButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var pkgName = btn.getAttribute("data-select-package") || "";
      var customChannel = btn.getAttribute("data-select-channel") || "";
      var channelSel = document.getElementById("demo-channel");
      var noteEl = document.getElementById("demo-note");
      var preferredVal = customChannel || "Restoran / Kafe — Sesli Telefon Yapay Zekâ Karşılama & Rezervasyon";
      if (channelSel && preferredVal) {
        for (var i = 0; i < channelSel.options.length; i++) {
          if (channelSel.options[i].value === preferredVal) {
            channelSel.selectedIndex = i;
            break;
          }
        }
      }
      if (noteEl && pkgName) {
        var current = noteEl.value.trim();
        if (!current || current.indexOf("Seçilen Paket:") === 0) {
          noteEl.value = "Seçilen Paket: " + pkgName;
        }
      }
      var target = document.getElementById("demo-hesap");
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      var nameInput = document.getElementById("demo-fullname");
      if (nameInput) {
        setTimeout(function () { nameInput.focus(); }, 350);
      }
    });
  });

  /* 3. Demo Formuna Yumuşak Kaydırma */
  var scrollBtns = document.querySelectorAll("[data-scroll-demo]");
  scrollBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById("demo-hesap");
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      var nameInput = document.getElementById("demo-fullname");
      if (nameInput) {
        setTimeout(function () { nameInput.focus(); }, 350);
      }
    });
  });

  /* 4. E-Posta Kopyalama */
  var copyEmailBtn = document.getElementById("copy-email-btn");
  var copyFeedback = document.getElementById("copy-feedback");
  if (copyEmailBtn && copyFeedback) {
    copyEmailBtn.addEventListener("click", function () {
      var email = "iletisim@metinruzgar.com";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          copyFeedback.textContent = "E-posta adresi kopyalandı.";
        }).catch(function () {
          copyFeedback.textContent = email;
        });
      } else {
        copyFeedback.textContent = email;
      }
    });
  }

  /* 5. Canlı 30 Dk Demo Formu */
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var demoForm = document.getElementById("demo-form");
  var demoSubmitBtn = document.getElementById("demo-submit-btn");
  var demoStatus = document.getElementById("demo-status");

  if (demoForm && demoSubmitBtn && demoStatus) {
    var origBtnText = demoSubmitBtn.textContent;
    demoForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var fullName = document.getElementById("demo-fullname").value.trim();
      var salonName = document.getElementById("demo-salon").value.trim();
      var phone = document.getElementById("demo-phone").value.trim();
      var channelPreference = document.getElementById("demo-channel").value;
      var note = document.getElementById("demo-note").value.trim();

      demoSubmitBtn.disabled = true;
      demoSubmitBtn.textContent = "Talebiniz Gönderiliyor...";
      demoStatus.className = "demo-status";
      demoStatus.textContent = "";

      var attr = window.MRGetAttribution ? window.MRGetAttribution() : {};
      var payload = {
        requestId: "demo_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
        fullName: fullName,
        salonName: salonName,
        phone: phone,
        channelPreference: channelPreference,
        note: note,
        utm_source: attr.utm_source || "",
        utm_campaign: attr.utm_campaign || ""
      };

      fetch(DEMO_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || result.data.ok === false) {
            throw new Error(result.data.message || "Talebiniz gönderilemedi. Lütfen tekrar deneyin.");
          }
          var d = result.data;
          var isRestoranDemo = d.demoType === "restoran" || String(d.demoUrl || "").indexOf("restoran-demo") !== -1;

          if (window.MRTrackLead) {
            window.MRTrackLead(pageSector, d.demoType || pageSector);
          }

          if (d.demoUrl && d.panelUrl) {
            var primaryBtnLabel = isRestoranDemo ? "Restoran Misafir Ekranını Aç →" : "Randevu Ekranını Aç →";
            var panelBtnLabel = isRestoranDemo ? "Masa Yönetici Paneline Geç →" : "Yönetici Paneline Geç →";
            var waText = d.whatsappSent
              ? "WhatsApp hattınıza da gönderildi."
              : "Aşağıdaki butonlardan hemen açabilirsiniz.";
            demoStatus.className = "demo-status is-success";
            demoStatus.innerHTML =
              "<strong>30 dakikalık canlı demonuz hazır!</strong> " + escHtml(waText) +
              "<div class=\"demo-links\">" +
              "<a class=\"btn btn-primary\" href=\"" + escHtml(d.demoUrl) + "\" target=\"_blank\" rel=\"noopener\">" + escHtml(primaryBtnLabel) + "</a>" +
              "<a class=\"btn btn-glass\" href=\"" + escHtml(d.panelUrl) + "\" target=\"_blank\" rel=\"noopener\">" + escHtml(panelBtnLabel) + "</a>" +
              "</div>";
          } else {
            demoStatus.className = "demo-status is-success";
            demoStatus.textContent = "Talebiniz alındı! En kısa sürede WhatsApp numaranız üzerinden dönüş yapılacaktır.";
          }
          demoForm.reset();
        })
        .catch(function (err) {
          demoStatus.className = "demo-status is-error";
          demoStatus.textContent = (err && err.message) || "Bir bağlantı sorunu oluştu. Lütfen tekrar deneyin.";
        })
        .finally(function () {
          demoSubmitBtn.disabled = false;
          demoSubmitBtn.textContent = origBtnText;
        });
    });
  }

  /* 6. İki Yönlü Canlı Sohbet Penceresi (Ana Sayfa ile Ortak Oturum) */
  var chatLauncher = document.getElementById("chat-launcher");
  var chatWidget = document.getElementById("chat-widget");
  var chatCloseBtn = document.getElementById("chat-close-btn");
  var chatResetBtn = document.getElementById("chat-reset-btn");
  var chatMessagesEl = document.getElementById("chat-messages");
  var chatForm = document.getElementById("chat-form");
  var chatInput = document.getElementById("chat-input");
  var chatSendBtn = document.getElementById("chat-send-btn");
  var chatUnread = document.getElementById("chat-unread");
  var visitorNameInput = document.getElementById("visitor-name");
  var visitorPhoneInput = document.getElementById("visitor-phone");
  var sectionOpenChat = document.getElementById("section-open-chat");

  if (!chatLauncher || !chatWidget || !chatMessagesEl || !chatForm || !chatInput || !chatSendBtn) {
    return;
  }

  var renderedIds = new Set();
  var pollTimer = null;
  var pollInFlight = false;

  function makeSessionId() {
    return "mr_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  function loadChatState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.sessionId === "string" && parsed.sessionId.length >= 8) {
          return parsed;
        }
      }
    } catch (_e) {}
    return {
      sessionId: makeSessionId(),
      afterId: 0,
      hasSent: false,
      unread: 0,
      visitorName: "",
      visitorPhone: "",
      messages: []
    };
  }

  var chatState = loadChatState();

  function saveChatState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chatState)); } catch (_e) {}
  }

  function updateUnreadBadge() {
    if (!chatUnread) return;
    if (chatState.unread > 0 && chatWidget.hidden) {
      chatUnread.textContent = String(chatState.unread);
      chatUnread.hidden = false;
    } else {
      chatUnread.textContent = "0";
      chatUnread.hidden = true;
    }
  }

  function renderBubble(msg) {
    if (msg.id && renderedIds.has(msg.id)) return null;
    if (msg.id) renderedIds.add(msg.id);

    var div = document.createElement("div");
    if (msg.sender === "visitor") {
      div.className = "bubble bubble-user";
      div.textContent = msg.text;
      if (msg.statusText) {
        var meta = document.createElement("span");
        meta.className = "bubble-meta";
        meta.textContent = msg.statusText;
        div.appendChild(meta);
      }
    } else if (msg.sender === "admin") {
      div.className = "bubble bubble-admin";
      var label = document.createElement("span");
      label.className = "bubble-sender";
      label.textContent = "Metin Rüzgar";
      div.appendChild(label);
      var txt = document.createElement("span");
      txt.textContent = msg.text;
      div.appendChild(txt);
    } else {
      div.className = "bubble bubble-bot";
      div.textContent = msg.text;
    }

    chatMessagesEl.appendChild(div);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    return div;
  }

  function renderAllMessages() {
    chatMessagesEl.innerHTML = "";
    renderedIds = new Set();
    renderBubble({
      sender: "bot",
      text: "Merhaba! Restoran, Kuaför ve ERP çözümlerimiz hakkında merak ettiklerinizi buradan sorabilirsiniz."
    });
    (chatState.messages || []).forEach(renderBubble);
  }

  if (visitorNameInput) {
    visitorNameInput.value = chatState.visitorName || "";
    visitorNameInput.addEventListener("input", function () {
      chatState.visitorName = visitorNameInput.value;
      saveChatState();
    });
  }
  if (visitorPhoneInput) {
    visitorPhoneInput.value = chatState.visitorPhone || "";
    visitorPhoneInput.addEventListener("input", function () {
      chatState.visitorPhone = visitorPhoneInput.value;
      saveChatState();
    });
  }

  function pollMessages() {
    if (pollInFlight || document.hidden || (!chatState.hasSent && chatState.afterId === 0)) return;
    pollInFlight = true;
    var url = CHAT_POLL_URL + "?sessionId=" + encodeURIComponent(chatState.sessionId) + "&afterId=" + encodeURIComponent(String(chatState.afterId || 0));
    fetch(url)
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.messages)) return;
        var changed = false;
        data.messages.forEach(function (m) {
          if (typeof m.id === "number" && m.id > chatState.afterId) {
            chatState.afterId = m.id;
            changed = true;
          }
          if (m.sender === "admin" && !renderedIds.has(m.id)) {
            var item = { id: m.id, sender: "admin", text: m.text };
            chatState.messages.push(item);
            renderBubble(item);
            if (chatWidget.hidden) chatState.unread = (chatState.unread || 0) + 1;
            changed = true;
          }
        });
        if (changed) {
          saveChatState();
          updateUnreadBadge();
        }
      })
      .catch(function () {})
      .finally(function () { pollInFlight = false; });
  }

  function ensurePolling() {
    if (pollTimer || (!chatState.hasSent && chatState.afterId === 0)) return;
    pollTimer = setInterval(pollMessages, 3500);
  }

  function toggleChat(open) {
    chatWidget.hidden = !open;
    chatLauncher.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      chatState.unread = 0;
      saveChatState();
      updateUnreadBadge();
      chatInput.focus();
      pollMessages();
    }
  }

  renderAllMessages();
  updateUnreadBadge();
  ensurePolling();

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) pollMessages();
  });
  if (sectionOpenChat) {
    sectionOpenChat.addEventListener("click", function () { toggleChat(true); });
  }
  chatLauncher.addEventListener("click", function () { toggleChat(chatWidget.hidden); });
  if (chatCloseBtn) chatCloseBtn.addEventListener("click", function () { toggleChat(false); });
  if (chatResetBtn) {
    chatResetBtn.addEventListener("click", function () {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      chatState = {
        sessionId: makeSessionId(),
        afterId: 0,
        hasSent: false,
        unread: 0,
        visitorName: visitorNameInput ? visitorNameInput.value : "",
        visitorPhone: visitorPhoneInput ? visitorPhoneInput.value : "",
        messages: []
      };
      saveChatState();
      updateUnreadBadge();
      renderAllMessages();
    });
  }

  chatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = "";
    chatSendBtn.disabled = true;

    var pendingMsg = { sender: "visitor", text: text, statusText: "Gönderiliyor..." };
    var bubbleEl = renderBubble(pendingMsg);
    var metaEl = bubbleEl ? bubbleEl.querySelector(".bubble-meta") : null;

    fetch(CHAT_SEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: chatState.sessionId,
        visitorName: visitorNameInput ? visitorNameInput.value.trim() : "",
        visitorPhone: visitorPhoneInput ? visitorPhoneInput.value.trim() : "",
        text: text
      })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || result.data.ok === false) {
          throw new Error(result.data.message || "Gönderilemedi");
        }
        if (typeof result.data.id === "number") {
          renderedIds.add(result.data.id);
          chatState.afterId = Math.max(chatState.afterId || 0, result.data.id);
          pendingMsg.id = result.data.id;
        }
        pendingMsg.statusText = "İletildi ✓";
        if (metaEl) metaEl.textContent = "İletildi ✓";
        chatState.hasSent = true;
        chatState.messages.push(pendingMsg);
        saveChatState();
        ensurePolling();
      })
      .catch(function () {
        if (metaEl) metaEl.textContent = "İletilemedi — tekrar deneyin";
      })
      .finally(function () {
        chatSendBtn.disabled = false;
        chatInput.focus();
      });
  });
})();
