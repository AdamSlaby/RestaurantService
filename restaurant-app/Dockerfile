FROM nginx:1.30-alpine
ENV API_GATEWAY=http://localhost:9000
COPY nginx.conf /etc/nginx/nginx.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY /dist/restaurant-app/browser /usr/share/nginx/html
