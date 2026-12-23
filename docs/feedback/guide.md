# Investigation: guide

Most of what is needed already exists: stops with live times, footpaths, crossings and an exact metro timetable. Two things are missing: a walking network that joins pavements to footpaths, and a planner on top of it. I prototyped both. A route takes about 4 ms on this Mac, and 22 ms (55 ms at worst) with the processor slowed six times.

A robot walker followed 40 trails in the real game. All 40 reached the stop, 35 without a snag; at the other 5 it was moved past one obstacle.

**Two-minute target:** it is not met today. Walking to the nearest stop and waiting for the next vehicle gets you on board within two minutes 21% of the time in the centre, and 13% across the whole map. The nearest stop is usually close enough: a median 75 s walk in the centre. The problem is the wait, with vehicles 4.5 to 6 minutes apart.

**What would fix it in the centre:** the game picks the best stop, you can wave from any point on a line, and there are twice as many vehicles. That gives 81% walking and 99% running. Across the whole map it gives 48% and 71%, so the outskirts also need more lines or a taxi.

**Quickest fix:** today's wave button appears for only about 3.4 seconds.

A called taxi is a medium-to-large job.

## Findings

- Vehicles come every 4.5 to 6 minutes on every line, so the average wait at one sign is 137 to 175 seconds. This wait, not the walk, is what breaks the two-minute target. (measured: 20 simulated minutes, 746 arrivals, 47 vehicles. Mean gap: bus 12 273 s, trolleybus 19 287 s, bus 140 305 s, trolleybus 5 316 s, trolleybus 1 322 s, tram 4 335 s, tram 6 349 s. Vehicle count is set in src/transport.js:101 (one per 2,100 m of line). Data: scratch:guide/dump2026.json)
- In the centre the median walk to the nearest stop is 75 s, and 86% of points are within two minutes on foot. On the whole map the median is 103 s and 53% are within two minutes. (measured: 200 spread points per area on the checked walking network. Walking speed 3.6 m/s, running 7.2 m/s (src/game.js:1069), plus 6 s allowed per crossing (my assumption).)
- Share of random moments when a player boards within two minutes in the centre: 21% today at the nearest stop, 32% if the game picks the best stop, 50% with twice the vehicles, 64% with waving anywhere, 81% with waving and twice the vehicles. Running, that last figure is 99%. (measured: See table. 200 points x 40 random moments, vehicles roughly evenly spaced. The model's gaps match the simulated gaps within about 3%.)
- More lines help the outskirts, but not enough alone. Adding 8 well-chosen lines raises the share of the map within a two-minute walk of a stop from 53% to 71%. All 48 usable bus and trolleybus routes in the downloaded map data give 73%. (measured: data/raw/transit.json holds 111 route relations. Best additions in order: bus 32, bus 62, trolleybus 6, bus 18, 111, 141, 16, 22. Script: scratch:guide/lines.mjs)
- The wave-down button is on screen for about 3.4 seconds, because it appears only when the vehicle is 48 m away or nearer. Standing between stops, two of ten spots offered no wave at all in five minutes. (measured: src/game.js:1973-1981 (limit 48 m, 13 m to the side). 12 prompts at 10 spots: median 47 m away, 3.45 s on screen, shortest 3.3 s.)
- Waving works when pressed in time: pressed at 0, 1 or 2 seconds it stopped the vehicle 18 of 18 times with a door about 1.5 m away. Pressed at 3 seconds it worked 5 of 6 times, with the door 2.6 to 4.4 m away. (measured: Trial at 7 spots, 6 usable per delay. Logic in src/transport.js:729-741.)
- The wave button also disappears whenever a bicycle or scooter is within reach, because the bicycle takes priority. (read in code or data: src/game.js:1973 requires !nearB)
- The times on the stop boards can be trusted for planning: half are within 7 s and 90% within 22 s, for arrivals up to 400 s ahead. (measured: 5,854 predictions compared with real arrivals. arrivals() at src/transport.js:509. It counts the stops and junctions on the way, so the same formula gives ride times.)
- walk.json alone cannot guide a player. It holds only mapped footpaths and 1,449 crossings. Pavements beside streets are worked out from net.json, and the two are not joined; walkers just drift onto a nearby line. (read in code or data: tools/osm/walk.py header; src/streets.js:282-303; src/people/walk.js:213 (join))
- Joining pavements, corners, crossings and footpaths gives a usable network: 97% of its length in the centre is connected (88% outside), and all 195 stops and all metro entrances are on it. (measured: 66,888 points, 76,407 pieces after checking against houses, fences, railings and the river. Script: scratch:guide/core.mjs)
- Without that check the trail would lead through things: 1,930 of 46,820 pavement pieces cross a house, fence or railing even after shifting the line towards the kerb where needed. (measured: Output of scratch:guide/t1.mjs (houses 1,687, fences 217, railings 26))
- A robot walker using the real controls and collisions followed 40 trails to the nearest stop. 35 were clean, 5 had one snag each where it was moved to the next trail point, and the timetable card opened at all 40. Walks took 91% of the predicted time. (measured: scratch:guide/walkbot.py and walk0/13/27.json. 1.6% of trail length (152 of 9,365 m) lay on the carriageway outside a crossing.)
- Shelters block a straight approach. In the first run about half the walks got stuck 2.5 to 3.2 m short, behind the shelter's back wall. Leading the trail round the end of the shelter removed all of these. (measured: src/transport.js:415-421 makes the back wall solid. Before and after runs of walkbot.py.)
- The yellow trail and stop markers read well on a phone-sized screen, but the raw trail runs over the long pool on Zhibek Zholy and through brown blocks in front of KBTU. It must be moved aside there. (measured: scratch:guide/mocks.png. Walkers already step round pools: bank() at src/people/walk.js:144.)
- A trail of 60 arrows costs about 2 extra draw calls. Stop markers can be ordinary page elements, which cost no draw calls and always show over roofs. (measured: 71 to 73, 92 to 94, 94 to 96, 100 to 102 and 104 to 106 draw calls in five mock views)
- Within 300 m there are usually few markers: median 4 signs (3 places) in the centre, at most 12 signs (8 places). (measured: 200 centre points; signs within 25 m on the same side of the street merged)
- Planning a trip in the browser takes 3.6 ms (worst 12 ms) on this Mac, 14 ms (37) slowed four times and 22 ms (55) slowed six times. Finding the nearest stops takes under 4 ms even slowed six times. (measured: 20 pairs, run twice after a warm-up, in headless Chrome on the unchecked network of 50,734 points. Building that network once: 71 ms, or 307 ms slowed six times. Script: btime.py)
- Riding beats walking on 17 of 20 trips between sights, by about 5 minutes in the middle case and up to 14 minutes. Ten of the 20 best trips use the metro. (measured: Pair rows in the table; scratch:guide/pairs.json. Vehicle positions were evenly spread, not taken from a live game.)
- Running is faster than the tram. A player runs at 26 km/h; tram 4 averages about 23 km/h including stops. A planner that assumes running would rarely suggest a ride. (measured: src/game.js:1069 (7.2 m/s) against 17,051 m in 44.8 minutes for tram 4. On a phone, pushing the stick fully means running (src/game.js:1052).)
- The next stop is already announced on board: a message and the line 'Next: name, metres'. The metro does the same in three languages. A line strip only needs drawing. (read in code or data: src/game.js:1641 (G.depart), src/game.js:1634 (G.arrive); src/metro/index.js around line 400)
- Twice the vehicles is affordable for the processor: moving them goes from 0.12 to 0.29 ms per step on this Mac. The drawing cost on a street with several close together was not measured. (measured: 47 against 94 vehicles, 4,000 steps, cars left out. Script: cost.py)
- For a taxi, every one of the 1,785 street junctions can be reached from every other while obeying one-way streets, and even the simplest route search takes 7 ms on this Mac. (measured: scratch:guide/road.mjs. Turn bans are not included.)
- Cars cannot follow a route today: at each junction they choose at random, and they are removed 300 m from the player. (read in code or data: src/streets.js: choose() and updateCars())

## Table

```json
{"table": "on board within 2 minutes, % of random moments", "way": "nearest stop, walking, today", "centre": 21, "sights_and_start": 24, "whole_map": 13}
{"table": "on board within 2 minutes, % of random moments", "way": "nearest stop, running, today", "centre": 37, "sights_and_start": 39, "whole_map": 23}
{"table": "on board within 2 minutes, % of random moments", "way": "best stop picked by the game, walking", "centre": 32, "sights_and_start": 37, "whole_map": 18}
{"table": "on board within 2 minutes, % of random moments", "way": "best stop picked by the game, running", "centre": 80, "sights_and_start": 80, "whole_map": 49}
{"table": "on board within 2 minutes, % of random moments", "way": "best stop, twice the vehicles, walking", "centre": 50, "sights_and_start": 58, "whole_map": 30}
{"table": "on board within 2 minutes, % of random moments", "way": "best stop, three times the vehicles, walking", "centre": 61, "sights_and_start": 68, "whole_map": 37}
{"table": "on board within 2 minutes, % of random moments", "way": "wave anywhere, walking", "centre": 64, "sights_and_start": 68, "whole_map": 35}
{"table": "on board within 2 minutes, % of random moments", "way": "wave anywhere, running", "centre": 95, "sights_and_start": 94, "whole_map": 64}
{"table": "on board within 2 minutes, % of random moments", "way": "wave anywhere + twice the vehicles, walking", "centre": 81, "sights_and_start": 85, "whole_map": 48}
{"table": "on board within 2 minutes, % of random moments", "way": "wave anywhere + twice the vehicles, running", "centre": 99, "sights_and_start": 99, "whole_map": 71}
{"table": "on board within 2 minutes, % of random moments", "way": "limit: no waiting at all, wave anywhere, walking", "centre": 93, "sights_and_start": 96, "whole_map": 61}
{"table": "trip in minutes", "from": "KBTU", "to": "Hotel Kazakhstan", "walk": 11.7, "best": 9.9, "by": "bus 12"}
{"table": "trip in minutes", "from": "KBTU", "to": "Auezov Theatre", "walk": 17.3, "best": 12.5, "by": "metro"}
{"table": "trip in minutes", "from": "KBTU", "to": "Almaty-2 Station", "walk": 11.2, "best": 9.4, "by": "bus 12"}
{"table": "trip in minutes", "from": "KBTU", "to": "Central State Museum", "walk": 12.3, "best": 11.8, "by": "bus 12"}
{"table": "trip in minutes", "from": "Almaty-2 Station", "to": "Republic Square", "walk": 22.5, "best": 16.2, "by": "bus 12"}
{"table": "trip in minutes", "from": "Almaty-2 Station", "to": "Circus", "walk": 29.6, "best": 15.8, "by": "metro"}
{"table": "trip in minutes", "from": "Green Bazaar", "to": "Auezov Theatre", "walk": 25.1, "best": 15.9, "by": "metro"}
{"table": "trip in minutes", "from": "Ascension Cathedral", "to": "Hotel Kazakhstan", "walk": 9.2, "best": 9.2, "by": "on foot"}
{"table": "trip in minutes", "from": "Opera", "to": "Green Bazaar", "walk": 10.2, "best": 10.2, "by": "on foot"}
{"table": "trip in minutes", "from": "TsUM", "to": "Academy of Sciences", "walk": 12.2, "best": 11.8, "by": "metro"}
{"table": "trip in minutes", "from": "Central Mosque", "to": "Lermontov Theatre", "walk": 17.5, "best": 13.1, "by": "bus 140"}
{"table": "trip in minutes", "from": "Circus", "to": "Ascension Cathedral", "walk": 24.8, "best": 15.9, "by": "metro"}
{"table": "trip in minutes", "from": "Kasteev Museum", "to": "KBTU", "walk": 19.2, "best": 13.6, "by": "metro"}
{"table": "trip in minutes", "from": "Hotel Kazakhstan", "to": "Kasteev Museum", "walk": 17.9, "best": 11.9, "by": "metro"}
{"table": "trip in minutes", "from": "Palace of Schoolchildren", "to": "Almaty-2 Station", "walk": 25, "best": 17.2, "by": "metro"}
{"table": "trip in minutes", "from": "Gondola lower station", "to": "Auezov Theatre", "walk": 19.3, "best": 9.1, "by": "bus 12, then metro"}
{"table": "trip in minutes", "from": "Central State Museum", "to": "Green Bazaar", "walk": 17.4, "best": 14, "by": "trolleybus 19"}
{"table": "trip in minutes", "from": "National Library", "to": "Central Mosque", "walk": 18.1, "best": 12.6, "by": "tram 4"}
{"table": "trip in minutes", "from": "House with the Spire", "to": "Opera", "walk": 3.4, "best": 3.4, "by": "on foot"}
{"table": "trip in minutes", "from": "Arasan Baths", "to": "Circus", "walk": 23.8, "best": 12.4, "by": "metro"}
```

## Faults

- [small] The wave-down button is visible for only about 3.4 seconds, too short to notice, read and press. Where: src/game.js:1973-1981. Fix: Decide by time along the line, not by 48 m straight ahead: show the button when a vehicle will pass within about 15 s, count down, and store the wave until the vehicle is near enough to brake.
- [small] A bicycle or scooter within reach hides the wave button completely. Where: src/game.js:1973 (!nearB), src/game.js:1530. Fix: Show both: the bicycle on the second button while a vehicle is coming.
- [small] The same street is spelled differently on different stops: Konaev, Konaev Street, Kunaev; Abylai Khan, Abylay khan, Abylay Khan Avenue; Seifullin, Seyfullin; Karasai Batyr, Karasay Batyr Street. Directions such as 'get off at Kunaev' would confuse. Where: public/data/net.json, made by tools/osm/net.py and tools/osm/names.py. Fix: One spelling per street in the name script, without 'Street' on stop names, then rebuild net.json.
- [small] The stop card says 'towards' the very next stop, not the end of the line, so it does not tell you which direction you are choosing. Where: src/transport.js:530, src/game.js:2331. Fix: Show the end of the line, plus the next stop in smaller type. Each line's two ends are in the data; which one lies ahead of a given stop must be added.
- [small] The documentation names the wrong save key (v1; the code uses v2). Where: docs/ARCHITECTURE.md, Test hooks section; src/game.js:94. Fix: Correct the document.

## Proposal

BUILD ORDER: 1 wave prompt, 2 walking network, 3 markers and Nearest stop, 4 more vehicles, 5 line strip, 6 Take me there, 7 taxi. Each can be played on its own.

**1. Early wave prompt (small; game.js, transport.js)**

- For each line within 13 m of the player, find the vehicle that reaches the player's point on the line soonest, using the same rates as arrivals().
- From 15 s before it passes, show a large button: "Wave down tram 4 · 12 s". Pressing it early stores the wave; the driver brakes when near.
- Teach once: the first time, add one line, "Raise your hand and it stops anywhere", and a pulse. Remember it in the save, as G.rides is.
- At a stop where the vehicle halts anyway, say "Tram 4 is coming, 12 s" instead.
- Extend tools/playtest.py: visible at least 10 s, and works at any moment in that window.

**2. Walking network (medium; new tools/osm/guide.py, new src/guide/graph.js)**

- Make a new file, public/data/guide.json, after net.py and walk.py. Load it when the player first asks for guidance.
- Contents: both pavements of each street, corners, crossings with their waiting cost, and footpaths joined to pavement within 12 m when no street lies between.
- Check every piece against houses, fences, railings and river. Where blocked, move the line towards the kerb; drop it if still blocked.
- End each stop's path round the end of its shelter.
- The prototype core.mjs contains the method. File size after thinning is not measured.

**3a. Markers (small to medium; src/guide/markers.js)**

- Ordinary page elements placed over the picture, at most 6: letter and line numbers in the line colour, metres below. The metro is a red M.
- Merge signs within 25 m on the same side. Show from 300 m, fade between 30 and 12 m.
- Stop behind you: a small arrow at the screen edge, for the chosen stop only.
- Move them every frame, recalculate metres with the HUD (6 times a second). Hide on board, underground and on Kok-Tobe.

**3b. Nearest stop button (medium)**

- One search from the player (under 4 ms even slowed six times) gives walking time to all stops.
- List three places, sorted by walk plus wait, not by distance. Example: "Trolleybus 5, Tole Bi · 1 min walk · leaves in 2 min". Skip departures the player cannot reach.
- Choosing one draws a line on the mini-map and up to 60 yellow arrows on the pavement (about 2 draw calls).
- Test each arrow with pushOut and move it off pools as bank() does. Search again if the player strays 15 m. At crossings, show wait or go from the real signal.

**4. Frequency (small)**

- Double the vehicles in the centre: change the number in transport.js:101, rerun tools/calibrate.py, then the traffic and clearance tests. Check draw calls on Tole Bi and Abay.
- Then add lines in the order bus 32, bus 62, trolleybus 6 through data/facts/lines.json.

**5. Line strip on board (small to medium)**

- A thin bar at the top: current stop, next three, end of line, moving dot, change points marked M. It uses path.stops and vehicle.next.
- Keep the existing "Next stop" message. On a planned trip add "Get off at the next stop" one stop ahead.

**6. Take me there (medium to large; src/guide/plan.js)**

- Start from the places list on the map: "Walk there" / "Take me there" beside today's instant jump.
- Method: one walking search from the player and one from the goal give the walk to and from every stop. Then up to three rounds of riding: in each, scan every line once round its loop, using the first vehicle the player can catch, then allow changes on foot up to 420 m.
- Metro uses its exact timetable, plus 33 to 61 s from street to platform. Compare with walking all the way. An extra ride must save at least 45 s.
- Steps shown one at a time: walk, wait for line X, get off at Y, change, arrive. Missed vehicle or wrong stop: plan again (22 ms on a slowed processor).
- Assume walking speed, since running beats the tram.
- Missing data: line direction at each stop, consistent stop names, measured walking times inside metro stations, the gondola as a leg to Kok-Tobe, pavements for 1992 and 2000 (today's are used).

**7. Taxi: medium to large, roughly 500 to 700 lines plus an interior (my estimate)**

- Already there: car shape and paint, lanes, turns, signals, giving way, a connected street graph, get-on and get-off logic, seats and view from a vehicle.
- Missing: route following instead of random turns, spawning out of sight and arriving, pulling in at the kerb, protection from being removed, doors, a passenger interior, choosing a destination, a skip option, and recovery when stuck.
- Smallest version: call, it arrives, sit in the back, choose a sight, arrive. Plain yellow, no firm's marks.
- It is the honest answer for the outskirts, where even doubled transport plus waving reaches only 48% in two minutes on foot.

**Main risks**

- Old network after a map rebuild: add guide.py to the build order and a test that walks 40 trails, as walkbot.py does.
- Phone screen crowding: the new button should replace one of today's five small buttons, not join them.

## Questions

- Does the two-minute target count from anywhere on the map, or from the centre and the sights? The centre can get there with waving and more vehicles; the outskirts need a taxi or many more lines.
- Is it acceptable to run twice as many trams, trolleybuses and buses as today, about every 2.5 to 3 minutes, even if that is more often than in real life?
- Running is now faster than the tram. Should it stay that way, or should running be slower or tire the player so that riding is worth it?
- Should 'Take me there' replace the instant jump to a sight, or stand beside it?
- Do you want the taxi in this round, or after guidance and waving are in your hands?

## Not verified

- Nothing was tried on a real phone. Slowed-processor timings are a stand-in, and frame rate was not measured.
- The five snags of the robot walker were not traced to a cause. Four were on or near crossings, so a car, tram or signal post in the way is likely but not shown.
- Browser planning times used the network without the wall check (50,734 points). The checked one is about 30% larger; in Node on this Mac it took 8 ms (worst 35 ms).
- The two-minute shares come from a model with roughly evenly spaced vehicles. It allows about 8 s for a waved vehicle to stop and assumes the earlier prompt exists.
- Metro street-to-platform times (33 to 61 s) are calculated from station lengths, not walked. Gondola legs were not planned.
- Trips and walking times were computed for today's city only. For 1992 and 2000 I only confirmed that lines and stops load.
- The cost of drawing twice the vehicles on a busy street was not measured.
- For the extra lines, only stop positions in the map data were used. Whether each route can be built cleanly, or runs today, was not checked.
- The mini-map line, edge arrows, line strip and countdown button are designs; only markers and trail were mocked up.
