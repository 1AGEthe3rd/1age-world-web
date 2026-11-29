# Global Public Military Installations — Build 004

## Source coverage and conservative reconciliation

Added an explicit country coverage registry and duplicate-candidate review helper. The worldwide directory remains **partial**; countries without an assessed source set are marked `not-assessed`, never silently treated as complete. The United States is also marked **partial** because both DoD source publishers state their inventories are not comprehensive.

Cross-source duplicate detection is deliberately conservative: same normalized country and installation name, within a configurable distance of at most 10 km, and from distinct source names. It emits review candidates only. It never merges, deletes, or selects a preferred point automatically.

## MIRTA metadata correction

The live ArcGIS layer metadata says the DoD Sites - Point dataset includes records reported in the **2015 Base Structure Report**. The parent FeatureServer service description instead says sites were selected from the **2009 Base Structure Report**. The ArcGIS portal item repeats the 2009 description while displaying a data-updated date of May 21, 2026. The layer itself reports a last edit of September 3, 2025.

These statements conflict. The importer now carries the conflict explicitly rather than presenting the source vintage as settled. A portal data-updated timestamp is not proof that the underlying installation records were refreshed in 2026.

## Source facts verified
- MIRTA layer 0 is a point layer, and the service separately exposes layer 1 as a boundary layer. Only layer 0 is queried.
- The point layer's documented component codes include `usaf`, `afr`, `airNationalGuard`, `usa`, `usar`, `armyNationalGuard`, `usn`, `usmc`, `usmcr`, `whs`, and `federalOther`.
- The layer's CUI field has coded values `yes`, `no`, and `tbd`; the importer accepts only `no`.
- The NTAD global dataset is FY2024-derived and last updated November 11, 2025; its publisher also says it is not comprehensive.

## Validation and current limits

Added mocked tests for the coverage registry and candidate generation. No automatic duplicate merge, live data snapshot, verified-complete country claim, or globe integration is included. A live source snapshot and repository CI run are still required before using records as production globe markers.
