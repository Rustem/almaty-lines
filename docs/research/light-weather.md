# Light, sky, mountains and weather

Researched 23 December 2026. **V** = verified (source or photo looked at), **E** = estimated (basis given).
Peak data for code: `data/facts/light-weather.json`. Photos and credits: `reference/light-weather/`.

## 1. What makes it recognisable (build in this order)

1. A tall, jagged wall of mountains fills the **south**, from about east-south-east to south-west. It is how people orient ("up" = south). V (photos)
2. In layers: Kok-Tobe (dark, near, south-east) with its TV tower, then dark blue-green front ranges, then the pale rock and snow crest. V (photos)
3. Haze lies at the foot of the mountains, so the crest often "floats" above a pale band. Strongest in winter. V (dostyk photo)
4. Strong sun on 43 N, long dry late summer, grey smoggy winter. V (climate tables)

## 2. Skyline seen from KBTU (813 m)

Bearing clockwise from north; elevation above the true horizontal, computed from coordinates and heights (curvature and refraction included). Whether a nearer ridge hides a peak was **not checked**.

| Peak | Bearing | Elev. | Height | Km | Status |
|---|---|---|---|---|---|
| Talgar (highest of the range) | 115 | 6.5 | 4979 (also 4973, 5017) | 35.7 | V |
| Furmanov | 130 | 6.9 | 3053 | 18.3 | E |
| Kok-Tobe hill | 133 | 4.9 | 1130 (often 1100) | 3.7 | V |
| Kok-Tobe TV tower, top / base | 138 | 9.1 / 3.9 | 371.5 m mast on ground at 1087 m | 4.0 | V height (ru.wikipedia, 371.5 m); base E from our elevation tiles (ru.wikipedia says 1000 m) |
| Almaty Peak (ex Komsomol, ex Nursultan) | 143 | 8.5 | 4376 (Wikidata 4331) | 23.7 | V |
| Manshuk Mametova, Abai, Amangeldy | 145-146 | 7.8-8.1 | 4190, 4010, 3999 | 22-24 | V |
| Kumbel | 155 | 8.3 | 3200-3230 | 16.3 | E |
| Molodaya Gvardiya | 157 | 6.7 | 4402 | 30 | V |
| Sovetov | 164 | 7.4 | 4317 | 26.8 | V |
| Big Almaty Peak (sharp pyramid) | 182 | 7.2 | 3680 | 22.3 | V |

- Elevation changes with where you stand: Big Almaty Peak is 6.8 deg at the north edge of the map, 8.2 at the south edge. Kumbel 7.7 to 9.7.
- Almaty Peak is described as the highest summit visible from anywhere in the city (nur.kz, the mountaineering federation). V as a claim.
- Talgar: a flat-topped massif, three heads. Visible from much of the city but looks smaller than the nearer peaks. V (informburo.kz, ru.wikipedia)
- Big Almaty Peak is often taken by locals for the highest one. V (informburo.kz)
- West of 182 the range continues and gets lower in the view toward the south-west. E (no peaks computed there except Gagarin-group at 4085 m, not included).

**How to build it**
- Place a skyline vertex at distance R from the camera at height `eye + R * tan(elevation)`, direction `x = sin(bearing)`, `z = -cos(bearing)`. At R = 2000 m, 8 deg = 281 m.
- Crest mostly **5-9 deg**, saddles about 4-5 deg (E, from photo proportions). The range is wide and low in angle, not a near cliff.
- `src/game.js` builds a random ridge (430 + up to 900 m high at 1150-4300 m), which can reach far above the real angles. Replace its crest with a bearing/elevation profile: the peaks above as control points, seeded noise between.
- The game's sun/sky `az` has 0 = south, positive = east: `az = 180 deg - compass bearing`.
- A true profile needs a wider elevation download than `data/raw/dem` (about 40 km south and east). This is the single best next step. E

## 3. Sun

Almaty time is **UTC+5** since 1 March 2024 (one zone for all Kazakhstan; the 2024 amendment is V, the exact date is from memory). Computed for KBTU, flat horizon (mountains delay winter sunrise a little: E). Azimuth is compass bearing.

