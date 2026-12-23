# Sources and credits

Record every outside source here when it is used: what it is, where it came from, its licence, and
where in the game it appears. An asset with no entry here should not be in the repository.

## Data

| What | Source | Licence | Used for |
|---|---|---|---|
| (to come) Street network, footprints, routes | OpenStreetMap | ODbL, credit required | Phase 1 onwards |
| Elevation | Terrain Tiles (Mapzen / Linux Foundation) on AWS Open Data, https://registry.opendata.aws/terrain-tiles/ ; built from SRTM, GMTED2010 and others (https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | open, attribution asked | Ground of the city, the mountains (`public/data/range.*`) |

## Facts checked during the prototype session (December 2026)

Re-check anything the game states to players; these were gathered quickly from web searches.

- Almaty tram: opened 1 December 1937, closed 31 October 2015 after two accidents that autumn;
  routes 4 and 6 were the last. (Wikipedia "Trams in Almaty"; informburo.kz; caravan.kz)
- Kok-Tobe cable car: opened 4 November 1967 with two cabins, built by specialists from Tbilisi;
  closed 2014, reopened March 2016 as a gondola with 17 cabins; 1,620 m, 250 m height difference,
  about 6 minutes; lower station at Dostyk 104B by the Palace of the Republic.
  (ru.ruwiki.ru; forbes.kz; Wikipedia "Kok Tobe"; centralasia-travel.com)
- Kok-Tobe TV tower: built 1975 to 1983, about 371 to 372 m, on the south-east slope.
- Kok-Tobe park: 30 m Ferris wheel with closed cabins, apple-shaped granite wishing fountain.
- Kazakh State Circus: Abay Avenue 50, opened 1972, shaped like a yurt.
- KBTU is the former Government House of the Kazakh SSR, Tole Bi 59, facing Old Square.
- The Esentai river is called Vesnovka in Russian.

## Facts checked on 23 December 2026

- Metro Line 1 has 12 stations; Kalkaman opened on 1 December 2026.
  (https://en.wikipedia.org/wiki/Line_1_(Almaty_Metro);
  https://www.inform.kz/ru/stantsiyu-metro-kalkaman-ofitsialno-otkrili-v-almati-f8e2a745)
- The planned light rail follows the former tram route, 18.3 km at street level. Opening reported as late 2027
  (https://kz.kursiv.media/en/2026-07-15/engk-nknk-almaty-plans-lrt-launch-in-late-2027/) and as 2029
  (https://kz.kursiv.media/en/2026-02-25/engk-nknk-almaty-lrt-set-to-launch-in-2029/).

## Earlier years (1990-95 and 2000)

Every date and its source is in `data/facts/eras.json`, explained in `docs/research/eras.md`. Main sources: Russian
Wikipedia articles on Almaty's streets, monuments, tallest buildings and the cable car; vernoye-almaty.kz (old and new
street names); informburo.kz articles on the 1990s; Wikimedia Commons street photos of 1995 to 2001 and of the old cable
car, looked at for modelling only, not copied into the game. Cars, kiosks, name plates, the statue on the old square and
the cable car are our own models in code.

## Assets

Bicycles, scooters, docks and riders are drawn in code (`src/bikeforms.js`) from the photos credited in
`reference/bikes-scooters/CREDITS.md`, without names or emblems.

Everything in the prototype is generated in code: all textures are painted on canvases at load
time, all models are built from boxes and lathes, and the sound and the promo music
(`tools/reel/music.py`) are synthesised. Fonts are Unbounded and Golos Text from Google Fonts
(both SIL Open Font Licence).
