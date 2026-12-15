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

## Before every push
1. Syntax-check the inline JS (an unescaped `'` once broke the whole site).
2. `./bump.sh` — bumps `version.txt` + `BUILD` so installed apps auto-reload.
