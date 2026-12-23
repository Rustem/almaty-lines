# Investigation: map

Today's map is a picture with a list under it. You open it by tapping the mini-map or pressing M. Nothing on the drawing can be tapped, and it cannot be zoomed or dragged. You travel only by pressing one of 31 list buttons: 25 sights and 6 metro stations. On a phone the whole city is 362 pixels wide, so the numbers are about 6 pixels tall and 648 of the 649 possible points have another within 44 pixels.

The positions a travel map needs already exist: 195 stops, 18 metro entrances, 46 city-bicycle stations, 209 racks, 156 scooter bays, 23 sights and 2 gondola points.

Four sights drop you somewhere wrong today. The Library, Green Bazaar and the House with the Spire put you on the road, and the Academy puts you in water.

My trial arrival rule found a spot off roads, water and walls for all 649 points today, and for all points in 2000 and 1992. That is not "pavement every time": 86 of the 649 spots are yard, driveway or grass. Pictures also showed the rule choosing the wrong side of the road for the Library and Green Bazaar. A "same side" version fixed both, but sights still need checking by eye.

Keep M as the map key. G opens the doors when driving.

## Findings

- The big map opens from the mini-map or the M key, and closes with the Close button, M or Escape. The game pauses while it is open. (read in code or data: src/game.js:3011-3012 (buttons), 950 and 956 (keys), 1926-1931 (toggle), 2580 (pause))
- Tapping the drawing does nothing. Only the list buttons travel. I tapped the middle of the map on phone and desktop: the player did not move and the map stayed open. (measured: scratchpad shots.py run; list buttons at src/game.js:1885-1898)
- On a 390 x 844 phone the drawing is 362 x 318 pixels, for a city 6.4 km wide. Place numbers come out about 6 pixels tall. The list below makes the page 2,218 pixels long. A 44-pixel finger covers 778 m of city. (measured: scratch:map/phone_map.png and phone_list.png)
- On a 1280 x 800 desktop the drawing is 746 x 656 pixels, the numbers are about 5 pixels tall, and the list of 31 runs off the bottom of the screen. (measured: scratch:map/desktop_map.png)
- The mini-map is a 112-pixel circle that turns with you. It shows streets, lines, stops, vehicles, M signs and sights. It has no label saying it opens a map. (measured: src/game.js:1747-1801; phone_hud.png, desktop_hud.png in the same scratch folder)
- Jumping (G.go) takes you off any vehicle, bicycle, gondola or metro, puts you at a hand-written spot, loads the streets around it and nudges you out of walls. It never checks for road, water or ditch. (read in code or data: src/game.js:1900-1925; settle at 2835-2850)
- Keys in use: WASD and arrows (move), Shift (run), Space (jump, bicycle brake), E (main action), F (drive or bell), V (outside view), C (sit), G (doors, only while driving), B (bell or horn), M (map), T (time of day), Enter (start), Escape (close map). (read in code or data: src/game.js:937-957, 1049-1059, 1587-1589)
- All 649 points of today have a usable position. By kind: 78 trolleybus, 75 tram and 42 bus stops, 18 metro entrances for 6 stations, 46 city-bicycle stations, 209 racks, 156 scooter bays, 23 sights, plus the lower gondola station and the Kok-Tobe hilltop. (measured: scratchpad res_2026_0.json to res_2026_2.json, counted in the running game)
- The upper gondola station has a position (KT.B: x 2642, z 2397) but no entry on the map; the Kok-Tobe entry lands in the park. I found clear standing spots at the station and stood on one without being taken aboard. (measured: src/koktobe.js:14-30; scratchpad side.py; arrivals_same_side.jpg)
- The 195 stops are fewer real places: 155 have their own shelter, and the other 40 share one with another line on the same side of the street. (measured: src/transport.js:397-400; scratchpad overlap.py)
- At today's phone zoom 648 of 649 points have a neighbour within 44 pixels. Grouping leaves 39 markers. At 0.35 pixels per metre (a screen about 1.1 km wide) all 25 sight and gondola points stand apart. At 1.5 pixels per metre 255 points still overlap. (measured: scratchpad overlap.py, straight-line distance between points)
- The trial rule found a spot for every point: 649 today, 248 in 2000, 270 in 1992. In a 0.6-second check at each, nobody was pushed, boarded a vehicle or had one within 1 m. (measured: scratchpad arrive.js, run.py, res_*.json)
- Of the 649 spots today, 563 are on paving (path, pavement, square or worn asphalt), 58 on yard ground, 22 on driveways and 6 on grass. (measured: scratchpad res_2026_*.json)
- The basic rule moved Green Bazaar and the Library to the far side of the road, facing across traffic. A version that forbids a road between you and the sight fixed the Library, Academy and Spire with good views. Green Bazaar then stands on a grass strip. For Almaty-2 station it found nothing within 45 m, so today's safe spot should stay. (measured: arrivals_places.jpg and arrivals_same_side.jpg in scratch:map/)
- Many cycle points have nothing to take: 48 of 156 scooter bays, 12 of 46 city stations and 131 of 209 racks are empty. Where something stands there, trying each bicycle or scooter in the row put one within reach in 191 of 220 cases. (measured: scratchpad res_2026_*.json and bikes2.py)
- Rental scooters are put away in winter, so scooter bays should leave the map when snow is on. (read in code or data: src/bikes.js:283 and 316)
- The map picture is fixed at 0.4 pixels per metre on phones, so zooming into it would only blur. It is 2560 x 2253 pixels, about 23 MB, and opening the big map makes a second copy. A zoomable map should redraw only what is on screen. (inferred: src/game.js:1686-1689 and 1811-1815; memory worked out from the size)

