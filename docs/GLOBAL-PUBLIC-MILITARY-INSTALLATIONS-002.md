# Global Public Military Installations — Build 002

## First US public source adapter
Added a bounded importer for the USDOT BTS National Transportation Atlas Database (NTAD) Military Bases FeatureServer layer 0. It requests only records with `isCui = 'No'`, only the fields needed for a public destination index, and geometry centroids in EPSG:4326. It never downloads source polygons, descriptive notes, operational status, media identifiers, or other unnecessary facility details.

The source metadata describes 824 records in the dataset. That is the dataset's total record count, not the number of records that pass the explicit public CUI filter or are accepted by this importer. The source is based on FY2024 DoD data and was last updated 2025-11-11. The publisher explicitly says it is not a comprehensive list of all DoD facilities.

Official source:
- https://services.arcgis.com/xOi1kZaI0eWDREZv/ArcGIS/rest/services/NTAD_Military_Bases/FeatureServer
- https://www.bts.gov/geospatial/national-transportation-atlas-database

## Component mapping
Known public reporting-component codes map to Army, Navy, Marine Corps, Air Force, or Defense Agency categories. The original component label is preserved. Unknown codes are omitted rather than guessed. Coast Guard and Space Force remain supported by the global directory taxonomy but are not fabricated from this DoD dataset.

## Safeguards
- CUI indicator must be exactly `No`; any returned row with another value fails the batch.
- Only point centroids are requested and retained.
- No detailed boundaries, facility descriptions, operational status, access/security data, or sensitive infrastructure.
- Source date, attribution, and dataset caveats travel with the result.
- Maximum 1,000 rows per import; batch size capped at 500.

## Status
Importer and mocked tests added. No live NTAD feature download was executed, no static record snapshot has been captured, and the destination globe is not yet wired to this data. The dataset is not comprehensive; additional official branch and international public sources remain necessary.

## Additional US coverage sources identified
- Military OneSource MilitaryINSTALLATIONS and Plan My Move provide branch-approved US and overseas installation directories, including Army, Navy, Marine Corps, Air Force, Coast Guard, Space Force, and National Guard. Their own documentation says they do not list every installation, so treat them as a complementary directory, not a complete inventory: https://installations.militaryonesource.mil/view-all and https://planmymove.militaryonesource.mil/all-installations
- Navy Region / Commander, Navy Installations Command (CNIC) provides an official installation and region map; use it to supplement Navy sites, not as a complete all-service list: https://www.cnic.navy.mil/Map/
- For HQ2 regional coverage, official public starting points include the Military OneSource DC and Virginia installation directories and the National Capital Region installation list in the DoD Pentagon welcome guide. These list publicly recognized regional locations including Joint Base Anacostia-Bolling, Naval Support Activity Washington, Fort Belvoir, Fort McNair, Joint Base Myer-Henderson Hall, Joint Base Andrews, Marine Barracks Washington, Marine Corps Base Quantico, and Walter Reed. These are names for future source reconciliation, not imported map coordinates: https://installations.militaryonesource.mil/state/DC/state-installations and https://installations.militaryonesource.mil/state/VA/state-installations
