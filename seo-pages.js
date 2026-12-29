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

  /* 1b. Tek Tuşla Sesini Dinle — Mini Sesli Karşılama Oynatıcısı */
  var voiceAudioCard = document.getElementById("voice-audio-player");
  var voiceSampleAudio = document.getElementById("voice-sample-audio");
  var voiceAudioToggle = document.getElementById("voice-audio-toggle");
  var voiceAudioSeek = document.getElementById("voice-audio-seek");
  var voiceAudioTime = document.getElementById("voice-audio-time");
  var voiceJumpButtons = Array.prototype.slice.call(document.querySelectorAll("[data-audio-seek]"));

  if (voiceAudioCard && voiceSampleAudio && voiceAudioToggle) {
    var audioDuration = 52;
    var pendingAudioSeek = null;

    var formatAudioClock = function (sec) {
      var safe = Math.max(0, Math.floor(Number(sec) || 0));
      var m = Math.floor(safe / 60);
      var s = safe % 60;
      return m + ":" + (s < 10 ? "0" : "") + s;
    };

    var setActiveAudioJump = function (sec) {
      if (!voiceJumpButtons.length) return;
      var activeBtn = voiceJumpButtons[0];
      voiceJumpButtons.forEach(function (btn) {
        var start = parseFloat(btn.getAttribute("data-audio-seek"));
        if (!isNaN(start) && sec >= start - 0.15) {
          activeBtn = btn;
        }
      });
      voiceJumpButtons.forEach(function (btn) {
        btn.classList.toggle("is-active", btn === activeBtn);
      });
    };

    var syncAudioUI = function () {
      var cur = voiceSampleAudio.currentTime || 0;
      var dur = (voiceSampleAudio.duration && isFinite(voiceSampleAudio.duration) && voiceSampleAudio.duration > 0)
        ? voiceSampleAudio.duration
        : audioDuration;
      audioDuration = dur;
      if (voiceAudioSeek) {
        voiceAudioSeek.max = String(Math.round(dur * 10) / 10);
        voiceAudioSeek.value = String(Math.min(dur, cur));
      }
      if (voiceAudioTime) {
        voiceAudioTime.textContent = formatAudioClock(cur) + " / " + formatAudioClock(dur);
      }
      setActiveAudioJump(cur);
    };

    var setAudioPlayingState = function (isPlaying) {
      voiceAudioCard.classList.toggle("is-playing", isPlaying);
      voiceAudioToggle.setAttribute("aria-pressed", isPlaying ? "true" : "false");
      voiceAudioToggle.setAttribute(
        "aria-label",
        isPlaying
          ? "Restoran sesli asistan karşılama örneğini duraklat"
          : "Restoran sesli asistan karşılama örneğini dinle"
      );
    };

    voiceAudioToggle.addEventListener("click", function () {
      if (voiceSampleAudio.paused) {
        if (promoVideo && !promoVideo.paused) {
          promoVideo.pause();
        }
        voiceSampleAudio.play().catch(function () {
          setAudioPlayingState(false);
        });
      } else {
        voiceSampleAudio.pause();
      }
    });

    voiceSampleAudio.addEventListener("loadedmetadata", function () {
      if (pendingAudioSeek !== null) {
        try {
          voiceSampleAudio.currentTime = pendingAudioSeek;
        } catch (_e) {}
        pendingAudioSeek = null;
      }
      syncAudioUI();
    });

    voiceSampleAudio.addEventListener("play", function () {
      if (promoVideo && !promoVideo.paused) {
        promoVideo.pause();
      }
      setAudioPlayingState(true);
    });

    voiceSampleAudio.addEventListener("pause", function () {
      setAudioPlayingState(false);
    });

    voiceSampleAudio.addEventListener("ended", function () {
      setAudioPlayingState(false);
      try {
        voiceSampleAudio.currentTime = 0;
      } catch (_e) {}
      syncAudioUI();
    });

    voiceSampleAudio.addEventListener("timeupdate", syncAudioUI);

    if (voiceAudioSeek) {
      voiceAudioSeek.addEventListener("input", function () {
        var target = parseFloat(voiceAudioSeek.value);
        if (isNaN(target) || target < 0) return;
        if (voiceSampleAudio.readyState >= 1) {
          try {
            voiceSampleAudio.currentTime = target;
          } catch (_e) {}
        } else {
          pendingAudioSeek = target;
        }
        if (voiceAudioTime) {
          voiceAudioTime.textContent = formatAudioClock(target) + " / " + formatAudioClock(audioDuration);
        }
        setActiveAudioJump(target);
      });
    }

    voiceJumpButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = parseFloat(btn.getAttribute("data-audio-seek"));
        if (isNaN(target) || target < 0) return;
        if (promoVideo && !promoVideo.paused) {
          promoVideo.pause();
        }
        if (voiceSampleAudio.readyState >= 1) {
          try {
            voiceSampleAudio.currentTime = target;
          } catch (_e) {}
        } else {
          pendingAudioSeek = target;
        }
        if (voiceAudioSeek) voiceAudioSeek.value = String(target);
        if (voiceAudioTime) {
          voiceAudioTime.textContent = formatAudioClock(target) + " / " + formatAudioClock(audioDuration);
        }
        setActiveAudioJump(target);
        voiceSampleAudio.play().catch(function () {
          setAudioPlayingState(false);
        });
      });
    });

    if (promoVideo) {
      promoVideo.addEventListener("play", function () {
        if (!voiceSampleAudio.paused) {
          voiceSampleAudio.pause();
        }
      });
    }

    syncAudioUI();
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
    },
    guzellik: {
      missedUnit: "danışan",
      noshowUnit: "seans",
      lossSub: "İşlem sırasında açılmayan telefonlar, Instagram DM kutusunda bekleyen mesajlar ve son dakika gelmeyen seansların aylık toplam kaybı",
      itemWord: "seans"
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

  /* 2d. Canlı ERP Panel Önizlemesi (#erp-sim) */
  var erpSim = document.getElementById("erp-sim");
  if (erpSim) {
    var erpBranchData = {
      tumu: {
        revenue: 184600,
        revenueOrders: 28,
        cash: 142350,
        receivable: 42250,
        stockCount: "2 Kalem",
        stockSub: "Asgari seviye altı otomatik bildirim",
        workOrders: 5,
        workSub: "Reçete maliyeti canlı izleniyor"
      },
      merkez: {
        revenue: 112400,
        revenueOrders: 16,
        cash: 88900,
        receivable: 23500,
        stockCount: "1 Kalem",
        stockSub: "Merkez depo: Tereyağı asgari sınır altında",
        workOrders: 4,
        workSub: "Merkez atölye üretim planı aktif"
      },
      kadikoy: {
        revenue: 72200,
        revenueOrders: 12,
        cash: 53450,
        receivable: 18750,
        stockCount: "1 Kalem",
        stockSub: "Kadıköy şube: Kraft ambalaj kritik seviyede",
        workOrders: 1,
        workSub: "Şube sevkiyat ve transfer akışı aktif"
      }
    };

    var erpBranch = "tumu";
    var erpSimulated = false;
    var erpBranchBtns = erpSim.querySelectorAll("[data-erp-branch]");
    var erpTabBtns = erpSim.querySelectorAll("[data-erp-tab]");
    var erpPanels = erpSim.querySelectorAll("[data-erp-panel]");
    var erpSimBtn = document.getElementById("erp-simulate-btn");
    var erpResetBtn = document.getElementById("erp-reset-btn");
    var erpLiveLog = document.getElementById("erp-sim-live-log");
    var erpKpiRev = document.getElementById("erp-kpi-revenue");
    var erpKpiRevSub = document.getElementById("erp-kpi-revenue-sub");
    var erpKpiCash = document.getElementById("erp-kpi-cash");
    var erpKpiCashSub = document.getElementById("erp-kpi-cash-sub");
    var erpKpiStock = document.getElementById("erp-kpi-stock");
    var erpKpiStockSub = document.getElementById("erp-kpi-stock-sub");
    var erpKpiOrders = document.getElementById("erp-kpi-orders");
    var erpKpiOrdersSub = document.getElementById("erp-kpi-orders-sub");
    var erpFinRow = document.getElementById("erp-sim-finance-row");
    var erpStockFlourQty = document.getElementById("erp-stock-flour-qty");
    var erpStockFlourBadge = document.getElementById("erp-stock-flour-badge");
    var erpProdQty = document.getElementById("erp-prod-qty");
    var erpProdStatus = document.getElementById("erp-prod-active-status");
    var erpStaffCount = document.getElementById("erp-staff-sales-count");
    var erpStaffComm = document.getElementById("erp-staff-sales-comm");

    function renderErpSim() {
      var base = erpBranchData[erpBranch] || erpBranchData.tumu;
      var deltaRev = (erpSimulated && erpBranch !== "kadikoy") ? 18500 : 0;
      var deltaOrders = (erpSimulated && erpBranch !== "kadikoy") ? 1 : 0;
      var revVal = base.revenue + deltaRev;
      var cashVal = base.cash + deltaRev;
      var orderCount = base.revenueOrders + deltaOrders;
      var workCount = base.workOrders + deltaOrders;

      if (erpKpiRev) erpKpiRev.textContent = formatTL(revVal);
      if (erpKpiRevSub) erpKpiRevSub.textContent = "Bugün onaylanan " + orderCount + " sipariş";
      if (erpKpiCash) erpKpiCash.textContent = formatTL(cashVal);
      if (erpKpiCashSub) erpKpiCashSub.textContent = "Vadesi gelen alacak: " + formatTL(base.receivable);
      if (erpKpiStock) erpKpiStock.textContent = base.stockCount;
      if (erpKpiStockSub) erpKpiStockSub.textContent = base.stockSub;
      if (erpKpiOrders) erpKpiOrders.textContent = workCount + " İş Emri";
      if (erpKpiOrdersSub) erpKpiOrdersSub.textContent = base.workSub;

      if (erpFinRow) erpFinRow.hidden = !erpSimulated;
      if (erpStockFlourQty) {
        erpStockFlourQty.textContent = erpSimulated ? "115 kg (-25 kg düştü)" : "140 kg";
      }
      if (erpStockFlourBadge) {
        erpStockFlourBadge.textContent = erpSimulated ? "Otomatik Güncellendi" : "Yeterli";
        erpStockFlourBadge.className = erpSimulated ? "sim-badge is-sky" : "sim-badge is-ok";
      }
      if (erpProdQty) {
        erpProdQty.textContent = erpSimulated ? "145 paket (+25 yeni)" : "120 paket";
      }
      if (erpProdStatus) {
        erpProdStatus.textContent = erpSimulated ? "Siparişle Güncellendi" : "Üretimde";
        erpProdStatus.className = erpSimulated ? "sim-badge is-ok" : "sim-badge is-sky";
      }
      if (erpStaffCount) {
        erpStaffCount.textContent = erpSimulated ? "12 sipariş (+1 yeni)" : "11 sipariş";
      }
      if (erpStaffComm) {
        erpStaffComm.textContent = erpSimulated ? "3.975 ₺ (+555 ₺)" : "3.420 ₺";
      }
      if (erpSimBtn) erpSimBtn.hidden = erpSimulated;
      if (erpResetBtn) erpResetBtn.hidden = !erpSimulated;
      if (erpLiveLog) {
        erpLiveLog.hidden = !erpSimulated;
        if (erpSimulated) {
          erpLiveLog.textContent = "";
          var strong = document.createElement("strong");
          strong.textContent = "Sipariş Onaylandı: ";
          erpLiveLog.appendChild(strong);
          erpLiveLog.appendChild(document.createTextNode(
            "Marmara Kurumsal carisine +18.500 ₺ işlendi, Merkez Depo stoğundan 25 kg un otomatik düştü, üretim iş emri ve satış ekibi primi (+555 ₺) aynı anda güncellendi."
          ));
        }
      }
    }

    erpBranchBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        erpBranch = btn.getAttribute("data-erp-branch") || "tumu";
        erpBranchBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderErpSim();
      });
    });

    erpTabBtns.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.getAttribute("data-erp-tab");
        erpTabBtns.forEach(function (btn) {
          var active = btn === tab;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        erpPanels.forEach(function (panel) {
          panel.hidden = panel.getAttribute("data-erp-panel") !== key;
        });
      });
    });

    if (erpSimBtn) {
      erpSimBtn.addEventListener("click", function () {
        erpSimulated = true;
        if (erpBranch === "kadikoy") {
          erpBranch = "tumu";
          erpBranchBtns.forEach(function (b) {
            var active = b.getAttribute("data-erp-branch") === "tumu";
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", active ? "true" : "false");
          });
        }
        renderErpSim();
        if (window.MRTrack) {
          window.MRTrack("erp_preview_simulate", { branch: erpBranch });
        }
      });
    }

    if (erpResetBtn) {
      erpResetBtn.addEventListener("click", function () {
        erpSimulated = false;
        renderErpSim();
      });
    }

    renderErpSim();
  }

  /* 2e. Formsuz Kuaför ve Güzellik Merkezi Hızlı Önizleme (#salon-sim) */
  var salonSim = document.getElementById("salon-sim");
  if (salonSim) {
    var isBeautyPreset = salonSim.getAttribute("data-salon-preset") === "guzellik";
    var salonData = isBeautyPreset
      ? {
          lazer: {
            label: "Cilt Bakımı ve Lazer",
            services: [
              { id: "hydrafacial", name: "Hydrafacial Cilt Bakımı", duration: 60, price: 1600 },
              { id: "lazer", name: "Buz Lazer Epilasyon Seansı", duration: 45, price: 1400 },
              { id: "incelme", name: "Bölgesel İncelme Seansı", duration: 45, price: 1500 }
            ],
            staff: [
              { id: "derya", name: "Uzman Derya", rate: 35, baseCount: 5, baseGross: 7800 },
              { id: "melisa", name: "Uzman Melisa", rate: 40, baseCount: 4, baseGross: 6400 },
              { id: "seda", name: "Uzman Seda", rate: 35, baseCount: 4, baseGross: 5600 }
            ]
          },
          tirnak: {
            label: "Tırnak ve Kalıcı Makyaj",
            services: [
              { id: "protez", name: "Protez Tırnak ve Kalıcı Oje", duration: 90, price: 1350 },
              { id: "kas", name: "Kaş Laminasyonu ve Kirpik Lifting", duration: 45, price: 950 },
              { id: "makyaj", name: "Dudak Renklendirme ve Kalıcı Makyaj", duration: 90, price: 3200 }
            ],
            staff: [
              { id: "nehir", name: "Uzman Nehir", rate: 40, baseCount: 4, baseGross: 6200 },
              { id: "irem", name: "Uzman İrem", rate: 45, baseCount: 3, baseGross: 7400 },
              { id: "ceren", name: "Uzman Ceren", rate: 35, baseCount: 4, baseGross: 4900 }
            ]
          }
        }
      : {
          erkek: {
            label: "Erkek ve Berber",
            services: [
              { id: "sac", name: "Saç Kesimi ve Yıkama", duration: 30, price: 450 },
              { id: "sakal", name: "Sakal Tıraşı ve Şekillendirme", duration: 15, price: 250 },
              { id: "cilt", name: "Cilt Bakımı ve Maske", duration: 30, price: 400 }
            ],
            staff: [
              { id: "emre", name: "Emre Usta", rate: 40, baseCount: 7, baseGross: 4850 },
              { id: "burak", name: "Burak", rate: 35, baseCount: 6, baseGross: 3650 },
              { id: "kaan", name: "Kaan", rate: 35, baseCount: 5, baseGross: 2950 }
            ]
          },
          bayan: {
            label: "Bayan Kuaför",
            services: [
              { id: "kesim-fon", name: "Saç Kesimi ve Fön", duration: 45, price: 750 },
              { id: "boya", name: "Dip Boya ve Bakım", duration: 60, price: 1450 },
              { id: "keratin", name: "Keratin Saç Bakımı", duration: 60, price: 1800 }
            ],
            staff: [
              { id: "selin", name: "Selin", rate: 40, baseCount: 5, baseGross: 6400 },
              { id: "ece", name: "Ece", rate: 45, baseCount: 4, baseGross: 5900 },
              { id: "zeynep", name: "Zeynep", rate: 35, baseCount: 5, baseGross: 4700 }
            ]
          }
        };

    var salonSlots = [
      { time: "10:00", busy: false },
      { time: "10:30", busy: false },
      { time: "11:00", busy: false },
      { time: "11:30", busy: true },
      { time: "13:00", busy: false },
      { time: "14:00", busy: false },
      { time: "14:30", busy: false },
      { time: "15:00", busy: true },
      { time: "16:00", busy: false },
      { time: "17:00", busy: false }
    ];

    var defaultDeptKey = isBeautyPreset ? "lazer" : "erkek";
    var defaultDeptObj = salonData[defaultDeptKey];
    var salonState = {
      dept: defaultDeptKey,
      selectedServices: [defaultDeptObj.services[0].id],
      staffId: defaultDeptObj.staff[0].id,
      slot: isBeautyPreset ? "13:00" : "14:00",
      bookedTest: null,
      isOpen: true
    };

    var viewBtns = salonSim.querySelectorAll("[data-salon-view]");
    var viewPanels = salonSim.querySelectorAll("[data-salon-panel]");
    var deptBtns = salonSim.querySelectorAll("[data-salon-dept]");
    var openBtns = salonSim.querySelectorAll("[data-salon-open]");
    var serviceListEl = document.getElementById("salon-service-list");
    var staffListEl = document.getElementById("salon-staff-list");
    var slotGridEl = document.getElementById("salon-slot-grid");
    var slotHintEl = document.getElementById("salon-slot-hint");
    var sumDeptEl = document.getElementById("salon-sum-dept");
    var sumStaffEl = document.getElementById("salon-sum-staff");
    var sumServicesEl = document.getElementById("salon-sum-services");
    var sumDurationEl = document.getElementById("salon-sum-duration");
    var sumSlotEl = document.getElementById("salon-sum-slot");
    var sumPriceEl = document.getElementById("salon-sum-price");
    var bookBtn = document.getElementById("salon-test-book-btn");
    var confirmBox = document.getElementById("salon-confirm-box");
    var confirmCodeEl = document.getElementById("salon-confirm-code");
    var confirmTextEl = document.getElementById("salon-confirm-text");
    var jumpManagerBtn = document.getElementById("salon-jump-manager-btn");
    var resetBookBtn = document.getElementById("salon-reset-book-btn");
    var openNoteEl = document.getElementById("salon-open-note");
    var kpiGrossEl = document.getElementById("salon-kpi-gross");
    var kpiGrossSubEl = document.getElementById("salon-kpi-gross-sub");
    var kpiCommEl = document.getElementById("salon-kpi-comm");
    var kpiNetEl = document.getElementById("salon-kpi-net");
    var managerTbody = document.getElementById("salon-manager-tbody");

    function getActiveDept() {
      return salonData[salonState.dept] || defaultDeptObj;
    }

    function getSelectedServiceObjs() {
      var dept = getActiveDept();
      return dept.services.filter(function (svc) {
        return salonState.selectedServices.indexOf(svc.id) !== -1;
      });
    }

    function getTotalDurationAndPrice() {
      var list = getSelectedServiceObjs();
      var duration = 0;
      var price = 0;
      list.forEach(function (svc) {
        duration += svc.duration;
        price += svc.price;
      });
      return { duration: duration, price: price, list: list };
    }

    function isSlotConflict(timeStr, durationMin) {
      if (durationMin > 30 && (timeStr === "11:00" || timeStr === "14:30")) {
        return true;
      }
      if (durationMin > 60 && (timeStr === "10:30" || timeStr === "14:00")) {
        return true;
      }
      if (durationMin > 90 && timeStr === "10:00") {
        return true;
      }
      if (durationMin > 120 && timeStr === "13:00") {
        return true;
      }
      return false;
    }

    function formatReminderTime(timeStr) {
      var parts = String(timeStr || "14:00").split(":");
      var h = Math.max(0, (parseInt(parts[0], 10) || 14) - 1);
      var hh = h < 10 ? "0" + h : String(h);
      return hh + ":" + (parts[1] || "00");
    }

    function setSalonView(targetView) {
      viewBtns.forEach(function (btn) {
        var active = btn.getAttribute("data-salon-view") === targetView;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      viewPanels.forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-salon-panel") !== targetView;
      });
    }

    function renderSalonManager() {
      var dept = getActiveDept();
      var totalGross = 0;
      var totalComm = 0;
      if (managerTbody) managerTbody.textContent = "";

      dept.staff.forEach(function (member) {
        var extraCount = 0;
        var extraGross = 0;
        if (salonState.bookedTest && salonState.bookedTest.dept === salonState.dept && salonState.bookedTest.staffId === member.id) {
          extraCount = 1;
          extraGross = salonState.bookedTest.price;
        }
        var gross = member.baseGross + extraGross;
        var comm = Math.round(gross * (member.rate / 100));
        var net = gross - comm;
        totalGross += gross;
        totalComm += comm;

        if (managerTbody) {
          var tr = document.createElement("tr");
          if (extraCount > 0) tr.className = "sim-row-new";

          var tdName = document.createElement("td");
          var strongName = document.createElement("strong");
          strongName.textContent = member.name;
          tdName.appendChild(strongName);
          if (extraCount > 0) {
            tdName.appendChild(document.createTextNode(" "));
            var badge = document.createElement("span");
            badge.className = "sim-badge is-ok";
            badge.textContent = "+1 Test Randevusu";
            tdName.appendChild(badge);
          }

          var tdCount = document.createElement("td");
          tdCount.textContent = (member.baseCount + extraCount) + " işlem (" + formatTL(gross) + ")";

          var tdRate = document.createElement("td");
          tdRate.textContent = "%" + member.rate;

          var tdComm = document.createElement("td");
          tdComm.textContent = formatTL(comm);

          var tdNet = document.createElement("td");
          var strongNet = document.createElement("strong");
          strongNet.textContent = formatTL(net);
          tdNet.appendChild(strongNet);

          tr.appendChild(tdName);
          tr.appendChild(tdCount);
          tr.appendChild(tdRate);
          tr.appendChild(tdComm);
          tr.appendChild(tdNet);
          managerTbody.appendChild(tr);
        }
      });

      var totalNet = totalGross - totalComm;
      if (kpiGrossEl) kpiGrossEl.textContent = formatTL(totalGross);
      if (kpiGrossSubEl) {
        kpiGrossSubEl.textContent = (salonState.bookedTest && salonState.bookedTest.dept === salonState.dept)
          ? dept.label + " · Test randevunuz anlık eklendi"
          : dept.label + " · Günlük örnek ciro özeti";
      }
      if (kpiCommEl) kpiCommEl.textContent = formatTL(totalComm);
      if (kpiNetEl) kpiNetEl.textContent = formatTL(totalNet);

      if (openNoteEl) {
        openNoteEl.textContent = "";
        var st = document.createElement("strong");
        st.textContent = "Salon Durumu: ";
        openNoteEl.appendChild(st);
        openNoteEl.appendChild(document.createTextNode(
          salonState.isOpen
            ? "Online randevu alımına açık. Acil yoğunlukta veya erken kapanışta tek tuşla durdurabilirsiniz."
            : "Erken kapanış aktif: Yeni online randevu alımı tek tuşla durduruldu; müşterilere kapalı bilgisi gösterilir."
        ));
      }
    }

    function renderSalonSim() {
      var dept = getActiveDept();
      var totals = getTotalDurationAndPrice();
      var hasConflict = false;

      if (serviceListEl) {
        serviceListEl.textContent = "";
        dept.services.forEach(function (svc) {
          var selected = salonState.selectedServices.indexOf(svc.id) !== -1;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "salon-service-btn" + (selected ? " is-selected" : "");
          btn.setAttribute("aria-pressed", selected ? "true" : "false");

          var left = document.createElement("span");
          left.className = "salon-service-left";
          var chk = document.createElement("span");
          chk.className = "salon-check";
          chk.setAttribute("aria-hidden", "true");
          chk.textContent = "✓";
          var title = document.createElement("span");
          title.textContent = svc.name;
          left.appendChild(chk);
          left.appendChild(title);

          var meta = document.createElement("span");
          meta.className = "salon-service-meta";
          meta.textContent = svc.duration + " dk · " + formatTL(svc.price);

          btn.appendChild(left);
          btn.appendChild(meta);
          btn.addEventListener("click", function () {
            var idx = salonState.selectedServices.indexOf(svc.id);
            if (idx !== -1) {
              if (salonState.selectedServices.length === 1) return;
              salonState.selectedServices.splice(idx, 1);
            } else {
              salonState.selectedServices.push(svc.id);
            }
            salonState.bookedTest = null;
            renderSalonSim();
          });
          serviceListEl.appendChild(btn);
        });
      }

      if (staffListEl) {
        staffListEl.textContent = "";
        dept.staff.forEach(function (member) {
          var active = salonState.staffId === member.id;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "sim-pill-btn" + (active ? " is-active" : "");
          btn.setAttribute("aria-pressed", active ? "true" : "false");
          btn.textContent = member.name + " (%" + member.rate + " Prim)";
          btn.addEventListener("click", function () {
            salonState.staffId = member.id;
            salonState.bookedTest = null;
            renderSalonSim();
          });
          staffListEl.appendChild(btn);
        });
      }

      var currentSlotValid = salonSlots.some(function (s) {
        return s.time === salonState.slot && !s.busy && !isSlotConflict(s.time, totals.duration);
      });
      if (!currentSlotValid) {
        for (var i = 0; i < salonSlots.length; i++) {
          if (!salonSlots[i].busy && !isSlotConflict(salonSlots[i].time, totals.duration)) {
            salonState.slot = salonSlots[i].time;
            break;
          }
        }
      }

      if (slotGridEl) {
        slotGridEl.textContent = "";
        salonSlots.forEach(function (s) {
          var conflict = !s.busy && isSlotConflict(s.time, totals.duration);
          if (conflict) hasConflict = true;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "salon-slot-btn";
          if (s.busy) {
            btn.classList.add("is-busy");
            btn.disabled = true;
            btn.textContent = s.time + " · Dolu";
          } else if (conflict) {
            btn.classList.add("is-conflict");
            btn.disabled = true;
            btn.textContent = s.time + " · Çakışır";
          } else {
            if (salonState.slot === s.time) btn.classList.add("is-selected");
            btn.textContent = s.time;
            btn.addEventListener("click", function () {
              salonState.slot = s.time;
              salonState.bookedTest = null;
              renderSalonSim();
            });
          }
          slotGridEl.appendChild(btn);
        });
      }

      if (slotHintEl) {
        if (hasConflict) {
          slotHintEl.className = "salon-slot-hint is-amber";
          slotHintEl.textContent = "Akıllı Çakışma Koruması: Toplam işlem süresi " + totals.duration + " dk olduğu için sonraki dolu randevuyla çakışan saatler otomatik kapatıldı.";
        } else {
          slotHintEl.className = "salon-slot-hint";
          slotHintEl.textContent = "Dolu saatler kilitlidir; çoklu hizmet seçildiğinde toplam süreye göre çakışan aralıklar otomatik gizlenir.";
        }
      }

      var staffObj = dept.staff.filter(function (m) { return m.id === salonState.staffId; })[0] || dept.staff[0];
      if (sumDeptEl) sumDeptEl.textContent = dept.label;
      if (sumStaffEl) sumStaffEl.textContent = staffObj.name + " (%" + staffObj.rate + " Prim)";
      if (sumServicesEl) {
        sumServicesEl.textContent = totals.list.map(function (s) { return s.name; }).join(" + ");
      }
      if (sumDurationEl) sumDurationEl.textContent = totals.duration + " dk";
      if (sumSlotEl) sumSlotEl.textContent = "Bugün · " + salonState.slot;
      if (sumPriceEl) sumPriceEl.textContent = formatTL(totals.price);

      if (confirmBox) {
        if (salonState.bookedTest) {
          confirmBox.hidden = false;
          if (confirmCodeEl) confirmCodeEl.textContent = "Onay Kodu #" + salonState.bookedTest.code;
          if (confirmTextEl) {
            confirmTextEl.textContent =
              salonState.bookedTest.servicesText + " · " + salonState.bookedTest.staffName +
              " · Bugün " + salonState.bookedTest.slot + " (" + salonState.bookedTest.duration + " dk · " +
              formatTL(salonState.bookedTest.price) + "). Saat " +
              formatReminderTime(salonState.bookedTest.slot) + " için otomatik WhatsApp hatırlatması planlandı ve yönetici hakediş paneline işlendi.";
          }
        } else {
          confirmBox.hidden = true;
        }
      }

      renderSalonManager();
    }

    viewBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setSalonView(btn.getAttribute("data-salon-view") || "guest");
      });
    });

    deptBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextDept = btn.getAttribute("data-salon-dept") || "erkek";
        if (nextDept === salonState.dept) return;
        salonState.dept = nextDept;
        var d = getActiveDept();
        salonState.selectedServices = [d.services[0].id];
        salonState.staffId = d.staff[0].id;
        salonState.bookedTest = null;
        deptBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderSalonSim();
      });
    });

    if (bookBtn) {
      bookBtn.addEventListener("click", function () {
        var dept = getActiveDept();
        var totals = getTotalDurationAndPrice();
        var staffObj = dept.staff.filter(function (m) { return m.id === salonState.staffId; })[0] || dept.staff[0];
        salonState.bookedTest = {
          code: "48219",
          dept: salonState.dept,
          staffId: staffObj.id,
          staffName: staffObj.name,
          slot: salonState.slot,
          duration: totals.duration,
          price: totals.price,
          servicesText: totals.list.map(function (s) { return s.name; }).join(" + ")
        };
        renderSalonSim();
        if (window.MRTrack) {
          window.MRTrack("kuafor_preview_book", { dept: salonState.dept, duration: totals.duration });
        }
      });
    }

    if (jumpManagerBtn) {
      jumpManagerBtn.addEventListener("click", function () {
        setSalonView("manager");
      });
    }

    if (resetBookBtn) {
      resetBookBtn.addEventListener("click", function () {
        salonState.bookedTest = null;
        renderSalonSim();
      });
    }

    openBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        salonState.isOpen = btn.getAttribute("data-salon-open") !== "kapali";
        openBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderSalonManager();
      });
    });

    renderSalonSim();
  }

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
      if (pageSector === "guzellik" && note.indexOf("Güzellik Merkezi") === -1) {
        note = note ? "[Güzellik Merkezi] " + note : "Güzellik Merkezi Demo Talebi";
      }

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