## Table

```json
{"kind": "Sights", "points": 23, "can jump there today": "23", "already safe": 19, "not safe today and why": "3 on the road (Library, Green Bazaar, House with the Spire), 1 in water (Academy)", "no spot found by the rule": 0, "note": "Basic rule put Library and Green Bazaar across the road; choose by eye", "overlap within 44 px on phone": "23 of 23"}
{"kind": "Gondola (lower station, Kok-Tobe hilltop)", "points": 2, "can jump there today": "2", "already safe": 2, "not safe today and why": "none", "no spot found by the rule": 0, "note": "Upper station itself is missing from the map; tested separately, works", "overlap within 44 px on phone": "2 of 2"}
{"kind": "Metro entrances", "points": 18, "can jump there today": "6, one per station", "already safe": 18, "not safe today and why": "none", "no spot found by the rule": 0, "note": "All 18 tested at the spot the game would use", "overlap within 44 px on phone": "18 of 18"}
{"kind": "Trolleybus stops", "points": 78, "can jump there today": "no", "already safe": 77, "not safe today and why": "1 in a ditch", "no spot found by the rule": 0, "note": "Tested at the waiting point the game already stores", "overlap within 44 px on phone": "78 of 78"}
{"kind": "Tram stops", "points": 75, "can jump there today": "no", "already safe": 73, "not safe today and why": "2 in a ditch", "no spot found by the rule": 0, "note": "Tested at the waiting point the game already stores", "overlap within 44 px on phone": "75 of 75"}
{"kind": "Bus stops", "points": 42, "can jump there today": "no", "already safe": 42, "not safe today and why": "none", "no spot found by the rule": 0, "note": "Tested at the waiting point the game already stores", "overlap within 44 px on phone": "42 of 42"}
{"kind": "City bicycle stations", "points": 46, "can jump there today": "no", "already safe": 0, "not safe today and why": "46: the stored point is among the docks", "no spot found by the rule": 0, "note": "12 empty; bicycle in reach at 25 of the other 34", "overlap within 44 px on phone": "46 of 46"}
{"kind": "Bicycle racks", "points": 209, "can jump there today": "no", "already safe": 209, "not safe today and why": "none blocked, but the stored point is in the middle of the rack, so it still needs the rule", "no spot found by the rule": 0, "note": "131 empty; bicycle in reach at 65 of the other 78", "overlap within 44 px on phone": "208 of 209"}
{"kind": "Scooter bays", "points": 156, "can jump there today": "no", "already safe": 156, "not safe today and why": "none blocked, but the stored point is in the middle of the bay, so it still needs the rule", "no spot found by the rule": 0, "note": "48 empty; scooter in reach at 101 of the other 108; none in winter", "overlap within 44 px on phone": "156 of 156"}
{"kind": "ALL, today", "points": 649, "can jump there today": "31", "already safe": 596, "not safe today and why": "53, as above", "no spot found by the rule": 0, "note": "563 of the rule's spots are on paving, 86 on yard, driveway or grass", "overlap within 44 px on phone": "648 of 649"}
{"kind": "ALL, year 2000", "points": 248, "can jump there today": "25", "already safe": 240, "not safe today and why": "3 on the road, 1 in water, 3 in a ditch, 1 against an object", "no spot found by the rule": 0, "note": "No metro, city bicycles or scooters yet", "overlap within 44 px on phone": "not counted"}
{"kind": "ALL, year 1992", "points": 270, "can jump there today": "24", "already safe": 262, "not safe today and why": "3 on the road, 1 in water, 3 in a ditch, 1 against an object", "no spot found by the rule": 0, "note": "No metro, city bicycles or scooters yet", "overlap within 44 px on phone": "not counted"}
```

## Faults

- [small] National Library, Green Bazaar and the House with the Spire: the list puts you on the road. Where: src/places.js, entries library, bazaar, spire. Fix: Move the arrival points: Library to about (-2, 1533), Spire to about (148.3, 86.9). Choose Green Bazaar by eye on the market side near (940.6, -775.4), which is grass now.
- [small] Academy of Sciences: the list puts you in water, in a channel across the street from the building. Where: src/places.js, entry academy (795, 960). Fix: Use about (798.9, 961) for the whole front from across the street, or (795, 998) close to the arch.
- [small] Keys still work behind the open map. T changed the time of day, G opened a tram's doors, and F made me leave the cab without seeing it. Where: src/game.js:937-957. Fix: While the map is open, accept only the map's own keys (M, Escape, arrows, plus, minus).
- [small] In the map's key, line names run into the next colour bar ("Trolleybus 19" touches the bar of "Trolleybus 5"). Where: src/game.js:1802-1810, src/style.css:565-579; visible in phone_map.png and desktop_map.png. Fix: Add spacing between entries. The new filter buttons would replace this key anyway.

