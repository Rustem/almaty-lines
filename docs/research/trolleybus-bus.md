# Trolleybuses and buses in the centre (December 2026)

V = verified (source or photo looked at), E = estimated (basis given). Photos: `reference/trolleybus-bus/`.
Numbers in [ ] are sources at the end. "OSM" = `data/raw/*.json`. Route table: `data/facts/trolleybus-bus.json`.

## Build this first
1. Trolleybus: **black and silver with bright blue bands**, 12 m, low floor, three doors, two silver-grey roof poles. Not green
   (only the 2023 test vehicle 7000 was), and not the older silver-and-blue Neoplan.
2. Buses: mostly **bright green** with a black window band, three doors on the right. Some new electric ones are wine-red.
3. Wires over Abay, Abylai Khan, Gogol, Dostyk, Kaldayakov, Kabanbai; grey round poles at the kerb with span wires.
4. Fare 120 tenge by card or phone on a validator by the door; no cash.

## Trolleybus routes
Running: 1, 5, 6, 7, 9, 11, 12, 19, 25. V [1][2]

| Ref | Ends | In the centre along | OSM state |
|---|---|---|---|
| 1 | Culture Park (ЦПКиО) - Kozhabekov St | Gogol | 18433031 one direction; 3065307 stub |
| 5 | Almaty-2 station - Aksai-3 [1] or Aksai-2 [2] | Abylai Khan, Abay | 18636243 one direction |
| 6 | Almaty-2 station - Aksai-3 | Abylai Khan, Abay, Baitursynov, Satpaev | 18932297 one direction |
| 7 | Almaty-1 station - Atakent / Manas | Seifullin, Abay, Satpaev | 19582285 stub (3 stops) |
| 9 | Kozhabekov St - Green Bazaar | Kabanbai Batyr, Masanchi, Dostyk, Kaldayakov | 19795100 one direction; 19582286 stub |
| 11 | Green Bazaar - Margulan St (Aksai-3) | Abay, Dostyk (Wikipedia) | 19582287 stub |
| 12 | Culture Park - Zhandosov St [2] or Sain St [1] | Gogol, then Auezov, Satpaev | no relation |
| 19 | Green Bazaar - Ryskulov Ave | Zhibek Zholy, Gogol, Kaldayakov, Bogenbai, Dostyk, Abay | 14448769, 14449309 (both ways) |
| 25 | Culture Park - Margulan St | Gogol, Kaldayakov, Bogenbai, Dostyk, Abay | 14438692, 14438693 (both ways) |

- Ends and streets: [1], checked against OSM where a relation has geometry. V for 1, 5, 6, 19, 25; E for the rest.
- **Current diversion, 5 and 6** (LRT works, from 29 August 2026, "until works end"; no notice of an end found): V [3]
  - northbound: Abay east, Zheltoksan north, Raiymbek east, Abylai Khan north
  - southbound: Abylai Khan south, Raiymbek west, Nauryzbai south, Abay west
  - Cause: digging on Abylai Khan between Tole Bi and Gogol. Buses 12 and 98 are diverted there too, over Zheltoksan.
  - Nauryzbai has no wires (OSM `trolley_wire=no`), so they cross it on battery. E
- Headways 5-10 min, service about 06:00-22:00. E: the operator table [4] is undated and disagrees with OSM
  intervals (1: 5 vs 16 min; 5 and 6: 10; 19: 6 vs 20).

## Bus routes
- Confirmed running in November 2026: 12, 16, 32, 37, 48, 59, 92, 98, 99, 112, 126, 201, 205, 206, 209, 210, 224. V [5]
- New red electric routes since June 2026: 134 (Almaty-1 station - west end of Tole Bi), 140 (Raiymbek Batyr metro -
  Gorny Gigant). V [6]
- Electric bus routes also listed: 9, 18, 19, 28, 42, 87-90, 98, 99, 141. V [2]. So "bus 19" and "trolleybus 19" differ.
- Recognisable central ones: 12 (Hotel Kazakhstan / Almaty-2 up Dostyk to Medeu), 92 (airport, Zheltoksan bus lane).
  V [4][7], OSM
- OSM has many bus relations, several of them empty stubs. All other refs are `running: null` in the JSON.

