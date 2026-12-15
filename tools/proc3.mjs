import draco3d0 from "draco3dgltf";import fs from 'fs';import {descCol} from './desccol.mjs';const DESC=!!process.env.DESC;
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS,KHRMeshQuantization} from '@gltf-transform/extensions';
import {quantize} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d0.createDecoderModule()});
const src=await io.read(process.argv[2]);
const EXCL=/Planting|Entourage|Generic Models (SZT|Plant)|Parking|Site|Topography|Toposolid|Rooms|Areas/;
const HEAVY=/UCW72|Window-Panel|Mullion|Railing|Furniture|Casework|Specialty|Plumbing Fixtures|Lighting Fixtures|Food Service|Medical|Escalator|Lift|Generic Models/i;
const FURN=/Furniture|Casework|Specialty|Food Service|Medical|Signage/;
const MEP=/Duct|Pipe|Cable Tray|Conduit|Mechanical Equipment|Sprinklers|Air Terminal|Electrical Equipment|Flex/;
const STR=/Structural|SCC-S-|Columns/;
const sub=(n,me)=>{const pre=new Set(me.listPrimitives().map(p=>(p.getMaterial()?.getName()||'').slice(0,3)));
 if(pre.has('FPR')||/Sprinkler|FP_|Fire Pump|FHC|\bFE\b|Fire Hose/i.test(n))return 'fire';
 if(pre.has('PLD')||/ME-WS|WU-WA|Plumbing|Drain|PPR|PVC/i.test(n))return 'plb';
 if(pre.has('ELE')||/Electrical Equipment|Cable Tray|Conduit/.test(n))return 'ele';
 if(pre.has('MEC')||/Duct|Air Terminal|Mechanical Equipment|Flex/.test(n))return 'hvac';
 return /Pipe/.test(n)?'plb':'hvac'};
