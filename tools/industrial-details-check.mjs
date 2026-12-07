import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  INDUSTRIAL_FIXTURE_STYLES, normalizeIndustrialDetails, industrialRearCrop, industrialRearCropBuildConfig, industrialDrainage,
  industrialDepthEnvelope, industrialPrintParts, meshUnion, binaryStl,
  addIndustrialDetailsToZip, industrialSignSheet
} from '../js/building-generator/data/industrial-details.js';

const cfg=JSON.parse(fs.readFileSync(new URL('../examples/JR_Freight_Track_Maintenance_Stores_v2.hako',import.meta.url),'utf8'));
// For this headless unit test, provide the one stock fixture used by the example.
globalThis.FIXTURE_STYLES={...INDUSTRIAL_FIXTURE_STYLES,vent_louvered:{pieces:[{material:'cladding'}]}};
const options=normalizeIndustrialDetails(cfg.industrialDetails);
assert.equal(options.enabled,true);
assert.equal(normalizeIndustrialDetails(null).enabled,false);
assert.equal(normalizeIndustrialDetails({counts:{bollard:99}}).counts.bollard,20);
assert.equal(normalizeIndustrialDetails({counts:{bollard:-5}}).counts.bollard,0);
const drainage=industrialDrainage(cfg);
assert.equal(drainage.span,122);
assert.equal(drainage.segments,4);
assert.equal(drainage.length,30.5);
const limit=industrialDepthEnvelope(cfg);
assert.equal(limit.ok,true);
assert.ok(limit.estimated>42&&limit.estimated<44.45);
assert.equal(industrialDepthEnvelope({...cfg,depth:44.45}).ok,false);
assert.equal(industrialDepthEnvelope({...cfg,wings:[{}]}).unsupported,true);
const parts=industrialPrintParts(cfg);
assert.equal(parts.length,11);
assert.equal(parts.reduce((n,p)=>n+p.count,0),21);
for(const p of parts){
  const tris=meshUnion(p.boxes),edges=new Map(),verts=new Map();
  assert.ok(tris.length>0,p.name);
  for(const t of tris){
    const a=t[1].map((v,i)=>v-t[0][i]),b=t[2].map((v,i)=>v-t[0][i]);
    assert.ok(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>0,p.name+' degenerate triangle');
    const keys=t.map(v=>v.join(','));
    for(let j=0;j<3;j++){
      const v=keys[j],w=keys[(j+1)%3],e=[v,w].sort().join('|');
      edges.set(e,(edges.get(e)||0)+1);
      if(!verts.has(v))verts.set(v,new Set());if(!verts.has(w))verts.set(w,new Set());
      verts.get(v).add(w);verts.get(w).add(v);
    }
  }
  assert.ok([...edges.values()].every(n=>n===2),p.name+' not closed');
  const seen=new Set(),todo=[verts.keys().next().value];
  while(todo.length){const v=todo.pop();if(seen.has(v))continue;seen.add(v);todo.push(...verts.get(v));}
  assert.equal(seen.size,verts.size,p.name+' disconnected');
  const stl=binaryStl(p.boxes);
  assert.equal(new DataView(stl).getUint32(80,true),tris.length);
  assert.equal(stl.byteLength,84+50*tris.length);
}
assert.match(industrialSignSheet(cfg),/保線・資材倉庫/);
const zip={files:new Map(),file(n,d){this.files.set(n,d);}};
addIndustrialDetailsToZip(zip,cfg);
assert.equal([...zip.files.keys()].filter(n=>n.endsWith('.stl')).length,11);
assert.equal(zip.files.size,13);
assert.throws(()=>addIndustrialDetailsToZip(zip,{...cfg,depth:44.45}),/depth/i);
const disabled={files:new Map(),file(n,d){this.files.set(n,d);}};
addIndustrialDetailsToZip(disabled,{...cfg,industrialDetails:null});
assert.equal(disabled.files.size,0);
console.log('Industrial detail kit: configuration, drainage, depth guard, mesh topology, STL and sign export passed.');

