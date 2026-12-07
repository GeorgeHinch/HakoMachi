/* Reusable industrial detailing for 1:150 buildings.
 * Native layered wall fixtures and optional separate resin-printable accessories.
 * Dimensions in millimetres. No structural wall changes or lighting changes.
 */
const layer = (fill, features = []) => ({material:'cladding',panelFill:fill,frameColor:'#505655',features});
const line = (x1,y1,x2,y2) => ({type:'rail',x1,y1,x2,y2});
export const INDUSTRIAL_FIXTURE_STYLES = {
  industrial_concrete_plinth: {
    label:'Concrete plinth', description:'Two paper layers; trim into lengths between door and bay openings. Score expansion joints lightly.',
    width:30,height:4,depthTier:'medium',toolboxSection:'industrial_fixtures',
    pieces:[layer('#8f9089'),{...layer('#b3b0a5'),featureGenerator:(w,h)=> {
      const marks=[line(0,0.35,w,0.35)]; for(let x=12;x<w-0.3;x+=12) marks.push(line(x,0.35,x,h)); return marks;
    }}]
  },
  industrial_shutter_guide: {
    label:'Roller shutter guide',description:'Two layered metal strips beside a shutter opening; do not overlap its clear opening.',
    width:0.9,height:25,depthTier:'medium',toolboxSection:'industrial_fixtures',
    pieces:[layer('#747d80'),{...layer('#a6aeae'),featureGenerator:(w,h)=>[line(w*.28,0,w*.28,h),line(w*.72,0,w*.72,h)]}]
  },
  industrial_shutter_lintel: {
    label:'Roller shutter hood / lintel',description:'Three-layer sheet-metal cover above a roller shutter, with seams and fasteners.',
    width:41.8,height:2.7,depthTier:'deep',toolboxSection:'industrial_fixtures',
    pieces:[layer('#717b80'),layer('#929c9f'),{...layer('#b1b8b7'),featureGenerator:(w,h)=>{
      const marks=[line(0,h*.23,w,h*.23),line(0,h*.8,w,h*.8)];
      for(let x=2;x<w-1;x+=9) marks.push({type:'stud',cx:x,cy:h*.52,r:.13});
      return marks;
    }}]
  },
  industrial_closed_shutter: {
    label:'Closed surface roller shutter',description:'A closed metal shutter facade over a solid wall; use where a second working bay is not needed.',
    width:24,height:20,depthTier:'medium',toolboxSection:'industrial_fixtures',
    pieces:[layer('#667073'),{...layer('#a9b0b0'),featureGenerator:(w,h)=>{
      const a=[line(.3,0,.3,h),line(w-.3,0,w-.3,h)];
      for(let y=.7;y<h-.2;y+=.7)a.push(line(.3,y,w-.3,y));
      if(h>4)a.push({type:'panel',x1:w*.44,y1:h-1.5,x2:w*.56,y2:h-.8});
      return a;
    }}]
  },
  industrial_pipe_guard: {
    label:'Pipe protection plate',description:'Layered steel channel guard over the base of a wall-mounted drain or conduit.',
    width:2,height:5,depthTier:'medium',toolboxSection:'industrial_fixtures',
    pieces:[layer('#666c6c'),{...layer('#969a95'),featureGenerator:(w,h)=>[line(w*.2,0,w*.2,h),line(w*.8,0,w*.8,h)]}]
  },
  industrial_door_threshold: {
    label:'Steel threshold plate',description:'Narrow scored steel sill for a personnel doorway. Position on the solid wall or install separately on the floor.',
    width:7,height:0.7,depthTier:'shallow',toolboxSection:'industrial_fixtures',
    pieces:[{...layer('#7d8584'),featureGenerator:(w,h)=>{const a=[];for(let x=.5;x<w-.2;x+=.7)a.push(line(x,0,x+.35,h));return a;}}]
  }
};

