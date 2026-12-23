# Investigation: buildings

Almost every ordinary building's look is a rule, not knowledge. On the seven streets, 885 buildings face the street and 15 are hand-modelled. Of the other 870, the map says what 568 are used for and guesses 302; floors are known for 613 and guessed for 257. Only about 20 have a construction date. Even a known use rarely fixes the wall design, which the game picks by size, position and a seeded dice roll.

The likeliest candidates for your "business centre drawn as flats" are:

1. Abylai Khan 91: office, 11 floors, 1974, drawn with the Soviet tower-block design.
2. Abylai Khan 135: White Tower International business centre, drawn with the balcony design.
3. Abylai Khan 60: Almatygiprogor institute inside, drawn as a 7-storey flats block.
4. Abylai Khan 55: IBIS/Novotel hotel inside, drawn as a 5-storey panel block.

Which one did you mean?

The causes are in the style rules: a dated office of 6 or more floors gets the tower-block design, and a quarter or more of undated offices can get the balcony design. Office and shop labels on ordinary "building" outlines are ignored.

## Findings

- How a look is chosen, in order: open roof, shed types, historic tag, glass material, start date, house or small size, civic type, retail, office/commercial/hotel, then floors, position, width and a seeded random number. Colour and roof shape come from the map where tagged. (read in code or data: tools/osm/styles.py:62-99 (type), :46-52 (colour), :103-112 (roof); no-colour palettes in src/facades.js PAINT)
- Floors: the tag, else height divided by 3.1, else the median of at least 3 similar-sized mapped buildings within 220 m, else a fixed number by type or footprint size. (read in code or data: tools/osm/bake.py:165, :188-201)
- Rule used for 'facing the street': an outer wall at least 4 m long looks toward the street (within about 37 degrees), the street line is within 50 m, it is the nearest street in that direction, and no other building is between. Canopies, garages, sheds, service huts, toilets and footprints under 40 m2 are left out. Corner buildings count for both streets. (measured: Same test as tools/osm/styles.py:153-171, which uses 34 m. At 34 m the counts are Abylai 65, Dostyk 93, Abay 73, Tole Bi 124, Nazarbayev 145, Gogol 128, Panfilov 120.)
- 'Type known' means the map states a use (building tag other than yes, or office, shop, amenity, tourism or healthcare on the outline, including what a building part takes from its parent). It does not mean the drawn design is right. (measured: scratchpad script an.py; inheritance as in tools/osm/bake.py:178-184)
- City-wide: of 13,663 counted buildings, use is known for 4,882 and guessed for 8,580 (201 are hand-modelled). Floors are known for 4,226 and guessed for 9,236. (measured: table.py output against public/data (identical to dist/data))
- Unused: labels on outlines marked only 'building=yes'. The style rule reads only the building, historic, material, start date and colour tags. (measured: Outlines with building=yes, then how many are drawn as housing: office 86/70, shop 99/79, amenity 221/183, tourism 82/75. These overlap and are the cheapest to settle. styles.py:63-68)
- Unused: points inside a building. 1,620 buildings have one; 532 of the guessed-use buildings do. Only 161 of those 532 have a point that names the whole building's use (office, hotel, school, bank, mall and the like); cafes and small shops only describe the ground floor. By kind among guessed: office 52, shop 245, amenity 285, tourism 38, healthcare 38 (overlapping). (measured: table.py; on the seven streets 80 guessed buildings have a point, 21 a whole-building one. A bank inside flats does not make the block a bank.)
- Office and shop points are not downloaded at all. A one-off OpenStreetMap query found 2,128 more use points; 241 guessed buildings have a point only because of them. (measured: tools/osm/fetch.mjs:20 asks for amenity and tourism but not shop, office, craft or healthcare; scratchpad dl/poi.json (data of 23 December 2026))
- Unused: school, university, hospital and other grounds around a building would settle 115 guessed buildings (university 40, school 28, hospital 19, kindergarten 14, college 13, clinic 1). Commercial or retail land areas cover 42 more, and named housing estates 41. (measured: table.py; housing estates are used only for dating, tools/osm/eras.py)
- Other tags, as buildings carrying / guessed-use buildings: name 1,024/100 (shown in data, never used for the design); building:material 176/14 (only 'glass' is used); roof:levels 29/3 (unused); house number 11,159/6,598 and street 10,853/6,494 (unused, settle no type); building:levels 4,160/1,171 and height 926/77 (already used, settle floors only); start_date 51/7 (already used; count includes parts that inherit it). (measured: table.py)
- For 7,769 guessed-use buildings there is nothing to go on: no point inside, no grounds, name, date or material. Only you or a new source can settle these; 210 of them are on the seven streets. (measured: table.py 'no clue at all')
- City-wide, outlines the map calls office, commercial, retail or hotel are often drawn as housing: 105 with the balcony ('clad') design and 50 or so as house, merchant, plain, Stalin or lattice. (measured: table.py: commercial/clad 39, retail/house 31, hotel/clad 25, office/clad 23, retail/clad 18, others 26. styles.py:85 makes small shops houses, :88-89 gives offices 'clad'; src/facades.js:251 treats clad as homes)
- Screenshots: Abylai Khan 91 is a pale grey lattice tower block; 60 and 64 are plainly blocks of flats with balconies; the block at 135 behind the front row has balconies. (measured: scratch:buildings/abylai_suspects.jpg (top-left 91, top-right 135, bottom-left 60, bottom-right 64). Which buildings are the targets I inferred from their coordinates.)
- Of the Abylai Khan list, 64, 92, 147 and Bogenbai Batyr 136 are flats with a bank on the ground floor, so drawing them as housing is probably right. 75, 77 and 81 are older low office buildings where the Stalin or plain design may also be right. (inferred: building=apartments tags on 64, 92, 147, 136; points inside)

