// H003-005A: reproducible candidate from the immutable RC3 runtime.
// Run from any directory: node geo-development/h003-005/prepare.mjs /absolute/new/preview
// This stages a preview only; never edits the active release or current.json.
import {readFileSync,writeFileSync,cpSync,existsSync,realpathSync} from 'node:fs';
import {resolve,dirname,join,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildMlkRoute} from './mlk-route.mjs';
import {venueRecords} from './venue-records.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const release=join(root,'geography/releases/536e25920321ce0fcb7c3d64e01333676c8722b4c06785915e75c5a59a1f24f8');
const site=join(release,'site');
const manifest=JSON.parse(readFileSync(join(release,'manifest.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
function verified(path){
 const bytes=readFileSync(join(site,path));
 assert.equal(hash(bytes),manifest.files[path],'RC3 checksum mismatch: '+path);
 return bytes.toString('utf8');
}
const changes=[
  [
    "else if(params.get('region')==='rose')params.set('region','pdx');",
    "// Explicit rose region opens the existing regional Portland road inventory."
  ],
  [
    "$(id).classList.toggle('active',region===id);",
    "$(id).classList.toggle('active',region===id||(id==='pdx'&&rose));"
  ],
  [
    "params.set('region',id);location.search=params",
    "params.set('region',id==='pdx'?'rose':id);location.search=params"
  ],
  [
    "if(atlas&&!selected){",
    "if(atlas&&!rose&&!selected){"
  ],
  [
    "if(corridor||(atlas&&!selected)){",
    "if(corridor||(atlas&&!rose&&!selected)){"
  ],
  [
    "else if(atlas)config.name=config.places[+starts.value].name;",
    "else if(atlas&&!rose)config.name=config.places[+starts.value].name;"
  ],
  [
    "selected?selected.spawn:atlas?config.places[+starts.value].spawn:",
    "selected?selected.spawn:rose?[-2,7,.012]:atlas?config.places[+starts.value].spawn:"
  ],
  [
    "if(atlas)$('stats').textContent='Road study · flat terrain';",
    "if(atlas)$('stats').textContent=rose?'Portland regional roads · flat terrain':'Road study · flat terrain';"
  ]
];
function patch(input,changes){
 for(const [before,after] of changes){
  assert.equal(input.split(before).length,2,'Unexpected RC3 patch anchor: '+before);
  input=input.replace(before,after);
 }
 return input;
}
const view=patch(patch(verified('geo001/view.mjs'),changes),[
  [
    "const guide=bridge||corridor?config.guide:region==='dc'?await json('./mlk.json'):null;",
    "const guide=bridge||corridor?config.guide:rose?await json('./mlk-portland.json'):region==='dc'?await json('./mlk.json'):null;"
  ],
  [
    "function stopTour(label=corridor?'Route tour':bridge?'Bridge tour':'MLK tour'){",
    "function stopTour(label=corridor?'Route tour':bridge?'Bridge tour':rose?'MLK tour · jump to start':'MLK tour'){"
  ],
  [
    "   [x,z]=guide.path[0];waypoint=1;remaining=guide.length;",
    "   if(rose){\n    const first=guide.path[0],last=guide.path.at(-1);\n    if(Math.hypot(x-last[0],z-last[1])<Math.hypot(x-first[0],z-first[1]))guide.path.reverse();\n   }\n   [x,z]=guide.path[0];waypoint=1;remaining=guide.length;"
  ],
  [
    "  if((bridge&&!onDeck(next,guide.path,drive?.88:.32))||blocked(next,buildings,drive?.88:.32))return stopTour('Blocked · retry');",
    "  if((rose&&!config.tiles[Math.floor(next[0]/config.size)+'_'+Math.floor(next[1]/config.size)])||(bridge&&!onDeck(next,guide.path,drive?.88:.32))||blocked(next,buildings,drive?.88:.32))return stopTour('Blocked · retry');"
  ],
  [
    "   return stopTour('Finished · replay');",
    "   return stopTour(rose?'MLK tour · return trip':'Finished · replay');"
  ]
]);
const html=patch(verified('geo001/index.html'),[["<button id=pdx>HQ1 · PDX</button>","<button id=pdx>HQ1 · Portland roads</button>"]]);
const places=patch(verified('geo001/places.mjs'),[
 [
  "text(card,'p',r.status);",
  "text(card,'p',r.status);\n  const venuePaths={'hq1-northleftchef':{app:'nlc',url:'https://northleftchef.com/'},'hq1-nnb-gym':{app:'nnb',url:'https://nonamebesuto.com/suite-2021-space.html'}};\n  const venue=Object.hasOwn(venuePaths,r.id)?venuePaths[r.id]:null;\n  if(venue&&active?.id===r.id){\n   const entry=text(card,'a','Enter '+r.name+' · virtual venue');\n   const target=new URL(venue.url);\n   entry.href=target.href;\n   if(app===venue.app&&location.origin===target.origin&&window.parent!==window){entry.target='_self'}else{entry.target='_blank';entry.rel='noopener noreferrer'}\n   text(card,'small','Application entrance link; physical doorway not surveyed.');\n  }"
 ]
]);
const placesModule=patch(verified('geo001/places.mjs'),[[
 "  text(card,'p',r.status);",
 `  text(card,'p',r.status);
  const venueLinks={'hq1-northleftchef':'https://northleftchef.com/','hq1-nnb-gym':'https://nonamebesuto.com/suite-2021-space.html'};
  if(Object.hasOwn(venueLinks,r.id)){
   const link=text(card,'a','Open virtual venue');
   link.href=venueLinks[r.id];link.target='_blank';link.rel='noopener noreferrer';
   text(card,'small','Opens the existing application separately. Street arrival is not a physical doorway.');
  }`
]]);
const local=JSON.parse(verified('geo001/data/pdx/index.json'));
const regional=JSON.parse(verified('geo001/data/rose/index.json'));
assert.deepEqual(regional.origin,local.origin);
assert.equal(regional.size,local.size);
assert.equal(regional.edges,local.edges);
assert.equal(Object.keys(regional.tiles).length,7250);
for(const [key,path] of Object.entries(local.tiles))assert.equal(regional.tiles[key],path);
const spawn=[-2,7];
const key=Math.floor(spawn[0]/regional.size)+'_'+Math.floor(spawn[1]/regional.size);
const rows=JSON.parse(verified('geo001/data/rose/'+regional.tiles[key]));
const mlk=rows.filter(r=>r.name==='NE M L King Blvd');
assert.ok(mlk.length,'Default spawn tile must contain the real MLK road');
function distance(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);
}
const nearest=Math.min(...mlk.flatMap(r=>r.path.slice(1).map((b,i)=>distance(spawn,r.path[i],b))));
assert.ok(nearest<3,'Default spawn must be near MLK');
console.log(JSON.stringify({localTiles:Object.keys(local.tiles).length,regionalTiles:Object.keys(regional.tiles).length,roadSegments:regional.stats.edges,spawnDistanceMeters:nearest}));
const route=buildMlkRoute(regional,p=>JSON.parse(verified(p)));
console.log(JSON.stringify({mlkMeters:route.length,sourceRoads:route.sourceRoadIds.length,waypoints:route.path.length,endpoints:route.endpoints}));
const frameSource=verified('world/gameplay/geographic-frame.mjs');
const {createGeographicFrame}=await import('data:text/javascript;base64,'+Buffer.from(frameSource).toString('base64'));
const [longitude,latitude]=regional.origin;
const {project}=createGeographicFrame({longitude,latitude});
const anchors=JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)),'venue-address-anchors.json'),'utf8'));
const additions=venueRecords(anchors,route,project,regional);
const directory=JSON.parse(verified('geo001/places.json'));
for(const record of additions){
 assert.ok(!directory.records.some(r=>r.id===record.id),'Existing venue ID');
 directory.records.push(record);
}
console.log(JSON.stringify({venueArrivals:additions.map(({id,spawn,offset})=>({id,spawn,offset}))}));
if(process.argv[2]==='--check')process.exit(0);
assert.ok(process.argv[2],'Provide a new preview destination or --check');
const out=resolve(process.argv[2]);
assert.ok(!existsSync(out),'Preview destination must not exist');
const parent=realpathSync(dirname(out));
const rel=relative(realpathSync(root),join(parent,out.split(/[\\/]/).pop()));
assert.ok(rel.startsWith('..')&&!isAbsolute(rel),'Stage outside the repository');
cpSync(site,out,{recursive:true,errorOnExist:true,force:false});
writeFileSync(join(out,'geo001/view.mjs'),view);
writeFileSync(join(out,'geo001/index.html'),html);
writeFileSync(join(out,'geo001/mlk-portland.json'),JSON.stringify(route));
writeFileSync(join(out,'geo001/places.json'),JSON.stringify(directory));
writeFileSync(join(out,'geo001/places.mjs'),placesModule);
writeFileSync(join(out,'geo001/places.mjs'),places);
console.log('Candidate preview staged at '+out+'; no release channel changed.');
