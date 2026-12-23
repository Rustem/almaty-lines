# The Almaty tram, 1937 to 2015: build sheet

V = verified (a source or photo says so). E = estimated. Coordinates are game metres. Route lines and stops are in `data/facts/tram-history.json`. Photos are in `reference/tram-history/`.

## The five things to get right
1. **No tram on Tole Bi past KBTU.** V: the Tole Bi track between Baitursynov and Kunaev was moved to Makatayev in 1957,
   and the piece from Kunaev east to Talgarskaya closed in March 1997 [1]. In the last years trams used Tole Bi only
   west of Baitursynov (x < -1413). The light rail being built on Tole Bi in 2026 is a different project.
2. **Routes 4 and 6 split in the centre and meet again.** V [1][2]. Route 4 goes east along Shevchenko and north down
   Kunaev. Route 6 goes north down Baitursynov and east along Makatayev. They share Baitursynov between Tole Bi and
   Shevchenko, and everything from Makatayev/Kunaev to the terminus.
3. **Double track in the middle of the street, shared with cars.** V [2][3][4].
4. **The last fleet was 17 yellow articulated Tatra KT4DtM from Berlin**, 2013 to 2015. V [1][5][6].
5. **Cars have one cab and doors on the right only**, so they turn on loops. V (photos).

## Routes inside the map (V for street order, both sources agree [1][2])

**Route 4, Aksay-4 to Zhetysu.** Momyshuly, Tole Bi, Baitursynov, Shevchenko, Kunaev, Makatayev, Zhetysu Street, loop.

**Route 6, Orbita to Zhetysu.** Saina, Toraigyrov, Kablukov, Utepov, Zharokov, Shevchenko, Baitursynov, Makatayev,
Zhetysu Street, loop.

| Corner | x, z | Who turns |
|---|---|---|
| Tole Bi / Baitursynov | -1413, 250 | 4 turns; 6 goes straight, north to south |
| Baitursynov / Shevchenko | -1322, 1194 | 4 from Baitursynov to Shevchenko east; 6 from Shevchenko west to Baitursynov |
| Shevchenko / Kunaev | 660, 1002 | 4 |
| Kunaev / Makatayev | 479, -950 | 4 turns; 6 goes straight, east to west |
| Baitursynov / Makatayev | -1512, -758 | 6 |
| Makatayev / Zhetysu | 1524, -1043 | both |
| Shevchenko / Zharokov (map edge) | -3592, 1408 | 6 |

- Mapped length: route 4 about 9.1 km, route 6 about 10.2 km including the Zharokov tail. E: summed from the path.
- E: the points are today's OSM street centre line. Makatayev from x 1212 to 1524 still carries an OSM tram-rail tag on
  a single centre line with 2 + 2 lanes, which supports centre running there.
- A service track ran along Zharokov between Shevchenko and Tole Bi, with two stops. V [1]. It lies off the map edge.

**Terminal loop, Zhetysu.** V: Zhetysu Street, Turgenskaya (now Mukhamedzhanov), Cherkasskoy Oborony, Arykova, back to
Zhetysu Street [1][2]. OSM still holds the track: north up Zhetysu Street, right at (1473, -1568), east to
(1565, -1582), north to (1556, -1684), west along Arykova to (1471, -1678), south at (1457, -1663). Trams circle
**anticlockwise** seen from above (E: from the order in which the source lists the streets). About 95 by 110 m.

## Stops (Russian names V from photo captions [7][8]; positions E)
- **Route 4, west to east:** Auezov, Baizakov, Mukanov, Muratbaev, Baitursynov | Nikolsky Market, Shevchenko | Masanchi,
  Seifullin, Nauryzbai Batyr, Abylai Khan, Furmanov, Kunaev | Kabanbai Batyr, Tole Bi, Zhibek Zholy | Pushkin, Green
  Bazaar, Kairbekov | Ashimbaev, Zhetysu. (A bar marks a change of street.)
- **Route 6, south-west to east:** Timiryazev, Bukhar Zhyrau, Satpaev, Abay | Zharokov, Auezov, Manas, Baizakov, Mukanov,
  Shagabutdinov | Shevchenko, Tole Bi, Gogol | Baitursynov, Seifullin, Nauryzbai Batyr, Abylai Khan, Kunaev, then as
  route 4.
- E: positions come from today's bus stop of the same name, or else from the crossing street. The captions may not be a
  complete list. Nikolsky Market on route 6 is inferred from the shared track.
