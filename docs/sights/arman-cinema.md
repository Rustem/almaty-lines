# Arman Cinema (Кинотеатр «Арман»): modelling dossier

[V] = a source or a photo says so. [E] = estimated. Photos: `reference/arman-cinema/`. Coordinates: game metres, x east, z south.
Address: Dostyk 104, south-east corner of Dostyk and Abay Square. OSM w51155893 is NOT this (that is the gondola station); the cinema is w51155743.

## What people recognise first
1. A low, white, windowless box: "a block of ice come down from the mountains" (the architect's image) [V].
2. Big pale-grey carved bas-reliefs filling the side walls [V photo].
3. A blue band of geometric ornament and lettering across the north front, over a recessed dark-blue ground floor [V photo 2025].
4. Older residents remember a wrought-iron openwork "crown" round the roof edge. It was removed in 2000 [V]. Do not model it for today.

## Plan [V OSM, sizes computed]
- Whole outline w51155743: x 1147..1215, z 1487..1552 (68 x 65 m), 3530 m2, centroid 1180.4, 1520.7. Edges run about 5 degrees off the grid
  (north edge rises to the east: bearing 85).
- **Main two-storey block** (w1458466061, height 8): about 36 m east-west by 56 m north-south. Long sides face east and west.
  Vertices: (1157,1491) (1175,1489.3) (1193,1487.5) (1194.2,1500.4) (1196.5,1524.4) (1198.3,1543.2) (1168.1,1546.1) (1162.3,1546.6).
- **West annex**, one storey (w1458466062): 6-12 m wide, 56 m long. (1162.3,1546.6) (1150.1,1547.6) (1147.2,1516.3) (1152.9,1515.7) (1150.7,1491.5) (1157,1491).
- **South-east annex**, one storey (w1458466065): (1168.1,1546.1) (1168.5,1551.6) (1215.4,1546.9) (1212.8,1522.9) (1196.5,1524.4) (1198.3,1543.2).
- **East annex**, one storey (w1458466066): (1196.5,1524.4) (1212.8,1522.9) (1211,1504.4) (1194.7,1506).
- **North-east box**, one storey (w1458466064): (1193,1487.5) (1200.8,1486.8) (1202.1,1499.8) (1194.2,1500.4).
- **Glass pyramid** over the old courtyard (w1458466063): 15 x 15 m, corners (1169,1498.6) (1170.3,1513.5) (1185.2,1512.2) (1183.9,1497.3).

## Heights
| Element | Metres | Status |
|---|---|---|
| Main wall / roof edge | 8.0-8.5 | [V OSM 8]; photo proportions agree |
| Roof-edge sign frame, above the wall | +1.2 to 1.5 | [E photo 2017] |
| Ground floor to underside of the upper storey (north) | about 2.8 | [E photo, from people] |
| One-storey annexes | 3.5 | [E] |
| Pyramid: base / apex | 8 / 12 | [V OSM] |

Floors: 2 [V OSM]. No windows in the upper walls [V]. No freestanding classical columns seen.

## North front (main, faces Abay Square, compass 355) [V archcode for orientation; photo 2025]
- Upper storey: flat white rendered wall with small square studs, overhanging the ground floor.
- Across it a blue band about 0.8 m high: broken blue trapezoids, small white folk-ornament motifs and narrow stylised letters.
  Model as an abstract blue geometric frieze; the letters spell the cinema's name, which may be kept as plain text.
- Ground floor: wall set back, deep blue, with faint outlined circles and four-point stars; an air-conditioner box; a plaque.
- In front of it a waist-high planter of rough grey river stone holding clipped dark thujas, with a stone bench.
- Right (west) of the visible stretch: a glazed one-storey bay, tall narrow panes in dark brown frames, white low sill wall, one door; above it a
  projecting white cornice folded in a zigzag in plan (about 1 m deep) [V photo]. This is most likely the 2015 snack annex, not the main entrance:
  ArchCode puts that annex on the west part of the north front with a folded cantilevered cornice and glazing [E].
- Above the main entrance the blank wall carries a folded (pleated) relief with a small sculptural element [V archcode]; its place along the front ?.
- Left (east): another glazed door. A cafe and a fast-food outlet occupy this side today [V OSM nodes]; model unbranded shopfronts.
- The bay count of the whole 36 m front is unknown: the photo covers about 14 m.

## West and east sides
- Each long side carries a Konstantinov bas-relief [V ru.wikipedia says both side facades]. Total relief area on the facades 220 m2 [V urbanforum].
- The photographed panel [V photo]: width to height about 2.5 : 1 or a little less (bottom hidden), about 16 x 6 m [E], upper wall, just above the annex roof.
  Left to right: two soldiers; a tall female figure holding up wheels of flame or grain; a mounted warrior pointing, with horses and spearwomen;
  above him four combine harvesters and a crescent-like hammer and sickle; a helmeted soldier's face; a block of Kazakh text; two men in caps.
  Lettering on top: the cinema's name and the dates "1917-1967" (50 years of the Revolution). Ground: swirling wave lines. Depth about 0.15-0.25 m [E].
- Which wall the photo shows is [E] west (annex and steps below match; vlast says the west facade and reliefs were repaired).
- The other side's panel: soldiers, cosmonauts, women harvesting [V wiki, informburo]; a Russian version of the text [E, wiki says two languages].
- In the game: a relief texture or shallow geometry drawn by us, not traced from the photo; figures are generic.
- In front of the west wall: the one-storey annex with a flat beige-grey parapet (#a9a59c), a stair with thin steel handrail, a grey slatted
  canopy, and air-conditioner units on the roof partly covering the relief [V photo].

## South side
Layout unknown. A large part of the crown on this side could not be reconstructed [V vlast]. Model plain white wall behind the annex [E].

## Roof [V OSM, ArchCode]
Flat, dark reddish-grey (#664747 in OSM, main block), annex roofs mid grey (#919191). The dark blue-grey glass hipped pyramid (#374a62) sits in the
northern half and is barely visible from the street [E]. Ventilation plant may stand on the roof [E].

## Materials and colours [E from photos]
| Part | Hex |
|---|---|
| White render, sun / shade | #e4e3df / #c3c8cd |
| Bas-relief (pale cast stone, painted) | #c9c7c2, shadows #77756f |
| Blue frieze | #1f3da8 |
| Blue ground-floor wall | #142f78 |
| Sign frame: white face, blue edging | #d5d9dc, #3f6db0 |
| Door and window frames | #3d261f |
| River-stone planter | #8b8880 |
| Paving (rectangular grey setts) | #bdbab4 |

## Night lighting
Unknown. Suggestion [E]: warm light from the glazed entrances, soft uplight on the reliefs.

## Forecourt and neighbours
- North: broad level pavement of grey setts, a kerbed service lane with a yellow line, then more pavement and Abay Square with its fountains and the
  Abay monument about 130 m to the north [V OSM, photos].
- An art object, an old yellow car filled with red apples, stands on the pavement at about (1163,1481) [V OSM n9998264666, photo 2025]. Removable.
- West: Dostyk Avenue, centre line about 49 m west of the centroid, 6 lanes; bus stop "Кинотеатр «Арман»" at about (1141,1517) with shelter [V OSM];
  grass strip and a row of trees along the south-west corner [V OSM].
- East: Novotel, 10 storeys, address 104A (w428922432), only about 4 m from the south-east annex; it towers over the cinema [V OSM]. A pool and the "Aikoz" cafe on stilts stood there in the 1970s [V vlast].
- East, just beyond the Novotel, about 60 m from the annex: the lower station of the Kok-Tobe gondola (w51155893) [V OSM].
- East of the square: Palace of the Republic (wide flat roof). North across the square: the round tower of Hotel Kazakhstan [V aerial photo].
- South: a retail building directly behind (w1458475677, z 1557-1608), then a 5-storey university block (w1458475678), low sheds and trees [V OSM]. Ground rises to the south, about 5 m over 100 m [V elevation data].

## Changes over time
- Decided 1963; opened 3 September 1968; architects A. Korzhempo, V. Panin, I. Slonov; artists V. Konstantinov, G. Zavizionny [V].
- Originally two halls round an open courtyard with water, plants and a statue of a girl; a metal crown along the roof [V].
- 2000: courtyard roofed with the glass pyramid, glazed vestibule added at the main entrance, crown removed, reliefs partly hidden indoors [V].
- 2009: four halls; a billboard frame round the roof. 2015: one-storey snack annex on the west part of the north front [V archcode].
  Sources conflict on the crown: vlast says it went in 2000, ArchCode that the 2009 frame replaced it. Either way it is gone.
- 2017-2018: the added entrance annex removed, a hidden relief uncovered; the blue roof sign was due to come down [V vlast, 10 August 2018]. 2021: listed monument of local importance [V en.wikipedia].
- Today: working cinema, white with blue frieze (photo March 2025). Whether a rebuilt crown has been installed: no source says so.

## Unknown
South facade; full layout of the north front; the second relief's composition; present state of the roof-edge sign frame; night lighting;
anything that changed after March 2025.

## Sources
- https://ru.wikipedia.org/wiki/Арман_(кинотеатр,_Алма-Ата) and https://en.wikipedia.org/wiki/Arman_(cinema)
- https://archcode.kz/objects/view?id=61
- https://vlast.kz/gorod/63131-kinoteatr-na-plosadi-abaa.html , https://vlast.kz/gorod/44075-tajny-kinoteatra-arman.html
- https://vlast.kz/gorod/28987-kinoteatru-arman-vozvrasaut-pervonacalnyj-oblik.html
- https://informburo.kz/stati/kak-poiski-korony-kinoteatra-arman-prevratilis-v-proekt-po-issledovaniyu-istorii-almaty.html
- https://arman.urbanforum.kz/arman-konstantinov-riddle-ru (crown research project)
- OpenStreetMap (data/raw), © OpenStreetMap contributors
