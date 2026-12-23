# Investigation: names

Both, plus a third cause.

The year does reach street names: the HUD label, corner plates (past years only), stops and map are renamed from one list. In 2000 only Nazarbayev should differ from today on your 20 streets, and it does.

What goes wrong:

1. The "once ..." line ignores that list and takes the first old name in the map data. Nazarbayev says "once Lepsinskaya", not Furmanov. Tole Bi, Zhibek Zholy, Kunaev and Baitursynuly say nothing.
2. The "1990–95" button shows 1992, after the recorded 1991 renames. Kabanbai, Bogenbai, Zhibek Zholy and Kazybek Bi already have new names.
3. Hand-typed texts ignore the year: "Lenina" on the gondola today, "Tole Bi" and "Abylai Khan" in 1992 descriptions.

Language: there is no language setting at all. The interface is English, signs are Kazakh or Russian as each was coded, and some messages mix all three.

I recommend one table keyed by place and year, with Russian, Kazakh and English, that everything reads.

## Findings

- One mechanism applies the year: street names are replaced once at load, and stops are renamed by matching the bare Russian street word. (read in code or data: src/era.js:34-50; data/facts/eras.json -> tools/osm/eras.py -> public/data/eras.json)
- Of the 20 streets, standing on them showed: 2000 changes only Nazarbayev to Furmanov. 1992 shows old names on 10 (Dostyk, Abylai, Nazarbayev, Tole Bi, Aiteke, Kunaev, Baitursynuly, Zheltoksan, Nauryzbai, Karasai). Kabanbai, Bogenbai, Zhibek Zholy and Kazybek stay modern. Six have no recorded change. (measured: scratchpad/fb/names/run_2026.json, run_2000.json, run_1992.json (in /private/tmp/claude-501/s/608318018929/))
- In 2026 the 'once' line on the 20 streets is right on 7, right on only one section on 2 (Kabanbai, Bogenbai), wrong on 1 (Nazarbayev), absent where there was a change on 4 (Tole Bi, Zhibek Zholy, Kunaev, Baitursynuly), and absent with nothing to say on 6. (measured: run_2026.json hud column)
- Across all street pieces that have a year-table entry, the 'once' line matches the table on 18 and not on 28. Raiymbek says Tashkentskaya and Bukhar Zhyrau says Myrkushkin Boulevard. (measured: scratchpad/fb/names/data2.py output)
- 1992 is after the recorded renames of Kabanbai, Bogenbai, Zhibek Zholy (1991) and Kazybek (1992), so the '1990–95' button shows a single moment in the middle of the renaming. (read in code or data: data/facts/eras.json streets; src/era.js:8-12)
- In 1992 the Tole Bi stop sign, timetable and corner plate all show the old names. The plate and sign are Russian and the HUD is English for the same street. (measured: scratchpad/fb/names/stop_1992.png, plate_1992.png)
- Typed texts ignore the year: 1992 descriptions say 'across Tole Bi' style modern names (spire: 'corner of Panfilov and Tole Bi'; station: 'end of Abylai Khan Avenue'). (measured: src/places.js:99,142; run_1992.json landmarks)
- Spelling of one street differs between places: Abylai Khan / Abylay Khan Avenue / Abylay khan; Kabanbai / Kabanbay; Nauryzbai / Nauryzbay; Karasai (stops) / Karasay (HUD); Seifullin / Seyfullin; Kunaev (first message, tram stops) / Konaev (HUD, trolley stops); Raiymbek / Raymbek avenue; Al Farabi / Al-Farabi; Kok-Tobe / Kök-Töbe / Көк Төбе; 'street', 'avenue' in lower case. (measured: run_2026.json stops and streets; src/game.js:1952,2610)
- 56 of 303 street names have no Kazakh: the Kazakh column holds Russian or English. So a Kazakh mode cannot be switched on from today's data. (measured: public/data/city.json names (includes 'улица Наурызбай Батыра', 'Panfilov street'))
- Mixed-language messages: 'Next station: X' followed by 'Келесі бекет: ... · Следующая станция: ...'; 'Айтеке бекеті. The line goes on to ...' style sentences (station name in Kazakh inside an English line); stop list contains 'National Library of Republic of Qazaqstan' beside 'Central Stadium'. (read in code or data: src/metro/index.js:388,413,455)
- No language support exists: no setting, no browser-language check, page fixed to lang=en. What exists is kk/ru/en data for streets (partly), stops (patchy), metro stations and 30 sights (unused). (read in code or data: index.html:2; grep of src for navigator.language found nothing; public/data/city.json sights)
- Missing for each language. Russian and Kazakh: every interface string, description and message (typed in English across game.js, places.js, metro, index.html). Kazakh: 56 street names and many stop names. English: one agreed spelling and translated institution names. (inferred: rows in table)
- Weak old names and years, marked 'estimated': Tole Bi/Komsomolskaya, Abylai Khan/Kommunistichesky, Zheltoksan/Mira, Nauryzbai/Dzerzhinsky, Karasai/Vinogradov, Aiteke/Oktyabrskaya, Raiymbek/50 let Oktyabrya, Valikhanov/Krasin, Dosmukhamedov/Michurin, Sharipov/Mechnikov (doubtful), Alimzhanov, Bazarbaev, Elebekov, Moldagulova, Bukhar Zhyrau/Botanichesky. All years are 1993 to 1997 guesses. (read in code or data: data/facts/eras.json streets, status and source fields)
- Many streets over 500 m have an older name in the map data but no entry in the year table, so 1992 and 2000 may show a too-new name. Examples: Sagadat Nurmagambetov (Kosmodemyanskaya), Chokin (Mirzoyan), Shakshak Zhanibek (Tashkentskaya), Torekulov-type renames. Some of these old names are far older than 1990 (Pushkin, Zhambyl), so each needs a date. (measured: data2.py 'OSM has old name, facts have no entry')
- Russian Wikipedia's street list supports Tole Bi having been Komsomolskaya, and Kabanbai having been Kalinin until 1991; it gives no year for Tole Bi. (source: https://ru.wikipedia.org/wiki/Список_улиц_Алма-Аты)