export const INDUSTRIAL_PRINTED_STYLES = {
  jr_freight_maintenance_sign:{
    label:'JR Freight maintenance sign',description:'Japanese railway stores identification. Print at actual size and glue to wall.',
    width:27,height:7,
    designSvg:(w,h)=>'<rect width="'+w+'" height="'+h+'" fill="#f4f3eb" stroke="#7e898b" stroke-width=".1"/>'+
      '<rect x="0" y="0" width="'+w+'" height="'+(h*.16)+'" fill="#295d7b"/>'+
      '<text x="'+(w*.08)+'" y="'+(h*.50)+'" font-family="Yu Gothic,Meiryo,sans-serif" font-size="'+(h*.28)+'" font-weight="bold" fill="#295d7b">JR貨物</text>'+
      '<text x="'+(w*.08)+'" y="'+(h*.83)+'" font-family="Yu Gothic,Meiryo,sans-serif" font-size="'+(h*.22)+'" fill="#282c2e">保線・資材倉庫</text>'
  }
};
const safetySign=(w,h)=>'<rect width="'+w+'" height="'+h+'" fill="#faf9f2" stroke="#2f6244" stroke-width=".12"/>'+
  '<path d="M '+(w*.44)+' '+(h*.08)+' h '+(w*.12)+' v '+(h*.08)+' h '+(w*.16)+' v '+(h*.06)+' h -'+(w*.16)+' v '+(h*.08)+' h -'+(w*.12)+' v -'+(h*.08)+' h -'+(w*.16)+' v -'+(h*.06)+' h '+(w*.16)+' Z" fill="#178649"/>'+
  ['安','全','第','一'].map((c,i)=>'<text x="'+(w/2)+'" y="'+(h*(.40+i*.16))+'" text-anchor="middle" font-family="Yu Gothic,Meiryo,sans-serif" font-size="'+(h*.145)+'" font-weight="bold" fill="#244e38">'+c+'</text>').join('');
export function industrialSignSheet(cfg) {
  cfg=industrialRearCropBuildConfig(cfg)||cfg;
  const signs=[];
  for(const face of ['front','back','east','west'])for(const op of cfg.wallFeatures?.[face]||[]){
    if(op.type!=='printed_item')continue;
    const fn=INDUSTRIAL_PRINTED_STYLES[op.style]?.designSvg||(op.style==='safety_first_vertical'?safetySign:null);
    const w=Number(op.w),h=Number(op.h);if(fn&&w>0&&h>0&&w<=100&&h<=100)signs.push({w,h,fn});
  }
  if(!signs.length)return null;
  // Actual size; separate from laser sheets. Each sign has 2 mm trimming space.
  const W=Math.max(50,...signs.map(s=>s.w+4)),H=4+signs.reduce((n,s)=>n+s.h+2,0);
  let y=2,body='';for(const s of signs){body+='<g transform="translate(2 '+y+')">'+s.fn(s.w,s.h)+'</g>';y+=s.h+2;}
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'mm" height="'+H+'mm" viewBox="0 0 '+W+' '+H+'">'+body+'</svg>';
}

export const INDUSTRIAL_ACCESSORIES = Object.freeze({
  workbench:{label:'Steel workshop bench',size:[12,4.5,7.3],count:1},
  tool_cabinet:{label:'Drawer tool cabinet',size:[4.5,3.2,6],count:1},
  parts_rack:{label:'Open parts rack',size:[10,3.6,12],count:2},
  locker:{label:'Two-door staff locker',size:[5,3,11],count:1},
  bollard:{label:'Square steel safety bollard',size:[1.4,1.4,6.5],count:2},
  condenser:{label:'External AC condenser',size:[6,2.5,5],count:1},
  electrical_box:{label:'Electrical distribution cabinet',size:[5,2.5,9],count:1}
});

