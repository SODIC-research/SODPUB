# Retained EU vocabulary graphs

Source attribution: **European Union — Publications Office of the European Union**, EU Vocabularies. These third-party reference graphs are separate from SODPUB's Apache-2.0 application code. No endorsement is implied.

The [Publications Office reuse notice](https://op.europa.eu/en/web/about-us/legal-notices/publications-office-of-the-european-union-copyright) describes attribution and change-notification requirements and distinguishes third-party material. The [file-type catalogue](https://op.europa.eu/en/web/eu-vocabularies/dataset/-/resource?uri=http%3A%2F%2Fpublications.europa.eu%2Fresource%2Fdataset%2Ffile-type) and [dataset-type catalogue](https://op.europa.eu/en/web/eu-vocabularies/dataset/-/resource?uri=http%3A%2F%2Fpublications.europa.eu%2Fresource%2Fdataset%2Fdataset-type) explicitly identify **Creative Commons Attribution 4.0 International**. See the [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/) and [legal code](https://creativecommons.org/licenses/by/4.0/legalcode). Source and rights pages were checked on 2026-10-05; not every catalogue page supplied a separate machine-readable license statement. Preserve this attribution and the source references when redistributing these snapshots.

The files retain the exact normalized graphs already fixed by `../dcat-ap-de-3.0.lock.json`, captured on 2026-09-17. They are not a new profile or the latest EU vocabulary release. Original URLs, original response hashes, normalized hashes and byte lengths are recorded in `manifest.json`. Changes made by SODPUB: parse RDF/XML, remove duplicate statements, serialize ground N-Triples and sort lines (`sorted-ground-ntriples-v1`). No semantic filtering or later content update was applied. The `.rdf` suffix is retained for compatibility; these normalized files contain N-Triples (also valid Turtle).

| File | Source authority table |
|---|---|
| vocab-3.rdf | https://publications.europa.eu/resource/authority/language |
| vocab-4.rdf | https://publications.europa.eu/resource/authority/planned-availability |
| vocab-5.rdf | https://publications.europa.eu/resource/authority/frequency |
| vocab-6.rdf | https://publications.europa.eu/resource/authority/dataset-type |
| vocab-7.rdf | https://publications.europa.eu/resource/authority/data-theme |
| vocab-8.rdf | https://publications.europa.eu/resource/authority/access-right |
| vocab-9.rdf | https://publications.europa.eu/resource/authority/file-type |
| vocab-10.rdf | https://publications.europa.eu/resource/authority/distribution-status |

Only these eight EU graphs are bundled here. The other eighteen locked profile assets retain their own notices and download locations, including the GovData AGPL license and DCAT-AP attribution. This directory is not a complete offline profile. Setup checks the existing profile lock before copying; a corrupted bundled file fails instead of falling back to a moving remote endpoint.
