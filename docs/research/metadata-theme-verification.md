# Publication theme selection and URI regression verification

Verified locally on 2026-09-27 as an unreleased working-tree correction after source version 1.143.0.

The previous RDF generator prefixed every theme with the EU data-theme namespace. A saved full ECON URI therefore became a double-prefixed, percent-encoded identifier that the official vocabulary rejected. The shared browser-safe catalog now recognizes codes and official HTTP/HTTPS identifiers, rejects unsupported values and generates each canonical HTTP theme IRI once. API edits normalize themes to unique codes; existing draft files are not rewritten by reading them.

The publication editor provides localized theme selection with multiple removable entries, an explicit license selector with a custom URI field, and actionable guidance for theme vocabulary findings. Unknown saved themes stay visible and block saving/validation until explicitly resolved. A theme edit resets review. Earlier findings and assessment snapshots remain available until a new assessment is requested.

## Evidence

- Monorepo build passed.
- All 1,107 core tests passed, including URI normalization, rejection of foreign/double-encoded identifiers, and canonical terms in both DCAT files.
- All 31 combined official-profile/API tests passed. The 14 choices exactly match the locked vocabulary; all can be supplied as full URIs and pass the official profile. Invalid inputs leave draft revision and approval unchanged.
- The first browser attempt could not launch because the matching Chromium binary was missing; it was installed. The next run passed ten unrelated review/monitoring cases and exposed a license-label association problem in two metadata cases. After the explicit label fix, both affected browser cases passed, including the old-URI/unknown-value response fixture, explanatory guidance, save, validation and RDF artifact download. The other ten cases were not rerun for that label-only change.
- Updated API/frontend Docker builds passed. The running API, frontend and PostgreSQL are healthy. The existing example job remains accessible; its saved draft revision was unchanged by the read-only live verification.
- The live frontend was checked at desktop and 390-pixel mobile widths. A remove-button width rule was corrected so selected theme names remain readable; the final editor has no horizontal overflow and the remove control is 44 pixels wide.
- Release consistency passed; README citation, license and branding text were preserved.

Local logs: data/metadata-themes-core-tests.log, data/metadata-themes-validation-tests.log, data/metadata-themes-browser-tests.log, data/metadata-themes-browser-tests-verified.log and data/metadata-themes-browser-final.log. Docker build logs: data/metadata-themes-docker-build.log and data/metadata-themes-docker-frontend-final.log. Final read-only runtime report: data/metadata-themes-docker-check.json. Desktop/mobile screenshots are retained locally under data/metadata-themes-docker-*.png. These artifacts are not public release or CI evidence.

The existing Docker engine had stopped during the work. It was restarted; an old PostgreSQL container referenced a removed network, so the local audit/API/frontend containers were recreated with their existing named volumes. No data volume was deleted, and no user metadata was saved or approved by this verification.

Passing theme validation does not replace an appropriate data license, metadata review, other official constraints or publication signoffs. The prepared 1.143.0 source ZIP predates this correction; the changelog records it under Unreleased.
