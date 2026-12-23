# Building types of central Almaty: build dossier

Marks: **[V]** verified (source, OSM data or photo in `reference/facades/`), **[E]** estimated. All dimensions are [E] unless
marked. Hex colours are read by eye from photos or taken from OSM `building:colour`; none is a measured paint colour.
Only types 1, 3 and 6 and an office block of type 5 were seen in photos. Types 2, 4, 7 and 8 need photos before detail work.

## How to choose a type (first match wins)
1. `data/facts/` override, then a named landmark (model by hand).
2. `start_date` (only 32 buildings), `building:colour` (946), `roof:shape` (786): use when present. [V]
3. `building=house/detached`, or `yes` without levels and area < 200 m² -> **private house**. About 7,300 of 14,600 buildings. [E]
4. Levels 1-2, central, `historic` tag or wooden/heritage name -> **merchant**; else low commercial or house.
5. Levels 3-4 -> **Stalin-era** if wide (14-18 m) or L/П-shaped on a main street; else **Khrushchev** (slab 12-13 m wide).
6. Levels 5 -> **Khrushchev** (plain slab) by default. 6-9 -> **seismic modernism / panel 158**. 10+ -> **modern**, unless dated 1967-1990.
7. `office/retail/commercial` with glass material, or new tall offices -> **modern glass**.

`building:levels` is on only 26% of buildings. OSM `height` mostly equals 3 x levels + 2 (1→5, 2→8, 3→11, 4→14, 5→17) [V data],
so treat it as a mapper's formula, not a survey.

Typical footprints (medians) [V data]:

| Levels (building=apartments) | Length x width, m | Roof tags |
|---|---|---|
| 2 | 30 x 15 | mostly hipped |
| 3 | 42 x 15 | hipped 69, gabled 5 |
| 4 | 55 x 13 | hipped 103, gabled 33 |
| 5 | 67 x 13 (commonest widths 12-13) | hipped 95, flat 43, gabled 39 |
| 9 | 42 x 14 | mostly flat |
| 12 | 30 x 17 | flat |

Roof tags are sparse: 232 of 372 four-floor and 401 of 579 five-floor blocks have none, nor do most 2, 9 and 12-floor ones.
Still, do **not** give every Soviet slab a flat roof: most *tagged* 4-5 floor blocks have a low pitched metal roof. For untagged ones [E].

## 1. Merchant and Verny-era houses (to about 1920)
- 1-2 floors, often on a raised semi-basement. [V] Wood was encouraged after the 1887 earthquake. [V]
- Seen (Radchenko, Tulebaev 25) [V photo]: two floors; ground floor plain plastered with a white dentil band above; upper floor
  has tall narrow windows with arched carved **dark brown frames** and a brown apron panel below; thin white pilaster strips
  after every second window; low hipped metal roof with deep eaves and a carved brown frieze; no balconies; door with a flat
  canopy at one end; green iron railing in front.
- Floor 3.8 m, window 1.0 x 1.8 m, bay 2.3 m, footprint about 30 x 15 m (OSM 449 m², height 8). 
- Walls: pale sage `#c5d8c8` (OSM says `#8dddc2`), frames `#5d3c37`, trim `#e8e4e0`, roof `#864646` (OSM), railing `#3f6b45`.
- Where: Tulebaev, Zhibek Zholy (Kyzyl-Tan shop, 1912), Gogol, Nazarbayev 99 and 162, round Panfilov Park. [V]
- OSM: `historic=*`, names with "Дом купца"/"үйі", levels 1-2, `roof:shape=hipped`.

## 2. 1930s constructivism and transitional
- Capital from 1927; 3-4 floor buildings mainly after 1935. [V] Flat roofs, terraces, horizontal window bands, rounded or
  stepped corners, no ornament. Many later lost features. [V]
- Examples [V]: former Government House, Panfilov 127 (Ginzburg); Central Post Office, Bogenbai Batyr 134 (1930s);
  housing at Nazarbayev/Kabanbai (1936, Borisenko) with constructivist traits.
- Floor 3.6 m; windows 1.5 x 1.8 m, bay 3 m, or ribbons; parapet 0.6 m; stair shaft as a full-height glazed strip.
- Walls: plaster `#d8cfb8`, `#c8b98f`, `#b9b4a6`; frames `#f0ede6`.
- OSM: `start_date` 1928-1937. No style tag exists, so model these by hand.

## 3. Stalin-era, 2-5 floors (about 1936-1958)
- Brick, plastered; mostly in Almaly and Medeu districts. [V] High ceilings (one listing about 3 m). [V weak]
- Seen (Tole Bi 57, 1953-57, offices and flats) [V photo/source]: L-shaped, **three floors on a low plinth**, six-floor corner
  tower with a **green spire**; pale yellow walls, white pilasters between window bays, white cornice, roof-edge balustrade with
  small posts; arched windows on the ground floor and tower top; arched corner entrance with steps.
  This is a landmark: do not reuse the tower on ordinary blocks.
