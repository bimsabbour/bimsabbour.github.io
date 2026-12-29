# BIM SABBOUR — model tools

Scripts that turn Revit exports (Leia `.glb`, Draco) into the web models in `../models/`.

```
cd tools && npm i
```

## Pipeline for one building

```
# 1) entrance + Revit rooms -> meta (raw world coords, used by the walkthrough panel)
node --max-old-space-size=10000 ent.mjs  SRC.glb  /tmp/X.meta.json

# 2) standard web model (discipline colours, fine detail, meshopt GLB)
#    CW=1 = Crosswalk facade palette (E1–E8 finish codes); omit for Badya
CW=1 META=/tmp/X.meta.json node --max-old-space-size=14000 proc2.mjs SRC.glb /tmp/out/crosswalk-A
#    -> /tmp/out/crosswalk-A.glb  (copy to ../models/)

# 3) optional full-detail model with real Revit material colours (lazy-loaded in walkthrough)
META=/tmp/X.meta.json node --max-old-space-size=14000 proc3.mjs SRC.glb /tmp/out/badya-city-hall-hq

# update meta only, without rebuilding geometry
node patchmeta.mjs ../models/NAME.glb /tmp/X.meta.json
```

- `DESC=1` (proc2/proc3): architectural colours from each element's Revit **Description** (finish names like Jotun Ochre Clay, Brick Red, Galala marble) — table in `desccol.mjs`. Used for Tuban villa.
- `proc.mjs` = old pipeline (JSON output, heavier simplification) — kept for reference.
- Material names encode discipline: `arch_ / str_ / hvac_ / plb_ / fire_ / ele_`, `_h` = simplified heavy group, `_c` = ceiling (always 35% opacity).
- proc3 names: `disc~RevitMaterial~r_g_b_a` (arch keeps real Revit colours).
- If a GLB fails with broken node refs (draco_decoder exports), repair children indices first (see git history, building B).

## One building split into one file per discipline (The Ark)

```
node ent.mjs ARC.glb ark.meta.json      # rooms + entrance (check/fix `ent` by hand)
META=ark.meta.json TEX=tex.json node --max-old-space-size=6500 multi.mjs the-ark ARC=a.glb STR=s.glb MEP=m.glb
HQ=1 META=ark.meta.json TEX=tex.json node --max-old-space-size=6500 multi.mjs the-ark-hq ARC=a.glb STR=s.glb MEP=m.glb
```

- `TEX` (optional) = JSON of material name -> average texture colour [r,g,b]. Finish colours are the `FIN` table in `multi.mjs`.
- `FIN=fin/x.json` = finish colours of one project; `BOX=x0,z0,x1,z1` drops strays; `FLOOR` / `TOP` clamp heights. NEOM Hampton: `FIN=fin/neom-hampton.json BOX=-52,-48,150,32 TOP=20.5 FLOOR=-5.6`, entrance wx 63.6 wy .55 wz -.4 nz 1.
- One file with every discipline (Shell Administration Building): `FIN=fin/shell.json TEX=tex.json META=shell.meta.json SITE=-54,-27,-21,-1 FLOOR=-1.5 DROP='Security Devices|CCTV|Camera|Card.?Reader' node multi.mjs shell-admin ALL=x.glb` (then `HQ=1` for `-hq`). `DROP` keeps cameras and access-control devices off the public site (user's decision, always keep it). `SITE` crops site slabs wider than 40 m. Meta edited by hand: entrance wx -27.65 wy .3 wz -12.6 nx 1; `y0:0.3` = ground floor height, so footings are not counted as a floor; room names bathroom → Bathroom, HC toilet → HC Toilet.
- AOU Borg El Arab (project 1702): `FIN=fin/aou-borg.json TEX=tex.json META=aou.meta.json FLOOR=57.2 DROP='Security Devices|CCTV|Camera|Card.?Reader|TE-SE-CAM|POLECAM' node --max-old-space-size=9000 multi.mjs aou-borg-el-arab ARC=a.glb STR=s.glb MEP=m.glb` (then `HQ=1` for `-hq`). Levels are absolute (basement 57.95, ground 62.65). Meta edited by hand: entrance wx 40 wy 62.65 wz 4.5 nx .97 nz .24; `y0:57.95`; security / CCTV / safe rooms left out of the room list; level names shortened; spelling fixed (Puplic, Affiars, Regestration, Maintance, manger, Relaxtion).
- Piles are skipped. `_b` = structure drawn behind its painted arch copy (`_s`). Card option `fit` scales wide sites down.

## Before every push
1. Syntax-check the inline JS (an unescaped `'` once broke the whole site).
2. `./bump.sh` — bumps `version.txt` + `BUILD` so installed apps auto-reload.