- "Furmanov" is today's Nazarbayev Avenue. Use Furmanov only if the sign is meant to be a period one.
- V: stops had metal name plates ("трафареты"); in 2008 Soviet and newer Kazakh ones hung side by side on Kablukov, and
  one on Baitursynov / Tole Bi had fallen down [9]. Their size, colour and layout: unknown.
- E: with track in the middle and no islands described anywhere, passengers waited on the pavement and crossed the car
  lane to board. Check with the owner.

## Track and wires
- Gauge 1524 mm; 550 V; contact wire 5.8 to 6.0 m above the rail. V [1]. All double track on routes 4 and 6. V [2].
- V: when rails came out of Kunaev and Shevchenko in 2017, car lanes were to shift "to the centre, in place of the tram
  tracks" [4]. So: tracks in the middle, one car lane outside each on those two streets (lane count E).
- E: 3.2 m between track centres (common practice for cars this narrow); corner radius 20 to 25 m.
- V (2009 photo): on Tole Bi near a junction the rails sit in worn, patched paving flush with the road.
- V (2008-09 photo): at Zhetysu the track is unpaved: rails in bare earth and leaves, no visible ballast, a
  siding, and a low platform of cracked concrete slabs, flush with the rail top,
  about 2 to 3 m wide (width E). One-storey houses, tall leaning trees and wooden or concrete poles around it.
- V: condition was poor by the 2000s; uneven wire kept breaking pantographs [10]. Slight sway and dips are fair.

## Depot (Central depot)
- V: Baitursynov Street at Gogol Street, in use from 1941 to 31 October 2015, main halls 1950s to 1980s [1].
- OSM keeps two halls tagged as former tram depot, east of Baitursynov between Gogol (z -311) and Aiteke Bi (z -126):
  corners about (-1358, -278) to (-1246, -225), and (-1337, -201) to (-1220, -153). Each is about 110 m long, running
  east to west. V for the tag and outline; the gate and yard tracks are unknown.
- V (2023 photo): long hall with a flat roof of concrete beams on concrete columns. The site is now cleared [1].
- A second depot, Aksay (1990 to late 1990s), is off the map. V [11].

## The car: Tatra KT4DtM (2013 to 2015)
| | Value | |
|---|---|---|
| Body length / over couplers | 18.11 m / 19.05 m | V [10][12] |
| Width | 2.18 to 2.20 m | V [10][12] |
| Height without pantograph | 3.10 to 3.11 m | V [12][13] |
| Floor above rail | 0.90 m, no low floor | V [12] |
| Coupler above rail | 0.485 m | V [12] |
| Bogie centres / wheelbase | 8.90 m / 1.90 m | V [13] |
| Bogies | 2, one under each half; one joint in the middle | V |
| Seats / standing | 33 / 66 for the identical Berlin rebuild | V [12] |
| Motors, top speed | 4 x 45 kW, 60 km/h | V [12] |
| Empty weight | 22 t | V [12] |

- **Shape** (V, 2013 photo): two boxes with a narrow dark concertina between them. Flat angular nose, big one-piece
  windscreen leaning back, narrow corner windows beside it. Roof line has a white fairing at the front, dark grey
  equipment boxes on both halves, and one single-arm pantograph on the front half.
- **Left side** (V, 2013 photo): no doors. Large dark windows with rounded corners, separated by thin yellow posts.
- **Doors:** four double-leaf doors, all on the right, two per half: behind the cab, just before the joint, just after
  it, and at the tail. V for the count [14] and for the layout on the identical type in [12]. About 1.3 m clear, E.
  Two or three steps up to the 0.90 m floor, E.
- **Livery** (V, 2013 photo, sampled): body and nose yellow, about `#dfc202` in sun and `#b08e01` in shade; roof edge and front fairing off-white; skirt
  dark blue-grey, about `#1e2935`; black rubber round the glass. Black four-digit number between the headlights
  (1001 to 1017 [6]). A small round blue-and-white emblem sat behind the first bogie: leave it off.
- **Lights** (V, photo): one rectangular white headlight each side of the number; orange-red markers at the corners. Exposed dark coupler under the nose.
- **Route sign** (V, photo): a plain black digit on a white card high in the windscreen, and a yellow route board low
  on the left of it as seen from outside. The original electronic display looks unlit.
- **Interior:** seats in modern Berlin style with yellow handrails (rails V, seen through the 2023 wreck; seats E).
  Articulation has a round-the-corner floor plate you can stand on, E. Layout, seat colour: unknown.

