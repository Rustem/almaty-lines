# Almaty Metro Line 1 as a system

Researched 23 December 2026. **V** = verified (source or photo), **E** = estimated (reason given), **?** = unknown.
Numbers per station: `data/facts/metro-line.json`. Single stations: `docs/research/metro-<station>.md`.
Photos: `reference/metro-line/` (credits there). Numbers in [ ] are sources at the end.

## 1. The line
- V One line, 12 stations, 15.4 km, all underground; Qalqaman opened 1 December 2026 [2][6].
- V Route from north-east to south-west: under the Panfilov / Nazarbayev corridor to Abay, then west along Abay Avenue.
  Abay station sits on the bend, platform axis about 45 degrees (OSM).
- V In the game's map box: Raiymbek batyr, Zhibek Zholy, Almaly, Abay, Baikonur, Auezov Theatre. Alatau is just west of it.
- V Gauge 1520 mm, third rail (750 V [4] or 825 V [2]). Rail has a **yellow cover** (photo train-at-alatau).
- V First-section tunnels are round, 5.1 m diameter [2].

## 2. Stations
| Station | Type | Platform, m | Depth, m | Escalators (rise / length) |
|---|---|---|---|---|
| Raiymbek batyr | shallow single vault, island | 104 x 10 | 9 | fixed stair at one end (photo); the operator says 2 escalators from the ticket hall to the platform at the other vestibule [1]. Which end: ? |
| Zhibek Zholy | deep pylon, 3 halls, island | 104 x 19.8 | 30 | 4 lanes, 28.5 / 57 |
| Almaly | deep pylon, island | 104 x 19.8 | 30 | 4 lanes, 29 / 58 |
| Abay | deep column, island | 104 x 15.2 | 78 (doubtful) | 4 lanes, 46 / 92 |
| Baikonur | deep column, island | 104 x 15.2 | 20 | 4 lanes, 20 / 40; one entrance also 2 lanes, 6 / 12 |
| Auezov Theatre | deep column, island | 104 x 15.2 | 30 | 4 lanes, 27 / 54 |
| Alatau | shallow single vault, **two side** | 104 x 5.4 each, 17.7 overall | 5 [4] | ? |
| Sayran | shallow, columns, island | 110.3 x 15.2 | 16 or 11 | 4 m stair to vestibule; street pavilions with 2 escalators + stair, 6.8-8.3 |
| Moskva | shallow, columns, island | 110.3 x 15.2 | 20 or 11 | as Sayran |
| Saryarka | deep pylon, island, one vestibule | 110 x 19.8 [15] | 33 | 4 lanes, rise 27 [15] |
| B. Momyshuly | shallow, 3 spans (7.5 / 5.7 / 7.5, 5.6 high) | 108 x 15.2 [15] | 16.2 [4] | escalators and lifts, size ? |
| Qalqaman | shallow, columns, 3 spans, island | 93 x 15.2 [15] | 18 [1][4] | 6 escalators, 4 lifts, 3 entrances [6] |

V unless marked: official station texts [1]; Raiymbek platform from [3].
- V Track centres: 25 m at Zhibek Zholy and Almaly, 18.1 m at Abay, Baikonur, Auezov Theatre [1]. Alatau hall is 11.6 m high above the platform [1].
- Conflict: ru.wikipedia gives 104 m platforms (and 15 m width at Sayran, Moskva) for Sayran to Momyshuly; the operator's 108-110 m is used here.
- E Escalators are at 30 degrees (rise is exactly half the length everywhere).
- V (OSM) Entrances: use the OSM node ids in the JSON. Abay's are 190-250 m east of the platform centre. Baikonur's are 120-180 m
  south and 65-130 m west of it. Auezov Theatre's are 110-195 m east of the platform centre.
- V (OSM) The station points for Auezov Theatre and Raiymbek batyr are not at the platform. The JSON now holds platform centres.