| Date | Sunrise (az) | Sunset (az) | Noon (height) | Dawn / dusk, civil | 09:00 elev/az | 18:00 elev/az |
|---|---|---|---|---|---|---|
| 21 Dec | 07:21 (122) | 16:19 (238) | 11:50 (23) | 06:48 / 16:52 | 13/141 | night |
| 15 Jan | 07:22 (119) | 16:40 (241) | 12:01 (25) | 06:50 / 17:12 | 13/137 | night |
| 21 Mar | 05:57 (90) | 18:04 (271) | 12:00 (47) | 05:28 / 18:33 | 31/125 | 0/270 |
| 15 Apr | 05:12 (76) | 18:33 (284) | 11:53 (56) | 04:43 / 19:03 | 39/119 | 5/278 |
| 21 Jun | 04:12 (56) | 19:35 (304) | 11:54 (70) | 03:36 / 20:11 | 49/105 | 15/289 |
| 15 Aug | 04:56 (69) | 18:57 (291) | 11:57 (61) | 04:25 / 19:28 | 42/113 | 9/281 |
| 23 Sep | 05:39 (89) | 17:50 (271) | 11:44 (47) | 05:10 / 18:18 | 34/128 | night |
| 15 Oct | 06:04 (100) | 17:11 (259) | 11:38 (39) | 05:35 / 17:40 | 27/135 | night |

- Winter noon sun is low and straight over the mountains: walking south you face into it, and north faces of buildings and the whole visible mountain side are in shade (flat, blue). E (geometry)
- Morning and evening light rakes the range from the side and gives it its relief. E

## 4. Air and colour

Colours sampled from the photos (camera-processed, so use as starting points).

| Condition | Zenith | Low sky / haze | Mountains |
|---|---|---|---|
| Early spring, thin high cloud | `#96b5c9` | `#c4d1da` | snow in haze `#96b2c4` |
| Summer, cloudy | `#b9c2cf` | - | dark slate blue `#405f7e` |
| Overcast November | `#cacaca` | `#dddcd8` | grey-blue with white dusting |
| Dusk (2007) | `#7390bf` | pink `#ae897f` over dirty violet `#4a485f` | - |

- PM2.5: summer mean about 11.5, winter about 50 µg/m3; December peaks of 145 in a day. Cleanest May-August, worst November-February. V (news reports of monitoring)
- Winter inversion traps a smog layer in the bowl between the mountains and the inversion lid; it drifts slowly south by day and back north toward evening. Boundary layer about 400 m in winter. V (inform.kz, research papers via search summaries). From high up you look down on a flat-topped layer with clear mountains above. E (title of a Commons photo, not opened)
- Suggested haze presets (E): clear after rain: mountains crisp, haze mix at the range about 0.25. Ordinary summer: 0.45. Winter smog: 0.8 near the ground, fading out above about 1500 m so the crest still shows. Heavy smog or fog: range gone.
- Make haze depend on **height**, not only distance: that gives the floating crest.

## 5. Snow

City (V, pogodaiklimat.ru): snow lies 105 days a year; days with cover Oct 2, Nov 9, Dec 24, Jan 30, Feb 25, Mar 13, Apr 1. Mean depth Dec 8, Jan 15, Feb 14, Mar 5 cm. Stable cover on average from 30 Nov to 15 Mar (ru.wikipedia). Snow as late as 17 June 1987 is recorded.

Mountain snow as drawn from the city. All **E**: from the three daytime photos and the monthly temperatures at about 6 C per km.

| Months | Lower edge of continuous snow | Look |
|---|---|---|
| Dec-Feb | down to the city | everything white, forests dark on the white |
| Mar | about 1500 m | snow to the foothills (dostyk photo) |
| Apr | about 2300 m | green foothills, white above |
| May | about 3000 m | |
| Jun | about 3500 m | patchy |
| Jul-Sep | about 3800 m and higher | rock and glacier patches only on the high crest (esentai photo) |
| Oct | about 3000 m after first falls | sharp fresh white crest |
| Nov | about 1500 m | foothills dusted (low-mountains photo) |

## 6. Weather

Monthly means, V (pogodaiklimat.ru, station 36870):

| | J | F | M | A | M | J | J | A | S | O | N | D |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Temp C (1991-2020, en.wikipedia) | -5 | -2 | 4 | 12 | 17 | 22 | 24 | 23 | 18 | 11 | 3 | -3 |
| Rain days | 4 | 5 | 11 | 14 | 15 | 15 | 15 | 10 | 9 | 10 | 8 | 6 |
| Snow days | 11 | 13 | 8 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 6 | 11 |
| Fog days | 6 | 6 | 5 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 5 | 8 |
| Thunder days | 0 | 0 | 0 | 2 | 6 | 8 | 9 | 5 | 1 | 0 | 0 | 0 |
| Clear days (total cloud) | 4 | 4 | 3 | 4 | 3 | 4 | 5 | 8 | 11 | 8 | 5 | 5 |