const cropped=JSON.parse(fs.readFileSync(new URL('../examples/JR_Freight_Track_Maintenance_Stores_v3_Cropped.hako',import.meta.url),'utf8'));
const before=JSON.stringify(cropped);
const cut=industrialRearCrop(cropped);
assert.equal(cut.depth,36);
assert.equal(cut.conceptualDepth,80);
assert.equal(cut.rise,4.5);
const built=industrialRearCropBuildConfig(cropped);
assert.equal(built.depth,36);
assert.equal(built.roofStyle,'slanted');
assert.equal(built.roofSlopeDirection,'back');
assert.equal(built.roofPitch,4.5);
assert.deepEqual(built.wallFeatures.back,[]);
assert.equal(built.wallFeatures.front.length,cropped.wallFeatures.front.length);
assert.equal(built.layoutCuts.length,0);
assert.equal(industrialRearCropBuildConfig(built),null);
assert.equal(JSON.stringify(cropped),before,'saved conceptual building must not be mutated');
const cropDrainage=industrialDrainage(cropped);
assert.deepEqual(cropDrainage.eaves,['front']);
assert.equal(cropDrainage.segments,4);
assert.equal(cropDrainage.length,30.5);
const cropLimit=industrialDepthEnvelope(cropped);
assert.equal(cropLimit.ok,true);
assert.equal(cropLimit.retainedDepth,36);
assert.ok(cropLimit.estimated>40&&cropLimit.estimated<41);
const croppedParts=industrialPrintParts(cropped);
assert.equal(croppedParts.reduce((n,p)=>n+p.count,0),15);
assert.equal(croppedParts.find(p=>p.name==='downpipe_elbow').count,2);
assert.equal(croppedParts.filter(p=>p.name.startsWith('gutter_')).reduce((n,p)=>n+p.count,0),4);
const cropZip={files:new Map(),file(n,d){this.files.set(n,d);}};
addIndustrialDetailsToZip(cropZip,cropped);
assert.match(cropZip.files.get('industrial_resin/README.txt'),/retained eave \(front\)/);
assert.ok(cropZip.files.has('industrial_resin/downpipe_elbow_print_2.stl'));
assert.ok(!cropZip.files.has('industrial_resin/downpipe_elbow_print_4.stl'));
const changedCut=(changes)=>({...cropped,layoutCuts:[{...cropped.layoutCuts[0],...changes}]});
assert.equal(industrialRearCrop(changedCut({x1:130,x2:-10,keepSide:'left'})).depth,36);
assert.equal(industrialRearCrop(changedCut({solidBack:false})),null);
assert.equal(industrialRearCrop(changedCut({keepSide:'left'})),null);
assert.equal(industrialRearCrop(changedCut({y2:35})),null);
assert.equal(industrialRearCrop(changedCut({y1:41,y2:41})),null);
assert.equal(industrialRearCrop(changedCut({x2:90})),null);
assert.equal(industrialDepthEnvelope(changedCut({type:'arc'})).unsupported,true);
assert.equal(industrialDrainage(changedCut({type:'arc'})),null);
assert.equal(industrialDepthEnvelope(changedCut({enabled:false})).ok,false,'disabled cut must use conceptual dimensions');
assert.equal(industrialDepthEnvelope({...cropped,depth:100,layoutCuts:[{...cropped.layoutCuts[0],y1:44,y2:44}]}).ok,false);
const extended={...cropped,wallFeatures:{...cropped.wallFeatures,east:[
  {type:'fixture',style:'industrial_concrete_plinth',x:20,w:30,y:36,h:4},
  {type:'window',style:'industrial_small',x:30,w:8,y:12,h:8},
  {type:'printed_item',style:'jr_freight_maintenance_sign',x:45,w:27,y:5,h:7}
],back:[{type:'printed_item',style:'jr_freight_maintenance_sign',x:10,w:27,y:5,h:7}]}};
const retained=industrialRearCropBuildConfig(extended);
assert.equal(retained.wallFeatures.east.length,1);
assert.equal(retained.wallFeatures.east[0].w,13);
assert.equal(retained.wallFeatures.back.length,0);
assert.equal((industrialSignSheet(extended).match(/保線・資材倉庫/g)||[]).length,1);
console.log('Rear crop: retained shell, eave counts, depth bounds, feature clipping and unchanged conceptual config passed.');
