import { mkdir, writeFile } from 'node:fs/promises';
import { fetchPublicNtadMilitaryInstallations } from '../world/ntad-military-importer.mjs';
import { fetchPublicMirtaMilitaryInstallations } from '../world/mirta-military-importer.mjs';
import { findMilitaryDuplicateCandidates } from '../world/military-source-reconciliation.mjs';

const outputDirectory = 'artifacts/public-military-review';
await mkdir(outputDirectory, { recursive: true });

const [ntad, mirta] = await Promise.all([
  fetchPublicNtadMilitaryInstallations({ batchSize: 200, maxFeatures: 1000 }),
  fetchPublicMirtaMilitaryInstallations({ batchSize: 200, maxFeatures: 1000 }),
]);

const toRecords = collection => collection.features.map(feature => ({
  ...feature.properties,
  id: feature.id,
  point: feature.geometry?.coordinates,
}));
const records = [...toRecords(ntad), ...toRecords(mirta)];
const duplicateCandidates = findMilitaryDuplicateCandidates(records, { maxDistanceKm: 1 });

const summary = {
  generatedAt: new Date().toISOString(),
  status: 'review-only; not production data',
  policy: 'Only records explicitly marked public by source filters are included. Public point geometry only. No restricted boundaries, security/access details, operational status, schedules, or sensitive facility details.',
  sources: [ntad.metadata, mirta.metadata],
  combinedRecordCount: records.length,
  duplicateCandidateCount: duplicateCandidates.length,
  duplicateCandidatePolicy: 'Candidates require human review. No automatic merge, deletion, or preferred-source selection.',
};

await Promise.all([
  writeFile(`${outputDirectory}/ntad-public-points.geojson`, JSON.stringify(ntad, null, 2)),
  writeFile(`${outputDirectory}/mirta-public-points.geojson`, JSON.stringify(mirta, null, 2)),
  writeFile(`${outputDirectory}/cross-source-review.json`, JSON.stringify({ summary, duplicateCandidates }, null, 2)),
]);
console.log(JSON.stringify(summary, null, 2));
