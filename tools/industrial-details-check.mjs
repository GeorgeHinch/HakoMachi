import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  INDUSTRIAL_FIXTURE_STYLES, normalizeIndustrialDetails, industrialDrainage,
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
