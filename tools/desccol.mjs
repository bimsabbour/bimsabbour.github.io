// Architectural finish colours read from the Revit element Description (DESC=1 in proc2/proc3).
// Order matters: first match wins. Colours are base colours tuned to look like the project renders.
const R=[
 [/OUTDOOR SIGNAGE/i,[.25,.22,.2]],
 [/Brick Red/i,[.8,.43,.31]],                                   // E2 / E9 Jotashield Decor brick red
 [/Reddish Yellow/i,[.98,.72,.4]],                             // E1 / E3 Jotashield Decor warm ochre
 [/Coping|Dark Brown Artificial stone/i,[.33,.24,.18]],         // E4
 [/Galala/i,[.9,.85,.75]],                                      // E5 / E6 light beige marble
 [/Granite Verdi|GRANITE.*VERDI/i,[.36,.37,.33]],               // external stairs
 [/GHAZAL/i,[.8,.72,.58]],
 [/CREMA MARFIL/i,[.9,.85,.74]],                                // thresholds
 [/vertical strip.*terracotta|terracotta shade/i,[.8,.5,.38]], // W6 tiles
 [/Ochre Clay|Terracotta/i,[.86,.56,.44]],                      // W2/W5/C1/C3 Jotun 11220 Ochre Clay
 [/Soft Dunes|Warm Beige|Beige Tone/i,[.95,.9,.81]],             // W1/W4/C2/C4/C5 Jotun 12313 Soft Dunes
 [/Quartz/i,[.88,.83,.74]],                                     // W3 countertop
 [/SKIRTING/i,[.8,.75,.66]],
 [/GREIGE/i,[.76,.73,.68]],                                     // F1/F2/F6 floor tiles
 [/BEIGE TERRAZZO/i,[.83,.78,.69]],                             // W7/W8 wall tiles
 [/OUTDOOR TERRAZZO/i,[.8,.76,.68]],
 [/DECORATIVE TILES/i,[.72,.6,.5]],
 [/Stainless/i,[.7,.71,.72]],
 [/pitch pine|moski|Pine wood/i,[.58,.42,.3]],
 [/aluminum|aluminium/i,[.3,.29,.28]],                          // window / glass door frames (glass stays glass)
 [/Hollow Block|Total thick/i,[.84,.8,.74]],                    // core block walls
 [/Gypsum/i,[.92,.9,.86]],
];
export const descCol=e=>{const s=e&&e.description;if(!s)return null;for(const [r,c] of R)if(r.test(s))return c;return null};