- Ordinary block: floor 3.5 m (ground 3.8), plinth 0.8 m, windows 1.3 x 2.0 m with white surrounds, bay 3 m in groups of 2-3,
  cornice projecting 0.4 m, hipped roof 20-25°, few small balconies with balusters, entrances from the courtyard, archway to yard.
- Walls: yellow `#f2d6a7`, `#e6d39e`, `#ddc673` (Zhibek Zholy 60, 1951), cream `#e6e0b7`, grey-green `#8e927c`;
  trim `#f1efe8`; roof `#8f8f8f` or `#4b715e`; spire `#407561`.
- Where: Tole Bi, Panfilov, Kabanbai, Nazarbayev (120, 124 are 1940), Abylai Khan, Zhibek Zholy. [V/E]

## 4. Khrushchev-era panel and brick (1958 to 1970s)
- Brick 3-4 floors on standard designs from the late 1950s; large panels from the early 1960s. [V] Panel series 1-464 / 1KZ-464,
  4-5 floors, no lift, about 15 m tall. [V]
- Floor 2.8 m (ceiling 2.5-2.6 [V for brick]); window 1.4 x 1.4 m (kitchen 1.0 x 1.4), sill 0.85 m; bay 3.0 m, very regular.
- Sections about 16-20 m, each with one courtyard door (small concrete canopy, steel door) and a stair-window column offset
  half a floor. Balconies 3.0 x 0.9 m stacked in columns, every second or third bay, many glazed each in a different frame.
- No cornice; thin roof edge. Panel: visible joint grid at each floor and bay. Brick: no grid, finer texture.
- Walls: grey `#a09988`, `#a2a090`, beige `#d6ceb3`, cream `#ebe1bd`; brick `#c8b984`; roof `#828282`/`#b0b0b0`.
- Street side: ground-floor flats often turned into shops with their own steps and a signboard strip (invented names only). [E]
- OSM: `apartments`, levels 4-5, width 12-13 m, length 30-100 m.

## 5. 1970s-80s seismic modernism
- Panel series 1-158: first built 1971, 9 floors (5-floor variant early 1980s); early ones have **loggias, no balconies**; after
  1984 both. [V] Brick 5-floor "VT" series with frame and flat roof on Gogol/Tulebaev. [V] Monolithic houses 1974-87. [V]
- Frame 9-floor houses with large balconies on Dostyk between Tole Bi and Satpaev (late 1960s); one 12-floor house, 1972. [V]
- Named [V]: **Three Bogatyrs**, Dostyk 44 (finished 1970; the 1967 start is [E], seen only in a search summary), three 12-floor towers, loggia balconies all round as sun shade, joined by
  terraces; "piano" houses, Dostyk 69, Mukanov St, Nauryzbai/Kurmangazy; gallery house, Mametova between Abylai Khan and Zheltoksan
  (9 floors, outside glass lift shafts); two 19-floor towers on the Zhibek Zholy pedestrian street, turned 45°; 1978 housing
  on Baiseitova by Republic Square.
- **Sun screens** (the Almaty signature): vertical fins, horizontal ribs over windows, or lattices with symmetric Kazakh ornament
  (ram horns, buds, wings). [V] Model as: fins 0.15 x 0.6 m every 1.0 m; lattice module 1.2 x 1.2 m, 0.15 m deep, on a flat
  cut-out texture. Put them on south, east and west faces, rarely north. Some have been removed (Asem house 2007, Kazselkhoztekhnika). [V]
- Screened public buildings (hand-model) [V]: Wedding Palace (Abai, ring-shaped ornament band), Hotel Kazakhstan (horizontal
  ribs), AlmaAtaGiprogor (metal rings), Zenkov/Zhibek Zholy press building (vertical metal fins), Air terminal (Zhibek Zholy 111, thin metal grilles).
- Seen office block, Bogenbai 156 [V photo; date E]: 4 floors, rough grey aggregate panels `#7d7f82`, continuous ribbon windows
  `#1f3147`, flat roof overhanging on thin struts, dark granite plinth, glazed ground floor with sign strip.
- Housing: floor 3.0 m, bay 3.2-3.6 m, loggias 1.2 m deep, flat roof with lift boxes; white `#e4e0d4`, beige `#d2cbb1`,
  grey `#c9c7c5`, accents terracotta `#b5714f`.
- OSM: levels 6-12, `flat`; 9-floor median 42 x 14 m.

## 6. 1990s and 2000s infill
- The single style was lost: individual "manor" houses, "palaces", scattered tall blocks replacing old houses. [V]
- Seen (Seifullin Ave block; date E, 2000s) [V photo]: about 10 floors, stepped/wavy plan in 8-12 m slices; ochre `#c9a06c` and
  terracotta `#ab6f4b` vertical stripes, thin cream pilasters `#e0d8c4`; stacked rounded bays glazed teal-blue `#386b7e`; orange
  gable or turret caps; many outdoor AC boxes; one-floor shop strip with dark signboards; iron railing.