## Table

```json
{"section": "where", "place": "HUD street label (top left)", "file": "src/game.js:1955; src/map.js:82-88", "source": "map.names, renamed by src/era.js:38", "year": "yes", "languages": "English only"}
{"section": "where", "place": "'once ...' / 'today ...' line", "file": "src/game.js:1956; src/map.js:87; tools/osm/bake.py:90-94", "source": "first OSM old_name without a digit, from the first map piece of that name", "year": "partly: 'today' yes, 'once' no", "languages": "English (our transliteration)"}
{"section": "where", "place": "Corner street plates (2000 and 1992 only; none today)", "file": "src/nameplates.js:30,62", "source": "map.names Russian column", "year": "yes", "languages": "Russian only"}
{"section": "where", "place": "Map street labels", "file": "src/game.js:1833", "source": "map.names English column, word Street/Avenue cut", "year": "yes", "languages": "English"}
{"section": "where", "place": "Stop sign on pole", "file": "src/transport.js:433-449", "source": "net.json stop Kazakh name; renamed in src/era.js:42-49", "year": "yes for street-named stops", "languages": "Kazakh today (about 40 of 95 texts have no Kazakh-specific letter or word, many are plain Russian); Russian in past years"}
{"section": "where", "place": "Timetable card and 'towards ...'", "file": "src/game.js:2337-2345; src/transport.js:530", "source": "net.json stop English name", "year": "yes for street-named stops", "languages": "English"}
{"section": "where", "place": "Waiting text, lit shelter board", "file": "src/transport.js:528; src/game.js:2374-2395", "source": "times and line number only, no names", "year": "n/a", "languages": "English units; letters T, Ш, A"}
{"section": "where", "place": "Riding line: At / Next / Nearest stop; stop toasts", "file": "src/game.js:2020-2037,1552,1625,1637,1642", "source": "stop English name", "year": "yes", "languages": "English"}
{"section": "where", "place": "Destination board on tram, trolleybus, bus (line ends)", "file": "src/transport.js:93-105; src/vehicles.js:1176; data/facts/lines.json", "source": "ends typed per line", "year": "no (only by which line runs)", "languages": "Kazakh"}
{"section": "where", "place": "Line names in map key, wave/board buttons", "file": "src/transport.js:32; src/game.js:1807", "source": "code + line number", "year": "n/a", "languages": "English"}
{"section": "where", "place": "Landmark list, arrival message and description", "file": "src/places.js:4-163; src/game.js:1892,2072; src/era.js:91-96; data/facts/eras.json places", "source": "typed in places.js, 5 year overrides", "year": "partly", "languages": "English. Trilingual names for 30 sights sit unused in public/data/city.json"}
{"section": "where", "place": "Start button, first toast, year cards, page text", "file": "src/game.js:2996,2608-2611; src/era.js:7-13; index.html:25,58-59", "source": "typed", "year": "partly (button and toast switch; others fixed)", "languages": "English"}
{"section": "where", "place": "'You are out' and metro-exit street toast", "file": "src/game.js:1419; src/metro/index.js:472", "source": "map.names English", "year": "yes", "languages": "English"}
{"section": "where", "place": "Kok-Tobe: HUD label, cabin messages, station letters", "file": "src/game.js:1952,1243-1246,1296,2044-2048; src/koktobe.js:540", "source": "typed", "year": "no ('Lenina' in every year)", "languages": "English (Kök-Töbe, Kok-Tobe), Kazakh"}
{"section": "where", "place": "Metro announcements, HUD, list", "file": "src/metro/index.js:233,261-282,380-413,455,666-690,785", "source": "net.json metro station names + typed sentences", "year": "n/a (metro only today)", "languages": "mixed English, Kazakh, Russian"}
{"section": "where", "place": "Metro signs, wall letters, clock", "file": "src/metro/station.js:56-111; src/metro/street.js:174-202; src/metro/looks.js:185,1812,2621; src/metro/index.js:499", "source": "station names and typed text", "year": "n/a", "languages": "Kazakh, Russian, English, mixed per sign"}
{"section": "where", "place": "Metro exit signs with street name", "file": "src/metro/station.js:776-793", "source": "map.names", "year": "yes", "languages": "Kazakh + English"}
{"section": "where", "place": "Names painted on landmarks", "file": "e.g. src/landmarks/academy-sciences.js:129-130,217; almaty-2.js:488-489,1064-1067; tsum.js:233-235; central-state-museum.js:248; dostyk-hotel.js:117; green-bazaar.js:158", "source": "drawn into textures", "year": "mostly no (a few YEAR switches)", "languages": "Kazakh and/or Russian as the real building"}
{"section": "where", "place": "Shop signs", "file": "src/sheets.js:695-710", "source": "typed generic words", "year": "no", "languages": "Kazakh + Russian, same in 1992"}
{"section": "where", "place": "District names, spoken voice", "file": "none found", "source": "-", "year": "-", "languages": "none exist"}
{"section": "street", "street": "Dostyk", "y2026": "Dostyk Avenue / once Lenin Avenue", "y2000": "same", "y1992": "Lenin Avenue / today Dostyk", "osm_old": "проспект Ленина", "facts": "Lenin until 1995 (verified)"}
{"section": "street", "street": "Abylai Khan", "y2026": "Abylay Khan Avenue / once Kommunistichesky", "y2000": "same", "y1992": "Kommunistichesky Avenue", "osm_old": "Коммунистический", "facts": "until 1993 (estimated)"}
{"section": "street", "street": "Nazarbayev", "y2026": "Nazarbayev Avenue / once Lepsinskaya (WRONG)", "y2000": "Furmanov Street", "y1992": "Furmanov Street", "osm_old": "Фурманова; Лепсинская", "facts": "Furmanov until 2017 (verified)"}
{"section": "street", "street": "Tole Bi", "y2026": "Tole Bi Street / no old name", "y2000": "same", "y1992": "Komsomolskaya Street", "osm_old": "Комсомольская; Гимназическая", "facts": "until 1993 (estimated)"}
{"section": "street", "street": "Kabanbai Batyr", "y2026": "Kabanbay Batyr / once Kalinin on one section, nothing on another", "y2000": "same", "y1992": "not renamed back (by data)", "osm_old": "Калинина; Мещанская", "facts": "Kalinin until 1991 (verified)"}
{"section": "street", "street": "Bogenbai Batyr", "y2026": "once Kirov on one section, once Komandirskaya on another", "y2000": "same", "y1992": "not renamed back", "osm_old": "Кирова; Командирская", "facts": "Kirov until 1991 (verified)"}
{"section": "street", "street": "Kazybek Bi", "y2026": "once Sovetskaya", "y2000": "same", "y1992": "not renamed back", "osm_old": "Советская; Губернаторская", "facts": "until 1992 (verified)"}
{"section": "street", "street": "Aiteke Bi", "y2026": "once Oktyabrskaya", "y2000": "same", "y1992": "Oktyabrskaya Street", "osm_old": "Октябрьская", "facts": "until 1993 (estimated)"}
{"section": "street", "street": "Gogol", "y2026": "Gogol Street", "y2000": "same", "y1992": "same", "osm_old": "10-ая Штабная", "facts": "no entry"}
{"section": "street", "street": "Zhibek Zholy", "y2026": "Zhibek Zholy Avenue / nothing", "y2000": "same", "y1992": "not renamed back", "osm_old": "Горького; Торговая", "facts": "Gorky until 1991 (verified)"}
{"section": "street", "street": "Panfilov", "y2026": "Panfilov street / nothing", "y2000": "same", "y1992": "same", "osm_old": "12-ая Казарменная", "facts": "no entry"}
{"section": "street", "street": "Kunaev", "y2026": "Konaev Street / nothing", "y2000": "same", "y1992": "Karl Marx Street", "osm_old": "Карла Маркса; Копальская", "facts": "until 1994 (verified)"}
{"section": "street", "street": "Abay", "y2026": "Abay avenue", "y2000": "same", "y1992": "same", "osm_old": "none", "facts": "no entry"}
{"section": "street", "street": "Shevchenko", "y2026": "Shevchenko Street", "y2000": "same", "y1992": "same", "osm_old": "Лагерная", "facts": "no entry"}
{"section": "street", "street": "Zhambyl", "y2026": "Zhambyl Street", "y2000": "same", "y1992": "same", "osm_old": "Госпитальная", "facts": "no entry"}
{"section": "street", "street": "Kurmangazy", "y2026": "Kurmangazy street (one short piece: Kurmangazy)", "y2000": "same", "y1992": "same", "osm_old": "19-ая Артиллерийская", "facts": "no entry"}
{"section": "street", "street": "Baitursynuly", "y2026": "Baitursynuly Street / nothing", "y2000": "same", "y1992": "Kosmonavtov Street", "osm_old": "Космонавтов; Таранчинская", "facts": "until 1993 (verified)"}
{"section": "street", "street": "Zheltoksan", "y2026": "Zheltoksan street / once Mira", "y2000": "same", "y1992": "Mira Street", "osm_old": "Мира", "facts": "until 1993 (estimated)"}
{"section": "street", "street": "Nauryzbai Batyr", "y2026": "once Dzerzhinsky (two short pieces spelled Nauryzbay)", "y2000": "same", "y1992": "Dzerzhinsky Street", "osm_old": "Дзержинского", "facts": "until 1993 (estimated)"}
{"section": "street", "street": "Karasai Batyr", "y2026": "Karasay Batyr / once Vinogradov", "y2000": "same", "y1992": "Vinogradov Street", "osm_old": "Виноградова; Сельская", "facts": "until 1993 (estimated)"}
{"section": "landmarks, same name and text in 2026, 2000, 1992", "names": "Abay Opera House; Arasan Baths; Academy of Sciences; Lermontov Theatre; National Library; Hotel Kazakhstan; Palace of the Republic; Arman Cinema; Palace of Schoolchildren; Central State Museum; Auezov Theatre; The House with the Spire; TsUM; Green Bazaar; Memorial of Glory; House of Officers and the Museum of Folk Instruments; Kasteev Museum of Arts; Almaty-2 Station; Kazakh State Circus; Kok-Tobe"}
{"section": "landmark", "id": "kbtu", "y2026": "KBTU, former Government House", "y2000": "Old Square, former Government House", "y1992": "same as 2000"}
{"section": "landmark", "id": "cathedral", "y2026": "Ascension Cathedral", "y2000": "same", "y1992": "same name, concert-hall text"}
{"section": "landmark", "id": "mosque", "y2026": "Central Mosque", "y2000": "same", "y1992": "not shown (24 places instead of 25)"}
{"section": "landmark", "id": "akimat", "y2026": "Republic Square and the City Hall", "y2000": "same", "y1992": "Republic Square and the President's offices"}
{"section": "landmark", "id": "gondola", "y2026": "Kok-Tobe lower station", "y2000": "Kok-Tobe cable car, lower station", "y1992": "same as 2000"}
```

