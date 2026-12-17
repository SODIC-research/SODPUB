# Historical local fixture. The original MinIO registries no longer allow pulls.
# Use unmodified upstream release assets with fixed checksums, not a mirror/latest tag.
ARG TARGETARCH
FROM alpine:3.23.6@sha256:85fe1e81d6758c208f3e1eed4338a1997e19d4be002d4dd32d3100c9a8c010a0 AS base
ADD --checksum=sha256:0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0 https://raw.githubusercontent.com/minio/minio/827004cd6d3da8f49a5320c94ae74ae128156ed6/LICENSE /licenses/minio/LICENSE
ADD --checksum=sha256:2794c176e733b9490af86cd7bd916281df3eca7e0eb5cc5b620984bf2c3a0a6b https://raw.githubusercontent.com/minio/minio/827004cd6d3da8f49a5320c94ae74ae128156ed6/CREDITS /licenses/minio/CREDITS

FROM base AS binary-amd64
ADD --checksum=sha256:3439ca54a18f931cb900b35db0fa223f9ef9ab0c872ec63bbd115777863f4f91 https://github.com/minio/minio/releases/download/RELEASE.2025-01-20T14-49-07Z/minio.linux-amd64.RELEASE.2025-01-20T14-49-07Z /usr/local/bin/minio

FROM base AS binary-arm64
ADD --checksum=sha256:ca96cbe3ee773aec918319be3d0a9f1566fd0dd3c52b973c97abd030dde84d38 https://github.com/minio/minio/releases/download/RELEASE.2025-01-20T14-49-07Z/minio.linux-arm64.RELEASE.2025-01-20T14-49-07Z /usr/local/bin/minio

FROM binary-${TARGETARCH} AS runtime
LABEL org.opencontainers.image.title="SODPUB historical MinIO fixture" \
      org.opencontainers.image.version="RELEASE.2025-01-20T14-49-07Z" \
      org.opencontainers.image.source="https://github.com/minio/minio/tree/827004cd6d3da8f49a5320c94ae74ae128156ed6" \
      org.opencontainers.image.licenses="AGPL-3.0-or-later"
RUN chmod 0755 /usr/local/bin/minio && chmod 0644 /licenses/minio/* && mkdir -p /data
EXPOSE 9000 9001
HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=12 \
  CMD wget -q -O /dev/null http://127.0.0.1:9000/minio/health/live || exit 1
ENTRYPOINT ["/usr/local/bin/minio"]
CMD ["server", "/data", "--console-address", ":9001"]