- Floor 3.0-3.2 m, window 1.5 x 1.6 m, irregular rhythm. OSM: levels 7-16, many-cornered outline.

## 7. Modern glass (2005 on)
- Offices and malls: floor 3.6-4.0 m, mullions every 1.5 m, spandrel band per floor, flat roof, double-height lobby 5-7 m.
- Glass `#386b7e`, `#5f7f95`, `#8fa6b5`; panels `#d9d9d6`, `#6b6e72`. New housing: 9-22 floors, stone-look cladding
  `#cbb89a`/`#8d7a66`, ground floor commercial, fenced yard.
- Streets: Al-Farabi (south of the mapped box), Dostyk, Abai, Seifullin, Satpaev. OSM: `building:material=glass` (32), `office`,
  levels 10+. Current city programme re-clads some central facades in stone (e.g. Nazarbayev 161, Shevchenko 51). [V]

## 8. Private houses
- 1 floor (some 2), about 12 x 10 m, 115 m². [V data] Gabled or hipped roof 25-35°, floor 3.0 m, 2-4 windows 1.0 x 1.2 m on the
  street face, often with wooden shutters or frames; solid fence or metal gate 2 m on the pavement line, yard with fruit trees.
- Walls: white `#e8e6df`, cream `#e5ddb3`, blue-green `#5fa0a5`, brick `#a4624c`. Roofs: grey `#9e9e9e`, red `#904141`,
  blue `#524abf` (mute it), green `#4b715e`. [V OSM roof colours; walls mostly E]
- Where [V data]: the belts east of about x = +1000 and the far west/north-west (x < -2000, z < 0), for example Esenberlin,
  Lugansky, Ormanov, Begalin, Mukanov, Galilei streets. Raiymbek Ave and Zhetysu St are mostly 1-2 floors.

## Street mix, tagged buildings only [V data]
- Nazarbayev, Panfilov, Zheltoksan, Auezov, Abai, Tole Bi: 3-4 floors lead, then 5.
- Dostyk: an even mix of 1-2, 3-4, 5, 6-9 and 10+. Seifullin: 5, 6-9 and 1-2.

## Cheap recipe
One generator: `(floorHeight, groundHeight, bay, window w/h, balcony rule, cornice, roof, palette)` per type, seeded by OSM id.
Pick colour from the OSM tag first. Vary balcony glazing and AC boxes per cell. Sun screens and frames as one shared atlas.

## Unknown
- Real floor heights and window sizes for every type: none came from a drawing or measurement.
- What Almaty's Khrushchev blocks and private houses look like today: no photo seen.
- Which residential blocks still carry sun screens, and their patterns and colours.
- Entrance doors, courtyard sides, and which side of each block faces the yard.
- Construction dates of most buildings; the Bogenbai 156 and Seifullin blocks.
- The city design code palette (adilet V23R0001751) could not be fetched.

## Sources
- https://vlast.kz/gorod/18589-mikrorajony.html (panel series) · https://vlast.kz/gorod/27308-solncezasita-almaty.html (sun screens)
- https://orda.kz/zhilaja-zastrojka-almaty-v-70-e-vremja-jeksperimentov-psevdokvartalov-i-pervyh-monolitov-397241/
- http://kz.kursiv.media/2019-12-21/kak-formirovalsya-arkhitekturnyy-oblik-almaty/ · https://www.walkingalmaty.com/brise-soleil
- https://24.kz/ru/news/polezno-znat/768320-sovetskij-zhiloj-fond-almaty-chto-zhdjot-stalinki-i-khrushchjovki
- https://en.wikipedia.org/wiki/Kazpotrebsoyuz_building · https://en.wikipedia.org/wiki/Architecture_of_Almaty
- https://iapn.kz/articles/history/stalinskaya_arkhitektura_almaty_chast_1_1936_1945_gg/
- https://artguide.com/posts/1563 (Three Bogatyrs, via search summary) · https://bes.media/amp/almati-obnovlyaet-fasadi-gorod-zapuskaet-masshtabnuyu-renovatsiyu-istoricheskih-domov-ec789a/
- OpenStreetMap, `data/raw/buildings.json` (© OpenStreetMap contributors); photos in `reference/facades/CREDITS.md`.
- https://e-history.kz/ru/news/show/339607 and https://the-steppe.com/gorod/arhitekturnaya-progulka-po-almaty-ot-starogo-k-novomu-ot-konstruktivizma-do-postmodernizma (1930s buildings, via search summaries)
- https://www.kathmanduandbeyond.com/?p=230210 (Baiseitova housing, 1978, via search summary)
