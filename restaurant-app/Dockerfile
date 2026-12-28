FROM --platform=$BUILDPLATFORM node:24.24.0-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM nginx:1.30-alpine
ENV API_GATEWAY=http://localhost:9000
ENV IMAGE_ORIGIN=http://localhost:9000
COPY nginx.conf /etc/nginx/nginx.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/restaurant-app/browser /usr/share/nginx/html