## Older cars, if a second type is wanted
- **Tatra T4D** (from Dresden; bought 2008 [1]; photo 2009): single body, 2.2 m wide [15], about 14 m long (E). Three
  double folding doors on the right, at front, middle and rear, bright yellow-orange, four narrow glazed panels each;
  rounded nose with round headlights; all-over advert. V.
- **Tatra T3D / T3DC** (from Schwerin, in service 2004): 14.0 by 2.5 m, 17 t, 29 seats, 90 in all. Blue lower panels
  and roof, white sides, yellow stripe at floor level. Ran as two-car trains until 2006. V [15].
- **First KT4D batch** (from Berlin, 50 cars from 1999): hard reinforced-plastic seats, 38 seats / 133 in all, four roof
  hatches, very cold in winter, all-over adverts. V [10].
- **Soviet years:** RVZ-6 from Riga, KTM-1 and KTM-2 with trailers, KTM-5 (71-605). V [1]. Peak 198 cars in 1990. V [11].

## Service
- Daily 6:00 to 22:00. V [1].
- Headway by era: 5 to 10 min around 2009 [2]. In 2013: 20 to 25 min on route 4, 30 to 35 min on route 6 [5]. V.
  With 17 cars: 10 on route 4, 7 on route 6. V [5].
- End to end took about 110 min by one source. V [2], but it looks long. For the game choose 6 to 8 min per route, E.
- Fare: in 2012 a coin machine stood on the floor and gave a ticket, with a change dispenser between two poles. V
  (Commons caption, "Валидатор.JPG"). Conductors also worked the cars in the 2000s. V [10].

## Sound
- V: from early 2004 stops were announced by an automatic voice driven by GPS, through black loudspeakers on the door
  side [10]. Whether the 2013 cars had it is unknown. Record our own voice.
- V: no compressed air on the first KT4 batch [10], so (E) no pneumatic hiss: doors should whirr and clack (this corrects
  `soundscape.md`, which has a pneumatic sigh). E for the exact sound.
- E: the rebuilt cars have electronic (chopper) control, so a smooth rising whine rather than the stepped clicks and
  motor-generator hum of the first batch. V only for the control types [10][12].
- E: rail-joint clatter in pairs (wheelbase 1.9 m); squeal on the loop. Bell: nothing found; a short electric gong is E.

## How it ended
- V: on 21 September 2015 a tram ran away at Shevchenko / Masanchi and hit 17 cars; on 13 October another hit 14 cars at
  Seifullin / Makatayev [3a]. Service stopped on 31 October 2015 [1].
- V: wires came down in 2016; rails on Kunaev, Shevchenko and Utepov in 2017, on Zharokov, Makatayev and Baitursynov
  from 2018 [1]. Today's streets were rebuilt with the rails gone, so lanes must be redrawn if the tram returns.

## Unknown
1. Stop furniture: shelters, islands, sign design, and which side of each crossing the stop was on.
2. Track place on Baitursynov, street by street (centre assumed), and lane layout before 2017.
3. Depot gate, yard tracks and facade. Zhetysu terminus: where the platform and dispatcher's building stood.
4. Interior of the 2013 cars; bell sound; Kazakh wording on the signs (names in the JSON are today's street names).
5. For the owner: did people wait on the pavement or by the rails? Which car do they picture, yellow Berlin or RVZ?

## Sources
1. https://ru.wikipedia.org/wiki/Алма-атинский_трамвай
2. http://almaty-tramway.narod.ru/lines.html (enthusiasts' site; reuse of its material needs permission, facts only)
3. https://en.wikipedia.org/wiki/Trams_in_Almaty ; 3a.
   https://en.tengrinews.kz/autos/trams-are-returning-to-almaty-where-will-they-run-269558
4. https://kolesa.kz/content/news/2017/05/k-1-sentyabrya-v-almaty-uberut-chast-tramvaynyh-putey
5. https://tengrinews.kz/kazakhstan_news/kazdye-20-minut-budut-xodit-tramvai-v-almaty-238168/
6. https://transphoto.org/list.php?t=1&cid=217&lang=en (car list)
7, 8, 9. http://almaty-tramway.narod.ru/line_004.html , /line_006.html , /ostan.html
10, 11. http://almaty-tramway.narod.ru/tatra_kt4d.html , /aksay.html
12. https://www.mvbnet.de/files/2021/05/2021_mvb_typenblaetter-fahrzeuge_KT4d.pdf (same Berlin rebuild, Magdeburg)
13. https://dewiki.de/Lexikon/KT4D
14. https://en.wikipedia.org/wiki/Tatra_KT4
15. http://almaty-tramway.narod.ru/tatra_t3dc1.html
