# Docker verification of extracted source archives — 2026-10-07

Scope: Docker Desktop Linux/amd64 on Windows, isolated randomly named Compose projects with fresh volumes and ephemeral loopback ports. Source files are extracted from the versioned ZIP; host dependencies provide the test runner/browser only. Images build their own dependencies from the archived lockfile. No retained profile snapshot is supplied to these runs.

## Findings and fixes

1. Archive 1.144.0 (`b8797e1d5b756d0ed785de63617a31472a0177cc73b76fb87b9c1d84239f029b`) failed the frontend image build after two Compose checks. Frontend type checking followed API type imports and could not resolve unbuilt core declarations. The frontend Dockerfile now builds core first.
2. Archive 1.144.1 (`f587c9b18a224bfd5ee316e1941038eb8ec9573f6d9a1a0ff97d33a15d15819f`) passed eight checks, including the corrected image build, runtime confinement, proxying, dashboard, browser CSV review and missing-profile gating. Fresh profile setup then received HTTP 404 from the pinned `init-dcat-ap-de/DCAT-AP` fork. Cleanup was verified.
3. The same commit and exact bytes remain available at `SEMICeu/DCAT-AP`. Only the two affected download addresses are relocated. Hashes, base IRIs and the profile lock remain unchanged. Effective download URLs are recorded. Six regression tests passed; fresh host setup verified all 26 files.

Logs: `data/release-1.144.0-archive-docker.log`, `data/release-1.144.1-archive-docker.log`, `data/profile-fresh-2026-10-07.log`.

## Corrected archive

Version 1.144.2: `501520a70f6349fa3df875e1c3e85f39663d078f1bde37e33cf481680acb68b4`. All 832 extracted source files matched their manifest; all three ZIP checksums were verified. Earlier ZIPs were not rewritten.

Its isolated Docker run uses project `sodpub-smoke-74f8daf6841b4d8fa41564c3a9892391`. **All 17 checks passed**, and removal of the test containers, volumes and network was verified. This includes fresh locked-profile installation, browser CSV review, official metadata validation/replay, revision-bound approval renewal, evidence ZIP download, persistence after API recreation, PostgreSQL audit and outage/recovery, and background incident persistence with the dashboard closed.

Report and command logs: `data/docker-verification/sodpub-smoke-74f8daf6841b4d8fa41564c3a9892391/`; run log: `data/release-1.144.2-archive-docker.log`. This verification record postdates packaging and is not claimed to be part of the tested ZIP.

No live CKAN/piveau publication, Zeebe execution, graph/storage integration or empirical study is part of this verification. Docker images and build caches may remain after test-container cleanup.
