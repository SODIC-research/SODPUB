FROM node:24.14.0-bookworm-slim@sha256:d8e448a56fc63242f70026718378bd4b00f8c82e78d20eefb199224a4d8e33d8 AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/core/package.json packages/core/package.json
COPY services/api/package.json services/api/package.json
COPY services/worker/package.json services/worker/package.json
COPY services/monitor/package.json services/monitor/package.json
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build -w @sodpub/monitor && node scripts/buildIdentity.mjs monitor --mode docker

FROM node:24.14.0-bookworm-slim@sha256:d8e448a56fc63242f70026718378bd4b00f8c82e78d20eefb199224a4d8e33d8
WORKDIR /app
COPY --from=build /app/services/monitor/dist services/monitor/dist
COPY --from=build /app/.sodpub-build/monitor.json .sodpub-build/monitor.json
COPY services/monitor/package.json services/monitor/package.json
COPY services/monitor/public services/monitor/public
COPY services/monitor/config services/monitor/config
COPY LICENSE NOTICE /usr/share/doc/sodpub/
ENV NODE_ENV=production SODPUB_STATUS_HOST=0.0.0.0 SODPUB_STATUS_PORT=5174
USER node
EXPOSE 5174
HEALTHCHECK --interval=10s --timeout=4s --start-period=60s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:5174/health',{signal:AbortSignal.timeout(3000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "services/monitor/dist/index.js"]
