# Global Public Military Installations — Build 003

## Supplemental DoD MIRTA point source

Added a second, supplemental importer for the official DoD MIRTA **DoD Sites - Point** layer. It queries only rows explicitly marked `ISCUI = 'no'`, requests a narrow allowlist of public directory fields, and uses the point geometry from that point layer. It does not query the separate boundary layer or request feature descriptions, media identifiers, or operational status.

Official sources:
- Point layer: https://services7.arcgis.com/n1YM8pTrFmm7L4hs/arcgis/rest/services/mirta/FeatureServer/0
- Portal item: https://www.arcgis.com/home/item.html?id=fc0f38c5a19a46dbacd92f2fb823ef8c

## Important vintage and coverage limitations

The service describes MIRTA as covering the 50 states, Puerto Rico, and Guam, and explicitly says it is not comprehensive. The point layer says its records were selected from the **2015 Base Structure Report**. Its layer metadata reports a last edit of 2025-09-03; the ArcGIS portal item reports a data update of 2026-05-21. Those dates are not interchangeable: the newer portal-item date does not make the underlying point records a 2026 installation inventory.

MIRTA is therefore an older supplemental source, not a replacement for the FY2024-derived NTAD layer. Both datasets remain separately attributed and source-keyed. Cross-source entity reconciliation is still required before presenting combined totals or de-duplicated globe markers.

## Import safeguards

- Public CUI status must be exactly `no`; unexpected CUI values fail the import batch.
- Only the point layer is queried; no boundary layer.
- Only a minimal field allowlist is requested; unknown component codes and invalid/missing points are omitted.
- No feature descriptions, operational status, media IDs, access/security information, or tactical detail.
- Import is capped at 1,000 records and 500 per batch.
- Source vintage and non-comprehensive caveat are attached to the resulting FeatureCollection.

## Status

Added the MIRTA importer and mocked Node tests. No live feature snapshot has been downloaded, no combined count is asserted, no globe integration is complete, and no deployment has occurred.
