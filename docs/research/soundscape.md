# What central Almaty sounds like

For synthesis in Web Audio. **V** = verified (source in brackets, list at end). **E** = estimated. No Almaty recording was
listened to, so **every pitch, rhythm, envelope and level below is E** unless marked V. Game metres: x east, z south.
Notation: A/D/R = attack, decay, release; BP/LP = band-pass, low-pass noise; "r" = audible radius.

`src/game.js` ("sound, all synthesised") already has city noise, one river filter, one shared vehicle motor, tram bell,
horn, door, rail click and random birds. Below is what to make each of them.

## Rules for the mix
- Bed (always): distant traffic, LP 400 Hz, gain 0.06-0.10. At night 02:00-05:00 cut to 0.02.
- Near: at most 4-6 positional voices (nearest first), pan by bearing, gain (1 - d/r)^1.6, LP falls with distance.
- Snow: tyres and steps duller (LP x0.5), birds fewer, bed -30 %. Wet street: add hiss 3-6 kHz to tyres.
- One noise buffer and pre-made nodes; schedule events on the audio clock. Seed timing per place.

## Traffic
- Passing car: noise BP 600-1200 Hz (tyres), swell 1.5 s up, 2 s down; plus LP motor 60-120 Hz. r 40 m.
- Accelerating from lights: saw 50 -> 140 Hz over 2-3 s, drop at gear change, rise again.
- Idle queue: 25-35 Hz pulse, gain low. Horn: two squares 400 + 500 Hz, 0.15-0.5 s, A 10 ms; rare (1-2 a minute on a
  busy avenue, none in parks).
- Pedestrian signal beep: not confirmed for Almaty; leave out.

## Bus
- V: the city fleet includes gas (CNG) buses, with Yutong models among them, and some battery buses [1][2].
- Gas/diesel: saw + square 35 Hz idle -> 90 Hz, LP 300-700 Hz; air brake = white noise HP 2 kHz, A 5 ms, R 0.5 s.
- Electric: no motor rumble; sine whine 200 -> 900 Hz with speed, gain 0.03, plus tyres.
- Doors: air hiss 0.6 s, soft thump 90 Hz at end. Warning beep before closing: unknown.

## Trolleybus
- V: new battery-capable Yutong ZK6128BEVG trolleybuses were delivered [3]. Which older types still run: not checked.
- Signature: quiet; inverter whine, two detuned oscillators 110 Hz + 46 Hz per m/s (as coded) plus a thin 2nd harmonic.
- Compressor: 1 s-on rattle (20 Hz AM noise, 200-500 Hz) every 30-60 s while standing.
- Overhead: at wire junctions a double clack (two 1.5 kHz noise ticks, 20 ms, 0.25 s apart) and a faint spark crackle;
  more sparks in frost.

## Tram (brought back from before 2015)
- V: service stopped 31 October 2015; the last fleet was mostly second-hand German Tatra KT4D and T4D, on street track
  shared with cars in the middle of the road [4][5].
- Motor: Tatra cars have resistor-type control with a motor-generator, so: steady hum 100-200 Hz while standing;
  accelerating saw rising 60 -> 400 Hz with small stepped clicks (every 0.3 s). E (from the car type).
- Wheels: pair of ticks per rail joint (95 Hz square, 70 ms, 90 ms apart, every 12 m, as coded) plus LP rumble 300 Hz.
- Curves: squeal, sine 2.5-4 kHz with 6 Hz wobble, A 0.3 s, lasts the turn, gain 0.05. Only at speed 1-5 m/s.
- Bell: partials 1480 / 2370 / 3890 Hz (as coded), 2-3 strikes 0.16 s apart. Whether theirs was a gong or a buzzer
  bell is unknown.
- Doors: folding doors, pneumatic sigh and a wooden-metal bang (160 Hz then 90 Hz).

## Metro
- V: line 1 only, trains by Hyundai Rotem [6]. Recorded voice announcements have run for years, and in 2018 the city
  announced audio in Kazakh, Russian and English for buses, citing the metro as already doing it [7].
- V: since 2025 safety messages also play over speakers in cars and stations [8].
- Train arriving: rush of air (LP noise 200 -> 900 Hz over 6 s), rail hum 120 Hz, then inverter tones falling in 3-4
  steps (1000, 700, 450, 250 Hz) to a stop; air release hiss. In a tunnel: LP 250 Hz roar, strong, reverb.
- Station hall: hard stone, reverb 2-3 s, footsteps and murmur; escalator = 3 Hz clatter over 80 Hz hum.
- Doors: two-note chime then slide (0.8 s noise sweep). **Real chime unknown**: use an original one.

## Announcements
No exact Almaty wording or voice was found. Draft lines, **all E**, for the owner to correct:

| When | Kazakh | Russian | English |
|---|---|---|---|
| Leaving a stop | Келесі аялдама ... | Следующая остановка ... | Next stop ... |
| Metro doors | Абайлаңыз, есіктер жабылады. Келесі бекет ... | Осторожно, двери закрываются. Следующая станция ... | Stand clear, the doors are closing. Next station ... |

