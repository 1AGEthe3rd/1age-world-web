# Global Public Military Installations — Build 001

## Product behavior
Add a dedicated category to the 1AGE World globe and destination index for publicly documented military installations. Users can discover installations by country, service branch, and general installation type. Initial service taxonomy includes Army, Navy, Marine Corps, Air Force, Space Force, Coast Guard, Joint, Defense Agency, National Guard, Reserve, and Other. The taxonomy is extensible for other countries' armed forces.

## Source strategy
The first authoritative US source candidate is the USDOT Bureau of Transportation Statistics National Transportation Atlas Database (NTAD) Military Bases layer. Its metadata says it is based on FY2024 Department of Defense / Defense Installation Spatial Data Infrastructure (DISDI) source data and was updated November 11, 2025. It describes commonly known DoD installations and overseas locations, but explicitly says the list is not comprehensive. DoD DISDI's September 2, 2025 release notes likewise say some sites are excluded for national-security reasons, unavailable geospatial data, or leased-site status. The public US source therefore cannot honestly be labeled "all US bases."

Official references:
- https://services.arcgis.com/xOi1kZaI0eWDREZv/ArcGIS/rest/services/NTAD_Military_Bases/FeatureServer
- https://www.acq.osd.mil/eie/imr/rpid/disdi/Downloads/release_notes.pdf
- https://www.acq.osd.mil/eie/imr/rpid/disdi/index.html

## Data model and safeguards
The initial module provides a normalized point-only directory record, service/type taxonomy, source provenance requirements, deduplication, and country/service/type filters. It intentionally does not accept polygons or detailed facility layouts. Do not add restricted areas, security infrastructure, access-control details, operational schedules, force posture, weapons locations, or sensitive facility details. Only records with an explicitly public source, source URL, and source date are accepted.

## Global completeness plan
"All military bases worldwide" is the long-term product goal, not a claim that one dataset already covers them. Build country coverage from each country's official public installation directories, defense ministry publications, and other verified public sources. Keep each country's coverage status visible; do not fill gaps with guessed locations. Reconcile joint bases and duplicate names, preserve source dates and attribution, and omit facilities not publicly released.

## Integration status
This is a data-model and validation foundation only. It does not yet download the NTAD layer, add records to the live globe, create 3D base environments, or represent public access to installations. Those require separate source ingestion, UI integration, and review. No production, main branch, or deployment changes.
