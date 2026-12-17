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
RUN npm run build -w @sodpub/core && npm run build -w @sodpub/worker && npm prune --omit=dev --no-audit --no-fund

FROM node:24.14.0-bookworm-slim@sha256:d8e448a56fc63242f70026718378bd4b00f8c82e78d20eefb199224a4d8e33d8
WORKDIR /app
COPY --from=build /app /app
COPY package-lock.json ./package-lock.json
RUN node scripts/buildIdentity.mjs worker --mode docker
RUN mkdir -p /app/data && chown node:node /app/data
ENV NODE_ENV=production SODPUB_WORKER_MODE=contract SODPUB_DATA_DIR=/app/data
USER node
CMD ["node", "services/worker/dist/index.js"]
