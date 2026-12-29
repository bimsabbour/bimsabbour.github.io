// One building exported as one GLB per discipline (ARC / STR / MEP), any size.
// node --max-old-space-size=6500 multi.mjs OUT ARC=a.glb STR=s.glb MEP=m.glb   (HQ=1 = full detail, META=x.meta.json)
// Every element is welded + simplified on its own before merging, so huge exports fit in memory.
// One single file with every discipline: ALL=x.glb (discipline picked per element). SITE=x0,z0,x1,z1 crops elements wider than 40 m (site slabs) to that box.
// Piles are left out (they would double the height of the card view); anything below FLOOR (m) is clamped.
import draco3d0 from "draco3dgltf";import fs from 'fs';
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS,KHRMeshQuantization,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {quantize,meshopt,reorder} from '@gltf-transform/functions';import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const HQ=!!process.env.HQ,FLOOR=+(process.env.FLOOR||-3.2),out=process.argv[2];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d0.createDecoderModule()});
const SKIP=/Pile-Steel|^Room|Areas|Planting|Entourage|Duct Insulations|Pipe Insulations/;
const FIN=[ // finish colours: first match on "type name | description | material"
 [/E1-LOCAL RIYADH|Riyadh Stone/i,[.87,.76,.58]],[/HENDI STONE/i,[.78,.65,.47]],[/E2-JOTUN|Ivory Easy/i,[.94,.9,.8]],
 [/BRICK.*SIGNAGE|Light Brown Paint/i,[.66,.51,.37]],[/PAINT-BRICK|Beige Paint With Brick/i,[.86,.76,.61]],[/EX-PAINT|Tuscan Texture/i,[.9,.83,.7]],[/FIN-E1|Light beige Paint/i,[.9,.84,.72]],
 [/WPC/i,[.44,.31,.21]],[/RAL#?5014/i,[.38,.46,.57]],[/Marble Stairs|ARC-Nosing/i,[.36,.36,.37]],[/GRANITE/i,[.4,.39,.37]],
 [/Catwalk/i,[.45,.46,.47]],[/Epoxy|cement screed|STR FLOOR/i,[.7,.68,.64]],[/PORCE|Porciline/i,[.87,.81,.71]],[/Terrazz?o|Ceramic/i,[.84,.8,.72]],[/BY OTHER/i,[.8,.76,.69]],
 [/HOLLOW|SOLID BLOCK|Masonry/i,[.86,.79,.69]],[/Gypsum|GYPSU|WALL STRIP/i,[.93,.91,.87]],[/Reinforced_Concrete|SCC-S-|STR-|CAST-IN-PLACE/i,[.76,.74,.7]],
 [/Doors .*Wood/i,[.56,.4,.27]],[/Doors /i,[.5,.49,.47]],[/Plumbing Fixtures/i,[.96,.96,.95]],[/Railing|TopRail|RAILING/i,[.32,.33,.35]]];
// project finishes: FIN=fin/x.json = {m:[[regex,[r,g,b]]] on material name, o:[...] same as m but also wins over glass, s:[...] on "type | description | material"}, tried before the table above
const PF=process.env.FIN?JSON.parse(fs.readFileSync(process.env.FIN)):{};for(const k of ['m','s','o'])PF[k]=(PF[k]||[]).map(([r,c])=>[new RegExp(r,'i'),c]);
// BOX=x0,z0,x1,z1 drops elements whose centre is outside (strays); TOP = highest y (m), anything above is clamped
const BOX=process.env.BOX?process.env.BOX.split(',').map(Number):null,TOP=+(process.env.TOP||1e6);
// DROP=regex leaves out elements by name (e.g. security devices, which must not be public)
const DROP=process.env.DROP?new RegExp(process.env.DROP,'i'):null;let dropped=0;
const SITE=process.env.SITE?process.env.SITE.split(',').map(Number):null;
const dOf=n=>/Structural (Columns|Framing|Foundations)/.test(n)||/^(Floor|Wall|StairsRun|StairsLanding).*SCC-S-/.test(n)?'STR':/Roller_Sh|Lutron/.test(n)?'ARC':/^(Pipe|Duct|FlexDuct|FlexPipe|CableTray|Conduit)\b|^FamilyInstance (Pipe|Duct|Cable Tray|Conduit|Air Terminals|Mechanical Equipment|Sprinklers|Lighting|Electrical|Security|Fire Alarm|Data Devices|Communication|Telephone|Nurse)/.test(n)?'MEP':'ARC';
const g8=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055,q=v=>Math.round(v*20)/20;
const TEX=process.env.TEX?JSON.parse(fs.readFileSync(process.env.TEX)):{};
const G={},rep={};
const add=(key,h,p,i)=>{const g=G[key]=G[key]||{h,c:[],nv:0,ni:0};g.c.push([p,i]);g.nv+=p.length/3;g.ni+=i.length};
for(const a of process.argv.slice(3)){const [D0,f]=a.split('=');const src=await io.read(f);let t0=0,t1=0;
 for(const n of src.getRoot().listNodes()){const me=n.getMesh();if(!me)continue;const nm=n.getName();if(SKIP.test(nm)||DROP&&DROP.test(nm)&&++dropped)continue;const D=D0==='ALL'?dOf(nm):D0;
  const e=n.getExtras()||{},W=n.getWorldMatrix();const parts={};
  if(BOX){const a=me.listPrimitives()[0]?.getAttribute('POSITION');if(!a||!a.getCount())continue;const l=a.getMin([]),h=a.getMax([]),m=l.map((v,k)=>(v+h[k])/2),x=W[0]*m[0]+W[4]*m[1]+W[8]*m[2]+W[12],z=W[2]*m[0]+W[6]*m[1]+W[10]*m[2]+W[14];if(x<BOX[0]||z<BOX[1]||x>BOX[2]||z>BOX[3])continue}
  for(const p of me.listPrimitives()){const P=p.getAttribute('POSITION');if(!P)continue;const om=p.getMaterial(),mn=om?om.getName():'default',mc=om?om.getBaseColorFactor():[.8,.8,.8,1];if(/^Air$/.test(mn)||/Clearance Zone/.test(mn))continue;
   let d,c,al=1,sfx='',heavy=true;
   if(D==='STR'){d='str';sfx='_b';c=[1,.8,.3];heavy=/Ramps|Foundations/.test(nm)}
   else if(D==='MEP'){const pre=mn.slice(0,3);
    d=/Sprinkler|Fire Hose|FHC|FIRE_PUMP|FP_|SCC-FPR|FPR-/i.test(nm)||pre==='FPR'?'fire':/Lighting|Electrical|Security|Fire Alarm|Communication|Data Devices|Cable ?Tray|Conduit|Telephone|Nurse|Generator/.test(nm)||pre==='ELE'?'ele':/^(FamilyInstance )?(Duct|Air Terminal|FlexDuct|Mechanical Equipment (SCC-MEC|HES-H|SCC-H|49-HC|Fan))/.test(nm)||/Duct|MH_FCU|Air_Curtain|AHC10/.test(nm)||pre==='MEC'&&!/UPVC|PVC|PPR/.test(nm)?'hvac':'plb';
    c={fire:[.9,.2,.2],ele:[.5,.8,1],hvac:[0,.6,.1],plb:[1,.1,.5]}[d]}
   else{d='arch';const s=nm+' | '+(e.description||'')+' | '+mn;const glass=/vitrage|glass|Air - Clear/i.test(mn)&&!/block/i.test(mn)||(mc[3]>.02&&mc[3]<.95&&!/ceiling/i.test(mn));
    const op=PF.o.find(([r])=>r.test(mn));if(op)c=op[1];else if(/ImportInstance/.test(nm)){c=[.55,.6,.5]}
    else if(glass){c=[.55,.7,.78];al=.45}
    else{let hit=null;for(const [r,k] of PF.m)if(r.test(mn)){hit=k;break}if(!hit)for(const [r,k] of PF.s)if(r.test(s)){hit=k;break}if(!hit&&/Wall|Floor|Roof|Stairs|Door|Railing|TopRail|Plumbing|Ceiling|Windows|Structural|Ramp|Generic|Casework/.test(nm))for(const [r,k] of FIN)if(r.test(s)){hit=k;break}
     c=hit||(TEX[mn]&&TEX[mn])||(mc[3]<.02?[.88,.85,.79]:mc.slice(0,3).map(g8))}
    if(/^(Floor|FootPrintRoof|ImportInstance)/.test(nm)&&al===1)c=c.map(v=>v*.8);
    if(/^Ceiling|Ceilings/.test(nm)){c=[.96,.96,.95];al=1;sfx='_c'}
    else if(/SCC-S-|Concrete Round|STR-COLUMN|STR-Wall/.test(nm))sfx='_s';
    heavy=/Furniture|Casework|Plumbing|Lighting|Specialty|Generic|Railing|TopRail|Air Terminal|Curtain|MESH|Ramps|CHS|Doors/.test(nm)}
   const key=(HQ?`${d}~${D==='ARC'&&!sfx&&al===1?mn.replace(/[~]/g,'-').slice(0,40):''}~`:d+'_')+`${q(c[0])}_${q(c[1])}_${q(c[2])}_${al}`+(heavy?'_h':'')+sfx;
   (parts[key]=parts[key]||[]).push([P,p.getIndices()]);parts[key].h=heavy;parts[key].d=d
   // structure also gets a painted arch copy; the coloured original is pulled in 5 cm so it never shows through the facade
   if(D==='STR'&&!/Foundation|Ramps/.test(nm)){const k2=(HQ?'arch~SCC-S-Concrete~':'arch_')+(/Floor/.test(nm)?'0.65_0.65_0.6_1':'0.85_0.75_0.6_1')+'_s';(parts[k2]=parts[k2]||[]).push([P,p.getIndices()]);parts[k2].h=false;parts[k2].d='arch'}}
  for(const key in parts){const L=parts[key],map=new Map(),pos=[],ind=[];const v=[0,0,0];let crop=false;if(SITE){let a=1e9,b=-1e9;for(const [P] of L){const l=P.getMin([]),h=P.getMax([]);for(let i=0;i<8;i++){const x=W[0]*(i&1?h:l)[0]+W[4]*(i&2?h:l)[1]+W[8]*(i&4?h:l)[2];a=Math.min(a,x);b=Math.max(b,x)}}crop=b-a>40}
   for(const [P,I] of L){const cnt=P.getCount(),id=new Uint32Array(cnt);
    for(let k=0;k<cnt;k++){P.getElement(k,v);let x=W[0]*v[0]+W[4]*v[1]+W[8]*v[2]+W[12],y=Math.min(TOP,Math.max(FLOOR,W[1]*v[0]+W[5]*v[1]+W[9]*v[2]+W[13])),z=W[2]*v[0]+W[6]*v[1]+W[10]*v[2]+W[14];if(crop){x=Math.max(SITE[0],Math.min(SITE[2],x));z=Math.max(SITE[1],Math.min(SITE[3],z))}
     const kk=Math.round(x*200)+','+Math.round(y*200)+','+Math.round(z*200);let j=map.get(kk);if(j===undefined){j=pos.length/3;map.set(kk,j);pos.push(x,y,z)}id[k]=j}
    const m=I?I.getCount():cnt;for(let k=0;k<m;k+=3){const a=id[I?I.getScalar(k):k],b=id[I?I.getScalar(k+1):k+1],c=id[I?I.getScalar(k+2):k+2];if(a!==b&&b!==c&&a!==c)ind.push(a,b,c)}}
   if(!ind.length)continue;if(L.d==='str'){const N=new Float64Array(pos.length),A=[0,0,0];let vol=0;const o=pos.slice(0,3);
     for(let k=0;k<ind.length;k+=3){const [a,b,c]=[ind[k]*3,ind[k+1]*3,ind[k+2]*3];const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
      A[0]=uy*vz-uz*vy;A[1]=uz*vx-ux*vz;A[2]=ux*vy-uy*vx;vol+=A[0]*(pos[a]-o[0])+A[1]*(pos[a+1]-o[1])+A[2]*(pos[a+2]-o[2]);const l=Math.hypot(...A)||1;
      for(const [q0,q1,q2] of [[a,b,c],[b,c,a],[c,a,b]]){const e1=[pos[q1]-pos[q0],pos[q1+1]-pos[q0+1],pos[q1+2]-pos[q0+2]],e2=[pos[q2]-pos[q0],pos[q2+1]-pos[q0+1],pos[q2+2]-pos[q0+2]];const w=Math.acos(Math.max(-1,Math.min(1,(e1[0]*e2[0]+e1[1]*e2[1]+e1[2]*e2[2])/((Math.hypot(...e1)*Math.hypot(...e2))||1))));for(let t=0;t<3;t++)N[q0+t]+=A[t]/l*w}}
     const f=vol<0?1:-1;for(let k=0;k<pos.length;k+=3){const l=Math.hypot(N[k],N[k+1],N[k+2]);if(l>1e-6)for(let t=0;t<3;t++)pos[k+t]+=f*N[k+t]/l*.09}}
   t0+=ind.length/3;let ix=new Uint32Array(ind),fp=new Float32Array(pos);
   // local origin keeps float precision
   if(ix.length>36){const err=(L.h?({arch:.02,str:.02,hvac:.03,plb:.02,fire:.02,ele:.03})[L.d]:.004)*(HQ?.6:1.3);const o=[fp[0],fp[1],fp[2]],lp=fp.map((x,k)=>x-o[k%3]);[ix]=MeshoptSimplifier.simplify(ix,lp,3,L.h?12:36,err,['ErrorAbsolute','Prune'])}
   if(!ix.length)continue;const rm=new Map(),np=[],ni=new Uint32Array(ix.length);for(let k=0;k<ix.length;k++){let j=rm.get(ix[k]);if(j===undefined){j=np.length/3;rm.set(ix[k],j);np.push(fp[ix[k]*3],fp[ix[k]*3+1],fp[ix[k]*3+2])}ni[k]=j}
   t1+=ni.length/3;rep[L.d]=(rep[L.d]||0)+ni.length/3;add(key,L.h,new Float32Array(np),ni)}
 }console.log(D0,Math.round(t0),'->',Math.round(t1))}
console.log('per discipline',rep,'dropped',dropped);
const BUD=HQ?{arch:900000,str:260000,hvac:300000,plb:380000,fire:220000,ele:200000}:{arch:330000,str:120000,hvac:170000,plb:220000,fire:120000,ele:110000};
const tot={};for(const k in G)if(G[k].h){const d=k.split(/[~_]/)[0];tot[d]=(tot[d]||0)+G[k].ni/3}
const doc=new Document(),B=doc.createBuffer(),scene=doc.createScene(),per={};
for(const k in G){const g=G[k],d=k.split(/[~_]/)[0];const p=new Float32Array(g.nv*3);let ix=new Uint32Array(g.ni),a=0,b=0;for(const [cp,ci] of g.c){for(let j=0;j<ci.length;j++)ix[b+j]=ci[j]+a/3;p.set(cp,a);a+=cp.length;b+=ci.length}g.c=null;
 const r=g.h?Math.min(1,BUD[d]/tot[d]):1;if(r<1){const o=[p[0],p[1],p[2]],lp=p.map((x,j)=>x-o[j%3]);[ix]=MeshoptSimplifier.simplify(ix,lp,3,Math.min(ix.length,Math.max(36,Math.floor(ix.length/3*r)*3)),.12,['ErrorAbsolute','Prune'])}
 const rm=new Int32Array(p.length/3).fill(-1),np=[],ni=new Uint32Array(ix.length);for(let j=0;j<ix.length;j++){let v=rm[ix[j]];if(v<0){v=rm[ix[j]]=np.length/3;np.push(p[ix[j]*3],p[ix[j]*3+1],p[ix[j]*3+2])}ni[j]=v}
 if(!ni.length)continue;per[d]=(per[d]||0)+ni.length/3;const c=(HQ?k.split('~')[2]:k.slice(d.length+1)).split('_').map(Number);const mat=doc.createMaterial(k).setBaseColorFactor([c[0],c[1],c[2],c[3]]);if(c[3]<1)mat.setAlphaMode('BLEND');
 const prim=doc.createPrimitive().setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(new Float32Array(np)).setBuffer(B)).setIndices(doc.createAccessor().setType('SCALAR').setArray(np.length/3>65535?ni:new Uint16Array(ni)).setBuffer(B)).setMaterial(mat);
 scene.addChild(doc.createNode(k).setMesh(doc.createMesh(k).addPrimitive(prim)))}
console.log('final',per,'meshes',Object.keys(G).length);
if(process.env.META)scene.setExtras(JSON.parse(fs.readFileSync(process.env.META)));
await doc.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:16}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16}));
await new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder}).write(out+'.glb',doc);console.log('glb',fs.statSync(out+'.glb').size);
