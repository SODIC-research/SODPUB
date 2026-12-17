FROM node:24.14.0-bookworm-slim@sha256:d8e448a56fc63242f70026718378bd4b00f8c82e78d20eefb199224a4d8e33d8 AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/core/package.json packages/core/package.json
COPY services/api/package.json services/api/package.json
COPY services/worker/package.json services/worker/package.json
COPY services/monitor/package.json services/monitor/package.json
RUN npm ci --no-audit --no-fund
COPY . .
# Same-origin API requests are forwarded by Nginx; no machine-specific address or token is bundled.
ENV VITE_API_BASE_URL="" VITE_API_TOKEN=""
RUN npm run build -w @sodpub/core && npm run build -w @sodpub/frontend && node scripts/buildIdentity.mjs frontend --mode docker

FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:daa17b944bac2b578e962da4c61ad72a59233b3c63abea17113acaf4e6b9aea4
COPY infra/docker/frontend.conf /etc/nginx/conf.d/default.conf
COPY LICENSE NOTICE /usr/share/doc/sodpub/
COPY --from=build /app/.sodpub-build/frontend.json /usr/share/doc/sodpub/build-identity.json
COPY --from=build /app/apps/frontend/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=4s --start-period=10s --retries=12 CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
