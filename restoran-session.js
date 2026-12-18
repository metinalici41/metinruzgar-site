(function (global) {
  'use strict';

  var VERIFY_ENDPOINT = 'https://n8n.metinruzgar.com/webhook/metinruzgar-demo-dogrula';
  var STORAGE_PREFIX = 'mr_rest_sandbox_';
  var HOME_DEMO_URL = 'https://metinruzgar.com/#demo-hesap';

  var DEFAULT_TABLES = [
    { table_code: 'T-01', area: 'Teras', min_guests: 2, max_guests: 4, note: 'Boğaz / Manzara Köşesi' },
    { table_code: 'T-02', area: 'Teras', min_guests: 4, max_guests: 8, note: 'Büyük Teras Masası' },
    { table_code: 'B-01', area: 'Bahçe', min_guests: 2, max_guests: 4, note: 'Bahçe Çardak' },
    { table_code: 'B-02', area: 'Bahçe', min_guests: 4, max_guests: 8, note: 'Aile Bahçe Masası' },
    { table_code: 'M-01', area: 'İç Mekan', min_guests: 1, max_guests: 2, note: 'Cam Kenarı' },
    { table_code: 'M-02', area: 'İç Mekan', min_guests: 2, max_guests: 4, note: 'Salon Orta' },
    { table_code: 'M-03', area: 'İç Mekan', min_guests: 3, max_guests: 6, note: 'Salon Loca' },
    { table_code: 'M-04', area: 'İç Mekan', min_guests: 6, max_guests: 12, note: 'VIP / Grup Masası' },
  ];

  var DEFAULT_MENUS = [
    {
      menu_id: 'karisik_izgara',
      menu_adi: 'Karışık Izgara Şef Menüsü',
      fiyat_tl: 950,
      aciklama_tr: 'Başlangıç mezeleri, kuzu şiş, dana lokum, ızgara sebze ve baklava',
      ozellik: 'Helal · Şef Önerisi',
      aktif: true,
    },
    {
      menu_id: 'deniz_urunleri',
      menu_adi: 'Deniz Ürünleri & Meze Seti',
      fiyat_tl: 1350,
      aciklama_tr: 'Soğuk deniz mezeleri, karides güveç, ızgara levrek ve günün tatlısı',
      ozellik: 'Glutensiz Alternatifli',
      aktif: true,
    },
    {
      menu_id: 'kuzu_tandir',
      menu_adi: 'Kuzu Tandır Özel Menü',
      fiyat_tl: 1150,
      aciklama_tr: 'Ağır ateşte pişmiş kuzu tandır, iç pilav, süzme mercimek ve künefe',
      ozellik: 'Helal · İmza Lezzet',
      aktif: true,
    },
    {
      menu_id: 'tasting_kokteyl',
      menu_adi: 'Serpme Tadım & İmza Kokteyl',
      fiyat_tl: 850,
      aciklama_tr: 'Paylaşımlı sıcak/soğuk tabaklar ve alkolsüz/alkollü imza kokteyl eşleşmesi',
      ozellik: 'Akşam Buluşmaları',
      aktif: true,
    },
    {
      menu_id: 'vejetaryen_akdeniz',
      menu_adi: 'Vejetaryen Akdeniz Menüsü',
      fiyat_tl: 750,
      aciklama_tr: 'Zeytinyağlı seçki, közlenmiş sebze tabağı, taş fırın pide ve meyve',
      ozellik: 'Vegan & Glutensiz Opsiyonlu',
      aktif: true,
    },
  ];

  var DEFAULT_COVER_ESTIMATE_TL = 900;

  var LANG_META = {
    en: { code: 'en', label: 'İngilizce', nativeLabel: 'English', flag: '🇬🇧', dir: 'ltr' },
    ar: { code: 'ar', label: 'Arapça', nativeLabel: 'العربية', flag: '🇸🇦', dir: 'rtl' },
    ru: { code: 'ru', label: 'Rusça', nativeLabel: 'Русский', flag: '🇷🇺', dir: 'ltr' },
    de: { code: 'de', label: 'Almanca', nativeLabel: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
    tr: { code: 'tr', label: 'Türkçe', nativeLabel: 'Türkçe', flag: '🇹🇷', dir: 'ltr' },
  };

  var CHANNEL_META = {
    instagram: { code: 'instagram', label: 'Instagram DM' },
    whatsapp: { code: 'whatsapp', label: 'WhatsApp' },
    reels_dm: { code: 'reels_dm', label: 'IG Yorum → DM' },
    web: { code: 'web', label: 'Hızlı Web Rezervasyon' },
  };

  var sessionState = {
    initialized: false,
    mode: 'preview', // 'timed' | 'preview'
    active: true,
    expired: false,
    reason: '',
    dk: '',
    fullName: '',
    salonName: 'Örnek Restoran',
    expiresAt: '',
    expiresAtMs: 0,
    serverOffsetMs: 0,
    remainingSeconds: 0,
    timerId: null,
  };

  function getTodayIso() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Istanbul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      var map = {};
      parts.forEach(function (p) {
        map[p.type] = p.value;
      });
      if (map.year && map.month && map.day) {
        return map.year + '-' + map.month + '-' + map.day;
      }
    } catch (_e) {}
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function computeInitials(name, fallback) {
    var parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return fallback || 'MR';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function timeToMins(hhmm) {
    var p = String(hhmm || '19:00').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  }

  function minsToTime(mins) {
    var m = ((Number(mins) || 0) % (24 * 60) + 24 * 60) % (24 * 60);
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  function getStorageKey() {
    return STORAGE_PREFIX + (sessionState.mode === 'timed' && sessionState.dk ? sessionState.dk : 'preview');
  }

  function isActiveReservationStatus(status) {
    return status === 'confirmed' || status === 'teyitli' || status === 'completed';
  }

  function findAvailableTable(sandbox, dateIso, startTime, partySize, areaPref) {
    var tables = Array.isArray(sandbox.masalar) ? sandbox.masalar : clone(DEFAULT_TABLES);
    var reservations = Array.isArray(sandbox.rezervasyonlar) ? sandbox.rezervasyonlar : [];
    var reqStart = timeToMins(startTime);
    var reqEnd = reqStart + Number(sandbox.ayarlar?.oturma_dk || 120);
    var guests = Math.max(1, Number(partySize) || 2);

    var busyTables = {};
    reservations.forEach(function (r) {
      if (r.tarih !== dateIso || !isActiveReservationStatus(r.durum)) return;
      var rStart = timeToMins(r.saat);
      var rEnd = timeToMins(r.bitis_saat || minsToTime(rStart + 120));
      if (reqStart < rEnd && reqEnd > rStart && r.masa_kodu) {
        busyTables[String(r.masa_kodu)] = true;
      }
    });

    var candidates = tables.filter(function (t) {
      if (busyTables[String(t.table_code)]) return false;
      if (areaPref && t.area !== areaPref) return false;
      return guests <= Number(t.max_guests || 12);
    });

    if (candidates.length === 0 && areaPref) {
      return null;
    }

    candidates.sort(function (a, b) {
      return Number(a.max_guests) - Number(b.max_guests);
    });
    return candidates[0] || null;
  }

  function recomputeSummaries(sandbox, opts) {
    if (!sandbox) return sandbox;
    var options = opts || {};
    var areaFilter = options.area || '';
    var channelFilter = options.channel || '';

    var allRes = Array.isArray(sandbox.rezervasyonlar) ? sandbox.rezervasyonlar : [];
    var tables = Array.isArray(sandbox.masalar) ? sandbox.masalar : clone(DEFAULT_TABLES);

    var scoped = allRes.filter(function (r) {
      if (areaFilter && r.bolge !== areaFilter) return false;
      if (channelFilter && r.kanal !== channelFilter) return false;
      return true;
    });

    var toplamCiro = 0;
    var aktifRezervasyon = 0;
    var toplamMisafir = 0;
    var teyitliAdet = 0;
    var tamamlananAdet = 0;
    var iptalNoshowAdet = 0;

    var areaBuckets = {};
    var channelLangBuckets = {};
    var menuBuckets = {};
    var activeTableMap = {};

    scoped.forEach(function (r) {
      if (r.durum === 'cancelled' || r.durum === 'no_show') {
        iptalNoshowAdet += 1;
        return;
      }

      var tutar = Number(r.tutar_tl || 0);
      var kisi = Number(r.kisi_sayisi || 0);
      toplamCiro += tutar;
      aktifRezervasyon += 1;
      toplamMisafir += kisi;

      if (r.durum === 'teyitli' || r.teyit_durumu === 'teyit_edildi') {
        teyitliAdet += 1;
      }
      if (r.durum === 'completed') {
        tamamlananAdet += 1;
      }

      if (r.masa_kodu && !activeTableMap[String(r.masa_kodu)]) {
        activeTableMap[String(r.masa_kodu)] = r;
      }

      var bolgeKey = r.bolge || 'İç Mekan';
      if (!areaBuckets[bolgeKey]) {
        areaBuckets[bolgeKey] = { bolge: bolgeKey, rezervasyon: 0, misafir: 0, ciro: 0 };
      }
      areaBuckets[bolgeKey].rezervasyon += 1;
      areaBuckets[bolgeKey].misafir += kisi;
      areaBuckets[bolgeKey].ciro += tutar;

      var langInfo = LANG_META[r.dil] || LANG_META.tr;
      var chanInfo = CHANNEL_META[r.kanal] || CHANNEL_META.whatsapp;
      var clKey = chanInfo.code + '_' + langInfo.code;
      if (!channelLangBuckets[clKey]) {
        channelLangBuckets[clKey] = {
          kanal_label: chanInfo.label,
          dil_label: langInfo.flag + ' ' + langInfo.label,
          adet: 0,
          ciro: 0,
        };
      }
      channelLangBuckets[clKey].adet += 1;
      channelLangBuckets[clKey].ciro += tutar;

      var menuName = r.on_menu_adi || 'Masada Seçilecek (Standart Masa Cirosu)';
      if (!menuBuckets[menuName]) {
        menuBuckets[menuName] = { menu_adi: menuName, kisi: 0, ciro: 0 };
      }
      menuBuckets[menuName].kisi += kisi;
      menuBuckets[menuName].ciro += tutar;
    });

    var out = clone(sandbox);
    out.rezervasyonlar = scoped.slice().sort(function (a, b) {
      var da = (b.olusturma || '') + '|' + (b.tarih || '') + ' ' + (b.saat || '');
      var db = (a.olusturma || '') + '|' + (a.tarih || '') + ' ' + (a.saat || '');
      return da.localeCompare(db);
    });

    out.masa_durumlari = tables.map(function (t) {
      var booking = activeTableMap[String(t.table_code)] || null;
      return {
        table_code: t.table_code,
        area: t.area,
        min_guests: t.min_guests,
        max_guests: t.max_guests,
        note: t.note,
        rezerve: Boolean(booking),
        booking: booking,
      };
    });

    out.bolge_ozeti = Object.keys(areaBuckets)
      .map(function (k) { return areaBuckets[k]; })
      .sort(function (a, b) { return b.ciro - a.ciro; });

    out.kanal_dil_ozeti = Object.keys(channelLangBuckets)
      .map(function (k) { return channelLangBuckets[k]; })
      .sort(function (a, b) { return b.adet - a.adet; });

    out.menu_dagilimi = Object.keys(menuBuckets)
      .map(function (k) { return menuBuckets[k]; })
      .sort(function (a, b) { return b.ciro - a.ciro; });

    out.ozet = {
      toplam_ciro: toplamCiro,
      aktif_rezervasyon: aktifRezervasyon,
      toplam_misafir: toplamMisafir,
      teyitli_adet: teyitliAdet,
      tamamlanan_adet: tamamlananAdet,
      iptal_noshow_adet: iptalNoshowAdet,
      toplam_kayit: scoped.length,
      dolu_masa_sayisi: Object.keys(activeTableMap).length,
      toplam_masa_sayisi: tables.length,
    };
    return out;
  }

  function buildInitialSandbox() {
    var restName = sessionState.salonName || 'Örnek Restoran';
    var base = {
      version: 1,
      dk: sessionState.dk || 'preview',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ayarlar: {
        restoran_adi: restName,
        sahibi_adi: sessionState.fullName || 'Yönetici',
        durum: 'acik', // 'acik' | 'dolu'
        oturma_dk: 120,
        acilis: '11:00',
        kapanis: '23:30',
      },
      masalar: clone(DEFAULT_TABLES),
      menuler: clone(DEFAULT_MENUS),
      rezervasyonlar: [],
    };
    return recomputeSummaries(base);
  }

  function loadSandbox() {
    try {
      var raw = global.localStorage.getItem(getStorageKey());
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.rezervasyonlar)) {
          if (sessionState.salonName) {
            parsed.ayarlar = parsed.ayarlar || {};
            parsed.ayarlar.restoran_adi = sessionState.salonName;
          }
          return recomputeSummaries(parsed);
        }
      }
    } catch (_err) {}
    var fresh = buildInitialSandbox();
    saveSandbox(fresh);
    return fresh;
  }

  function saveSandbox(sandbox) {
    if (!sandbox) return sandbox;
    var toStore = clone(sandbox);
    toStore.updatedAt = new Date().toISOString();
    var normalized = recomputeSummaries(toStore);
    try {
      global.localStorage.setItem(getStorageKey(), JSON.stringify(normalized));
    } catch (_err) {}
    return normalized;
  }

  function addReservation(input) {
    var sandbox = loadSandbox();
    if (!sandbox) return { ok: false, error: 'Oturum yüklenemedi.' };
    if (sandbox.ayarlar && sandbox.ayarlar.durum === 'dolu') {
      return {
        ok: false,
        error: 'İşletme şu an yönetici panelinden "Bu Akşam Dolu / Rezervasyon Kapalı" moduna alındı.',
      };
    }

    var guests = Math.max(1, Number(input.kisi_sayisi) || 2);
    var dateIso = input.tarih || getTodayIso();
    var startTime = input.saat || '20:00';
    var area = input.bolge || 'Teras';

    var table = findAvailableTable(sandbox, dateIso, startTime, guests, area);
    if (!table) {
      return {
        ok: false,
        error: area + ' bölgesinde ' + dateIso + ' ' + startTime + ' için ' + guests + ' kişilik uygun masa doludur. Lütfen farklı bir saat veya bölge seçin.',
      };
    }

    var menuObj = null;
    if (input.menu_id) {
      menuObj = (sandbox.menuler || []).find(function (m) {
        return m.menu_id === input.menu_id && m.aktif !== false;
      });
    }

    var unitPrice = menuObj ? Number(menuObj.fiyat_tl || 0) : DEFAULT_COVER_ESTIMATE_TL;
    var totalTutar = unitPrice * guests;
    var code = 'RZ-' + String(Math.floor(40000 + Math.random() * 59000));
    var endTime = minsToTime(timeToMins(startTime) + Number(sandbox.ayarlar?.oturma_dk || 120));

    var lang = LANG_META[input.dil] ? input.dil : 'tr';
    var channel = CHANNEL_META[input.kanal] ? input.kanal : 'instagram';

    var row = {
      rezervasyon_id: code,
      onay_kodu: code,
      musteri_adi: String(input.musteri_adi || 'Misafir').trim(),
      musteri_telefon: String(input.musteri_telefon || '').trim(),
      kanal: channel,
      dil: lang,
      orijinal_mesaj: String(input.orijinal_mesaj || '').trim(),
      turkce_ozet: String(input.turkce_ozet || '').trim(),
      kisi_sayisi: guests,
      tarih: dateIso,
      saat: startTime,
      bitis_saat: endTime,
      bolge: area,
      masa_kodu: table.table_code,
      on_menu_id: menuObj ? menuObj.menu_id : '',
      on_menu_adi: menuObj ? menuObj.menu_adi : 'Masada Seçilecek (Standart Masa Cirosu)',
      tutar_tl: totalTutar,
      durum: 'confirmed',
      teyit_durumu: 'bekliyor',
      yorum_durumu: 'bekliyor',
      notlar: String(input.notlar || '').trim(),
      olusturma: new Date().toISOString(),
    };

    sandbox.rezervasyonlar.unshift(row);
    saveSandbox(sandbox);
    return {
      ok: true,
      rezervasyon: row,
      table: table,
    };
  }

  function formatCountdown(secs) {
    var s = Math.max(0, Math.floor(Number(secs) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function getUrl(page) {
    var cleanPage = page === 'panel' ? 'restoran-panel' : 'restoran-demo';
    if (sessionState.dk) {
      return '/' + cleanPage + '?dk=' + encodeURIComponent(sessionState.dk);
    }
    return '/' + cleanPage + '?preview=1';
  }

  function stopCountdown() {
    if (sessionState.timerId) {
      global.clearInterval(sessionState.timerId);
      sessionState.timerId = null;
    }
  }

  function getRemainingSeconds() {
    if (!sessionState.expiresAtMs) return 0;
    var serverNow = Date.now() + sessionState.serverOffsetMs;
    return Math.max(0, Math.floor((sessionState.expiresAtMs - serverNow) / 1000));
  }

  function showExpiredScreen(opts) {
    if (sessionState.expired && global.document.getElementById('demoExpiredOverlay')) return;
    sessionState.active = false;
    sessionState.expired = true;
    stopCountdown();

    var info = opts || {};
    var reason = info.reason || sessionState.reason || 'expired';
    var namePart = sessionState.salonName && sessionState.salonName !== 'Örnek Restoran'
      ? escapeHtml(sessionState.salonName) + ' için açılan '
      : '';
    var heading = reason === 'not_found' || reason === 'invalid_key'
      ? 'Demo Linki Geçersiz veya Süresi Dolmuş'
      : '30 Dakikalık Demo Süresi Sona Erdi';
    var bodyText = reason === 'not_found' || reason === 'invalid_key'
      ? 'Bu restoran demo bağlantısı bulunamadı ya da geçerlilik süresini tamamladı. Ana sayfadan birkaç saniyede yeni bir 30 dakikalık canlı demo oturumu başlatabilirsiniz.'
      : namePart + 'geçici canlı restoran demo oturumu 30 dakika sonunda otomatik olarak pasif duruma geçirildi. Denemeye devam etmek için yeni bir demo talebi oluşturabilirsiniz.';

    var existing = global.document.getElementById('demoExpiredOverlay');
    if (existing) existing.remove();

    var overlay = global.document.createElement('div');
    overlay.id = 'demoExpiredOverlay';
    overlay.className = 'demo-expired-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML =
      '<div class="demo-expired-card">' +
      '<div class="demo-expired-badge">⏱️ SÜRE DOLDU</div>' +
      '<h2>' + escapeHtml(heading) + '</h2>' +
      '<p>' + bodyText + '</p>' +
      '<div class="demo-expired-actions">' +
      '<a href="' + HOME_DEMO_URL + '" class="demo-expired-cta">Yeni Demo Talebi Oluştur →</a>' +
      '<a href="https://metinruzgar.com" class="demo-expired-secondary">metinruzgar.com Ana Sayfa</a>' +
      '</div>' +
      '</div>';

    global.document.body.appendChild(overlay);
    global.document.body.style.overflow = 'hidden';

    var el = global.document.getElementById('demoCountdownText');
    if (el) el.textContent = '00:00 (Süre Doldu)';
  }

  function mountBar(currentPage) {
    var existing = global.document.getElementById('demoSessionBar');
    if (existing) existing.remove();

    var targetPage = currentPage === 'panel' ? 'demo' : 'panel';
    var targetLabel = currentPage === 'panel' ? 'Çok Dilli Misafir Ekranı →' : 'Masa Yönetici Paneline Geç →';
    var isTimed = sessionState.mode === 'timed';

    var bar = global.document.createElement('div');
    bar.id = 'demoSessionBar';
    bar.className = 'demo-session-bar';
    bar.innerHTML =
      '<div class="demo-bar-inner">' +
      '<div class="demo-bar-info">' +
      '<span class="demo-bar-dot" aria-hidden="true"></span>' +
      '<span><strong>' + escapeHtml(sessionState.salonName || 'Canlı Restoran Demosu') + '</strong> • ' +
      (isTimed ? '30 Dk Canlı Restoran Demosu' : 'Önizleme Modu') + '</span>' +
      '</div>' +
      '<div class="demo-bar-right">' +
      (isTimed
        ? '<span class="demo-bar-timer">Kalan Süre: <strong id="demoCountdownText">' + formatCountdown(getRemainingSeconds()) + '</strong></span>'
        : '<span class="demo-bar-timer">Önizleme Oturumu</span>') +
      '<a href="' + getUrl(targetPage) + '" class="demo-bar-switch">' + targetLabel + '</a>' +
      '</div>' +
      '</div>';

    global.document.body.insertBefore(bar, global.document.body.firstChild);

    if (isTimed) {
      stopCountdown();
      sessionState.timerId = global.setInterval(function () {
        var rem = getRemainingSeconds();
        sessionState.remainingSeconds = rem;
        var el = global.document.getElementById('demoCountdownText');
        if (el) el.textContent = formatCountdown(rem);
        if (rem <= 0) {
          showExpiredScreen({ reason: 'expired' });
        }
      }, 1000);
    }
  }

  async function init(currentPage) {
    if (sessionState.initialized) return cloneSession();

    var params = new URLSearchParams(global.location.search || '');
    var dk = (params.get('dk') || '').trim();
    var isPreview = params.get('preview') === '1' || !dk;

    if (!dk && isPreview) {
      sessionState.initialized = true;
      sessionState.mode = 'preview';
      sessionState.active = true;
      sessionState.salonName = (params.get('salon') || '').trim() || 'Boğaz Restoran (Demo)';
      loadSandbox();
      mountBar(currentPage);
      return cloneSession();
    }

    sessionState.mode = 'timed';
    sessionState.dk = dk;

    try {
      var res = await fetch(VERIFY_ENDPOINT + '?dk=' + encodeURIComponent(dk), {
        method: 'GET',
        cache: 'no-store',
      });
      var data = await res.json();
      sessionState.initialized = true;

      if (!data || !data.active) {
        sessionState.active = false;
        sessionState.expired = true;
        sessionState.reason = (data && data.reason) || 'expired';
        sessionState.salonName = (data && data.salonName) || '';
        showExpiredScreen({ reason: sessionState.reason });
        return cloneSession();
      }

      sessionState.active = true;
      sessionState.expired = false;
      sessionState.reason = 'active';
      sessionState.fullName = data.fullName || '';
      sessionState.salonName = data.salonName || 'Örnek Restoran';
      sessionState.expiresAt = data.expiresAt || '';
      sessionState.expiresAtMs = Date.parse(sessionState.expiresAt) || Date.now() + 30 * 60 * 1000;
      var serverNowMs = Date.parse(data.serverNow || '');
      sessionState.serverOffsetMs = Number.isFinite(serverNowMs) ? serverNowMs - Date.now() : 0;
      sessionState.remainingSeconds = Number.isFinite(Number(data.remainingSeconds))
        ? Number(data.remainingSeconds)
        : getRemainingSeconds();

      loadSandbox();
      mountBar(currentPage);
      return cloneSession();
    } catch (_err) {
      sessionState.initialized = true;
      sessionState.active = false;
      sessionState.expired = true;
      sessionState.reason = 'not_found';
      showExpiredScreen({ reason: 'not_found' });
      return cloneSession();
    }
  }

  function cloneSession() {
    return {
      mode: sessionState.mode,
      isTimedDemo: sessionState.mode === 'timed',
      active: sessionState.active,
      expired: sessionState.expired,
      reason: sessionState.reason,
      dk: sessionState.dk,
      fullName: sessionState.fullName,
      salonName: sessionState.salonName,
      expiresAt: sessionState.expiresAt,
      remainingSeconds: sessionState.remainingSeconds,
    };
  }

  global.RestoranDemoSession = {
    LANG_META: LANG_META,
    CHANNEL_META: CHANNEL_META,
    DEFAULT_COVER_ESTIMATE_TL: DEFAULT_COVER_ESTIMATE_TL,
    init: init,
    getSession: cloneSession,
    getUrl: getUrl,
    loadSandbox: loadSandbox,
    saveSandbox: saveSandbox,
    recomputeSummaries: recomputeSummaries,
    addReservation: addReservation,
    findAvailableTable: findAvailableTable,
    computeInitials: computeInitials,
    getTodayIso: getTodayIso,
    escapeHtml: escapeHtml,
  };
})(window);