## Faults

- [small] Nazarbayev reads 'once Lepsinskaya Street'; Furmanov is never mentioned today. Tole Bi never says Komsomolskaya. Where: src/map.js:87; tools/osm/bake.py:90-94. Fix: Take 'once' from the year table (latest former name), not the first OSM old_name
- [medium] The same street gives different 'once' names, or none, on different sections (Bogenbai, Kabanbai). Where: tools/osm/bake.py:85-95 (names keyed by the exact name string). Fix: Key streets by one id that merges spelling variants
- [small] Gondola messages say 'Lenina' in every year, including 2026. Where: src/game.js:1246,2048. Fix: Read the Dostyk name for the year from the table
- [small] 1992 descriptions use modern street names (spire, station, Auezov and others that name streets). Where: src/places.js:91,99,142; src/era.js:91-96. Fix: Street placeholders in descriptions, filled per year
- [medium] Kunaev/Konaev, Abylai/Abylay, Kabanbai/Kabanbay, Karasai/Karasay and others are spelled differently between HUD, stops and messages. Where: public/data/city.json names; public/data/net.json stops; src/game.js:2610. Fix: One spelling per place in the table, after you choose
- [small] The stop sign pole is drawn through the sign face and hides letters ('Комсом|ольская'). Where: src/transport.js:432 (pole) and 454-465 (sign at same spot); picture scratchpad/fb/names/stop_1992.png. Fix: Stop the pole under the board, or move the board clear of it
- [medium] Stop signs today show Russian text as if Kazakh for many stops ('Масанчи', 'улица Айтиева', 'Диагностический Центр'). Where: src/transport.js:449; public/data/net.json stops. Fix: Fill Kazakh names in the table
- [small] HTML placeholder shows 'Tole Bi St / once Komsomolskaya', and the page description says 'Dostyk (Lenina)': typed copies that can drift. Where: index.html:8,58-59. Fix: Leave the placeholder empty