## Vehicles
### Trolleybus: Yutong ZK6128BEVG (assembled by QazTehna)
- 212 in service, fleet numbers 7000-7211, built 2023-24, one depot. V [8]. The old Neoplan: 2 training cars left. V [8]
- Low floor, 12 m, air conditioning, USB, kneeling suspension, cameras; about 85-90 passengers. V [9][10]
- Runs about 60 km without wires, so it may drive with poles down on diversions. V [11]
- Livery: black body and window band; light-blue band at waist height, dropping diagonally in two blues in front of the front wheel to the
  bumper; a dark/light blue flash along the roof edge; silver-grey roof, skirt, wheel-arch rings and front bumper; blue panel on the front
  roof edge. White fleet number on front, sides and roof edge; yellow square route number behind the windscreen, door side; pale LED
  destination display; blue curtains. V (three yutong-*.jpg photos: 7074 in 2024, 7176 in 2025, 7205 in September 2026)
- Colours E: black #16181d, light blue #2f93d6, dark blue #1f55b5, silver #b9bdc1.
- The green look in [11][12] is the single test vehicle 7000; [10] and [11] say the colour of the main batch was then undecided.
- Poles: silver-grey, mounted just behind the middle of the roof and trailing back; low roof boxes at the front and rear. V
- Size 12.0 x 2.55 m, about 3.3-3.4 m to the top of the roof boxes. E ([13], and the side photo 7074)
- From the side photo: front overhang 2.6 m, wheelbase 6.0 m, rear overhang 3.4 m. E
- Doors: 3 double doors on the right: ahead of the front axle, between the axles, behind the rear axle; none on the left. V (photos)
- Seats: about 28-32, pairs facing forward, standing area at the middle door. E (sibling listings [13])

### Buses (from photos)
| Type | Look | Source |
|---|---|---|
| Electric, 12 m | Bright green lower body and roof edge, black windows and front mask, black roof cap, 3 double doors, white city name and fleet number on the front | V electrobus-abylai-khan-2025 |
| Gas, 12 m (CNG is E, from the roof housing) | All green with lighter green ornament swirls, green tank housing along the roof, 3 glazed double doors, amber LED destination board, white fleet number | V bus-abay-2025 |
| Smaller/regional | Plain green, yellow paper route card with black number in the windscreen | V trolleybus-gogol-2023 (right edge) |
| New electric (134, 140) | Wine-red, 12 m, low floor, 90 passengers | V text [6] |

- Also in fleets: gas Yutong ZK6126HG, about 100 passengers, 26 seats, gas tanks on the roof. V [14]
- Dimensions for all 12 m types: 12.0 x 2.55 x 3.3 m (roof tanks up to 3.4). E
- Doors: front just ahead of the front axle, middle between the axles, rear behind the back axle. V (bus photos)
- Do not reproduce the maker badges, names or the city emblem.

### Old Neoplan livery (background only, V photos)
Silver roof and skirt, black window band, mid-blue waist band stepping up behind the front wheel, thin yellow stripe,
yellow trolley poles, yellow square route number at the windscreen's door side, fleet number front and side.

## Stops and shelters
- OSM central box (x -2500..2500, z -1800..2200): 306 stop/platform nodes; 235 tagged shelter, 234 bench, 219 bin.
  Use these positions and tags. V (OSM)
- Typical new pavilion: open metal-and-glass, flat roof, a bench or two, little weather protection. E [15][16]
  Colour and exact size: unknown.
- Large new bus-lane platforms (near Sayakhat, Raiymbek/Suyunbay): canopy about 50 m for six buses, open sides, low
  metal fence towards the pavement with gaps, ramps with railings, info screens planned. V [16]. Not the typical stop.
- Suggested model: 4 x 1.6 m, roof 2.5 m high, glass back, one bench, one bin, route sign on a post. E

## Bus lanes
- OSM bus-lane tags in the centre: Abay, Raiymbek, Zheltoksan, Gogol, Tole Bi, Makataev, Kabanbai Batyr, Karasai,
  Nauryzbai, Bogenbai. V (OSM); follow each way's tags for side and direction.
- Zheltoksan between Abay and Raiymbek: a lane on **both edges** since 14 December 2025 (one against the general flow),
  three car lanes between, some stops on the left side. V [7]
- Tole Bi is disturbed by LRT works; lane cameras off until the end of 2026. E (search summary of news)
- Markings: ordinary asphalt, white lines; no coloured surface seen. E (bus-abay-2025 shows none). Width about 3.5 m. E