const AC=[[/louver|CELOSIA|fluted|CERAMIC-FIN|FIN-/i,[.24,.21,.19]],[/Mullion/i,[.2,.21,.23]],[/BLACK MARBLE/i,[.12,.12,.13]],[/STONE|GRC|Granite/i,[.88,.85,.79]],[/WOOD|Wood/i,[.55,.4,.28]],[/Gray Finish|steel|Galvanized|Elevator/i,[.5,.51,.52]],[/Landscape|Plant/i,[.42,.55,.38]],[/Carpet/i,[.45,.46,.52]],[/Porcelain|Ceramic Tiles|epoxy|By others/i,[.8,.8,.78]],[/Door/i,[.42,.4,.38]],[/Railing/i,[.25,.26,.28]],[/SCC_IN|Gypsum|Fire_Rate|HPL|PARTITION/i,[.9,.88,.84]]];
const CWAC=[[/WALL STRIP brown/i,[.42,.34,.27]],[/WALL STRIP/i,[.88,.79,.64]],[/(SCC_|FIN-)E2|GREY HORIZONTAL/i,[.3,.3,.32]],[/(SCC_|FIN-)E1|GREY PLAIN/i,[.56,.57,.58]],[/(SCC_|FIN-)E3-Artificial Stone BLACK|BLACK PLAIN/i,[.13,.13,.14]],[/(SCC_|FIN-)E4|BEIGE HORIZONTAL/i,[.9,.8,.63]],[/(SCC_|FIN-)E[356]|BEIGE/i,[.85,.74,.57]],[/(SCC_|FIN-)E7|GRANITE SKIRTING/i,[.35,.35,.36]],[/UCW72|Window-Panel/i,[.2,.21,.23]],[/Spandrel|Panel Curtain Panels|Mullion/i,[.24,.24,.26]],[/HOLLOW|SOLID BLOCK|CAVITY|STR-Wall|RC WALL|SCC_ STR/i,[.87,.77,.61]],[/GYPSUM|Gypsum|Ceiling|Floor|Door|Stair|Rail/i,null]];
const archCol=n=>{if(process.env.DESC){if(/Fridge|Washer|Dish ?Washer|Refrigerator/i.test(n))return [.86,.87,.89];if(/STOVE|Oven|Hood/i.test(n))return [.3,.31,.33];if(/Sink/i.test(n))return [.74,.76,.78];if(/kitchen/i.test(n))return [.7,.56,.4];if(/Sofa|Bed|Stool|Chair/i.test(n))return [.66,.6,.52];if(/wardrobe|Chest/i.test(n))return [.58,.44,.32]}if(/Plumbing Fixtures/.test(n))return [.97,.97,.96];if(/Furniture|Casework/.test(n))return /Chair|Sofa|Seat/i.test(n)?[.32,.34,.38]:[.62,.5,.38];if(FURN.test(n))return [.7,.7,.7];if(process.env.CW)for(const [r,c] of CWAC)if(r.test(n)){if(c)return c;break}for(const [r,c] of AC)if(r.test(n))return c;return [.95,.95,.93]};
const disc=(n,me)=>{if(EXCL.test(n))return null;if(/Lighting|Electrical Fixtures|Security Devices|Fire Alarm|Communication Devices|Data Devices|Nurse Call|Telephone/.test(n))return 'ele';if(/Pipe Accessories/.test(n))return 'plb';if(/Duct Accessories/.test(n))return 'hvac';if(/Plumbing Fixtures/.test(n)||FURN.test(n))return 'arch';if(/Electrical Equipment|Cable Tray|Conduit/.test(n)||MEP.test(n))return sub(n,me);if(STR.test(n)&&!/Curtain|Mullion/.test(n))return 'str';return 'arch'};
const G={};const q=v=>Math.round(v*20)/20;
const mul=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
for(const n of src.getRoot().listNodes()){const me=n.getMesh();if(!me)continue;const d0=disc(n.getName(),me);if(!d0)continue;const W=n.getWorldMatrix();
 for(const d1 of (d0==='str'&&/Floor Floors|Roofs/.test(n.getName())&&!/Footing|Foundation/i.test(n.getName())?[d0,'slab']:[d0])){const SL=d1==='slab',d=SL?'arch':d1;
 for(const p of me.listPrimitives()){const om=p.getMaterial();let c=om?om.getBaseColorFactor():[.8,.8,.8,1];if(d==='ele')c=[.5,.8,1,1];if(d==='fire')c=[.9,.15,.15,1];let a=om&&om.getAlphaMode()==='BLEND'&&c[3]<.95?.45:1;const mn=(om?om.getName():'default').replace(/[~]/g,'-').slice(0,60);const ovr=/^(default|Default|STR|ARC|PLD|ELE|FPR|MEC)$/.test(mn)||c[3]<=0.01;if(/glass|vitrage|GLASS/i.test(mn))a=.4;if(d==='arch'&&!ovr){const dk=c[0]+c[1]+c[2]<.3;if(/BLOCKWORK|ARC-BRICK|SCC-A-CEMENT/i.test(mn)&&dk)c=[.86,.8,.7,1];else if(/ARC-EARTH/i.test(mn))c=[.58,.5,.38,1];else if(/ARC-GRAVEL/i.test(mn))c=[.62,.6,.56,1];else if(/^Concrete$/i.test(mn)&&dk)c=[.62,.62,.6,1]}if(d==='arch'){if(ovr)c=a<1?[.62,.76,.84,1]:[...archCol(n.getName()),1];else{c=[...c.slice(0,3),1];if(a<1)c=[Math.min(1,c[0]*.5+.35),Math.min(1,c[1]*.5+.4),Math.min(1,c[2]*.5+.45),1]}}
  const ce=d==='arch'&&/^Ceiling|Ceilings/.test(n.getName());if(ce&&ovr){c=[.96,.96,.95,1]}if(ce)a=1;const dc=DESC&&d==='arch'&&a===1?descCol(n.getExtras()):null;if(dc)c=[...dc,1];if(SL){c=[.82,.8,.76,1];a=1}const hv=!SL&&(d!=='arch'||HEAVY.test(n.getName()));const key=`${d}~${dc?'D-'+(n.getExtras().type_mark||'x'):d==='arch'&&!ovr?mn:''}~${q(c[0])}_${q(c[1])}_${q(c[2])}_${a}${hv?'_h':''}${ce?'_c':''}${SL?'_s':''}`;const g=G[key]=G[key]||{p:[],i:[],n:0};
  const P=p.getAttribute('POSITION');const I=p.getIndices();const base=g.n;const e=[0,0,0];
  for(let k=0;k<P.getCount();k++){P.getElement(k,e);const w=mul(W,e[0],e[1],e[2]);g.p.push(w[0],w[1],w[2])}
  g.n+=P.getCount();if(I){for(let k=0;k<I.getCount();k++)g.i.push(I.getScalar(k)+base)}else for(let k=0;k<P.getCount();k++)g.i.push(base+k)}}}