const num=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
export function normalizeIndustrialDetails(raw) {
  const r=raw && typeof raw==='object'?raw:{};
  const counts={};
  for(const [key,info] of Object.entries(INDUSTRIAL_ACCESSORIES)) {
    counts[key]=Math.max(0,Math.min(20,Math.floor(num(r.counts?.[key],0))));
  }
  const lim=num(r.maxDepthMm,0);
  return {enabled:r.enabled===true,gutters:r.gutters===true,counts,
    maxDepthMm:lim>0?Math.min(500,lim):0};
}
/* Layout coordinates are x across the frontage and y from front to back.
 * This exact mode covers a single, full-width straight rear cut through the
 * front slope of an EW gable. Other cuts retain the legacy layout cropper.
 * Use a transient build config so the editable .hako retains the conceptual
 * dimensions, roof and cut. Never mutate the saved wall feature arrays.
 */
export function industrialRearCrop(cfg) {
  const cuts=(cfg?.layoutCuts||[]).filter(c=>c&&c.enabled!==false);
  if(!cuts.length||cuts.length!==1||cfg.roofStyle!=='gabled'||(cfg.roofRidgeDirection||'ew')!=='ew')return null;
  const c=cuts[0],W=num(cfg.width),D=num(cfg.depth),t=num(cfg.coreThickness,1.5);
  const x1=Number(c.x1),x2=Number(c.x2),y1=Number(c.y1),y2=Number(c.y2);
  if(![x1,x2,y1,y2].every(Number.isFinite)||c.type!=='line'||c.solidBack!==true||
     Math.abs(y1-y2)>1e-6||Math.min(x1,x2)>1e-6||Math.max(x1,x2)<W-1e-6||
     ((x2>x1)!==(c.keepSide==='right')))return null;
  const depth=(y1+y2)/2,fullPitch=Number(cfg.roofPitch)||10;
  if(!(W>0&&depth>=2*t+10&&depth<D/2-1e-6&&fullPitch>0))return null;
  // Avoid silently dropping geometry this specialized generator does not
  // yet model. Existing general cropping behavior remains available.
  if((cfg.wings||[]).length||cfg.frontCornerChamfer?.enabled||cfg.groundFloorOffsetEnabled||
     cfg.rooftopMechRoom||(cfg.rooftopItems||[]).length||
     Object.values(cfg.rooftopEquipment||{}).some(v=>num(v)>0)||cfg.rooftopShield?.enabled||
     (cfg.billboards||[]).length||(cfg.awnings||[]).length||(cfg.wallExposureZones||[]).length||
     (cfg.roofHoles||[]).length||(cfg.skylights||[]).length||(cfg.embeddedRails||[]).length||
     cfg.trusses?.enabled||cfg.floorOutlineOpening||num(cfg.floorCount,1)!==1||
     cfg.trimTop||cfg.trimBottom||cfg.trimBelt||cfg.soffitCladding||
     (cfg.wallFeatures?.front||[]).some(o=>o.type==='bay'&&o.style==='through')||
     ['front','east','west'].some(f=>(cfg.wallFeatures?.[f]||[]).some(o=>['awning','balcony','cladding_override','bay'].includes(o.type)&&!(f==='front'&&o.type==='bay'))))return null;
  return {depth,conceptualDepth:D,fullPitch,rise:fullPitch*depth/(D/2),
    sideSpan:depth-2*t,frontOverhang:Math.max(0,num(cfg.roofOverhangFB)),cutId:c.id||null};
}

