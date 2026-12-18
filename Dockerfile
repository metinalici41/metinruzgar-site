FROM nginx:1.27-alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html restoran-demo.html restoran-panel.html restoran-demo.css restoran-session.js restoran-app.js restoran-panel.js favicon.svg og-image.png og-image.svg robots.txt sitemap.xml /usr/share/nginx/html/
COPY assets /usr/share/nginx/html/assets
EXPOSE 80
