(function () {
  'use strict';

  var S = window.RestoranDemoSession;
  if (!S) return;

  var TIME_SLOTS = ['12:30', '14:00', '18:30', '19:30', '20:00', '20:30', '21:30', '22:00'];

  var PRESET_GUESTS = {
    en: {
      name: 'Oliver Bennett',
      phone: '+44 7700 900123',
      msg: function (dLabel, time, guests, area, menuObj) {
        var base = 'Hi! Can we book a ' + area.toLowerCase() + ' table for ' + guests + ' people on ' + dLabel + ' at ' + time + '?';
        if (menuObj) {
          return base + ' We would also like to pre-order the ' + menuObj.menu_adi + ' (any gluten-free/halal details appreciated).';
        }
        return base + ' Do you have halal and gluten-free options on your menu?';
      },
      trSummary: function (guests, area, menuObj, code, tableCode) {
        return 'İngilizce mesaj algılandı → Misafire içerik/helal/glutensiz bilgisi İngilizce iletildi; ' + area + ' (' + tableCode + ') ' + guests + ' kişilik masa ayrıldı (' + code + ').' + (menuObj ? ' Ön menü: ' + menuObj.menu_adi + '.' : '');
      },
      reply: function (salonName, code, dateIso, time, guests, area, tableCode, menuObj) {
        return 'Hello! Welcome to ' + salonName + '. Your table for ' + guests + ' guests (' + area + ' · Table ' + tableCode + ') on ' + dateIso + ' at ' + time + ' is confirmed! Confirmation Code: #' + code + '. ' + (menuObj ? 'Pre-order menu recorded: ' + menuObj.menu_adi + ' (halal certified, gluten-free sides available). ' : 'All our meats are halal certified and gluten-free options are prepared separately. ') + 'We will send a quick confirmation message 3 hours before arrival. Zero booking fee!';
      },
    },
    ar: {
      name: 'فيصل العتيبي',
      phone: '+966 50 123 4567',
      msg: function (dLabel, time, guests, area, menuObj) {
        var base = 'مرحباً، نرغب في حجز طاولة في قسم (' + area + ') لعدد ' + guests + ' أشخاص بتاريخ ' + dLabel + ' الساعة ' + time + '.';
        if (menuObj) {
          return base + ' نود أيضاً تجهيز قائمة (' + menuObj.menu_adi + ') مسبقاً. هل جميع الأطباق حلال؟';
        }
        return base + ' هل جميع اللحوم حلال وتوجد خيارات عائلية؟';
      },
      trSummary: function (guests, area, menuObj, code, tableCode) {
        return 'Arapça (RTL) mesaj algılandı → Helal mutfak ve aile bölümü bilgisi Arapça yanıtlandı; ' + area + ' (' + tableCode + ') ' + guests + ' kişilik masa ayrıldı (' + code + ').' + (menuObj ? ' Ön menü: ' + menuObj.menu_adi + '.' : '');
      },
      reply: function (salonName, code, dateIso, time, guests, area, tableCode, menuObj) {
        return 'أهلاً وسهلاً بكم في ' + salonName + '! تم تأكيد حجزكم لعدد ' + guests + ' ضيوف في قسم ' + area + ' (طاولة ' + tableCode + ') يوم ' + dateIso + ' الساعة ' + time + '. رقم الحجز: #' + code + '. جميع أطباقنا حلال ١٠٠٪. ' + (menuObj ? 'تم تسجيل طلب القائمة المسبقة (' + menuObj.menu_adi + '). ' : '') + 'سيصلكم تذكير لتأكيد الحضور قبل الموعد بـ ٣ ساعات.';
      },
    },
    ru: {
      name: 'Анна Соколова',
      phone: '+7 916 555 1234',
      msg: function (dLabel, time, guests, area, menuObj) {
        var base = 'Здравствуйте! Можно забронировать столик на ' + guests + ' персон (' + area + ') на ' + dLabel + ' в ' + time + '?';
        return menuObj ? base + ' Хотим заранее выбрать меню: ' + menuObj.menu_adi + '.' : base + ' Есть ли у вас меню на русском языке?';
      },
      trSummary: function (guests, area, menuObj, code, tableCode) {
        return 'Rusça mesaj algılandı → Misafire Rusça menü ve masa teyidi iletildi; ' + area + ' (' + tableCode + ') ' + guests + ' kişilik masa ayrıldı (' + code + ').' + (menuObj ? ' Ön menü: ' + menuObj.menu_adi + '.' : '');
      },
      reply: function (salonName, code, dateIso, time, guests, area, tableCode, menuObj) {
        return 'Здравствуйте! Добро пожаловать в ' + salonName + '. Ваш столик на ' + guests + ' гостей (' + area + ', стол ' + tableCode + ') подтверждён на ' + dateIso + ' в ' + time + '. Код брони: #' + code + '. ' + (menuObj ? 'Предзаказ меню сохранён: ' + menuObj.menu_adi + '. ' : '') + 'За 3 часа до визита отправим удобное подтверждение в WhatsApp.';
      },
    },
    de: {
      name: 'Lukas Weber',
      phone: '+49 151 2345 6789',
      msg: function (dLabel, time, guests, area, menuObj) {
        var base = 'Hallo! Wir möchten gerne einen Tisch für ' + guests + ' Personen (' + area + ') am ' + dLabel + ' um ' + time + ' Uhr reservieren.';
        return menuObj ? base + ' Bitte merken Sie vorab das Menü "' + menuObj.menu_adi + '" vor.' : base + ' Haben Sie vegetarische und glutenfreie Gerichte?';
      },
      trSummary: function (guests, area, menuObj, code, tableCode) {
        return 'Almanca mesaj algılandı → Alerjen ve vejetaryen seçenekler Almanca yanıtlandı; ' + area + ' (' + tableCode + ') ' + guests + ' kişilik masa ayrıldı (' + code + ').' + (menuObj ? ' Ön menü: ' + menuObj.menu_adi + '.' : '');
      },
      reply: function (salonName, code, dateIso, time, guests, area, tableCode, menuObj) {
        return 'Herzlich willkommen bei ' + salonName + '! Ihr Tisch für ' + guests + ' Personen (' + area + ' · Tisch ' + tableCode + ') am ' + dateIso + ' um ' + time + ' Uhr ist bestätigt. Code: #' + code + '. ' + (menuObj ? 'Vorbestellung vermerkt: ' + menuObj.menu_adi + '. ' : 'Glutenfreie und vegetarische Optionen stehen bereit. ') + '3 Stunden vor Ankunft erhalten Sie eine kurze Bestätigung.';
      },
    },
    tr: {
      name: 'Selim Karahan',
      phone: '0532 555 44 33',
      msg: function (dLabel, time, guests, area, menuObj) {
        var base = 'Merhaba, ' + dLabel + ' saat ' + time + ' için ' + area + ' bölümünde ' + guests + ' kişilik masa ayırtmak istiyorum.';
        return menuObj ? base + ' Ön sipariş olarak ' + menuObj.menu_adi + ' tercih edeceğiz.' : base;
      },
      trSummary: function (guests, area, menuObj, code, tableCode) {
        return 'Türkçe mesaj → ' + area + ' (' + tableCode + ') ' + guests + ' kişilik masa ayrıldı (' + code + ').' + (menuObj ? ' Ön menü: ' + menuObj.menu_adi + '.' : '');
      },
      reply: function (salonName, code, dateIso, time, guests, area, tableCode, menuObj) {
        return 'Merhaba! ' + salonName + ' olarak rezervasyonunuzu mutlulukla onayladık. ' + dateIso + ' saat ' + time + ' için ' + guests + ' kişilik ' + area + ' masanız (' + tableCode + ') ayrılmıştır. Onay Kodunuz: #' + code + '. ' + (menuObj ? 'Ön menü seçiminiz mutfağa iletildi: ' + menuObj.menu_adi + '. ' : '') + 'Gelişinizden 3 saat önce tek dokunuş teyit mesajı gönderilecektir.';
      },
    },
  };

  var appState = {
    mode: 'social',
    channel: 'instagram',
    lang: 'en',
    socTime: '20:00',
    dirTime: '20:00',
    msgManuallyEdited: false,
  };

  var el = {
    toast: document.getElementById('toast'),
    restBrandInitials: document.getElementById('restBrandInitials'),
    restSalonTitle: document.getElementById('restSalonTitle'),
    restOpenBadge: document.getElementById('restOpenBadge'),
    topPanelLink: document.getElementById('topPanelLink'),
    modeTabs: document.querySelectorAll('.mode-tab'),
    tabSocial: document.getElementById('tabSocial'),
    tabDirect: document.getElementById('tabDirect'),

    channelRow: document.getElementById('channelRow'),
    langRow: document.getElementById('langRow'),
    socForm: document.getElementById('socialBookingForm'),
    socDateInput: document.getElementById('socDateInput'),
    socGuestsInput: document.getElementById('socGuestsInput'),
    socAreaInput: document.getElementById('socAreaInput'),
    socMenuInput: document.getElementById('socMenuInput'),
    socSlotGrid: document.getElementById('socSlotGrid'),
    socGuestName: document.getElementById('socGuestName'),
    socGuestPhone: document.getElementById('socGuestPhone'),
    socMessageInput: document.getElementById('socMessageInput'),
    socFormError: document.getElementById('socFormError'),
    socSubmitBtn: document.getElementById('socSubmitBtn'),

    socialOutputEmpty: document.getElementById('socialOutputEmpty'),
    socialOutputWrap: document.getElementById('socialOutputWrap'),
    guestBubbleMeta: document.getElementById('guestBubbleMeta'),
    guestBubbleLang: document.getElementById('guestBubbleLang'),
    guestBubbleBody: document.getElementById('guestBubbleBody'),
    assistantBubbleMeta: document.getElementById('assistantBubbleMeta'),
    assistantBubbleCode: document.getElementById('assistantBubbleCode'),
    assistantBubbleBody: document.getElementById('assistantBubbleBody'),
    trSummaryKv: document.getElementById('trSummaryKv'),
    socGoPanelBtn: document.getElementById('socGoPanelBtn'),

    dirForm: document.getElementById('directBookingForm'),
    dirDateInput: document.getElementById('dirDateInput'),
    dirGuestsInput: document.getElementById('dirGuestsInput'),
    dirAreaInput: document.getElementById('dirAreaInput'),
    dirMenuInput: document.getElementById('dirMenuInput'),
    dirSlotGrid: document.getElementById('dirSlotGrid'),
    dirGuestName: document.getElementById('dirGuestName'),
    dirGuestPhone: document.getElementById('dirGuestPhone'),
    dirGuestNote: document.getElementById('dirGuestNote'),
    dirFormError: document.getElementById('dirFormError'),
    dirReceiptEmpty: document.getElementById('dirReceiptEmpty'),
    dirReceiptWrap: document.getElementById('dirReceiptWrap'),
    dirReceiptKv: document.getElementById('dirReceiptKv'),
    dirGoPanelBtn: document.getElementById('dirGoPanelBtn'),
  };

  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2600);
  }

  function formatTL(val) {
    return Math.round(Number(val) || 0).toLocaleString('tr-TR') + ' ₺';
  }

  function buildUpcomingDates(selectEl) {
    if (!selectEl) return;
    var baseIso = S.getTodayIso();
    var parts = baseIso.split('-');
    var baseUtc = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    var daysTr = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    var monthsTr = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    var opts = [];
    for (var i = 0; i < 8; i++) {
      var d = new Date(baseUtc.getTime() + i * 86400000);
      var iso = d.toISOString().slice(0, 10);
      var prefix = i === 0 ? 'Bugün' : (i === 1 ? 'Yarın' : daysTr[d.getUTCDay()]);
      var label = prefix + ' (' + d.getUTCDate() + ' ' + monthsTr[d.getUTCMonth()] + ')';
      opts.push('<option value="' + iso + '">' + label + '</option>');
    }
    selectEl.innerHTML = opts.join('');
  }

  function renderMenus() {
    var sandbox = S.loadSandbox();
    var activeMenus = (sandbox.menuler || []).filter(function (m) {
      return m.aktif !== false;
    });
    var html = '<option value="">Masada Seçilecek (Standart ' + formatTL(S.DEFAULT_COVER_ESTIMATE_TL) + ' / kişi tahmini)</option>';
    activeMenus.forEach(function (m) {
      html += '<option value="' + S.escapeHtml(m.menu_id) + '">' + S.escapeHtml(m.menu_adi) + ' (' + formatTL(m.fiyat_tl) + ' / kişi)</option>';
    });
    var prevSoc = el.socMenuInput ? el.socMenuInput.value : '';
    var prevDir = el.dirMenuInput ? el.dirMenuInput.value : '';
    if (el.socMenuInput) {
      el.socMenuInput.innerHTML = html;
      if (prevSoc) el.socMenuInput.value = prevSoc;
    }
    if (el.dirMenuInput) {
      el.dirMenuInput.innerHTML = html;
      if (prevDir) el.dirMenuInput.value = prevDir;
    }
  }

  function renderHeader() {
    var sandbox = S.loadSandbox();
    var sess = S.getSession();
    var restName = (sandbox && sandbox.ayarlar && sandbox.ayarlar.restoran_adi) || sess.salonName || 'Canlı Restoran Demosu';
    if (el.restSalonTitle) el.restSalonTitle.textContent = restName;
    if (el.restBrandInitials) el.restBrandInitials.textContent = S.computeInitials(restName, 'MR');
    document.title = restName + ' · Çok Dilli Restoran Demosu';

    var isFull = sandbox && sandbox.ayarlar && sandbox.ayarlar.durum === 'dolu';
    if (el.restOpenBadge) {
      el.restOpenBadge.textContent = isFull ? 'Bu Akşam Dolu / Kapalı' : 'Rezervasyona Açık';
      el.restOpenBadge.className = 'pill-badge ' + (isFull ? 'is-full' : 'is-open');
    }
    var panelUrl = S.getUrl('panel');
    if (el.topPanelLink) el.topPanelLink.href = panelUrl;
    if (el.socGoPanelBtn) el.socGoPanelBtn.href = panelUrl;
    if (el.dirGoPanelBtn) el.dirGoPanelBtn.href = panelUrl;
  }

  function renderSlots(gridEl, dateIso, guests, area, selectedTime, onPick) {
    if (!gridEl) return;
    var sandbox = S.loadSandbox();
    var isFull = sandbox && sandbox.ayarlar && sandbox.ayarlar.durum === 'dolu';
    var chosenAvailable = false;
    var buttons = TIME_SLOTS.map(function (t) {
      var free = !isFull && Boolean(S.findAvailableTable(sandbox, dateIso, t, guests, area));
      var active = free && t === selectedTime;
      if (active) chosenAvailable = true;
      return (
        '<button type="button" class="slot-btn ' + (active ? 'active' : '') + '" data-time="' + t + '"' + (!free ? ' disabled title="Bu saatte uygun masa dolu"' : '') + '>' +
        t +
        '</button>'
      );
    });
    gridEl.innerHTML = buttons.join('');
    if (!chosenAvailable) {
      var firstEnabled = gridEl.querySelector('.slot-btn:not([disabled])');
      if (firstEnabled) {
        onPick(firstEnabled.getAttribute('data-time'));
        firstEnabled.classList.add('active');
      }
    }
  }

  function refreshMessageTemplate(forcePresetFields) {
    var preset = PRESET_GUESTS[appState.lang] || PRESET_GUESTS.en;
    var sandbox = S.loadSandbox();
    var menuId = el.socMenuInput ? el.socMenuInput.value : '';
    var menuObj = menuId ? (sandbox.menuler || []).find(function (m) { return m.menu_id === menuId; }) : null;
    var dateText = el.socDateInput && el.socDateInput.options[el.socDateInput.selectedIndex]
      ? el.socDateInput.options[el.socDateInput.selectedIndex].textContent
      : 'Bugün';
    var guests = Number(el.socGuestsInput ? el.socGuestsInput.value : 4) || 4;
    var area = el.socAreaInput ? el.socAreaInput.value : 'Teras';

    if (forcePresetFields) {
      if (el.socGuestName) el.socGuestName.value = preset.name;
      if (el.socGuestPhone) el.socGuestPhone.value = preset.phone;
      appState.msgManuallyEdited = false;
    }

    if (el.socMessageInput) {
      var langMeta = S.LANG_META[appState.lang] || S.LANG_META.tr;
      el.socMessageInput.setAttribute('dir', langMeta.dir);
      if (!appState.msgManuallyEdited) {
        el.socMessageInput.value = preset.msg(dateText, appState.socTime, guests, area, menuObj);
      }
    }
  }

  function refreshAllSlots() {
    renderSlots(
      el.socSlotGrid,
      el.socDateInput ? el.socDateInput.value : S.getTodayIso(),
      Number(el.socGuestsInput ? el.socGuestsInput.value : 4),
      el.socAreaInput ? el.socAreaInput.value : 'Teras',
      appState.socTime,
      function (t) { appState.socTime = t; }
    );
    renderSlots(
      el.dirSlotGrid,
      el.dirDateInput ? el.dirDateInput.value : S.getTodayIso(),
      Number(el.dirGuestsInput ? el.dirGuestsInput.value : 4),
      el.dirAreaInput ? el.dirAreaInput.value : 'Teras',
      appState.dirTime,
      function (t) { appState.dirTime = t; }
    );
  }

  function buildKvHtml(items) {
    return items.map(function (it) {
      return '<div class="kv-row"><span>' + S.escapeHtml(it[0]) + '</span><strong>' + S.escapeHtml(it[1]) + '</strong></div>';
    }).join('');
  }

  function bindEvents() {
    el.modeTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var mode = tab.getAttribute('data-mode');
        appState.mode = mode;
        el.modeTabs.forEach(function (t) {
          var act = t === tab;
          t.classList.toggle('active', act);
          t.setAttribute('aria-selected', act ? 'true' : 'false');
        });
        if (el.tabSocial) el.tabSocial.classList.toggle('hidden', mode !== 'social');
        if (el.tabDirect) el.tabDirect.classList.toggle('hidden', mode !== 'direct');
      });
    });

    if (el.channelRow) {
      el.channelRow.addEventListener('click', function (e) {
        var btn = e.target.closest('.chip-btn');
        if (!btn) return;
        appState.channel = btn.getAttribute('data-channel');
        el.channelRow.querySelectorAll('.chip-btn').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    }

    if (el.langRow) {
      el.langRow.addEventListener('click', function (e) {
        var btn = e.target.closest('.chip-btn');
        if (!btn) return;
        appState.lang = btn.getAttribute('data-lang');
        el.langRow.querySelectorAll('.chip-btn').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        refreshMessageTemplate(true);
      });
    }

    [el.socDateInput, el.socGuestsInput, el.socAreaInput, el.socMenuInput].forEach(function (node) {
      if (!node) return;
      node.addEventListener('change', function () {
        refreshAllSlots();
        refreshMessageTemplate(false);
      });
    });

    [el.dirDateInput, el.dirGuestsInput, el.dirAreaInput].forEach(function (node) {
      if (!node) return;
      node.addEventListener('change', refreshAllSlots);
    });

    if (el.socMessageInput) {
      el.socMessageInput.addEventListener('input', function () {
        appState.msgManuallyEdited = true;
      });
    }

    if (el.socSlotGrid) {
      el.socSlotGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('.slot-btn');
        if (!btn || btn.disabled) return;
        appState.socTime = btn.getAttribute('data-time');
        refreshAllSlots();
        refreshMessageTemplate(false);
      });
    }

    if (el.dirSlotGrid) {
      el.dirSlotGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('.slot-btn');
        if (!btn || btn.disabled) return;
        appState.dirTime = btn.getAttribute('data-time');
        refreshAllSlots();
      });
    }

    if (el.socForm) {
      el.socForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (el.socFormError) el.socFormError.classList.add('hidden');

        var sandbox = S.loadSandbox();
        var guests = Number(el.socGuestsInput.value) || 4;
        var dateIso = el.socDateInput.value;
        var area = el.socAreaInput.value;
        var menuId = el.socMenuInput.value;
        var menuObj = menuId ? (sandbox.menuler || []).find(function (m) { return m.menu_id === menuId; }) : null;
        var preset = PRESET_GUESTS[appState.lang] || PRESET_GUESTS.en;
        var langMeta = S.LANG_META[appState.lang] || S.LANG_META.tr;
        var chanMeta = S.CHANNEL_META[appState.channel] || S.CHANNEL_META.instagram;
        var guestName = (el.socGuestName.value || '').trim();
        var guestPhone = (el.socGuestPhone.value || '').trim();
        var rawMsg = (el.socMessageInput.value || '').trim();

        var tentativeCode = 'RZ-';
        var result = S.addReservation({
          musteri_adi: guestName,
          musteri_telefon: guestPhone,
          kanal: appState.channel,
          dil: appState.lang,
          orijinal_mesaj: rawMsg,
          turkce_ozet: '',
          kisi_sayisi: guests,
          tarih: dateIso,
          saat: appState.socTime,
          bolge: area,
          menu_id: menuId,
          notlar: appState.channel === 'reels_dm' ? 'IG Reels MENÜ yorumundan DM ile geldi' : '',
        });

        if (!result || !result.ok) {
          if (el.socFormError) {
            el.socFormError.textContent = (result && result.error) || 'Rezervasyon oluşturulamadı.';
            el.socFormError.classList.remove('hidden');
          }
          return;
        }

        var row = result.rezervasyon;
        var trSummary = preset.trSummary(guests, area, menuObj, row.onay_kodu, row.masa_kodu);
        var updatedSandbox = S.loadSandbox();
        var savedRow = (updatedSandbox.rezervasyonlar || []).find(function (r) {
          return r.rezervasyon_id === row.rezervasyon_id;
        });
        if (savedRow) {
          savedRow.turkce_ozet = trSummary;
          S.saveSandbox(updatedSandbox);
        }

        var salonName = (updatedSandbox.ayarlar && updatedSandbox.ayarlar.restoran_adi) || 'Restoran';
        var replyText = preset.reply(salonName, row.onay_kodu, dateIso, appState.socTime, guests, area, row.masa_kodu, menuObj);

        if (el.socialOutputEmpty) el.socialOutputEmpty.classList.add('hidden');
        if (el.socialOutputWrap) el.socialOutputWrap.classList.remove('hidden');

        if (el.guestBubbleMeta) el.guestBubbleMeta.textContent = chanMeta.label + ' · ' + guestName;
        if (el.guestBubbleLang) el.guestBubbleLang.textContent = langMeta.flag + ' ' + langMeta.nativeLabel;
        if (el.guestBubbleBody) {
          el.guestBubbleBody.setAttribute('dir', langMeta.dir);
          el.guestBubbleBody.textContent = rawMsg;
        }
        if (el.assistantBubbleMeta) el.assistantBubbleMeta.textContent = salonName + ' Asistanı (' + langMeta.label + ' yanıt)';
        if (el.assistantBubbleCode) el.assistantBubbleCode.textContent = '#' + row.onay_kodu;
        if (el.assistantBubbleBody) {
          el.assistantBubbleBody.setAttribute('dir', langMeta.dir);
          el.assistantBubbleBody.textContent = replyText;
        }

        if (el.trSummaryKv) {
          el.trSummaryKv.innerHTML = buildKvHtml([
            ['Onay Kodu & Masa', row.onay_kodu + ' · ' + row.bolge + ' (' + row.masa_kodu + ')'],
            ['Kanal & Algılanan Dil', chanMeta.label + ' · ' + langMeta.flag + ' ' + langMeta.label],
            ['Tarih · Saat · Kişi', row.tarih + ' · ' + row.saat + '–' + row.bitis_saat + ' · ' + row.kisi_sayisi + ' Kişi'],
            ['Ön Menü / Tahmini Ciro', row.on_menu_adi + ' · ' + formatTL(row.tutar_tl)],
            ['Türkçe Özeti', trSummary],
          ]);
        }

        if (el.socGoPanelBtn) el.socGoPanelBtn.href = S.getUrl('panel');
        refreshAllSlots();
        showToast('Rezervasyon oluşturuldu ve yönetici paneline Türkçe işlendi');
      });
    }

    if (el.dirForm) {
      el.dirForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (el.dirFormError) el.dirFormError.classList.add('hidden');

        var guests = Number(el.dirGuestsInput.value) || 4;
        var dateIso = el.dirDateInput.value;
        var area = el.dirAreaInput.value;
        var menuId = el.dirMenuInput.value;
        var guestName = (el.dirGuestName.value || '').trim();
        var guestPhone = (el.dirGuestPhone.value || '').trim();
        var guestNote = (el.dirGuestNote.value || '').trim();

        var result = S.addReservation({
          musteri_adi: guestName,
          musteri_telefon: guestPhone,
          kanal: 'web',
          dil: 'tr',
          orijinal_mesaj: 'Doğrudan web rezervasyon ekranından oluşturuldu.',
          turkce_ozet: area + ' bölgesinde ' + guests + ' kişilik doğrudan web rezervasyonu.' + (guestNote ? ' Not: ' + guestNote : ''),
          kisi_sayisi: guests,
          tarih: dateIso,
          saat: appState.dirTime,
          bolge: area,
          menu_id: menuId,
          notlar: guestNote,
        });

        if (!result || !result.ok) {
          if (el.dirFormError) {
            el.dirFormError.textContent = (result && result.error) || 'Rezervasyon oluşturulamadı.';
            el.dirFormError.classList.remove('hidden');
          }
          return;
        }

        var row = result.rezervasyon;
        if (el.dirReceiptEmpty) el.dirReceiptEmpty.classList.add('hidden');
        if (el.dirReceiptWrap) el.dirReceiptWrap.classList.remove('hidden');
        if (el.dirReceiptKv) {
          el.dirReceiptKv.innerHTML = buildKvHtml([
            ['Onay Kodu', row.onay_kodu],
            ['Misafir', row.musteri_adi + ' (' + row.musteri_telefon + ')'],
            ['Bölge & Masa', row.bolge + ' · ' + row.masa_kodu + ' (' + row.kisi_sayisi + ' Kişi)'],
            ['Tarih & Saat', row.tarih + ' · ' + row.saat + ' – ' + row.bitis_saat],
            ['Seçilen Menü', row.on_menu_adi],
            ['Tahmini / Ön Sipariş', formatTL(row.tutar_tl) + ' (%0 Komisyon)'],
          ]);
        }

        if (el.dirGoPanelBtn) el.dirGoPanelBtn.href = S.getUrl('panel');
        refreshAllSlots();
        showToast('Masa ayırtıldı ve yönetici paneline eklendi');
      });
    }

    function syncFromSandbox() {
      renderHeader();
      renderMenus();
      refreshAllSlots();
    }

    window.addEventListener('focus', syncFromSandbox);
    window.addEventListener('storage', function (ev) {
      if (ev.key && ev.key.indexOf('mr_rest_sandbox_') === 0) syncFromSandbox();
    });
  }

  (async function bootstrap() {
    var sess = await S.init('demo');
    if (sess.isTimedDemo && !sess.active) return;

    buildUpcomingDates(el.socDateInput);
    buildUpcomingDates(el.dirDateInput);
    renderMenus();
    renderHeader();
    refreshAllSlots();
    refreshMessageTemplate(true);
    bindEvents();
  })();
})();