## Wires and poles
- Wires along (OSM `trolley_wire=yes`): Abay, Abylai Khan, Zheltoksan, Gogol, Kabanbai, Dostyk, Kaldayakov, parts of
  Zhibek Zholy, Seifullin, Bogenbai, Pushkin. No wires: Panfilov, Nauryzbai, Shevchenko. V (OSM)
- Poles: plain grey round steel (some concrete-grey), at the kerb among the trees; thin span wires and short tube arms
  across the road; a tangle of wires at junctions. V (photos)
- Traffic-signal and sign-gantry posts carry a flag-coloured casing, yellow to about 3 m and blue above. V (Gogol 2023, both gantry
  posts at Abay/Zharokov 2025). The wire poles themselves are plain grey.
- Abay has a lattice sign gantry across the road, sharing the line of wires. V (bus-abay-2025)
- Two contact wires per direction 0.6 m apart, 5.5-6 m up; supports every 25-35 m; pole diameter 0.25-0.35 m;
  trolley poles about 6 m. E (common trolleybus practice and photo proportions)
- Network about 200 km of single wire, officially 75-80% worn: sagging, patched look is fair. V [17]

## Fares and card
- 120 tenge a ride on bus, trolleybus, metro, since 3 August 2024; cash abolished. V [1][18]
- Pay: tap the Onay transport card on a validator on entering, or scan a QR code with a phone (bank apps since
  29 December 2025). V [19]. A second reader near the driver shows the balance. E (one travel blog)
- In game: a small box on a yellow handrail by each door, a beep, "120". E. No card logo or brand name.

## Behaviour to build
- Right-hand traffic, doors open on the right (left-side platforms only where a lane runs against the flow). E
- Trolleybus poles follow the wires; on the 5/6 diversion they are tied down along Nauryzbai. E

## Unknown
- Yutong trolleybus: interior layout and colours.
- What an ordinary central stop looks like now (colour, shape, sign, timetable screen).
- Outer ends of routes 5 and 12 (outside the game area). The undated table [4] gives other ends for 11 (Kurmangazy - Zhubanov).
- Whether the 5/6 diversion is still on in late December 2026.
- Real headways. Which bus routes besides those above still run, and their vehicle types.
- Stop announcements and their languages, door sounds, whether riders board by a particular door.

## Sources
1. https://ru.wikipedia.org/wiki/Алма-Атинский_троллейбус
2. https://transphoto.org/city/217/
3. https://www.zakon.kz/obshestvo/6529744-v-almaty-vazhnye-avtobusnye-i-trolleybusnye-marshruty-izmenyat-skhemy-dvizheniya.html
4. https://transport-almaty.kz/about_project/transport/routes (undated)
5. https://informburo.kz/novosti/kakie-avtobusy-i-trolleibusy-izmeniat-marsruty-v-almaty-15-noiabria
6. https://kz.kursiv.media/2026-06-05/aina-na-dorogi-almaty-vyidut-novye-avtobusy-neprivychnogo-krasnogo-czveta/
7. https://tengrinews.kz/kazakhstan_news/brt-obyichnaya-vyidelenka-ekspertyi-obyyasnili-raznitsu-595118/
8. https://transphoto.org/list.php?cid=217&t=2
9. https://informburo.kz/novosti/obnovlenie-trolleibusnogo-parka-vpervye-za-11-let-nacalos-v-almaty
10. https://informburo.kz/novosti/kak-budut-vyglyadet-novye-trolleibusy-v-almaty
11. https://kolesa.kz/content/articles/trollejbusy-v-almaty-budut-zhit-dolgozhdannoe-popolnenie-parka/
12. https://transphoto.org/vehicle/573477/ (user comments, 2024)
13. https://landtransportguru.net/yutong-e12/ and https://sgwiki.com/wiki/Yutong_ZK6128BEVG
14. https://yutong-center.com/auto/gas/avtobusy-yutong-cng/yutong-zk-6126-hg-cng
15. https://informburo.kz/stati/v-poiskax-teni-pocemu-almatincy-nedovolny-ostanovkami-po-evrostandartu (search summary)
16. https://www.zakon.kz/stati/6497808-novye-ostanovki-v-almaty-sovremenno-no-s-problemami.html
17. https://bes.media/news/iznosheno-80-seti-chto-proishodit-s-trolleybusami-almaty/
18. https://airpress.kz/social/stoimost-proezda-v-almaty/ (search summary)
19. https://vlast.kz/novosti/67775-v-almaty-stala-dostupna-oplata-proezda-v-obsestvennom-transporte-cerez-kaspi-qr.html