## 3. Train
V Hyundai Rotem, **4 cars**, open gangways right through [2][4][5].
- V Set 77.8 m; cab car 18.9 m, middle car 18.4 m; width 2.675 m; height 3.67 m [4][5].
- V **4 double sliding doors per side per car**, opening 1.3 m [5]. Seats 40 (cab car), 44 (middle); about 940 per train [4][5].
- V Fleet 15 trains; 2 more due in service February 2027 [7]. Designed for 80 km/h, runs at up to 60 [2]. A driver sits in the cab (V, photo train-at-alatau); "fully automatic" is E.
- E Door centres about 4.8 m apart, end doors about 2 m from the car ends (4 even bays on 18.4 m).
- E 104 m platform, 77.8 m train: it stops centred, about 13 m bare at each end.

### Outside (photos train-coaches, train-at-alatau)
- V Ribbed bare **silver** body, rounded silver cab. Nose: large **blue** curved band holding two round lamps each side;
  black windscreen mask above it running to the roof; orange LED destination over the glass (language not readable in the photo: E Kazakh); red lamps top corners.
- V Side: **blue stripe** just below the windows. On the door leaves the stripe is **yellow** at the same height and the
  leaf below is blue. Each leaf has one tall rounded window. Side windows are wide with rounded corners.
- V Coupler and dark equipment under the nose; mirror/camera pod beside the cab; driver's side window.

### Inside (photo metro-007, early years)
- V White walls and window surrounds, grey floor, light grey ceiling, two continuous light strips.
- V **Lengthwise benches** of 6 moulded seats: white shell with **blue** pads. None face forward.
- V Blue-tinted glass screens with a curved stainless rail at each side of every doorway.
- V Two rows of **blue triangular hanging straps** on overhead steel rails; stainless poles from seat ends to ceiling.
- V Orange LED signs: over the gangways and high on the side walls, showing the station name in Kazakh.
- ? Current adverts, route maps, wheelchair bay position, cab interior.

## 4. Platform look and safety kit
- V Polished grey granite floor, **yellow tactile strip** set back from the edge, white line at the edge (photos).
- V Since 2025 there are **temporary barriers** on the platform edge opposite the gaps between cars: first metal fences,
  then frames like advertising banners [8]. The older photos do not show them. Put them in, with blank or invented art.
- V Full platform screen doors are not installed; planned by end 2027, Abay, Raiymbek, Baikonur, Momyshuly first [8].
- V Alatau: two tracks in the middle, side platforms, trains keep to the **right** (photo). E the whole line does.
- So (E) doors open on the train's **left** at island stations and on the **right** at Alatau.

## 5. Track plan
- V Double track throughout (OSM).
- V Behind Raiymbek batyr: turnback sidings, continuing as a branch to the only depot, to the north [3].
- V A turnback crossover was built beyond Alatau towards Sayran; present use ? [9].
- V OSM has two crossing tracks (a scissors) just west of Momyshuly; some morning trains turn back there [10].
- V OSM shows a short tail beyond Qalqaman. A 3-station western extension is being built [6].

## 6. Speed and timetable
Derived from the official timetable [1], arrival to arrival, dwell included, identical both ways (checked for the weekday tables;
Momyshuly - Qalqaman can be checked in one direction only). `track m` runs between OSM stop points; the Auezov Theatre point is about
136 m east of its platform, so the real runs are about 1100 m from Baikonur and 1460 m to Alatau (E).

| Section | seconds | track m |
|---|---|---|
| Raiymbek batyr - Zhibek Zholy | 140 | 1204 |
| Zhibek Zholy - Almaly | 130 | 943 |
| Almaly - Abay | 150 | 1176 |
| Abay - Baikonur | 190 | 1650 |
| Baikonur - Auezov Theatre | 140 | 964 |
| Auezov Theatre - Alatau | 170 | 1596 |
| Alatau - Sayran | 160 | 1707 |
| Sayran - Moskva | 160 | 1044 |
| Moskva - Saryarka | 150 | 1054 |
| Saryarka - Momyshuly | 200 | 1862 |
| Momyshuly - Qalqaman | 240 | 2345 |

- V End to end 1830 s (30.5 min). Raiymbek to Abay is 7 min.
- E Dwell about 30 s; cruise 50-60 km/h; accelerate and brake at about 1 m/s2.
- V Hours 06:20-00:00 daily [1]. First trains leave from several stations at about 06:10-06:35.

