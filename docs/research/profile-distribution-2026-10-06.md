# Profile distribution — 2026-10-06

The default setup now installs eight retained EU vocabulary graphs from `infra/shacl/eu-vocabularies-2026-09-17/`, verified against the unchanged DCAT profile lock. The other eighteen assets remain checksum-verified downloads. A fresh checkout does not need the maintainer's local cache, but still needs network access. This is not a complete offline distribution.

## Change and provenance

The preceding failure was caused by the changing distribution-status endpoint. Comparing its normalized response showed three replaced version statements (`20260617-0` to `20260923-0`) and no other changed triples. No profile upgrade was made: retained graph bytes, original response hashes, normalized hashes and source URLs are recorded in the bundled manifest. The original profile lock remains unchanged.

The [third-party notice](../../infra/shacl/eu-vocabularies-2026-09-17/NOTICE.md) records attribution to the European Union / Publications Office, reuse references and normalization. The graphs are not relicensed as Apache-2.0. `.gitattributes` disables line-ending conversion for these exact bytes. The existing Docker context and source archive collector include `infra/`, so both include the graph directory, manifest and notice. The historical 1.143.0 ZIP has not been replaced.

Setup verifies the bundled files before copying, rejects corrupt sources and conflicting destinations, and does not silently fall back to a mutable EU endpoint. Explicit `--from` still imports a complete retained snapshot. CI and release workflows keep `data/profile-setup.json`, which identifies the setup mode and number of bundled files. No remote GitHub workflow execution is claimed.

## Verification

The previous core/script run passed 1,175 tests (`data/bundled-eu-core-2026-10-05.log`), including exact agreement of all eight graph files and provenance records with the lock. Import regressions cover missing/corrupted inputs and existing destination protection.

The Docker run `sodpub-smoke-c0fd995dc19d46a5b410a30de567031e` was interrupted before completion and is not counted as a pass. Its stopped containers and test volumes were explicitly removed on resumption. The replacement run uses the regular setup with new volumes and no `SODPUB_PROFILE_SOURCE_DIR` override.

Replacement run `sodpub-smoke-14be3dd59d4b4404b2b699f279afadb5` passed **all 17 Docker checks**, including fresh profile initialization, official browser validation and replay, approval renewal, ZIP download, API recreation/persistence, PostgreSQL audit and background outage/recovery. Its report confirms cleanup of the isolated test containers, volumes and network. Profile setup reports `verifiedFiles: 26`, `source: bundled-eu-and-locked-upstream`, `bundledFiles: 8`.

Evidence: `data/docker-bundled-eu-2026-10-06.log` and `data/docker-verification/sodpub-smoke-14be3dd59d4b4404b2b699f279afadb5/report.json`, with individual command logs and screenshots alongside. The profile lock SHA-256 remains `850a1a2dd2245ccc6ee402163c69169c8bae16100b11d7aebfdb66dce79f982b`. Release consistency checks passed for 1.143.0 and four workspaces; 96 local documentation links were checked. The five focused profile-import tests were repeated successfully on resumption.

## Remaining scope

Eighteen downloads still depend on upstream availability and unchanged content; any mismatch fails closed. Full offline redistribution of all third-party assets and their individual licensing is separate work. Public release publication, live CKAN/Zeebe/storage integration and empirical evaluation remain separate milestones.