## Proposal

One table, keyed by place and year, in a new file data/facts/names.json (it absorbs the streets and places name entries of eras.json).

Shape, one record per place:
{id:"tole-bi", type:"street"|"stop"|"station"|"place"|"district", match:["улица Толе би", ...every map spelling], names:[{until:1993, kind:"street", ru:"Комсомольская", kk:"...", en:"Komsomolskaya", status:"estimated", source}, {from:1993, kind:"street", ru:"Толе би", kk:"Төле би", en:"Tole Bi", status:"verified"}], text:{en,ru,kk} for places}.
"kind" (street, avenue) sits in the period, since Gorky Street became Zhibek Zholy Avenue.

Build: tools/osm/names_table.py (replaces the name half of names.py and eras.py) writes public/data/names.json and fails on a map name with no id, a gap between periods, or a missing language. city.json, net.json stops and lines.json ends carry ids, not strings.

Game: src/names.js with name(id,{lang,form:'full'|'short'}) and former(id). Everything in the table rows calls it; descriptions use {tole-bi} placeholders. era.js stops rewriting map.names. Separate the two language questions: signs in the world show what the real sign showed that year; HUD, map and messages follow the player's chosen language (src/text.js holds the sentences; ?lang= plus a button, default from the browser).

Risks: code that matches on a name string must move to ids first (src/transport.js:478 'Жетысу'; src/metro/line.js:107-116; src/metro/index.js:601; src/metro/looks.js:3457). The plate atlas and map labels need width checks for longer Kazakh and Russian. Re-baking changes many generated files.

