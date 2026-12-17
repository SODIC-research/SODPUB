# CKAN Export Preview

SODPUB creates `connectors/ckan-package-preview.json` as a non-destructive connector artifact. The file maps the improved CSV, CSVW metadata and PROV-O evidence into a CKAN-like package structure.

The preview intentionally does not publish automatically. A later connector worker can use this artifact as input for a controlled `package_create` or `package_update` call after human approval.