## Proposal

KEY: keep M, everywhere. It already works, it stands for "map", and it does the same thing on foot, driving and in the metro. G opens doors while driving, so a driver pressing G for the map would open the tram. Write "Map" under the mini-map on phones and "Map · M" on desktop.

PHONE SCREEN (390 x 844)

- The map fills the whole screen, with north at the top as now.
- Top left: a 44-pixel round Close button. Beside it, a search field reading "Find a place or stop".
- Under it: one row of filter buttons, 44 high, that slides sideways: Sights, Metro, Tram, Trolleybus, Bus, Bicycles, Scooters, Gondola. Each has its icon and colour. Sights, Metro and Gondola start switched on; the choice is remembered.
- Right edge, above the card: a 48-pixel "Me" button that returns to your position.
- Bottom left, small: "© OpenStreetMap contributors" and "Mountains are to the south".
- It opens centred on you, about 1.1 km across.

ICONS

- 32-pixel circles with a 44-pixel touch area: M for metro, a line number for stops, simple pictures for the rest, a green ring for sights already visited.
- Points closer than 44 pixels become one circle with a count. Tapping it zooms in until they separate. If they are still together at closest zoom, it opens a short list.
- Stops sharing a shelter are one point listing all its lines.

CARD (slides up from the bottom, about 170 high)

- Name in large type; under it the kind and distance: "Tram stop · lines 4, 6 · 350 m away".
- For cycles, how many are there now: "4 scooters here", or "Empty now".
- One full-width button, 52 high: "Go here".
- When driving or riding, a line above it: "You will leave the tram."

DESKTOP (1280 x 800)

- Same map, with a 340-pixel panel on the left holding search, filters and the list of visible points.
- The card appears in that panel. Mouse wheel zooms, dragging moves, Escape closes.

ARRIVAL RULE

1. Start from the best side: behind the stop sign, in front of the metro stairs, behind the bicycles.
2. Search outward for ground that is not road, water, ditch, building, wall, metro stair or within 2.3 m of a transit line.
3. Prefer paving, then driveway, then yard, and grass last.
4. Allow no road or wall between you and the point.
5. Face the point. For cycles, try every free one in the row.
6. For sights, keep the hand-chosen view and use the rule only as a safety check.
7. If nothing is found, say "Can't stop there" and stay put.

STILL TO ADD TO THE RULE

- Lamp and wire poles: one sample arrival has a pole filling the view.
- People standing right in front of you.
- At stops, turn towards the oncoming vehicle, since the sign is often seen edge-on.

HOW IT FITS THE CODE

- New src/travelmap.js: drawing, touch, filters, card.
- New src/arrive.js: the rule, from scratchpad arrive.js.
- One points() list built from LANDMARKS, METRO.WAYS, stops, the gondola's KT, and a new export from src/bikes.js that keeps each row as one point (today only single bicycles are kept).
- src/game.js loses its big-map code; go() gains the safety check after the streets load.
- The mini-map stays as it is.

ORDER

1. Fix the four sights and the keys behind the map.
2. Arrival rule, plus a playtest that visits every point in all three years.
3. Zoom, drag and redraw.
4. Icons, grouping, filters, card.
5. Search and the desktop panel.

RISKS

- Speed of redrawing 2,328 streets on a real phone: draw only what is on screen, and reuse the last picture while a finger moves.
- The rule needs the destination's streets loaded, so show a short fade before arriving.

## Questions

- You suggested G for the map, but G opens the doors when driving. Is M all right?
- Should "Go here" work everywhere from the start, or only for sights and stations, so that people still ride the trams?
- Academy of Sciences: arrive across the street with the whole front in view, or close to the arch? Pictures of both are in arrivals_places.jpg and arrivals_same_side.jpg.
- Should empty bicycle racks be hidden? 131 of 209 have no bicycle to take.

## Not verified

- Speed and feel on a real phone. Everything ran in headless Chrome with software graphics, and no zoomable map was built.
- That every arrival looks right. I viewed 25 arrival pictures; the other spots passed only the script's checks, and the rule and those checks share the same code.
- Lamp posts, wire poles and people are not in the rule, so some arrivals may have one directly in front.
- Vehicles were watched for only 0.6 seconds per arrival. Staying clear of them rests mainly on never standing on a road or within 2.3 m of a transit line.
- The "same side of the road" version was run only for sights, and only for today's city.
- The per-point results come from the first version of the rule. The "try every bicycle" version was run separately, for today's 220 points with something to take. In 29 of them nothing was within reach, and I did not find out why.
- Arrivals in snow, in rain or at night, and jumping from inside a moving vehicle or the metro.
- Why 4 of 160 scooter bays and 1 of 210 racks in the data did not appear in my count. The game drops rows that would stand on metro stairs, which is the likely reason.
