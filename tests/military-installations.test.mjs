import test from 'node:test';
import assert from 'node:assert/strict';
import {MILITARY_SERVICES,INSTALLATION_TYPES,MILITARY_DIRECTORY_POLICY,normalizeMilitaryInstallation,normalizeMilitaryInstallations,filterMilitaryInstallations} from '../world/military-installations.mjs';
const source={publiclyReleased:true,name:'USDOT NTAD / DoD DISDI',url:'https://data.transportation.gov/',date:'FY2024 / published 2025-11-11'};
const record=(overrides={})=>({id:'us:army:example',name:'Example Army Installation',country:'United States',service:'army',type:'base',component:'Army Active',jointBase:true,point:[-77.1,38.8],source,...overrides});
test('service taxonomy covers US branches and other national service categories',()=>{
 for(const branch of ['army','navy','marine-corps','air-force','space-force','coast-guard','joint','other'])assert.ok(MILITARY_SERVICES.includes(branch));
 assert.ok(INSTALLATION_TYPES.includes('shipyard'));
});
test('normalizes a publicly sourced point installation',()=>{
 const item=normalizeMilitaryInstallation(record());
 assert.equal(item.name,'Example Army Installation');assert.deepEqual(item.point,[-77.1,38.8]);
 assert.equal(item.representation,'public-point-only');assert.equal(item.component,'Army Active');assert.equal(item.jointBase,true);
});
test('rejects unknown branches, types, invalid coordinates and missing source provenance',()=>{
 assert.equal(normalizeMilitaryInstallation(record({service:'classified-unit'})),null);
 assert.equal(normalizeMilitaryInstallation(record({type:'underground-complex'})),null);
 assert.equal(normalizeMilitaryInstallation(record({point:[181,40]})),null);
 assert.equal(normalizeMilitaryInstallation(record({source:{...source,publiclyReleased:false}})),null);
 assert.equal(normalizeMilitaryInstallation(record({source:{publiclyReleased:true}})),null);
});
test('deduplicates IDs and ignores malformed rows',()=>{
 const items=normalizeMilitaryInstallations([record(),record({name:'Duplicate ID'}),null]);
 assert.equal(items.length,1);assert.equal(items[0].name,'Example Army Installation');
});
test('filters by country, service and installation type',()=>{
 const rows=[record(),record({id:'us:navy:example',name:'Example Naval Station',service:'navy',type:'naval-station'})];
 assert.equal(filterMilitaryInstallations(rows,{service:'navy'}).length,1);
 assert.equal(filterMilitaryInstallations(rows,{country:'United States',type:'base'}).length,1);
});
test('policy explicitly excludes sensitive operational and security detail',()=>{
 assert.equal(MILITARY_DIRECTORY_POLICY.geometry,'Public point locations only; no detailed boundaries or facility layouts');
 assert.ok(MILITARY_DIRECTORY_POLICY.exclude.includes('security infrastructure'));
});
