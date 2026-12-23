# Investigation: rides

All five starts ended on board within 5 minutes: 38, 120, 128, 264 and 270 game seconds. That is with running all the way and studying every picture for free; a real newcomer will be slower.

The biggest cost is waiting. Each stop gets a vehicle about every 5 minutes per line. At KBTU I reached the stop area in 45 s, then waited about 200 s.

Second is not knowing where to go. The small map shows only 83 m around you, but the nearest stop is typically 178 m away in a straight line. On the phone's big map, stops are drawn smaller than one pixel.

Third, the game hides or spoils rides:

- The stop card shows one line even where two stop. At KBTU it said "5 min" for trolleybus 5 and never mentioned bus 12, which I boarded.
- If you wave while standing on the asphalt, the vehicle stops in front of you and never opens its doors (36 of 40 tries).
- If you tap 3 seconds after the wave button appears, about half the buses say "stopping for you" and drive past (13 of 24).

Tapped within a second from the pavement, waving worked 149 times out of 149.

The bugs are mostly small fixes. The larger gap is missing help: a "nearest stop" pointer, all lines on the card, and shorter waits.

## Findings

- All five starts got on board within 5 minutes, but two took about four and a half minutes. (measured: KBTU 264 s / 294 m; Panfilov promenade 270 s / 88 m; Republic Square 120 s / 436 m; Auezov Theatre 37 s / 71 m; Tchaikovsky Street 128 s / 582 m. Contact sheets A_kbtu.jpg to E_tchaikovsky.jpg in scratch:rides/)
- Waiting is the largest single cost. A line calls at a stop about 11 times an hour, so arriving at a random moment means about two and a half minutes of waiting. (measured: One simulated hour, all 195 stops: 10 to 14 calls per hour, median 11; median of the average waits 158 s; longest gap 416 s. Counting every line within 25 m of the stop, the median average wait falls to 112 s. Per stop: stops_measured.json)
- Most places in the centre are too far from a stop for the small round map to show one. (measured: 200 points on a 170 m grid (x -900..1400, z -1000..2200, outside buildings and water). Straight line to the nearest stop of any kind: median 178 m, 90% within 395 m, worst 622 m. Only 30 of 200 points have a stop within 83 m, the radius of the small map (src/game.js:1747-1751))
- Trams are the hardest to find on foot. (measured: Straight-line median / 90th percentile / worst: tram 456 / 899 / 1378 m; trolleybus 269 / 559 / 802 m; bus 358 / 901 / 1217 m. Along streets, any kind: median 270 m, 90% within 599 m (195 of 200 points could be connected). Script dist.py, data dist.json)
- On a phone the big city map does not show stops at all, and lines of one kind share one colour. (measured: The map is 2560 pixels wide squeezed into 362, and a stop is a circle of radius 3 (src/game.js:1737-1745), so about 0.4 of a screen pixel. Colours are per kind, not per line (src/transport.js:15-19). Picture kbtu_map.jpg)
- On Abylai Khan the map contradicts the opening message. The message says trolleybus 5 runs there, but the street is drawn green, the bus colour, because bus 12 is painted over trolleybus 5. (read in code or data: src/game.js:1729-1734 draws lines one over another; message at src/game.js:2609-2612; pictures kbtu_02.jpg and kbtu_05.jpg)
- The opening message does not mention that bus 12 uses the same stops as trolleybus 5, and it disappears after about 4 seconds. (measured: src/game.js:2609-2612 (text), 1647-1653 (4.2 s). Nearest stops to the KBTU start: trolleybus 5 and bus 12 both 125 m, nearest tram 574 m)
- The stop card shows only one line even where two lines stop at the same place. This affects 80 of 195 stops. (measured: src/game.js:2051-2061 picks the single nearest stop. The 80 are stops with another line's stop within 18 m in the same direction. At KBTU the card said trolleybus 5 in 5 min; bus 12 came and was never listed (kbtu_16.jpg, res_17.jpg))
- The wave button appears when the vehicle is about 47 m away and stays only a few seconds. (measured: At stops: median 5.7 s, sometimes under 1 s. On an open street at full speed about 3.2 s (47 m down to 9 m at 12 m/s, calculated). Rule at src/game.js:1973-1983)
- A quick tap from the correct pavement always works. (measured: 150 random places along all lines, tapped 1 s after the button appeared: 149 stopped with open doors (135 for the wave, 14 at their regular stop just beside), 1 gave no button. Median 8.8 s from tap to open doors. Data right1.json)
- A slow tap often fails, although the game says the vehicle is stopping for you. (measured: 100 places, tapped after 3 s: 13 of 24 buses drove past, 0 of 47 trolleybuses, 0 of 29 trams. Where vehicles did stop, 49 of 86 ended more than 6 m from the player. A bus at 12 m/s needs about 22 m to stop, but the button is offered down to 9 m, and the request is dropped once the bus is 9 m past (src/game.js:1979, src/transport.js:729-732). Data right3.json)
- Waving while standing on the road locks the vehicle: it halts in front of the player and does not open its doors. (measured: 36 of 40 trials had no open door within 60 s (road1.json). It also happened in play on Tchaikovsky Street, costing about 25 s: res_18.jpg, res_19.jpg. The vehicle keeps its distance from a person in its lane (src/transport.js, the G.p check in update()), but opens only when level with the player (src/transport.js:733-742))
- From the wrong side of a wide street there is usually no wave button, and nothing explains why. (measured: 80 trials on the far pavement: 46 gave no button; those seen were 13.4 to 16.9 m to the side, and the limit is 13 m (src/game.js:1979). In play, vehicles passed about 20 m to the side at KBTU and on Gogol with no hint. Data left1.json)
- The Board button appears only within 4.2 m of the vehicle. From further away, nothing tells the player that the doors are open. (measured: src/game.js:1960-1971. On the promenade I stood still about 9 m from the kerb; the doors opened and closed and the button changed back to 'Wave down' (prom_10.jpg))
- A door on the far side is not a real obstacle once you are close, because the Board button works from either side. Only walking in without the button needs the door side. (read in code or data: src/game.js:1962-1970 and board() at 1389-1395; walk-in rule in walk(), 'a < -1')
- After a wave close to a stop, the card can say '6 min' while that vehicle is standing there with its doors open. (measured: prom_12.jpg and prom_13.jpg; arrivals() skips a vehicle stopped for a wave (src/transport.js:515))
- The shelter and sign are easy to recognise once in view. On the promenade I saw the shelter across Gogol at once. (measured: prom_03.jpg, auz_08.jpg. At Republic Square and on Abylai Khan no stop was in view when I reached the line, so I had to guess left or right (rep_05.jpg to rep_07.jpg, res_10.jpg to res_12.jpg))
- Things in the way cost little: a low fence at Auezov Theatre about 7 s, cars on Tchaikovsky Street about 5 s. (measured: auz_02.jpg to auz_06.jpg, res_04.jpg, res_06.jpg)

## Table

```json
{"start": "KBTU, normal start", "result": "On board bus 12", "seconds": 264, "metres": 294, "obstacles": "1. Stop not in view, 125 m away. 2. A trolleybus stood across the road and left before I got there. 3. Card showed only trolleybus 5, 'Next 5 min'. 4. About 200 s of waiting. 5. Bus 12 came unannounced.", "pictures": "A_kbtu.jpg"}
{"start": "Panfilov promenade near Gogol", "result": "On board trolleybus 1", "seconds": 270, "metres": 88, "obstacles": "1. Stop easy to find, reached in 13 s. 2. About 230 s of waiting. 3. A trolleybus passed on the far side with no hint. 4. Doors opened about 9 m away without a notice; I missed them and waved again. 5. Card said '6 min' with the trolleybus standing there.", "pictures": "B_promenade.jpg"}
{"start": "Republic Square (second attempt)", "result": "On board bus 140", "seconds": 120, "metres": 436, "obstacles": "1. Small map empty, nearest stop 291 m away. 2. At the avenue, no stop in view and no idea whether to go left or right; I guessed right. 3. About 45 s of waiting. 4. In the first attempt I ran past the bus and missed it.", "pictures": "C_republic.jpg"}
{"start": "Auezov Theatre", "result": "On board trolleybus 19", "seconds": 37, "metres": 71, "obstacles": "1. Stop is behind the player at the start, 43 m away. 2. Low fence in the way, about 7 s. 3. Lucky timing: a trolleybus was 15 s away.", "pictures": "D_auezov.jpg"}
{"start": "Tchaikovsky Street, quiet residential", "result": "On board bus 12", "seconds": 128, "metres": 582, "obstacles": "1. Nearest stop 285 m away, nothing on the small map. 2. Got stuck against cars twice. 3. At Abylai Khan, no stop in view and no idea which way to go. 4. Stop on the other side of the road. 5. Bus stopped in front of me and kept its doors shut for about 25 s because I stood on the asphalt.", "pictures": "E_tchaikovsky.jpg"}
```

## Faults

- [small] Waving while standing on the road stops the vehicle in front of you, but the doors never open and it blocks the lane. Where: src/transport.js, Vehicle.update(): the wave branch at 727-742 against the 'player in the lane' check further down. Fix: If a waved vehicle has come to rest because of the player, count it as arrived: open the doors and hold them. Add a playtest that waves from the lane.
- [small] A late tap says 'is stopping for you', then the bus drives past and the request is silently dropped. Where: src/game.js:1973-1983 and 1536-1539; src/transport.js:729-732. Fix: Offer the button only while the vehicle can still stop, or let it stop up to about 25 m beyond the player. Show the button from about 80 m so there is time to react.
- [medium] The stop card shows one line where two share the stop (80 of 195 stops). Where: src/game.js:2051-2061 and timetable() at 2331-2354; also the lit board, ledBoards(). Fix: Collect all stops within about 18 m that face the same way, and list the next arrivals of every line with its number.
- [small] The card says '6 min' while a waved vehicle stands at the stop with open doors. Where: src/transport.js:515, arrivals(). Fix: Count a vehicle stopped for a wave within about 20 m of the stop as 'here now'.
- [medium] Stops are invisible on the phone's big map, and shared streets show only the last line drawn. Where: src/game.js:1729-1745 (drawBase) and 1801 onwards (bigMap). Fix: Draw stops in bigMap at a size that suits the screen, as the numbered places already are, and draw shared lines side by side.

## Proposal

Suggested order, smallest and surest first. None of it is built.

**1. Make waving reliable** (`src/transport.js`, `src/game.js`)

- Fix the locked doors, the late tap and the wrong '6 min'.
- Show the button from about 80 m.
- When the doors are open and the player is within about 25 m, show 'Doors open: walk to the door'.
- Extend `rides` in `tools/playtest.py` with three cases: waving from the lane, a tap after 3 s, and a stop shared by two lines.
- Risk: holding doors longer delays the vehicles behind and shifts predicted times. Run the `traffic` and `timetable` playtests afterwards.

**2. Show every line at the stop** (`src/game.js`, `timetable()` and `ledBoards()`)

- One row per line: number, direction, minutes.
- The data is already in `stops` and `arrivals()`.
- Risk: the card already covers much of the right side of a phone screen, so keep it to three rows.

**3. Point to the nearest stop** (`src/game.js`, `hud()` and `mini()`)

- When no stop is within 18 m, show one line such as 'Stop: trolleybus 5, bus 12 · 125 m' with an arrow that turns with the player.
- On the small map, put a marker on the rim for a stop outside the circle.
- Choose by walking time plus waiting time, not by distance alone.
- First version: straight-line direction. Later: a route along `walk.json`.

**4. Fix the big map for phones** (`src/game.js`, `bigMap()`)

- Visible stops, line numbers on the lines, and shared streets drawn side by side.

**5. Shorten the wait**

- The number of vehicles is set in `src/transport.js`: `n = Math.max(3, Math.round(N / 2100))`, about one per 2.1 km. One per 1.4 km should cut waits by about a third (my estimate).
- Risk: more vehicles cost phone performance, and the arrival constants must be refitted with `tools/calibrate.py`. Try it last and measure on a real phone.
- Cheaper alternative: at the start of a new game, place one vehicle so that it reaches the KBTU stop about a minute after the player could.

**6. Better first message**

- Name both lines on Abylai Khan and keep the message until the player has walked some way. With step 3 in place it can be one sentence.

**Bug or missing help**

- Bugs: locked doors, late tap ignored, second line hidden on the card, wrong '6 min', stops invisible on the phone map.
- Missing help: which way to walk, no word that the vehicle across the street needs crossing over, no 'doors open' notice from a distance.
- Neither: long waits (a design choice), the fence and the cars.

## Questions

- How long may a newcomer wait at a stop: a realistic 5 minutes between vehicles, or a shorter game-friendly gap of 2 to 3 minutes?
- Should the game always point to the nearest stop, or only until the player has taken a first ride?

## Not verified

- A real phone and a real first-time player. I drove headless Chrome in phone shape and ran most of the way; the time I spent studying pictures is not counted.
- I know the game's code, so my choices are not fully naive. On Abylai Khan I guessed the right direction, and at Republic Square too; a wrong guess would add minutes.
- Republic Square is my second attempt. In the first I ran past the bus because I moved in steps that were too coarse, and did not get on. On the promenade I also missed the first door opening, which added roughly 20 s.
- KBTU was replayed with the same steps to make the final tap, because my first run overshot the open door.
- For the final steps to the door at Auezov Theatre and Republic Square (second attempt), a helper script steered to the nearest open door of a vehicle already on screen.
- The wave trials and the one-hour count moved only vehicles and cars, without pedestrians, so real results may differ slightly.
- Each start was played once, so the seconds depend partly on luck with the timetable. The one-hour count is the better guide to waiting.
- The metro, bicycles, scooters and the years 1992 and 2000 were not tried as a way to get moving. Metro entrances were in view at the promenade and Auezov Theatre.
- Distances along streets are approximate: they follow the street map, not footpaths, and 5 of the 200 points could not be connected.
- I did not test how much more frequent vehicles would cost in performance.