### Headways (official timetable at Almaly [1])
| When | Gap |
|---|---|
| Weekday 06-09 and 16-19 | 3:24 to 6:48 mixed; hourly average about 5:06 to 6:25 |
| Weekday 19 to about 20:30 | 6:48 |
| Weekday 09-16 and from about 20:30 | 9:43 |
| Weekend, about 10:00-20:00 | 11:20 |
| Weekend early and late | 13:36 |

Qalqaman gets every other train in the morning peak (6:48) [10]. Riders report full cars [7].

## 7. Fare, gates, hours
- V Ride 120 tenge; children 7-15, pupils, students, pensioners 60 [2][11].
- V Paid by Onay card, bank card or phone, metro smart card (180 tenge [11]) or round "smart token" valid that day.
- V New universal turnstiles went in during 2026, adding paper QR tickets; tokens are being phased out [12].
- V Station entry has a **metal detector frame and bag X-ray** with staff and police [13].
- ? Turnstile shape, colour and count; ticket office look.

## 8. Announcements
V Recorded voice, three languages: Kazakh, Russian, English [14]. LED signs show the station in step.
**? No exact wording, chime or voice was found. The lines below are E placeholders, not quotations.**
| Moment | Kazakh | Russian | English |
|---|---|---|---|
| Before leaving | Абайлаңыз, есіктер жабылады. Келесі бекет — Абай. | Осторожно, двери закрываются. Следующая станция — Абая. | Stand clear, the doors are closing. The next station is Abay. |
| Arriving | Абай бекеті. | Станция Абая. | Abay station. |

E Order Kazakh, Russian, English; two-note chime first (make an original one). Terminus adds "please leave the train" (E).

## Names
Kazakh and Russian spellings are in the JSON. The metro's own Russian site writes "Байконыр"; OSM writes "Байконур".

## Unknown
Exact announcement texts and chime; turnstiles and vestibules; platform depth at Abay (78 m official, but a 46 m escalator
suggests about 50); Sayran and Moskva depth; which end of Raiymbek batyr has the escalators;
dwell time and speed profile; current car interior; exact form and position of the edge barriers; destination sign colour
on newer trains.

## Sources
1. https://metroalmaty.kz/ru/poor-vision/schedule/ALM (and /RMBK /ZZ /ABA /BKNR /TEATR /ALA /SRN /MSK /SA /BM /KLM); timetables only. Station texts: https://metroalmaty.kz/ru/stations/ABA (same codes). Hours: https://metroalmaty.kz/ru/operating-mode
2. https://ru.wikipedia.org/wiki/Алматинский_метрополитен
3. https://ru.wikipedia.org/wiki/Райымбек_батыра_(станция_метро)
4. https://news.metro.ru/yg060526.html
5. https://wiki.nashtransport.ru/wiki/Вагоны_метрополитена_Hyundai_Rotem
6. https://www.time.kz/articles/reporter/2026/12/01/metro-poshlo-na-zapad
7. https://kz.kursiv.media/2026-12-02/chnv-kogda-zapustyat-novye-poezda-v-almatinskom-metro/
8. https://tengrinews.kz/kazakhstan_news/metro-almatyi-tragedii-2024-goda-ustanovyat-platformennyie-597839/
9. https://ru.wikipedia.org/wiki/Алатау_(станция_метро)
10. https://airpress.kz/social/metro-almaty-poezda-ne-doezzhayut-kalkaman/
11. https://metroalmaty.kz/ru/payment
12. https://www.zakon.kz/sobytiia/6512360-novye-turnikety-zamedlili-metro-almaty.html
13. https://www.zakon.kz/sobytiia/6537497-opasnaya-nakhodka-v-karmane-podrostok-privlek-vnimanie-politsii-v-metro-almaty.html
14. https://welcome.kz/ru/info-cities/almaty/metro-almaty
15. ru.wikipedia station pages: Сарыарка, Бауыржан Момышулы, Калкаман (станция метро)
