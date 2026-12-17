# Historical MinIO fixture verification

Checked locally on 2026-09-27 after the configured Quay image failed with HTTP 401. An anonymous token request succeeded, but the manifest request was still rejected by Quay and Docker Hub. The former dl.min.io binary host returned HTTP 410. The official GitHub release still served the exact historical binaries and checksums.

The [replacement Dockerfile](../../infra/docker/minio/Dockerfile) builds from those unmodified upstream binaries with fixed SHA-256 checksums, a digest-pinned Alpine base, and upstream license/credits. The source release is [RELEASE.2025-01-20T14-49-07Z](https://github.com/minio/minio/releases/tag/RELEASE.2025-01-20T14-49-07Z), commit 827004cd6d3da8f49a5320c94ae74ae128156ed6. The amd64 checksum is 3439ca54a18f931cb900b35db0fa223f9ef9ab0c872ec63bbd115777863f4f91; arm64 is ca96cbe3ee773aec918319be3d0a9f1566fd0dd3c52b973c97abd030dde84d38. Both were compared with official release checksums. Runtime execution was tested on Linux/amd64 only.

The successful local Compose build was followed by seven checks in a random isolated project with fresh data and random loopback ports:

1. All long-running profiles plus the PostgreSQL audit override parse; MinIO uses its local build and the other registry images retain their digest pins.
2. The MinIO container becomes healthy.
3. The binary reports the expected upstream version and commit.
4. The HTTP health endpoint responds with status 200.
5. The bundled web console serves HTML with status 200.
6. Authenticated S3 bucket creation, CSV upload and exact-content download succeed with the existing fixture credentials.
7. A forced container recreation changes the container ID while retaining the exact stored object in the named volume.

The test then removed its own containers, volumes and network and verified their absence by Compose project labels. No existing project volumes were changed. Evidence and Docker command logs are under data/minio-verification/sodpub-minio-smoke-a9bad35d101d413a95cdf5630b9818b8/; report.json records passed: true and cleanupVerified: true, from 11:00:35.403Z to 11:00:51.906Z.

Release consistency and JavaScript syntax checks passed. Registry manifest inspection also confirmed the configured Neo4j and Zeebe digests were accessible; their full runtime integration was not exercised here. The previous core application/container results remain historical results and were not rerun for this fixture correction.

This is an unreleased working-tree fix after the prepared 1.143.0 source archive. It restores the optional local fixture, not a maintained MinIO distribution, a verified SODPUB storage adapter, or the full Camunda/graph/storage target workflow. See the [Docker guide](../architecture/docker-local-workflow.md#start-all-optional-services) for startup.