## Table

```json
{"table": "streets", "street": "Abylai Khan", "facing": 81, "hand_modelled": 1, "type_known": 59, "type_guessed": 21, "floors_known": 61, "floors_guessed": 19, "date_known": "7 (4 map, 3 our facts)"}
{"table": "streets", "street": "Dostyk", "facing": 125, "hand_modelled": 7, "type_known": 103, "type_guessed": 15, "floors_known": 108, "floors_guessed": 10, "date_known": "2 (0 map, 2 facts)"}
{"table": "streets", "street": "Abay", "facing": 106, "hand_modelled": 4, "type_known": 79, "type_guessed": 23, "floors_known": 86, "floors_guessed": 16, "date_known": "1 (0 map, 1 fact)"}
{"table": "streets", "street": "Tole Bi", "facing": 167, "hand_modelled": 2, "type_known": 83, "type_guessed": 82, "floors_known": 86, "floors_guessed": 79, "date_known": "2 (0 map, 2 facts)"}
{"table": "streets", "street": "Nazarbayev (Furmanov)", "facing": 174, "hand_modelled": 2, "type_known": 133, "type_guessed": 39, "floors_known": 146, "floors_guessed": 26, "date_known": "5 (4 map, 1 fact)"}
{"table": "streets", "street": "Gogol", "facing": 155, "hand_modelled": 0, "type_known": 72, "type_guessed": 83, "floors_known": 84, "floors_guessed": 71, "date_known": "2 (2 map, 0 facts)"}
{"table": "streets", "street": "Panfilov", "facing": 136, "hand_modelled": 1, "type_known": 85, "type_guessed": 50, "floors_known": 87, "floors_guessed": 48, "date_known": "2 (0 map, 2 facts)"}
{"table": "abylai", "id": "w142742607", "address": "Abylai Khan 3 (Altyn Taraz mall)", "cross": "north of Tuzov", "floors": "3", "drawn": "brick flats", "x": -389, "z": -1895, "evidence": "shop=mall, bank and office inside"}
{"table": "abylai", "id": "w142742605", "address": "Abylai Khan 2", "cross": "Tuzov / Raiymbek", "floors": "4 (guessed)", "drawn": "brick", "x": -224, "z": -1810, "evidence": "government office, tax office, prosecutor"}
{"table": "abylai", "id": "w50655576", "address": "Abylai Khan 27/1", "cross": "Raiymbek / Mametova", "floors": "4 (guessed)", "drawn": "brick", "x": -357, "z": -1484, "evidence": "hotel Takhar inside; outline says apartments"}
{"table": "abylai", "id": "w1442265851", "address": "no address", "cross": "Moldagulova / Makataev", "floors": "1 (guessed)", "drawn": "house", "x": -212, "z": -1010, "evidence": "florist"}
{"table": "abylai", "id": "w50652252", "address": "Abylai Khan 60", "cross": "Makataev / Alimzhanov", "floors": "7", "drawn": "loggia flats", "x": -187, "z": -829, "evidence": "Almatygiprogor design institute office, supermarket"}
{"table": "abylai", "id": "w50652679", "address": "Abylai Khan 55", "cross": "Makataev / Alimzhanov", "floors": "5", "drawn": "panel flats", "x": -290, "z": -818, "evidence": "IBIS and Novotel Living Zhetysu hotel points"}
{"table": "abylai", "id": "w166814203", "address": "Abylai Khan 64", "cross": "Alimzhanov / Gogol", "floors": "5", "drawn": "panel flats", "x": -125, "z": -625, "evidence": "VTB bank inside; outline says apartments"}
{"table": "abylai", "id": "w50655510", "address": "Abylai Khan 75 (Atamura)", "cross": "Gogol / Aiteke Bi", "floors": "4 (guessed)", "drawn": "Stalin", "x": -224, "z": -385, "evidence": "office=publisher"}
{"table": "abylai", "id": "w50655497", "address": "Abylai Khan 77", "cross": "Gogol / Aiteke Bi", "floors": "4 (guessed)", "drawn": "plain", "x": -243, "z": -331, "evidence": "public office (mapped as townhall)"}
{"table": "abylai", "id": "w50876815", "address": "Abylai Khan 81", "cross": "Aiteke Bi / Tole Bi", "floors": "3 (guessed)", "drawn": "Stalin", "x": -206, "z": -204, "evidence": "KAZGOR design academy office, cafe"}
{"table": "abylai", "id": "w50876813", "address": "Abylai Khan 91", "cross": "Aiteke Bi / Tole Bi", "floors": "11", "drawn": "lattice tower block", "x": -186, "z": -87, "evidence": "building=office, start_date 1974"}
{"table": "abylai", "id": "w51008161", "address": "Bogenbai Batyr 136", "cross": "Bogenbai Batyr / Kabanbay Batyr", "floors": "4", "drawn": "Stalin", "x": -191, "z": 362, "evidence": "Kaspi bank inside; outline says apartments"}
{"table": "abylai", "id": "w767527478", "address": "Abylai Khan 113A", "cross": "Bogenbai / Kabanbay", "floors": "1 (guessed)", "drawn": "house", "x": -115, "z": 492, "evidence": "building=retail, exchange office"}
{"table": "abylai", "id": "w51008101", "address": "Abylai Khan 92", "cross": "Bogenbai / Kabanbay", "floors": "20", "drawn": "clad", "x": 0, "z": 603, "evidence": "Halyk bank inside; outline says apartments"}
{"table": "abylai", "id": "w1185534123", "address": "Abylai Khan 117 (from a point inside)", "cross": "Bogenbai / Kabanbay", "floors": "1", "drawn": "house", "x": -110, "z": 674, "evidence": "building=retail"}
{"table": "abylai", "id": "w1487248460", "address": "Abylai Khan 123", "cross": "Kabanbay / Zhambyl", "floors": "3", "drawn": "panel", "x": -96, "z": 827, "evidence": "D'Rami hotel, shops, cafes"}
{"table": "abylai", "id": "w1487248461", "address": "Abylai Khan 96", "cross": "Kabanbay / Zhambyl", "floors": "3", "drawn": "Stalin", "x": -32, "z": 834, "evidence": "law office, restaurant"}
{"table": "abylai", "id": "w1185534139", "address": "no address", "cross": "Kabanbay / Zhambyl", "floors": "1", "drawn": "house", "x": -90, "z": 864, "evidence": "building=retail"}
{"table": "abylai", "id": "w51267929", "address": "Abylai Khan 135 (BC White Tower International)", "cross": "Shevchenko / Kurmangazy", "floors": "5", "drawn": "clad (balconies)", "x": -93, "z": 1163, "evidence": "parent outline: building=commercial with the BC name"}
{"table": "abylai", "id": "w51267890", "address": "Abylai Khan 141 (BC Vita Trans)", "cross": "Shevchenko / Kurmangazy", "floors": "1", "drawn": "house", "x": -82, "z": 1204, "evidence": "parent outline: building=commercial with the BC name"}
{"table": "abylai", "id": "w51267913", "address": "Abylai Khan 147", "cross": "Kurmangazy / Abay", "floors": "5", "drawn": "brick flats", "x": -48, "z": 1395, "evidence": "Halyk bank inside; outline says apartments"}
```