const doc=new Document();const B=doc.createBuffer();const scene=doc.createScene();const per={};
const BUD={arch:900000,str:1e9,hvac:220000,plb:220000,fire:160000,ele:120000};const tot={};for(const k in G){if(!/_h/.test(k))continue;const d=k.split('~')[0];tot[d]=(tot[d]||0)+G[k].i.length/3}
for(const k in G){const g=G[k],d=k.split('~')[0];
 // weld
 const map=new Map(),pos=[],ind=new Uint32Array(g.i.length);
 for(let j=0;j<g.i.length;j++){const v=g.i[j];const x=g.p[v*3],y=g.p[v*3+1],z=g.p[v*3+2];const key=Math.round(x*200)+','+Math.round(y*200)+','+Math.round(z*200);let id=map.get(key);if(id===undefined){id=pos.length/3;map.set(key,id);pos.push(x,y,z)}ind[j]=id}
 const fp=new Float32Array(pos);const tgt=!/_h/.test(k)?ind.length:Math.max(36,Math.floor(g.i.length/3*Math.min(1,BUD[d]/tot[d])))*3;
 let si=ind;if(si.length>tgt){[si]=MeshoptSimplifier.simplify(ind,fp,3,tgt,0.01,[]);if(si.length>tgt*1.4){const r=MeshoptSimplifier.simplifySloppy(ind,fp,3,null,tgt,0.004);si=r[0]}}
 const rm=new Map(),np=[],ni=new Uint32Array(si.length);for(let j=0;j<si.length;j++){let id=rm.get(si[j]);if(id===undefined){id=np.length/3;rm.set(si[j],id);np.push(fp[si[j]*3],fp[si[j]*3+1],fp[si[j]*3+2])}ni[j]=id}
 if(!ni.length)continue;per[d]=(per[d]||0)+ni.length/3;
 const [r,gg,b,a]=k.split('~')[2].split('_').map(Number);const mat=doc.createMaterial(k).setBaseColorFactor([r,gg,b,a]);if(a<1)mat.setAlphaMode('BLEND');
 const prim=doc.createPrimitive().setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(new Float32Array(np)).setBuffer(B)).setIndices(doc.createAccessor().setType('SCALAR').setArray(np.length/3>65535?ni:new Uint16Array(ni)).setBuffer(B)).setMaterial(mat);
 scene.addChild(doc.createNode(k).setMesh(doc.createMesh(k).addPrimitive(prim)))}
console.log('before',tot,'after',per);
if(process.env.META){scene.setExtras(JSON.parse(fs.readFileSync(process.env.META)))}
const {MeshoptEncoder}=await import('meshoptimizer');await MeshoptEncoder.ready;
const {meshopt,reorder}=await import('@gltf-transform/functions');const {EXTMeshoptCompression}=await import('@gltf-transform/extensions');
await doc.transform(reorder({encoder:MeshoptEncoder}),quantize(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
const io3=new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder});
await io3.write(process.argv[3]+'.glb',doc);console.log('glb',fs.statSync(process.argv[3]+'.glb').size);