export function industrialRearCropBuildConfig(cfg) {
  const crop=industrialRearCrop(cfg);
  if(!crop)return null;
  const t=num(cfg.coreThickness,1.5),cT=num(cfg.claddingThickness,.28);
  const result={...cfg,depth:crop.depth,roofStyle:'slanted',roofSlopeDirection:'back',roofPitch:crop.rise,
    layoutCuts:[],wallFeatures:{...cfg.wallFeatures,back:[]},backDoorCount:0,
    _industrialRearCrop:crop};
  // Side editor X is measured from the front. Existing features in the retained
  // interval retain their coordinates; do not stretch real window/door inserts.
  for(const face of ['east','west']){
    const features=cfg.wallFeatures?.[face];
    if(!Array.isArray(features))continue;
    result.wallFeatures[face]=features.flatMap(o=>{
      const x=Number(o.x),w=Number(o.w);
      if(!Number.isFinite(x)||!Number.isFinite(w)||w<=0)return [];
      const lo=Math.max(0,x),hi=Math.min(crop.sideSpan,x+w);
      if(hi<=lo)return [];
      if(lo!==x||hi<x+w-1e-6){
        if(o.type==='fixture'&&o.style==='industrial_concrete_plinth'&&hi-lo>=1)
          return [{...o,x:lo,w:hi-lo}];
        return []; // no partial windows, signs, or other accessory inserts
      }
      return [{...o}];
    });
  }
  // Recompute partition tab positions against retained interior dimensions.
  result.internalWalls=Object.fromEntries(Object.entries(cfg.internalWalls||{}).map(([level,walls])=>[level,(walls||[]).flatMap(w=>{
    const y1=Number(w.y1),y2=Number(w.y2),x1=Number(w.x1),x2=Number(w.x2);
    if(![x1,x2,y1,y2].every(Number.isFinite))return [];
    const a=Math.max(0,Math.min(crop.sideSpan,y1)),b=Math.max(0,Math.min(crop.sideSpan,y2));
    if(y1>crop.sideSpan&&y2>crop.sideSpan)return [];
    // The floor editor produces axis-aligned partitions.
    if(Math.abs(x1-x2)>1e-6&&Math.abs(y1-y2)>1e-6)return [];
    if(Math.hypot(x2-x1,b-a)<2*t)return [];
    return [{...w,y1:a,y2:b}];
  })]));
  // Floor holes use interior coordinates; keep only holes with their complete
  // bounds inside the retained section. Unknown shapes are not silently copied.
  const keepHole=h=>{
    const y=Number(h.y),radius=Math.max(0,Number(h.d||h.diameter||0)/2),height=Math.max(0,Number(h.h||h.height||0));
    return Number.isFinite(y)&&y-radius>=0&&y+Math.max(radius,height)<=crop.sideSpan+1e-6;
  };
  if(Array.isArray(cfg.floorHoles))result.floorHoles=cfg.floorHoles.filter(keepHole);
  else if(cfg.floorHoles&&typeof cfg.floorHoles==='object')result.floorHoles=Object.fromEntries(Object.entries(cfg.floorHoles).map(([k,v])=>[k,Array.isArray(v)?v.filter(keepHole):v]));
  return result;
}

export function industrialDrainage(cfg) {
  const opt=normalizeIndustrialDetails(cfg?.industrialDetails);
  if(!opt.enabled||!opt.gutters||cfg.roofStyle!=='gabled'||(cfg.wings||[]).length) return null;
  const crop=industrialRearCrop(cfg);
  if((cfg.layoutCuts||[]).some(c=>c&&c.enabled!==false)&&!crop)return null;
  const ridge=cfg.roofRidgeDirection==='ns'?'ns':'ew';
  const long=ridge==='ew'?num(cfg.width):num(cfg.depth);
  const over=Math.max(0,num(ridge==='ew'?cfg.roofOverhangEW:cfg.roofOverhangFB));
  const span=long+2*over;
  if(span<10||span>600) return null;
  const segments=Math.ceil(span/40), length=span/segments;
  const wallHeight=num(cfg.height);
  if(wallHeight<10||wallHeight>500) return null;
  return {ridge,span,segments,length,wallHeight,eaves:crop?['front']:ridge==='ew'?['front','back']:['east','west'],channelWidth:1.5,channelHeight:1.15,wall:.3,
    offset:Math.max(0,num(ridge==='ew'?cfg.roofOverhangFB:cfg.roofOverhangEW)),downpipeLength:wallHeight-1};
}
/* Conservative envelope for simple rectangular gabled workshop only. It is
 * intentionally NOT a general building clearance validator. Separate loose
 * accessories must still be positioned inside the specified envelope.
 */
