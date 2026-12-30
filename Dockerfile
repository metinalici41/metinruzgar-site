FROM nginx:1.27-alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html 404.html google981e4c8f98cc5da7.html tracking.js seo-pages.css seo-pages.js araclar.html araclar.js restoran-rezervasyon-otomasyonu.html restoran-sesli-yapay-zeka-asistani.html restoran-sesli-asistan-video.html kuafor-randevu-sistemi-video.html whatsapp-randevu-ve-rezervasyon-botu.html kuafor-randevu-sistemi.html guzellik-merkezi-randevu-sistemi.html erp-panel-yonetimi.html restoran-demo.html restoran-panel.html restoran-demo.css restoran-session.js restoran-app.js restoran-panel.js favicon.svg og-image.png og-image.svg robots.txt sitemap.xml llms.txt llms-full.txt 7d4e9a2c5b8f41e3a6c0d92e7f14b83a.txt /usr/share/nginx/html/
COPY assets /usr/share/nginx/html/assets
COPY rehber /usr/share/nginx/html/rehber
EXPOSE 80
