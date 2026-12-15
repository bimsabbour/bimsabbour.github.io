import draco3d0 from "draco3dgltf";import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import fs from 'fs';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d0.createDecoderModule()});
const [src,out]=process.argv.slice(2);const doc=await io.read(src);
const mul=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
const box=n=>{const me=n.getMesh();const m=n.getWorldMatrix();let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of me.listPrimitives()){const a=p.getAttribute('POSITION');if(!a)continue;const mn=a.getMin([]),mx=a.getMax([]);for(let i=0;i<8;i++){const w=mul(m,[i&1?mx[0]:mn[0],i&2?mx[1]:mn[1],i&4?mx[2]:mn[2]]);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],w[k]);hi[k]=Math.max(hi[k],w[k])}}}return [lo,hi]};
const EXCL=/Furniture|Plumbing Fixtures|Specialty Equipment|Lighting Fixtures|Lighting Devices|Security Devices|Electrical Fixtures|Fire Alarm|Communication Devices|Data Devices|Nurse Call|Telephone|Pipe Accessories|Duct Accessories|Planting|Entourage|Casework|Generic Models (SZT|Plant)|Parking|Site|Topography|Toposolid|Rooms|Areas|Signage|Food Service|Medical/;
let L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9];const doors=[];
for(const n of doc.getRoot().listNodes()){if(!n.getMesh())continue;const nm=n.getName();if(EXCL.test(nm))continue;const [lo,hi]=box(n);if(!isFinite(lo[0]))continue;
 for(let k=0;k<3;k++){L[k]=Math.min(L[k],lo[k]);H[k]=Math.max(H[k],hi[k])}
 if(/Doors/.test(nm)&&!/Elevator|Duct|ACCESS|Shaft|Interior-Single/i.test(nm))doors.push({nm,lo,hi,pref:/Entrance|Main|Revolving|Aluprof|Curtain|Sliding|Glass|Store/i.test(nm)?0:/Metal|Hinged|Steel|Fire|Flush|Single/i.test(nm)?8:4})}
const y0=Math.min(...doors.map(d=>d.lo[1]));
const C=doors.map(d=>{const cx=(d.lo[0]+d.hi[0])/2,cz=(d.lo[2]+d.hi[2])/2,dx=d.hi[0]-d.lo[0],dz=d.hi[2]-d.lo[2];
 const e=dx<dz?(cx-L[0]<H[0]-cx?[cx-L[0],-1,0]:[H[0]-cx,1,0]):(cz-L[2]<H[2]-cz?[cz-L[2],0,-1]:[H[2]-cz,0,1]);
 return {d,cx,cz,y:d.lo[1],w:Math.max(dx,dz),e}});
let best=null;for(const c of C){const ext=c.d.pref<8&&c.y-y0<1.5;const grp=C.filter(o=>o!==c&&o.e[1]===c.e[1]&&o.e[2]===c.e[2]&&Math.hypot(o.cx-c.cx,o.cz-c.cz)<8&&Math.abs(o.y-c.y)<1).length;
 const sc=c.e[0]+c.d.pref+0.35*Math.max(0,c.y-y0)-1.5*Math.min(grp,4)-0.8*Math.min(c.w,3);
 if(!best||sc<best.sc)best={sc,x:c.cx,y:c.y,z:c.cz,nx:c.e[1],nz:c.e[2],nm:c.d.nm,de:c.e[0],grp}}
console.log(JSON.stringify({best,doors:doors.length,y0,L,H}));
const rooms=[];for(const n of doc.getRoot().listNodes()){const e=n.getExtras();if(e&&e.type==='room'&&e.name){const w=n.getWorldMatrix();rooms.push({n:e.name,no:e.number||'',lv:e.level||'',a:e.area_m2||0,wx:w[12],wy:w[13],wz:w[14],...(e.floor_offset_m!=null&&e.eye_height_m!=null?{fo:e.floor_offset_m,eh:e.eye_height_m}:{}),fx:(w[12]-L[0])/(H[0]-L[0]),fy:(w[13]-L[1])/(H[1]-L[1]),fz:(w[14]-L[2])/(H[2]-L[2])})}}
console.error('rooms',rooms.length);
if(out.endsWith('.meta.json')){fs.writeFileSync(out,JSON.stringify({ent:{wx:best.x,wy:best.y,wz:best.z,fx:(best.x-L[0])/(H[0]-L[0]),fy:(best.y-L[1])/(H[1]-L[1]),fz:(best.z-L[2])/(H[2]-L[2]),nx:best.nx,nz:best.nz},rooms}));process.exit(0)}
const j=JSON.parse(fs.readFileSync(out));j.scenes[j.scene||0].extras={ent:{fx:(best.x-L[0])/(H[0]-L[0]),fy:(best.y-L[1])/(H[1]-L[1]),fz:(best.z-L[2])/(H[2]-L[2]),nx:best.nx,nz:best.nz},rooms};fs.writeFileSync(out,JSON.stringify(j));