## Faults

- [small] A dated office is drawn as housing, and a dated low block of flats is drawn with office ribbon windows. The date branch ignores use for 6+ floors in 1970-91 (Abylai Khan 91). Where: tools/osm/styles.py:79-84. Fix: Check use first: office and commercial get ribbon or glass in every period; flats never get ribbon.
- [small] Offices, commercial buildings and hotels can get the 'clad' design, which the game treats as homes with balconies and air conditioners. Where: tools/osm/styles.py:84, :88-89, :98-99; src/facades.js:251, :509. Fix: Give non-residential buildings only ribbon, glass or public designs, or a clad variant without balconies.
- [small] Small one- or two-storey shops are drawn as houses, because the size test runs before the retail test. Where: tools/osm/styles.py:85 against :87. Fix: Test retail and commercial before the small-house rule.
- [medium] Office, shop, amenity and tourism labels on building=yes outlines are ignored. Where: tools/osm/styles.py:63-64. Fix: Derive an effective use from those labels first, then from whole-building points and surrounding grounds.
- [small] Shop and office points are never downloaded. Where: tools/osm/fetch.mjs:20. Fix: Add nwr[shop], nwr[office], nwr[craft] and nwr[healthcare] to the places query. Check that the other users of places.json are unaffected.
- [small] Shop signs come only from single points tagged amenity; shop=* and outlines tagged as a bank or cafe get none. Where: tools/osm/styles.py:144-179. Fix: Include shop=* and the outline's own tags.
- [small] A correction to start_date or floors in data/facts/buildings.json changes the wall design but not the 1992/2000 views, which read the raw map only. Where: tools/osm/eras.py:15-16. Fix: Merge the facts file into tags there too.
- [small] A correction whose map id no longer exists (outline redrawn) is silently ignored. Where: tools/osm/bake.py:163-168. Fix: Print unmatched ids and fail the test run.

