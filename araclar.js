(function () {
  "use strict";

  var trInt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
  var trDec = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, val) {
    var el = byId(id);
    if (el) el.textContent = val;
  }

  function formatTL(val) {
    return trInt.format(Math.round(val)) + " ₺";
  }

  function formatTLDec(val) {
    return trDec.format(val) + " ₺";
  }

  function copyToClipboard(text, statusId, successMsg) {
    var el = byId(statusId);
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          if (el) el.textContent = successMsg;
        },
        function () {
          if (el) el.textContent = "Tarayıcı kopyalamaya izin vermedi; metni seçip kopyalayabilirsiniz.";
        }
      );
    } else if (el) {
      el.textContent = "Pano desteği kapalı; metni kutudan seçip kopyalayabilirsiniz.";
    }
  }

  /* 1. WhatsApp Randevu ve Rezervasyon Linki Oluşturucu */
  var waPhone = byId("wa-phone");
  var waBiz = byId("wa-biz");
  var waSector = byId("wa-sector");
  var waMsg = byId("wa-msg");
  var waMsgEdited = false;

  var WA_TEMPLATES = {
    restoran: "Merhaba {BIZ}, masa rezervasyonu ve güncel menü bilgisi almak istiyorum.",
    kuafor: "Merhaba {BIZ}, uygun saatleri görüp randevu oluşturmak istiyorum.",
    guzellik: "Merhaba {BIZ}, seans ve bakım randevusu için bilgi almak istiyorum.",
    kobi: "Merhaba {BIZ}, ürün fiyatları ve sipariş süreci hakkında bilgi almak istiyorum."
  };

  var BIO_TEMPLATES = {
    restoran: "🍽️ {BIZ} · Komisyonsuz Hızlı Masa Rezervasyonu\n👇 WhatsApp'tan 15 sn'de yerinizi ayırtın:\n{LINK}",
    kuafor: "✂️ {BIZ} · Uygulamasız Hızlı Randevu\n👇 WhatsApp'tan kendi saatinizi seçin:\n{LINK}",
    guzellik: "✨ {BIZ} · Seans ve Cilt Bakımı Randevusu\n👇 WhatsApp'tan uygun saati hemen ayırtın:\n{LINK}",
    kobi: "📦 {BIZ} · Hızlı Sipariş ve Toptan Bilgi Hattı\n👇 WhatsApp'tan doğrudan ulaşın:\n{LINK}"
  };

  function normalizeTrPhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "905390000000";
    if (digits.indexOf("0090") === 0) digits = digits.slice(2);
    else if (digits.indexOf("0") === 0 && digits.length === 11) digits = "90" + digits.slice(1);
    else if (digits.length === 10 && digits.indexOf("5") === 0) digits = "90" + digits;
    return digits;
  }

  function buildDefaultWaMsg() {
    var sector = waSector ? waSector.value : "restoran";
    var biz = (waBiz && waBiz.value.trim()) || "işletmeniz";
    var tpl = WA_TEMPLATES[sector] || WA_TEMPLATES.restoran;
    return tpl.replace("{BIZ}", biz);
  }

  function updateWhatsAppTool() {
    if (!waPhone || !waSector || !waMsg) return;
    if (!waMsgEdited) {
      waMsg.value = buildDefaultWaMsg();
    }
    var cleanPhone = normalizeTrPhone(waPhone.value);
    var message = waMsg.value.trim() || buildDefaultWaMsg();
    var waUrl = "https://wa.me/" + cleanPhone + "?text=" + encodeURIComponent(message);

    var sector = waSector.value;
    var bizLabel = (waBiz && waBiz.value.trim()) || "İşletmeniz";
    var bioTpl = BIO_TEMPLATES[sector] || BIO_TEMPLATES.restoran;
    var bioText = bioTpl.replace("{BIZ}", bizLabel).replace("{LINK}", waUrl);

    var outLink = byId("wa-output-link");
    var outBio = byId("wa-output-bio");
    var testLink = byId("wa-test-link");

    if (outLink) outLink.value = waUrl;
    if (outBio) outBio.value = bioText;
    if (testLink) testLink.href = waUrl;
  }

  if (waPhone && waBiz && waSector && waMsg) {
    waPhone.addEventListener("input", updateWhatsAppTool);
    waBiz.addEventListener("input", function () {
      if (!waMsgEdited) waMsg.value = buildDefaultWaMsg();
      updateWhatsAppTool();
    });
    waSector.addEventListener("change", function () {
      waMsgEdited = false;
      waMsg.value = buildDefaultWaMsg();
      updateWhatsAppTool();
    });
    waMsg.addEventListener("input", function () {
      waMsgEdited = waMsg.value.trim().length > 0;
      updateWhatsAppTool();
    });

    var waCopyLinkBtn = byId("wa-copy-link-btn");
    if (waCopyLinkBtn) {
      waCopyLinkBtn.addEventListener("click", function () {
        var outLink = byId("wa-output-link");
        copyToClipboard(outLink ? outLink.value : "", "wa-copy-status", "WhatsApp bağlantısı panoya kopyalandı.");
      });
    }

    var waCopyBioBtn = byId("wa-copy-bio-btn");
    if (waCopyBioBtn) {
      waCopyBioBtn.addEventListener("click", function () {
        var outBio = byId("wa-output-bio");
        copyToClipboard(outBio ? outBio.value : "", "wa-copy-status", "Instagram biyografi metni panoya kopyalandı.");
      });
    }

    updateWhatsAppTool();
  }

  /* 2. Restoran Cevapsız Çağrı ve No-Show Kayıp Hesaplayıcı */
  function updateRestoranTool() {
    var missedEl = byId("t-rest-missed");
    var convEl = byId("t-rest-conv");
    var noshowEl = byId("t-rest-noshow");
    var ticketEl = byId("t-rest-ticket");
    if (!missedEl || !convEl || !noshowEl || !ticketEl) return;

    var missed = Number(missedEl.value);
    var conv = Number(convEl.value);
    var noshow = Number(noshowEl.value);
    var ticket = Number(ticketEl.value);

    setText("t-rest-missed-val", missed + " çağrı / hafta");
    setText("t-rest-conv-val", "%" + conv);
    setText("t-rest-noshow-val", noshow + " masa / hafta");
    setText("t-rest-ticket-val", formatTL(ticket));

    var weeklyMissedTables = missed * (conv / 100);
    var monthlyMissed = Math.round(weeklyMissedTables * ticket * 4.33);
    var monthlyNoshow = Math.round(noshow * ticket * 4.33);
    var yearlyTotal = Math.round((weeklyMissedTables + noshow) * ticket * 52);
    var yearlyRecover = Math.round(yearlyTotal * 0.75);

    setText("t-rest-out-missed", formatTL(monthlyMissed));
    setText("t-rest-out-noshow", formatTL(monthlyNoshow));
    setText("t-rest-out-yearly", formatTL(yearlyTotal));
    setText("t-rest-out-gain", formatTL(yearlyRecover));
  }

  ["t-rest-missed", "t-rest-conv", "t-rest-noshow", "t-rest-ticket"].forEach(function (id) {
    var el = byId(id);
    if (el) el.addEventListener("input", updateRestoranTool);
  });
  updateRestoranTool();

  /* 3. Kuaför & Güzellik Uzman Hakediş ve Komisyon Kıyaslayıcı */
  function updateSalonTool() {
    var revEl = byId("t-salon-rev");
    var rateEl = byId("t-salon-rate");
    var commEl = byId("t-salon-comm");
    var emptyEl = byId("t-salon-empty");
    if (!revEl || !rateEl || !commEl || !emptyEl) return;

    var rev = Number(revEl.value);
    var rate = Number(rateEl.value);
    var comm = Number(commEl.value);
    var emptyWeekly = Number(emptyEl.value);
    var avgSession = 1100;

    setText("t-salon-rev-val", formatTL(rev));
    setText("t-salon-rate-val", "%" + rate);
    setText("t-salon-comm-val", "%" + comm);
    setText("t-salon-empty-val", emptyWeekly + " seans / hafta");

    var staffPayout = Math.round(rev * (rate / 100));
    var marketComm = Math.round(rev * (comm / 100));
    var salonNetWithComm = Math.max(0, rev - staffPayout - marketComm);
    var monthlyEmptyLoss = Math.round(emptyWeekly * avgSession * 4.33);
    var yearlySaved = Math.round((marketComm + monthlyEmptyLoss * 0.7) * 12);

    setText("t-salon-out-staff", formatTL(staffPayout));
    setText("t-salon-out-comm", formatTL(marketComm));
    setText("t-salon-out-net", formatTL(salonNetWithComm));
    setText("t-salon-out-save", formatTL(yearlySaved));
  }

  ["t-salon-rev", "t-salon-rate", "t-salon-comm", "t-salon-empty"].forEach(function (id) {
    var el = byId(id);
    if (el) el.addEventListener("input", updateSalonTool);
  });
  updateSalonTool();

  /* 4. Üretim Reçete, Süreç Firesi ve Birim Maliyet Hesaplayıcı */
  function updateErpTool() {
    var rawEl = byId("t-erp-raw");
    var packEl = byId("t-erp-pack");
    var scrapEl = byId("t-erp-scrap");
    var qtyEl = byId("t-erp-qty");
    if (!rawEl || !packEl || !scrapEl || !qtyEl) return;

    var raw = Number(rawEl.value);
    var pack = Number(packEl.value);
    var scrap = Number(scrapEl.value);
    var qty = Number(qtyEl.value);

    setText("t-erp-raw-val", formatTL(raw));
    setText("t-erp-pack-val", formatTL(pack));
    setText("t-erp-scrap-val", "%" + scrap.toString().replace(".", ","));
    setText("t-erp-qty-val", trInt.format(qty) + " adet / ay");

    var paperUnit = raw + pack;
    var realUnit = paperUnit / (1 - scrap / 100);
    var unitDiff = realUnit - paperUnit;
    var monthlyDiff = Math.round(unitDiff * qty);
    var yearlyDiff = monthlyDiff * 12;

    setText("t-erp-out-paper", formatTLDec(paperUnit));
    setText("t-erp-out-real", formatTLDec(realUnit));
    setText("t-erp-out-monthly", formatTL(monthlyDiff));
    setText("t-erp-out-yearly", formatTL(yearlyDiff));
  }

  ["t-erp-raw", "t-erp-pack", "t-erp-scrap", "t-erp-qty"].forEach(function (id) {
    var el = byId(id);
    if (el) el.addEventListener("input", updateErpTool);
  });
  updateErpTool();
})();
