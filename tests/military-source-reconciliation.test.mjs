import test from 'node:test';
import assert from 'node:assert/strict';
import {MILITARY_SOURCE_COVERAGE,getMilitaryCountryCoverage,findMilitaryDuplicateCandidates} from '../world/military-source-reconciliation.mjs';
const row=(id,source,point=[-77.1,38.8],overrides={})=>({id,name:'Example Installation',country:'United States',point,source:{name:source},...overrides});
test('global inventory remains explicitly partial',()=>{assert.equal(MILITARY_SOURCE_COVERAGE.global.status,'partial');assert.match(MILITARY_SOURCE_COVERAGE.global.note,/No complete worldwide/);});
test('US is partial and unknown countries are not assessed',()=>{assert.equal(getMilitaryCountryCoverage('United States').status,'partial');assert.equal(getMilitaryCountryCoverage('Japan').status,'not-assessed');});
test('finds close cross-source duplicates without merging',()=>{const r=findMilitaryDuplicateCandidates([row('a','NTAD'),row('b','MIRTA',[-77.1001,38.8])]);assert.equal(r.length,1);assert.equal(r[0].status,'review-required');assert.deepEqual(r[0].recordIds,['a','b']);});
test('does not flag same-source, distant, different-name or different-country records',()=>{const r=findMilitaryDuplicateCandidates([row('a','NTAD'),row('b','NTAD'),row('c','MIRTA',[-78,38.8]),row('d','MIRTA',[-77.1,38.8],{name:'Different Base'}),row('e','MIRTA',[-77.1,38.8],{country:'Canada'})]);assert.equal(r.length,0);});
test('does not propose duplicate candidates for invalid points and enforces threshold bounds',()=>{assert.equal(findMilitaryDuplicateCandidates([row('a','NTAD',[999,0]),row('b','MIRTA')]).length,0);assert.throws(()=>findMilitaryDuplicateCandidates([],{maxDistanceKm:20}),/maxDistanceKm/);});