## Proposal

Build in this order.

1. Corrections file. Extend data/facts/buildings.json, which already overrides map tags (tools/osm/bake.py:163-168), so it beats both data and guesses. Entry:
   {"osm":"w50876813","address":"Abylai Khan 91","at":[-186,-87],"value":{"building":"office","building:levels":"11","start_date":"1974"},"look":{"sheet":"ribbon","wall":"#c9c4bb","roof":"#77736b","ground":"shops","hide":false},"status":"owner","source":"who said it, when"}

- "value" overrides tags as today; "look" is new and is read first in styles.style().
- "sheet" is one of the names in src/sheets.js. Fail on an unknown name.
- "at" and "address" let the build report a lost id and suggest the new one.
- eras.py must read the same file.
- A "look" on an outline must pass to its building parts, as White Tower is drawn from parts.
- Add a test that every entry matched a building.
- Risks: a building id can cover several shapes, so one entry changes them all. No real brand names on signs.

2. Debug link: ?test-style flag ?debug (works with &year=).

- bake.py writes public/data/addresses.json: id to address. The map's 11,514 addressed outlines come to about 666 kB, 82 kB compressed. Load it only in debug mode. Add a short "why this design" code per building.
- New src/debug.js. A tap (under 8 px movement and 300 ms, so look-drag and the walking stick still work, src/game.js:978-1034) casts a ray from the camera. On desktop use the screen centre.
- Walls are merged into shared meshes, so test the ray against the footprints and heights kept per chunk (c.d.buildings, src/chunks.js:414-430), not against meshes.
- Show address, map id, design, floors (marked guessed or known), x/z, and a "copy correction" button that produces the entry above.
- Hand-modelled places need their footprint ids listed too.

3. Street strip tool: tools/strip.py "Abylai Khan".

- Join the street's centre lines from city.json and order them north to south.
- For each side, photograph 30-40 m slices with a flat (orthographic) camera square to the street, with trees, cars, people and wires hidden. Stitch them into one long picture, split into pages every 500 m.
- Under each building print address, map id, floors and a mark for guessed. Mark cross streets.
- Needs a small ?test hook in src/game.js exposing the scene and camera, and the chunk loader settled before each slice.
- Risks: slopes and setbacks can leave steps at joins; set-back buildings hide behind front ones. Use one browser at a time.

4. Then the small rule fixes in the bug list, the new download, and whole-building use from points and grounds. Re-run the strips before and after, send the Abylai strips to the owner, and record their corrections as status "owner".

## Questions

- Which building on Abylai Khan was the business centre you saw: between which cross streets, and on which side? Is it 91, 135, 60, 55, or another?
- Should ground-floor banks and shops change only the shopfront, leaving flats above as flats? I assumed yes.
- May business centre and hotel names that are brands appear anywhere in the debug view or strips? The game itself must not show them.

## Not verified

- What any of these buildings really look like today: I compared with no photographs, and did not use Google, Yandex or 2GIS.
- The owner's building may carry no office label in the map at all. Large Abylai Khan candidates with no label include 37 (w50654582) and 86 (w1525165313), both possibly correct as flats.
- Whether a point inside a building means the whole building is that use.
- Hand-modelled footprints were read from the running game (405 ids, 390 replaced outright). Buildings the game removes at load time, for example under the gondola or at metro entrances, were not subtracted from the counts.
- Outlines tagged building=construction (46 city-wide) are not drawn at all; I did not count how many are on these streets.
- The floor figures for buildings with a height but no level count are derived from the height and counted as known.
- The debug link and strip tool are designs only; nothing was built.
- The extra shop and office points are a fresh download from 23 December, a few hours newer than the game's map copy.