export function industrialDepthEnvelope(cfg) {
  const o=normalizeIndustrialDetails(cfg?.industrialDetails);
  if(!o.enabled||!o.maxDepthMm) return null;
  const crop=industrialRearCrop(cfg);
  if(cfg.roofStyle!=='gabled'||(cfg.wings||[]).length||cfg.groundFloorOffsetEnabled||cfg.frontCornerChamfer?.enabled||cfg.rooftopMechRoom||
     (cfg.rooftopItems||[]).length||Object.values(cfg.rooftopEquipment||{}).some(v=>num(v)>0)||
     cfg.rooftopShield?.enabled||(cfg.billboards||[]).length||(cfg.awnings||[]).length||
     (cfg.wallExposureZones||[]).length||((cfg.layoutCuts||[]).some(c=>c&&c.enabled!==false)&&!crop)) return {unsupported:true,limit:o.maxDepthMm};
  const d=num(cfg.depth),t=Math.max(0,num(cfg.claddingThickness,.28)),oh=Math.max(0,num(cfg.roofOverhangFB));
  const slope=Math.atan2(Math.max(0,num(cfg.roofPitch)),Math.max(.01,(cfg.roofRidgeDirection==='ns'?num(cfg.width):d)/2));
  const roof=oh+2*t+Math.abs(Math.sin(slope))*(num(cfg.coreThickness,1.5)+t);
  const gutter=industrialDrainage(cfg);
  const perFace={front:roof,back:crop?2*t+Math.abs(Math.sin(slope))*(num(cfg.coreThickness,1.5)+t):roof};
  for(const face of crop?['front']:['front','back']) {
    for(const f of cfg.wallFeatures?.[face]||[]) {
      if(f.type==='fixture') {
        const style=INDUSTRIAL_FIXTURE_STYLES[f.style]||globalThis.FIXTURE_STYLES?.[f.style];
        if(!style) return {unsupported:true,limit:o.maxDepthMm};
        const proud=(style.pieces||[]).reduce((a,p)=>a+(p.material==='core'?num(cfg.coreThickness,1.5):t),0);
        perFace[face]=Math.max(perFace[face],t+proud);
      } else if(f.type==='awning'||f.type==='balcony') return {unsupported:true,limit:o.maxDepthMm};
      else if(f.type==='printed_item') perFace[face]=Math.max(perFace[face],t+.2);
      else if(f.type==='bay'||f.type==='door'||f.type==='window') perFace[face]=Math.max(perFace[face],3*t);
    }
    if(gutter?.eaves.includes(face)) perFace[face]=Math.max(perFace[face],roof+gutter.channelWidth+.13);
  }
  if(cfg.trimOverhang&&(cfg.trimTop||cfg.trimBottom||cfg.trimBelt)) {
    for(const f of ['front','back'])perFace[f]=Math.max(perFace[f],t+num(cfg.trimOverhang)+t);
  }
  const retainedDepth=crop?crop.depth:d;
  const estimated=retainedDepth+perFace.front+perFace.back;
  return {estimated,retainedDepth,conceptualDepth:d,front:perFace.front,back:perFace.back,limit:o.maxDepthMm,ok:estimated<=o.maxDepthMm+1e-6};
}

/* Generate boundary triangles of a union of orthogonal solids. Every touching
 * box is fused: shared/internal faces are never emitted. Avoids nonmanifold
 * overlapping cuboids in the printable parts. */