- Sunshine hours: 112 in January, 280 in July, 94 in December, 2278 a year. V (en.wikipedia)
- **Wind is very weak**: mean 0.8-1.2 m/s. Trees barely move, smoke hangs. V. About 15 days a year reach 15 m/s. V
- Daily breeze: by day up the slope (from north), at night down from the mountains (from south/south-east), cool. V (ru.wikipedia, research paper)
- Summer storm (E for the look): hot clear morning, cloud builds on the mountains after midday, crest vanishes, short gusty downpour, sometimes hail, then very clear air. Storms and hail May-July are V (Kazhydromet in news). Water then runs in the aryks (E).

## 7. City at night

- Street lamps: old sodium and mercury are being replaced with LED; over 36,000 fittings changed in 2025. So mostly neutral-white, a few orange streets left. V (news) / share of each E
- Kok-Tobe TV tower: the night beacon. 185 floodlights plus LED line media facade on 10 levels, changing colours. Since 20 December 2024 the dynamic show runs 17:00-01:00, then a dim background light 01:00-05:00; before that it was 20:00-02:00. V (inform.kz, via search summary)
- Many buildings and main avenues have contour and facade lighting with changing colours. V (zakon.kz photo report)
- From Kok-Tobe: a flat carpet of small dots to the north, bright lines along big avenues, dark tree-covered private housing in front. V (2007 photo)
- Mountains at night are near-black silhouettes against a slightly lighter sky; no lights on them except sparse foothill houses. E

## 8. Unknown

- The real silhouette between the named peaks, and which peaks nearer ridges hide from a given street.
- What locals see and name (ask the owner: which peak do you look for from your street; is Talgar visible there?).
- Measured mountain snow line by month; sunrise delay behind the mountains.
- How often the mountains are invisible in winter.
- Current look of Hotel Kazakhstan and other landmark lighting; holiday illumination colours; window-light colour mix.
- Kumbel coordinates (one source); summit heights differ between sources by up to 45 m.

## Sources

- Climate: https://pogodaiklimat.ru/climate/36870.htm , https://en.wikipedia.org/wiki/Almaty , https://ru.wikipedia.org/wiki/Климат_Алма-Аты
- Time: https://en.wikipedia.org/wiki/Time_in_Kazakhstan
- Peaks: https://www.wikidata.org (ids in the JSON), https://en.wikipedia.org/wiki/Peaks_of_Trans-Ili_Alatau_in_Almaty_region , https://ru.wikipedia.org/wiki/Талгар_(пик) , https://informburo.kz/stati/talgar-samaya-vysokaya-vershina-vidimaya-iz-almaty.html , https://www.nur.kz/society/2029318-pik-nursultan-bez-oglaski-pereimenovali-v-pik-almatinskiy/ , https://wildticketasia.com/ru/1727-furmanov-peak.html
- Air: https://tengrinews.kz/article/cem-dysit-almaty-realnye-dannye-monitoringa-vozduxa-2901/ , https://www.inform.kz/ru/kak-v-techenie-dnya-menyaetsya-kachestvo-vozduha-v-almati-eed803 , https://link.springer.com/content/pdf/10.5572/ajae.2022.007.pdf
- Night: https://www.inform.kz/ru/osveshenie-telebashni-kok-tobe-rabotaet-po-novomu-grafiku-84ca89 , https://ru.wikipedia.org/wiki/Алматинская_телебашня , https://www.gov.kz/memleket/entities/almaty/press/news/details/847805?lang=ru , https://kapital.kz/gosudarstvo/132070/v-almaty-zamenili-boleye-pyati-tysyach-osvetitel-nykh-priborov.html , https://www.zakon.kz/stati/6516869-almaty-posle-zakata-ot-temnykh-ulits-k-svetovomu-megapolisu--fotoreportazh.html
- Storms: https://www.inform.kz/ru/zhara-do41-gradusa-ilivni-kakoy-budet-pogoda-letom-valmati-bfe1becb