Order E: Kazakh, Russian, English. Synthesis: a formant "mumble" (saw 190 Hz through 2-3 BP filters, syllables 5/s)
with subtitles; or browser speech if a Kazakh voice exists on the phone (often it does not); or record the owner's friends.
Put a soft two-note chime before. Bus announcements are not reliable in real life; some vehicles play none or music [9].

## River and water
- V (OSM): Esentai (Vesnovka, west) runs (-1384, 3356), (-1822, 2260), (-1926, 1676), (-1889, 1419), (-2164, 416),
  (-2272, -521), (-2595, -1426); Kishi (Malaya) Almatinka (east) runs (1405, 2040), (1379, 1329), (1339, 668),
  (1505, 240), (1746, -351), (1964, -1100). Also Zharbulak (far east) and Kerenkulak (south-west). An earlier "Esentai at
  x about -720" was wrong. Place sound on their real lines, not one x coordinate.
- River: BP noise 1100 Hz Q 0.5 plus a 300 Hz layer, slow random swell 0.2-1 Hz; r 45 m. Mountain water: loudest late
  spring and early summer (melt), thin and quiet in winter.
- Aryk, V: open concrete channels on almost every central street, carrying snowmelt [streetscape.md]. Sound: thin trickle,
  BP 2-3 kHz Q 2, random bubble blips (sine 500-1500 Hz, 30 ms, pitch rising, 5-15 a second), gain 0.04, r 4 m. Gurgle
  louder at culverts. Running April-October, dry in winter: E.
- Fountains: white noise HP 1 kHz, r 30 m. Season: sources conflict. Older: 25 May - 25 October,
  10:00 to 02:00 [10]. Newer city notices: early May to about 1 October, 08:00 or 09:00 to 23:00 [25]. Use the newer, E.

## Birds
V (species): common myna is one of the commonest; collared dove, rock pigeon, magpie, great tit, blackbird live in town;
rooks and hooded crows arrive for winter; swifts and swallows are recorded in April [11][12][13].

| Bird | When | Voice (V where cited) | Synthesis (E) |
|---|---|---|---|
| Myna | all year, loudest at dusk roost | V croaks, squawks, chirps, clicks, whistles; noisy communal roost [14] | phrases 1-2 s of 4-8 mixed chips: FM 1-4 kHz, repeat each twice |
| Collared dove | all year, mornings | V "goo-GOO-goo", middle stressed; harsh 2 s call on landing [15] | sine ~500 Hz, 0.2/0.4/0.2 s, A 50 ms, repeat 3-6 times |
| Laughing dove | if present (not confirmed) | V low rolling "croo-doo-doo-doo-doo", swells and fades [16] | sine 500-650 Hz, 5 notes of 0.1 s |
| Swift | about late April-August, evenings | V loud two-pitch screams, "screaming parties" [17] | 2-6 birds: saw/sine 5-6 kHz falling, 0.4 s, fast 40 Hz AM, doppler sweep overhead |
| Blackbird | spring mostly, from 3-4 a.m. | V powerful, clear, flute-like [18] | slow sine phrases 1.5-3 kHz, 2 s, gaps 2-4 s, vibrato |
| Great tit | late winter, spring | - | two notes 4.5 / 3.5 kHz "tsi-cher", x3-4 |
| Sparrow | all year, bushes | V chirping [11] | 3-5 kHz chips, 50 ms, in clusters |
| Rook, hooded crow | October-March, evening flocks | - | saw 500-700 Hz, BP 1.2 kHz, 0.3 s, rough AM; many overlapping |
| Pigeon | squares | - | low 300 Hz coo with 8 Hz flutter; wing claps (noise bursts 10/s, 1 s) when walked at |

## Park
Bed drops to 0.03. Leaves: HP noise 3 kHz with slow swell; autumn footsteps crunch. Children: short 600-1200 Hz glides.
Benches: murmur. Summer evenings add crickets (4.5 kHz, 3 pulses, 1/s): E. Kok-Tobe gondola: hum 100 Hz, wind, clunk
over each tower.

## Bazaar (Green Bazaar, game about x 953, z -885)
- V: described as noisy, with sellers calling and haggling as the norm; big indoor hall [19].
- Indoor: babble (6-10 formant voices, 150-300 Hz fundamentals, syllables 3-6/s), reverb 1.5-2 s. Events: a rising
  two-syllable seller call every 3-8 s, cleaver chop (thud 120 Hz + click), bag rustle, scales beep, trolley wheels
  rattle. Outside: add traffic and car doors. r 60 m, muffled LP 1 kHz outside the walls.

## Call to prayer
- Places (OSM): Central Mosque x 810, z -1396 (main one); Al-Hamid x 2389, z 3702; Amankul Ata x 2632, z 1036.
- V: official guidance (2018) limits azan to 70 dB by day, 60 dB at night [20]; residents have complained about hearing
  it from a neighbourhood mosque [21]. **Whether the Central Mosque is heard outdoors is unknown**: ask the owner first.
