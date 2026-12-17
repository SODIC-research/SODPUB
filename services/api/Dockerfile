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
RUN npm run build -w @sodpub/core && npm run build -w @sodpub/api && npm prune --omit=dev --no-audit --no-fund

FROM node:24.14.0-bookworm-slim@sha256:d8e448a56fc63242f70026718378bd4b00f8c82e78d20eefb199224a4d8e33d8
WORKDIR /app
# The pipeline reads source files for its recorded architecture metrics.
COPY --from=build /app /app
COPY package-lock.json ./package-lock.json
RUN node scripts/buildIdentity.mjs api --mode docker
RUN mkdir -p /app/data /app/profiles && chown node:node /app/data /app/profiles
ENV NODE_ENV=production SODPUB_DATA_DIR=/app/data SODPUB_DCAT_PROFILE_CACHE=/app/profiles/dcat-ap-de-3.0
USER node
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=4s --start-period=20s --retries=12 CMD ["node", "-e", "fetch('http://127.0.0.1:8080/health',{signal:AbortSignal.timeout(3000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "services/api/dist/index.js"]
