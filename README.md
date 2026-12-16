# metinruzgar.com — İşletme İletişim, Rezervasyon Otomasyonu ve ERP Panel Yönetimi Sitesi

Bu paket, `metinruzgar.com` için **Restoran & Kafe (Çok Dilli Sosyal Medya Asistanı ve Otomatik Masa Rezervasyonu)**, **Kuaför & Berber (WhatsApp Randevu ve Salon Yönetim Paneli)** ve **ERP Panel Yönetimi (Muhasebe, Stok, Üretim, Satış & İnsan Kaynakları)** çözümlerini sunan obsidyen tasarımlı ön yüzü, n8n tabanlı **Demo Hesap Talebi** akışını ve **2 Yönlü Web Canlı Sohbet ↔ Telegram Köprüsü**nü içerir.

## Dosya Listesi

- `index.html`: Hero + gömülü `9:16` örnek sistem videosu, 3 sütunlu Çözümler Özeti (`#cozumler`), Restoran & Kafe Çok Dilli Otomasyonu (`#restoran`), Kuaför & Berber Otomasyonu (`#kuafor`), ERP Panel Yönetimi (`#erp`), 5 sekmeli canlı senaryo incelemesi (`#canli-demo`), 3 adımlı kurulum süreci (`#kurulum`), n8n bağlı Demo Hesap Talebi formu (`#demo-hesap`) ve sağ alt 2 yönlü Canlı İletişim penceresi.
- `assets/tanitim-video.mp4` ve `assets/tanitim-poster.jpg`: Gömülü tanıtım videosu ve kapak görseli.
- `favicon.svg`, `og-image.svg`, `og-image.png`: Site ikonu ve `1200×630` Open Graph paylaşım kartı.
- `robots.txt` & `sitemap.xml`: Arama motoru keşif dosyaları.
- `Dockerfile` & `nginx.conf`: Coolify / Docker konteyner dağıtımı için hazır Nginx 1.27 yapılandırması (`Accept-Ranges bytes` + `media-src 'self'` CSP dahil).
- `nginx-metinruzgar.conf`: Doğrudan sunucuda çalışan Nginx kurulumları için SSL + güvenlik başlıklı yapılandırma.

## Bağlı n8n Altyapısı (`n8n.metinruzgar.com`)

- **Klasör:** `metinruzgar.com` (`ctmBLPvUD6WxeoFZ`)
- **Data Table'lar:**
  - `metinruzgar_demo_talepleri` (`Vlz61YsThaXrxOOh`)
  - `metinruzgar_canli_sohbet` (`ho7sp7DynWaGW4Ep`)
- **İş Akışları (Aktif):**
  1. `Kaydet ve Bildir - metinruzgar.com Demo Hesap Talebi` (`nmFyi70Quvqy9Sqp`) → `POST https://n8n.metinruzgar.com/webhook/metinruzgar-demo-talep`
  2. `Yonet - metinruzgar.com Canli Sohbet ve Telegram Koprusu` (`3jLnaUKKu8PaEd6G`) → `POST /webhook/metinruzgar-chat-gonder` + `GET /webhook/metinruzgar-chat-mesajlar`

## Dağıtım (Deploy) Seçenekleri

### Seçenek 1 — Coolify + Docker (`Dockerfile` + `nginx.conf`)
Bu klasörü bir GitHub deposuna push edip Coolify'da **Dockerfile** build pack ile `metinruzgar.com` alan adına bağlamanız yeterlidir.

### Seçenek 2 — Doğrudan Sunucuya Nginx ile Kopyalama
```bash
scp -r index.html favicon.svg og-image.png og-image.svg robots.txt sitemap.xml assets kullanici@sunucu:/var/www/metinruzgar.com/
sudo cp nginx-metinruzgar.conf /etc/nginx/sites-available/metinruzgar.com
sudo ln -sf /etc/nginx/sites-available/metinruzgar.com /etc/nginx/sites-enabled/metinruzgar.com
sudo nginx -t && sudo systemctl reload nginx
```