export function meshUnion(boxes) {
  const b=boxes.filter(b=>b.length===6&&b.every(Number.isFinite)).map(b=>b.map(v=>Math.round(v*10000)/10000)).filter(b=>b[0]<b[3]&&b[1]<b[4]&&b[2]<b[5]);
  if(!b.length) return [];
  const axes=[0,1,2].map(k=>[...new Set(b.flatMap(v=>[v[k],v[k+3]]))].sort((a,b)=>a-b));
  const [xs,ys,zs]=axes, [nx,ny,nz]=axes.map(a=>a.length-1);
  const occ=new Uint8Array(nx*ny*nz);
  const idx=(i,j,k)=>(i*ny+j)*nz+k;
  for(const p of b){
    const lo=axes.map((a,k)=>a.indexOf(p[k])),hi=axes.map((a,k)=>a.indexOf(p[k+3]));
    for(let i=lo[0];i<hi[0];i++)for(let j=lo[1];j<hi[1];j++)for(let k=lo[2];k<hi[2];k++)occ[idx(i,j,k)]=1;
  }
  const at=(i,j,k)=>i>=0&&j>=0&&k>=0&&i<nx&&j<ny&&k<nz&&occ[idx(i,j,k)];
  const tri=[],quad=(a,b,c,d)=>tri.push([a,b,c],[a,c,d]);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++){
    if(!at(i,j,k))continue;
    const x=xs[i],X=xs[i+1],y=ys[j],Y=ys[j+1],z=zs[k],Z=zs[k+1];
    const a=[x,y,z],b=[X,y,z],c=[X,Y,z],d=[x,Y,z],e=[x,y,Z],f=[X,y,Z],g=[X,Y,Z],h=[x,Y,Z];
    if(!at(i-1,j,k))quad(a,e,h,d);
    if(!at(i+1,j,k))quad(b,c,g,f);
    if(!at(i,j-1,k))quad(a,b,f,e);
    if(!at(i,j+1,k))quad(d,h,g,c);
    if(!at(i,j,k-1))quad(a,d,c,b);
    if(!at(i,j,k+1))quad(e,f,g,h);
  }
  return tri;
}
export function binaryStl(boxes) {
  const ts=meshUnion(boxes),buf=new ArrayBuffer(84+50*ts.length),v=new DataView(buf);
  v.setUint32(80,ts.length,true);
  ts.forEach((t,i)=>{
    let off=84+50*i;
    const a=t[1].map((x,k)=>x-t[0][k]),b=t[2].map((x,k)=>x-t[0][k]);
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n);
    for(const x of [...n.map(x=>x/l),...t.flat()]){v.setFloat32(off,x,true);off+=4;}
    v.setUint16(off,0,true);
  });
  return buf;
}
const box=(x,y,z,w,d,h)=>[x,y,z,x+w,y+d,z+h];
export function accessoryBoxes(key) {
  const p=[];
  const add=(...args)=>p.push(box(...args));
  if(key==='workbench'){
    add(0,0,5.5,12,4.5,.5);
    for(const x of [.4,10.9])for(const y of [.4,3.4])add(x,y,0,.7,.7,5.6);
    add(.4,.4,1.2,11.2,3.7,.45);add(.4,3.7,1.4,11.2,.4,4.2);
    add(.4,0,4.15,11.2,.45,1.5);
    // Small machinist vice, fixed jaw, moving jaw and handle.
    add(8.2,.65,6,2.4,1.7,.4);add(8.45,.8,6.35,.65,1.4,.9);
    add(9.65,.8,6.35,.65,1.4,.9);add(8.9,1.15,6.4,1.1,.7,.35);
  }else if(key==='tool_cabinet'){
    add(.25,.15,.4,4,2.8,5.35);add(0,0,5.65,4.5,3.2,.35);add(.25,.15,0,4,.5,.5);
    for(let i=0;i<5;i++){const z=.55+i;add(.45,0,z,3.6,.35,.8);add(1.45,-.16,z+.48,1.6,.25,.18);}
  }else if(key==='parts_rack'){
    for(const x of [0,9.4])for(const y of [0,3])add(x,y,0,.6,.6,12);
    for(const z of [.4,3.1,5.8,8.5,11.4]){add(0,0,z,10,3.6,.45);add(0,3.1,z,.6,0.5,1.05);add(9.4,3.1,z,.6,.5,1.05);add(.5,3.05,z,9,.55,.9);}
    add(.25,3.1,0,.4,.5,12);add(9.3,3.1,0,.4,.5,12);
    // A few bins leave visible open shelf space.
    add(.85,.45,3.55,2.8,2.2,1.35);add(4.2,.6,6.25,2.9,2,1.4);add(1.1,.5,8.95,4,2.5,1.45);
  }else if(key==='locker'){
    add(0,.3,.3,5,2.7,10.7);add(.25,0,.55,2.15,.4,10.05);add(2.6,0,.55,2.15,.4,10.05);
    for(const x of [1.95,4.3]){add(x,-.16,4.3,.25,.28,.75);for(const z of [8.8,9.2,9.6])add(x-1.25,-.13,z,1.25,.18,.18);}
    add(.2,.3,0,4.6,2.4,.4);
  }else if(key==='bollard'){
    add(0,0,0,1.4,1.4,.35);add(.25,.25,.35,.9,.9,5.9);add(.18,.18,6.05,1.04,1.04,.35);
    for(const z of [1.2,3.1,5])add(.19,.19,z,1.02,1.02,.24);
  }else if(key==='condenser'){
    add(0,.25,.45,6,2.25,4.55);add(.3,0,.8,3.25,.45,3.6);
    for(let i=0;i<7;i++)add(.5,-.14,1+i*.43,2.85,.18,.16);
    add(3.85,0,.8,1.85,.4,3.6);for(const z of [1.15,1.55,1.95,2.35])add(4.1,-.13,z,1.3,.18,.15);
    add(.3,.45,0,1,1.75,.55);add(4.7,.45,0,1,1.75,.55);
  }else if(key==='electrical_box'){
    add(0,.25,.5,5,2.25,8.5);add(.2,0,.75,2.2,.35,7.9);add(2.6,0,.75,2.2,.35,7.9);
    add(2,-.16,4,.27,.27,1.15);add(2.85,-.16,4,.27,.27,1.15);
    add(.6,-.13,6.9,1.3,.17,.8);for(const z of [1.2,1.65,2.1])add(3,-.13,z,1.2,.18,.18);
    add(.3,.25,0,4.4,2,.55);
  }
  return p;
}
export function gutterBoxes(length,capStart,capEnd) {
  const l=length,w=1.5,h=1.15,t=.3;
  const p=[box(0,0,0,l,w,t),box(0,0,0,l,t,h),box(0,w-t,0,l,t,h)];
  if(capStart)p.push(box(0,0,0,t,w,h));
  if(capEnd)p.push(box(l-t,0,0,t,w,h));
  // Visible brackets on exterior, with shallow raised rib on underside.
  for(let x=2.5;x<l-1;x+=8)p.push(box(x,0,0,.45,w+.13,.35),box(x,w-.2,.25,.45,.33,.9));
  return p;
}
export function downpipeBoxes(length,offset) {
  // Lay flat in printer. Rotate into vertical position when installing.
  const p=[box(0,0,0,length,.85,.85)];
  const elbow=Math.min(3,Math.max(.85,offset));
  p.push(box(0,0,0,.85,elbow+.85,.85),box(.65,elbow,0,1.2,.85,.85));
  p.push(box(length-.85,0,0,.85,1.5,.85));
  for(let x=4;x<length-2;x+=7)p.push(box(x,0,0,.45,1.15,1.0));
  return p;
}
export function industrialPrintParts(cfg) {
  const o=normalizeIndustrialDetails(cfg?.industrialDetails);
  if(!o.enabled)return [];
  const out=[];
  for(const [key,count] of Object.entries(o.counts))if(count>0){
    const boxes=accessoryBoxes(key);if(boxes.length)out.push({name:key,count,boxes});
  }
  const g=industrialDrainage(cfg);
  if(g){
    const eaves=g.eaves.length;
    if(g.segments===1)out.push({name:'gutter_both_capped',count:eaves,boxes:gutterBoxes(g.length,true,true)});
    else{
      out.push({name:'gutter_left_cap',count:eaves,boxes:gutterBoxes(g.length,true,false)},
        {name:'gutter_right_cap',count:eaves,boxes:gutterBoxes(g.length,false,true)});
      if(g.segments>2)out.push({name:'gutter_middle',count:eaves*(g.segments-2),boxes:gutterBoxes(g.length,false,false)});
    }
    out.push({name:'downpipe_elbow',count:eaves*2,boxes:downpipeBoxes(g.downpipeLength,g.offset)});
  }
  return out;
}
export function addIndustrialDetailsToZip(zip,cfg) {
  const o=normalizeIndustrialDetails(cfg?.industrialDetails);
  if(!o.enabled)return;
  const parts=industrialPrintParts(cfg),g=industrialDrainage(cfg),limit=industrialDepthEnvelope(cfg);
  if(limit&&!limit.unsupported&&!limit.ok)throw new Error('Industrial detail depth '+limit.estimated.toFixed(2)+' mm exceeds '+limit.limit+' mm.');
  if(limit?.unsupported)throw new Error('Depth constraint requires a supported rectangular gabled building or straight solid-backed rear crop before its ridge.');
  if(o.gutters&&(cfg.layoutCuts||[]).some(c=>c&&c.enabled!==false)&&!g)throw new Error('Drainage is not supported for this layout cut.');
  for(const p of parts)zip.file('industrial_resin/'+p.name+'_print_'+p.count+'.stl',binaryStl(p.boxes));
  const signSheet=industrialSignSheet(cfg); if(signSheet)zip.file('industrial_printed/JR_and_safety_signs.svg',signSheet);
  const lines=['Industrial detail kit — dimensions in mm, 1:150','Print quantities are in filenames; each STL contains ONE part.',
    'Resin parts are independent of laser-cut material sheets. Wash, cure, test-fit and paint before gluing.',
    'Place loose exterior accessories within the installation envelope; do not put them between fence and running track.',
    'The concrete plinth, shutter guides, shutter hood and guard plates are normal wall fixtures and export with the cladding.',
    'Glue plinth strips between openings, then fit guides beside the shutter and hood directly above it.',
    'For the open bay, keep workbench and tool drawers behind the opening and rack against the rear wall.',
    'Use the flat backs of downpipes against the wall; fit upper elbow to the eaves, trim lower outlet as required.',
    'Print the signage SVG at 100%, never laser it. Fit the AC condenser and distribution cabinet on a side wall, not front or rear. Keep bollard base behind the gutter projection.',
    'Avoid heavy supports on visible thin ribs; gutters should be printed angled to drain resin.'];
  if(g)lines.push('Gutters: '+g.segments+' sections per retained eave ('+g.eaves.join(', ')+') at '+g.length.toFixed(2)+' mm each; butt-join, cap at each end. '+(2*g.eaves.length)+' downpipes, one at each retained eave end. Roof ridge '+g.ridge+'.');
  const crop=industrialRearCrop(cfg);if(crop)lines.push('Rear crop: conceptual depth '+crop.conceptualDepth+' mm, retained core depth '+crop.depth+' mm. Back is a plain structural closure; do not install gutters, downpipes, rear trim or rear facade details on it.');
  if(limit&&!limit.unsupported)lines.push('Estimated installed envelope: '+limit.estimated.toFixed(2)+' mm, limit '+limit.limit+' mm. Loose accessories and actual assembly fit still require checking.');
  for(const p of parts)lines.push(p.name+' × '+p.count);
  zip.file('industrial_resin/README.txt',lines.join('\n')+'\n');
}
