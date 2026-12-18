(function () {
  'use strict';

  var S = window.RestoranDemoSession;
  if (!S) return;

  var panelState = {
    areaFilter: '',
    editingId: null,
    reviewResId: null,
  };

  var el = {
    toast: document.getElementById('toast'),
    panelBrandInitials: document.getElementById('panelBrandInitials'),
    panelSalonTitle: document.getElementById('panelSalonTitle'),
    toggleFullBtn: document.getElementById('toggleFullBtn'),
    openMenusBtn: document.getElementById('openMenusBtn'),
    backToDemoBtn: document.getElementById('backToDemoBtn'),
    refreshPanelBtn: document.getElementById('refreshPanelBtn'),

    kpiCiroVal: document.getElementById('kpiCiroVal'),
    kpiCiroSub: document.getElementById('kpiCiroSub'),
    kpiGuestsVal: document.getElementById('kpiGuestsVal'),
    kpiGuestsSub: document.getElementById('kpiGuestsSub'),
    kpiChannelsVal: document.getElementById('kpiChannelsVal'),
    kpiChannelsSub: document.getElementById('kpiChannelsSub'),
    kpiShieldVal: document.getElementById('kpiShieldVal'),
    kpiShieldSub: document.getElementById('kpiShieldSub'),

    areaFilterRow: document.getElementById('areaFilterRow'),
    tablePlanGrid: document.getElementById('tablePlanGrid'),
    breakdownWrap: document.getElementById('breakdownWrap'),
    resCountHint: document.getElementById('resCountHint'),
    reservationsList: document.getElementById('reservationsList'),

    editResModal: document.getElementById('editResModal'),
    editResBackdrop: document.getElementById('editResBackdrop'),
    editResClose: document.getElementById('editResClose'),
    editResCancel: document.getElementById('editResCancel'),
    editResForm: document.getElementById('editResForm'),
    editStatusSelect: document.getElementById('editStatusSelect'),
    editAreaSelect: document.getElementById('editAreaSelect'),
    editPriceInput: document.getElementById('editPriceInput'),
    editNoteInput: document.getElementById('editNoteInput'),

    reviewModal: document.getElementById('reviewModal'),
    reviewBackdrop: document.getElementById('reviewBackdrop'),
    reviewClose: document.getElementById('reviewClose'),
    reviewModalMeta: document.getElementById('reviewModalMeta'),
    simHappyBtn: document.getElementById('simHappyBtn'),
    simUnhappyBtn: document.getElementById('simUnhappyBtn'),
    reviewSimOutput: document.getElementById('reviewSimOutput'),

    menusModal: document.getElementById('menusModal'),
    menusBackdrop: document.getElementById('menusBackdrop'),
    menusClose: document.getElementById('menusClose'),
    menusManageList: document.getElementById('menusManageList'),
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

  function statusInfo(durum) {
    if (durum === 'teyitli') return { label: 'Teyitlendi ✓', cls: 'ok' };
    if (durum === 'completed') return { label: 'Tamamlandı', cls: 'ok' };
    if (durum === 'cancelled') return { label: 'İptal', cls: 'danger' };
    if (durum === 'no_show') return { label: 'Gelmedi', cls: 'danger' };
    return { label: 'Onaylı', cls: 'warn' };
  }

  function renderAll() {
    var base = S.loadSandbox();
    var data = S.recomputeSummaries(base, { area: panelState.areaFilter });
    var restName = (data.ayarlar && data.ayarlar.restoran_adi) || 'Restoran Paneli';

    if (el.panelSalonTitle) el.panelSalonTitle.textContent = restName + ' · Yönetici Paneli';
    if (el.panelBrandInitials) el.panelBrandInitials.textContent = S.computeInitials(restName, 'MR');
    if (el.backToDemoBtn) el.backToDemoBtn.href = S.getUrl('demo');
    document.title = restName + ' — Masa Yönetici Paneli';

    var isFull = data.ayarlar && data.ayarlar.durum === 'dolu';
    if (el.toggleFullBtn) {
      el.toggleFullBtn.textContent = isFull ? 'Bu Akşam Dolu (Aç)' : 'Rezervasyona Açık (Kapat)';
      el.toggleFullBtn.className = 'btn btn-sm ' + (isFull ? 'btn-danger' : 'btn-ghost');
    }

    var oz = data.ozet || {};
    if (el.kpiCiroVal) el.kpiCiroVal.textContent = formatTL(oz.toplam_ciro);
    if (el.kpiCiroSub) el.kpiCiroSub.textContent = (oz.aktif_rezervasyon || 0) + ' aktif rezervasyon · %0 komisyon';
    if (el.kpiGuestsVal) el.kpiGuestsVal.textContent = (oz.toplam_misafir || 0) + ' misafir';
    if (el.kpiGuestsSub) el.kpiGuestsSub.textContent = (oz.dolu_masa_sayisi || 0) + ' / ' + (oz.toplam_masa_sayisi || 8) + ' masa rezerve';

    var kanalList = data.kanal_dil_ozeti || [];
    if (el.kpiChannelsVal) el.kpiChannelsVal.textContent = kanalList.length + ' kanal · dil';
    if (el.kpiChannelsSub) {
      el.kpiChannelsSub.textContent = kanalList.length
        ? kanalList.map(function (c) { return c.dil_label + ' (' + c.adet + ')'; }).join(' · ')
        : 'Henüz çok dilli talep yok';
    }

    if (el.kpiShieldVal) el.kpiShieldVal.textContent = (oz.teyitli_adet || 0) + ' teyitli';
    if (el.kpiShieldSub) el.kpiShieldSub.textContent = 'İptal / Gelmedi: ' + (oz.iptal_noshow_adet || 0);

    renderTables(data);
    renderBreakdown(data);
    renderReservations(data);
    renderMenusModalList(base);
  }

  function renderTables(data) {
    if (!el.tablePlanGrid) return;
    var list = (data.masa_durumlari || []).filter(function (t) {
      return !panelState.areaFilter || t.area === panelState.areaFilter;
    });
    el.tablePlanGrid.innerHTML = list.map(function (t) {
      var b = t.booking;
      var langMeta = b ? (S.LANG_META[b.dil] || S.LANG_META.tr) : null;
      return (
        '<div class="table-tile ' + (t.rezerve ? 'is-reserved' : '') + '">' +
        '<div class="table-top">' +
        '<span class="table-code">' + S.escapeHtml(t.table_code) + ' · ' + S.escapeHtml(t.area) + '</span>' +
        '<span class="table-state ' + (t.rezerve ? 'busy' : 'free') + '">' + (t.rezerve ? 'Rezerve' : 'Müsait') + '</span>' +
        '</div>' +
        (b
          ? '<div class="table-meta" style="color:var(--heading); font-weight:700;">' + S.escapeHtml(b.musteri_adi) + ' (' + b.kisi_sayisi + ' kişi)</div>' +
            '<div class="table-meta">' + S.escapeHtml(b.saat) + ' · ' + (langMeta ? langMeta.flag : '') + ' ' + formatTL(b.tutar_tl) + '</div>'
          : '<div class="table-meta">' + t.min_guests + '–' + t.max_guests + ' kişilik · ' + S.escapeHtml(t.note) + '</div>') +
        '</div>'
      );
    }).join('');
  }

  function renderBreakdown(data) {
    if (!el.breakdownWrap) return;
    var bolgeler = data.bolge_ozeti || [];
    var kanallar = data.kanal_dil_ozeti || [];
    var menuler = data.menu_dagilimi || [];

    if (!bolgeler.length && !menuler.length) {
      el.breakdownWrap.innerHTML =
        '<div class="empty-state">Henüz seçilmiş rezervasyon yok. Misafir ekranından oluşturduğunuz rezervasyonların bölge, kanal/dil ve ön menü cirosu burada anlık hesaplanır.</div>';
      return;
    }

    var rows = [];
    bolgeler.forEach(function (b) {
      rows.push('<div class="kv-row"><span>Bölge · ' + S.escapeHtml(b.bolge) + ' (' + b.misafir + ' kişi)</span><strong>' + formatTL(b.ciro) + '</strong></div>');
    });
    kanallar.forEach(function (k) {
      rows.push('<div class="kv-row"><span>Kanal · ' + S.escapeHtml(k.kanal_label) + ' (' + S.escapeHtml(k.dil_label) + ')</span><strong>' + k.adet + ' kayıt · ' + formatTL(k.ciro) + '</strong></div>');
    });
    menuler.forEach(function (m) {
      rows.push('<div class="kv-row"><span>Menü · ' + S.escapeHtml(m.menu_adi) + ' (' + m.kisi + ' kişi)</span><strong>' + formatTL(m.ciro) + '</strong></div>');
    });
    el.breakdownWrap.innerHTML = rows.join('');
  }

  function renderReservations(data) {
    if (!el.reservationsList) return;
    var list = data.rezervasyonlar || [];
    if (el.resCountHint) {
      el.resCountHint.textContent = list.length + ' kayıt · Yabancı dillerdeki mesajlar otomatik Türkçe özetlenir';
    }
    if (!list.length) {
      el.reservationsList.innerHTML =
        '<div class="empty-state">Henüz rezervasyon kaydı yok. Misafir ekranına geçip İngilizce, Arapça, Rusça, Almanca veya Türkçe bir rezervasyon oluşturduğunuzda Türkçe özeti anında burada görünecektir.</div>';
      return;
    }

    el.reservationsList.innerHTML = list.map(function (r) {
      var st = statusInfo(r.durum);
      var langMeta = S.LANG_META[r.dil] || S.LANG_META.tr;
      var chanMeta = S.CHANNEL_META[r.kanal] || S.CHANNEL_META.whatsapp;
      var trHint = r.dil !== 'tr' ? langMeta.flag + ' ' + langMeta.label + ' yazdı → Türkçe özet' : '🇹🇷 Türkçe';
      var teyitDone = r.teyit_durumu === 'teyit_edildi' || r.durum === 'teyitli';

      return (
        '<div class="res-row" data-res-id="' + S.escapeHtml(r.rezervasyon_id) + '">' +
        '<div class="res-row-top">' +
        '<div>' +
        '<div class="res-title">' + S.escapeHtml(r.musteri_adi) + ' · ' + S.escapeHtml(r.onay_kodu) + '</div>' +
        '<div class="res-tags">' +
        '<span class="tag-mini ' + st.cls + '">' + st.label + '</span>' +
        '<span class="tag-mini">' + S.escapeHtml(chanMeta.label) + '</span>' +
        '<span class="tag-mini warn">' + S.escapeHtml(trHint) + '</span>' +
        '<span class="tag-mini">' + S.escapeHtml(r.bolge) + ' · ' + S.escapeHtml(r.masa_kodu || '-') + ' · ' + r.kisi_sayisi + ' Kişi</span>' +
        '</div>' +
        '</div>' +
        '<div style="text-align:right;">' +
        '<div style="font-size:16px; font-weight:800; color:var(--emerald);">' + formatTL(r.tutar_tl) + '</div>' +
        '<div style="font-size:12px; color:var(--muted);">' + S.escapeHtml(r.tarih) + ' · ' + S.escapeHtml(r.saat) + '–' + S.escapeHtml(r.bitis_saat) + '</div>' +
        '</div>' +
        '</div>' +
        '<div style="font-size:13px; color:var(--text);">' +
        '<strong>Ön Menü:</strong> ' + S.escapeHtml(r.on_menu_adi) +
        (r.musteri_telefon ? ' · <strong>Tel:</strong> ' + S.escapeHtml(r.musteri_telefon) : '') +
        '</div>' +
        (r.turkce_ozet ? '<div style="font-size:12.5px; color:#fde68a; background:rgba(251,191,36,0.08); padding:8px 10px; border-radius:9px;"><strong>Türkçe Özet:</strong> ' + S.escapeHtml(r.turkce_ozet) + '</div>' : '') +
        (r.orijinal_mesaj && r.dil !== 'tr' ? '<div style="font-size:12px; color:var(--muted);" dir="' + langMeta.dir + '"><em>"' + S.escapeHtml(r.orijinal_mesaj) + '"</em></div>' : '') +
        (r.notlar ? '<div style="font-size:12px; color:var(--muted);">Not: ' + S.escapeHtml(r.notlar) + '</div>' : '') +
        '<div class="res-actions">' +
        '<button type="button" class="btn btn-primary btn-sm send-noshow-btn" data-id="' + S.escapeHtml(r.rezervasyon_id) + '"' + (teyitDone || r.durum === 'cancelled' ? ' disabled' : '') + '>' +
        (teyitDone ? '3s Teyit Alındı ✓' : 'No-Show Teyidi Gönder (' + langMeta.flag + ')') +
        '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm open-review-btn" data-id="' + S.escapeHtml(r.rezervasyon_id) + '">Google Yorum Kalkanı</button>' +
        '<button type="button" class="btn btn-ghost btn-sm edit-res-btn" data-id="' + S.escapeHtml(r.rezervasyon_id) + '">Düzenle</button>' +
        '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderMenusModalList(sandbox) {
    if (!el.menusManageList) return;
    var menus = sandbox.menuler || [];
    el.menusManageList.innerHTML = menus.map(function (m) {
      return (
        '<div class="res-row">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">' +
        '<div><strong style="color:var(--heading);">' + S.escapeHtml(m.menu_adi) + '</strong><div style="font-size:12px; color:var(--muted);">' + S.escapeHtml(m.ozellik) + '</div></div>' +
        '<div style="display:flex; align-items:center; gap:8px;">' +
        '<input type="number" min="0" step="50" class="menu-price-input" data-menu-id="' + S.escapeHtml(m.menu_id) + '" value="' + Number(m.fiyat_tl || 0) + '" style="width:95px; padding:6px 8px; border-radius:8px; border:1px solid var(--border); background:rgba(0,0,0,0.4); color:#fff;" />' +
        '<button type="button" class="btn btn-primary btn-sm save-menu-price-btn" data-menu-id="' + S.escapeHtml(m.menu_id) + '">Güncelle</button>' +
        '</div>' +
        '</div>' +
        '</div>'
      );
    }).join('');
  }

  function bindEvents() {
    if (el.areaFilterRow) {
      el.areaFilterRow.addEventListener('click', function (e) {
        var btn = e.target.closest('.chip-btn');
        if (!btn) return;
        panelState.areaFilter = btn.getAttribute('data-area') || '';
        el.areaFilterRow.querySelectorAll('.chip-btn').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        renderAll();
      });
    }

    if (el.toggleFullBtn) {
      el.toggleFullBtn.addEventListener('click', function () {
        var sandbox = S.loadSandbox();
        var isFull = sandbox.ayarlar && sandbox.ayarlar.durum === 'dolu';
        sandbox.ayarlar.durum = isFull ? 'acik' : 'dolu';
        S.saveSandbox(sandbox);
        renderAll();
        showToast(sandbox.ayarlar.durum === 'dolu' ? 'İşletme bu akşam için DOLU olarak kapatıldı' : 'Rezervasyon alımı yeniden açıldı');
      });
    }

    if (el.refreshPanelBtn) {
      el.refreshPanelBtn.addEventListener('click', function () {
        renderAll();
        showToast('Panel güncellendi');
      });
    }

    if (el.reservationsList) {
      el.reservationsList.addEventListener('click', function (e) {
        var noshowBtn = e.target.closest('.send-noshow-btn');
        if (noshowBtn) {
          var id = noshowBtn.getAttribute('data-id');
          var sandbox = S.loadSandbox();
          var row = (sandbox.rezervasyonlar || []).find(function (r) { return r.rezervasyon_id === id; });
          if (row) {
            row.teyit_durumu = 'teyit_edildi';
            if (row.durum === 'confirmed') row.durum = 'teyitli';
            S.saveSandbox(sandbox);
            renderAll();
            var lMeta = S.LANG_META[row.dil] || S.LANG_META.tr;
            showToast(lMeta.flag + ' Misafirin dilinde WhatsApp teyit mesajı gönderildi ve onay alındı ✓');
          }
          return;
        }

        var revBtn = e.target.closest('.open-review-btn');
        if (revBtn) {
          panelState.reviewResId = revBtn.getAttribute('data-id');
          var sb = S.loadSandbox();
          var rr = (sb.rezervasyonlar || []).find(function (r) { return r.rezervasyon_id === panelState.reviewResId; });
          if (rr && el.reviewModal) {
            var lm = S.LANG_META[rr.dil] || S.LANG_META.tr;
            el.reviewModalMeta.textContent = rr.musteri_adi + ' (' + lm.flag + ' ' + lm.label + ') için yemekten 2 saat sonra giden memnuniyet mesajını simüle edin:';
            el.reviewSimOutput.classList.add('hidden');
            el.reviewModal.classList.remove('hidden');
          }
          return;
        }

        var editBtn = e.target.closest('.edit-res-btn');
        if (editBtn) {
          panelState.editingId = editBtn.getAttribute('data-id');
          var sbEdit = S.loadSandbox();
          var er = (sbEdit.rezervasyonlar || []).find(function (r) { return r.rezervasyon_id === panelState.editingId; });
          if (er && el.editResModal) {
            el.editStatusSelect.value = er.durum || 'confirmed';
            el.editAreaSelect.value = er.bolge || 'Teras';
            el.editPriceInput.value = Number(er.tutar_tl || 0);
            el.editNoteInput.value = er.notlar || '';
            el.editResModal.classList.remove('hidden');
          }
        }
      });
    }

    if (el.editResForm) {
      el.editResForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!panelState.editingId) return;
        var sandbox = S.loadSandbox();
        var row = (sandbox.rezervasyonlar || []).find(function (r) { return r.rezervasyon_id === panelState.editingId; });
        if (row) {
          row.durum = el.editStatusSelect.value;
          row.bolge = el.editAreaSelect.value;
          row.tutar_tl = Number(el.editPriceInput.value) || 0;
          row.notlar = (el.editNoteInput.value || '').trim();
          S.saveSandbox(sandbox);
        }
        el.editResModal.classList.add('hidden');
        panelState.editingId = null;
        renderAll();
        showToast('Rezervasyon güncellendi');
      });
    }

    [el.editResBackdrop, el.editResClose, el.editResCancel].forEach(function (n) {
      if (n) n.addEventListener('click', function () { el.editResModal.classList.add('hidden'); });
    });

    if (el.simHappyBtn) {
      el.simHappyBtn.addEventListener('click', function () {
        var sb = S.loadSandbox();
        var rr = (sb.rezervasyonlar || []).find(function (r) { return r.rezervasyon_id === panelState.reviewResId; });
        if (!rr) return;
        var lm = S.LANG_META[rr.dil] || S.LANG_META.tr;
        rr.yorum_durumu = 'google_maps_yonlendirildi';
        S.saveSandbox(sb);
        el.reviewSimOutput.innerHTML =
          '<h3 style="color:#6ee7b7;">5★ Memnun Misafir → Google Haritalar\'a Yönlendirildi</h3>' +
          '<p style="margin:0; font-size:13px;">Misafire kendi dilinde (' + lm.flag + ' ' + lm.label + ') teşekkür edildi ve tek tıkla <strong>Google Haritalar 5 Yıldız Yorum</strong> linki gönderildi. Yerel arama puanınız güçlendi.</p>';
        el.reviewSimOutput.classList.remove('hidden');
      });
    }

    if (el.simUnhappyBtn) {
      el.simUnhappyBtn.addEventListener('click', function () {
        var sb = S.loadSandbox();
        var rr = (sb.rezervasyonlar || []).find(function (r) { return r.rezervasyon_id === panelState.reviewResId; });
        if (!rr) return;
        rr.yorum_durumu = 'yoneticiye_ozel_uyari';
        S.saveSandbox(sb);
        el.reviewSimOutput.innerHTML =
          '<h3 style="color:#fecaca;">2★ Şikayet Yakalandı → Herkese Açık Google\'a Gidiş Durduruldu</h3>' +
          '<p style="margin:0; font-size:13px;">Misafire Google yorum linki gösterilmedi; özür mesajı iletilerek <strong>doğrudan yöneticinin Telegram/WhatsApp hattına</strong> telafi uyarısı gönderildi.</p>';
        el.reviewSimOutput.classList.remove('hidden');
      });
    }

    [el.reviewBackdrop, el.reviewClose].forEach(function (n) {
      if (n) n.addEventListener('click', function () { el.reviewModal.classList.add('hidden'); });
    });

    if (el.openMenusBtn) {
      el.openMenusBtn.addEventListener('click', function () {
        renderAll();
        el.menusModal.classList.remove('hidden');
      });
    }
    [el.menusBackdrop, el.menusClose].forEach(function (n) {
      if (n) n.addEventListener('click', function () { el.menusModal.classList.add('hidden'); });
    });
    if (el.menusManageList) {
      el.menusManageList.addEventListener('click', function (e) {
        var btn = e.target.closest('.save-menu-price-btn');
        if (!btn) return;
        var menuId = btn.getAttribute('data-menu-id');
        var input = el.menusManageList.querySelector('.menu-price-input[data-menu-id="' + menuId + '"]');
        var sandbox = S.loadSandbox();
        var m = (sandbox.menuler || []).find(function (x) { return x.menu_id === menuId; });
        if (m && input) {
          m.fiyat_tl = Math.max(0, Number(input.value) || 0);
          S.saveSandbox(sandbox);
          renderAll();
          showToast(m.menu_adi + ' fiyatı ' + formatTL(m.fiyat_tl) + ' olarak güncellendi');
        }
      });
    }

    window.addEventListener('focus', renderAll);
    window.addEventListener('storage', function (ev) {
      if (ev.key && ev.key.indexOf('mr_rest_sandbox_') === 0) renderAll();
    });
  }

  (async function bootstrap() {
    var sess = await S.init('panel');
    if (sess.isTimedDemo && !sess.active) return;

    renderAll();
    bindEvents();
  })();
})();