- If added: five times a day by sun time (dawn, after noon, afternoon, sunset, night); 2-4 minutes; one male voice,
  unhurried phrases 4-8 s with 3-5 s pauses, long held notes with ornament; A 0.3 s, R 1 s, long outdoor echo; r 250 m.
- Do not synthesise the words or a mock melody: a fake azan can offend. Use a licensed recording by a muezzin, or nothing.

## Church bells
- Places (OSM): Ascension Cathedral x 814, z -338, bell tower at its west end x 799, z -336 (Panfilov Park);
  St Nicholas x -1221, z 816; Sophia x 1264, z -1542.
- V: St Nicholas and Sophia have bell towers used at the 2019 Easter bell festival; a former ringer still rings
  Ascension's bells at Easter [23]. E: Ascension's bells ring every morning (one travel site only [22]).
- Russian Orthodox style E: the clapper moves, not the bell, so steady rhythms. One big bell strikes slowly (every
  2 s), then small bells join in fast patterns (4-8 a second), ending on a full chord; 1-3 minutes; Sunday about 09:00
  and before evening service. Bell partials f x 0.5, 1, 1.2, 1.5, 2; D 4-6 s big, 1 s small; f 180 Hz big, 600-1400 small.

## Streets of people
Footsteps (noise ticks, 1.8/s), murmur on Panfilov/Arbat; V: street musicians play there, to 23:00 [24]. Any music
must be original.

## Unknown (ask the owner)
1. Metro: door chime, voice, exact phrases, language order, platform signal.
2. Buses and trolleybuses today: announcement wording; do doors beep?
3. Can the azan be heard in the streets of the centre, and near which mosque?
4. Daily bell times at Ascension Cathedral and St Nicholas.
5. Old tram: bell or buzzer, how loud the squeal and where.
6. Aryk water months; whether it runs on the owner's streets all day.
7. Sounds that say "Almaty" to them: street sellers, ice cream carts, night cars, anything missing here.
8. Summer insects, laughing doves, and whether swifts are a real memory.

## Sources
1. https://informburo.kz/novosti/novye-avtoparki-i-gazovye-zapravki-poiaviatsia-v-almaty (search extract)
2. https://fotobus.msk.ru/articles/252?lang=en (search extract)
3. https://kolesa.kz/content/articles/trollejbusy-v-almaty-budut-zhit-dolgozhdannoe-popolnenie-parka/ (search extract)
4. https://en.wikipedia.org/wiki/Trams_in_Almaty
5. https://tengrinews.kz/kazakhstan_news/tramvai-vozvraschayutsya-v-almatyi-gde-oni-budut-hodit-581506/ (search extract)
6. https://www.asiae.co.kr/en/article/2021120109071799110 (search extract)
7. https://vlast.kz/novosti/28991-v-obsestvennom-transporte-almaty-vvedut-golosovye-obavlenia-ostanovok-na-treh-azykah.html
8. https://www.zakon.kz/obshestvo/6494059-metro-almaty-stalo-govoryashchim.html
9. https://factcheck.kz/articles/svoim-peshkom-naskolko-obshhestvennyj-transport-v-almaty-dostupen-dlya-lic-s-invalidnostyu (search extract)
10. https://en.wikipedia.org/wiki/Fountains_of_Almaty (search extract)
11. https://www.iapn.kz/articles/letopis/govoryashchie_mayny_i_pernatyy_fleytist_kakikh_ptits_mozhno_uvidet_v_zimnem_almaty/
12. http://birds.kz/v2blogentry.php?a=20151226000101&l=ru (search extract)
13. https://www.acbk.kz/elfinder/files/library/Remez/Remez_167_April_2026.pdf (only one caption readable)
14. https://en.wikipedia.org/wiki/Common_myna
15. https://en.wikipedia.org/wiki/Eurasian_collared_dove
16. https://en.wikipedia.org/wiki/Laughing_dove
17. https://en.wikipedia.org/wiki/Common_swift (season dates there are for Europe)
18. https://www.zakon.kz/stati/6514643-nochnye-pevtsy-almaty-kakie-ptitsy-budyat-gorozhan.html
19. https://en.wikipedia.org/wiki/Green_Bazar , https://travelbelka.ru/ekskursii/mesta/zelenyy-bazar/ (search extracts)
20. https://informburo.kz/novosti/imamam-mechetey-rekomendovali-ne-prevyshat-ustanovlennuyu-gromkost-azana-.html
21. https://rus.azattyq.org/a/kazakhstan-sound-level-of-muezzin/25112001.html (search extract)
22. tonkosti.ru page on the Ascension Cathedral (travel site, search extract; no second source found)
23. https://www.azattyqasia.org/a/kazakhstan-almaty-who-rings-the-church-bells-in-almaty/29926500.html
24. https://bes.media/news/dosaev-skazal-kak-reshat-vopros-s-shumom-na-arbate-2323/ (search extract)
25. https://todayinfo.kz/en/article/v-almaty-s-nachala-maya-poetapno-startuet-sezon-fontanov , https://www.gov.kz/memleket/entities/almaty-almaly/press/news/details/375282?lang=en (search extracts)
