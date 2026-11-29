# Global Public Military Installations — Build 005

## Manual public-data review snapshot

Added a reproducible Node script and a manually triggered GitHub Actions workflow to retrieve bounded public point records from the existing NTAD and MIRTA adapters.

The workflow is deliberately `workflow_dispatch` only. It does not run on a schedule, commit downloaded data, update the application, or deploy anything. It produces a short-lived GitHub Actions artifact for human review.

## Export contents

- Separate NTAD and MIRTA GeoJSON point snapshots, retaining source attribution and each source's own metadata.
- A cross-source duplicate-candidate report using the existing conservative 1 km same-name/same-country check.
- A summary with generation time, source-requested counts, accepted/omitted counts, and review-candidate totals.

## Safety and limits

- Each source adapter retains its existing 1,000-record maximum and 500-record batch maximum.
- The NTAD adapter requests only its allowlisted directory fields and public centroids; it does not download source polygons.
- The MIRTA adapter queries only the public point layer; it never queries the separate boundary layer.
- Only records explicitly marked public by the source's CUI field are accepted. Any unexpected non-public row fails the import.
- Unknown component codes and records with invalid/missing points are omitted rather than guessed.
- Duplicate candidates remain review-only. No automatic merge, deletion, or marker publication occurs.
- Artifacts expire after seven days and are not committed to the repository.

## Current status

The workflow has been added but has not yet been manually dispatched. Therefore no live source snapshot or real-world record count is claimed by this build. The existing importer tests remain the validation for mocked source responses until the live review workflow is run.