Order: (1) table for streets, fix 'once' and typed street names; (2) stops and line ends; (3) places and stations; (4) interface in Russian, then Kazakh, with a native check. Add a playtest that reads the 20 streets in all three years.

## Questions

- Should '1990–95' mean one year? If so which: at 1992, Kalinin, Kirov and Gorky are already gone in our data, although you may remember them as the names people used. Or should it show Soviet names throughout?
- When do you remember Komsomolskaya, Kommunistichesky, Mira, Dzerzhinsky, Vinogradov and Oktyabrskaya being replaced? Our 1993 is a guess.
- Which English spelling do you want: Abylai or Abylay, Kunaev or Konaev, Kabanbai or Kabanbay, Karasai or Karasay, Nauryzbai or Nauryzbay?
- Should signs in the world always look as the real ones did that year (for example Russian first in the Soviet years), while the menus and HUD follow the player's language?
- Which language comes after English, Russian or Kazakh, and who can check the Kazakh?
- In the old years did people call the streets by the new names yet, so that the HUD should show both?

## Not verified

- Whether the old names and years in eras.json are historically right; only Russian Wikipedia's street list was spot-checked.
- Landmark textures, shop signs and metro signs were read from code, not viewed in the game.
- Metro announcements and the gondola messages were read from code, not triggered.
- Whether the line-end names on destination boards (for example Ryskulov) existed under those names in 1992 or 2000.
- Whether stops missing from the year rename exist beyond the lists compared (the stop lists for all three years were read, but no stop was checked against the real city).
- Any phone layout for longer names.
- The landmark list in the game was compared between years by name and description text, not against OpenStreetMap old_name (landmarks are typed in places.js and have none there).
