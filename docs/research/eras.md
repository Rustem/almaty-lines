# The city in 1990-95 and in 2000

What was different inside the map, for the periods the game offers: Now, 2000 and 1990-95 (shown as 1992).
The data the game uses is `data/facts/eras.json`; `tools/osm/eras.py` turns it into `public/data/eras.json`.
This page explains it. **V** = verified in the named source. **E** = estimated by us. Wikipedia means the Russian edition
unless another is named; several other sources could only be read as search extracts, and the facts file says so.

## The three periods in one line each

- **1990-95:** few cars and little petrol, Soviet street names changing one after another, Lenin on the old square until
  1997, metal kiosks from about 1992, power cuts and dark streets.
- **2000:** the old names are nearly all gone (Furmanov Street stays until 2017), half the cars are used foreign ones,
  the first modern mall is a year old, almost none of today's glass towers stand.
- **Now:** the map as it is.

## Buildings and monuments

OpenStreetMap has a building date after 1990 for only a handful of footprints here, so most of the skyline rests on a
rule, not on facts. Rules, in order:

- First: a dated fact in this file. Second: start_date in OpenStreetMap. Third, for buildings with neither (all estimated):
- 13 floors or more: built after 2000. The Soviet city built up to 12 in the earthquake zone, apart from the towers listed above.
- Mostly glass walls (building:material=glass): after 2000.
- Offices, shops and hotels of 5 floors or more: after 2000 only if named as a business centre, business park, plaza, tower or mall. Without such a name they stay, because Soviet institutes, ministries and hotels had 5 to 12 floors too.
- Flats of 5 floors or more inside a named housing estate (a "ZhK" area), or numbered as a block of one: after 2000.
- Filling stations and car washes of up to 4 floors, fast-food pavilions of one floor: after 2000. A shop or cafe in a bigger building says nothing about its age, so shop=mall alone removes nothing.
- Everything else is taken to have stood since before 1990. Plots left empty get a few trees (estimated).

The file leaves out 679 of 14,368 footprints in 1990-95, half of them blocks of 13 floors or more. It will be wrong for
single buildings: Soviet towers we do not know of disappear, and some newer offices stay. Where a date is missing in the
old centre the building stays, because a hole there harms recognition more than a newer block. Corrections go into the
facts file.

Undated offices that stay for this reason (E, no date found): the oil and gas institute at Baitursynov 132b,
Kazybek Bi 54 and 65, Nazarbayev 48a, 50, 103 and 107, Panfilov 84/54 and 98, Gogol 111, Kunaev 41 and 66, Tulebaev 55,
Seifullin 521. Not every one of them was looked up.

| What | Stands from | Was there before | Status | Source |
|---|---|---|---|---|
| Hotel Kazakhstan | 1977 |  | V | https://ru.wikipedia.org/wiki/Проспект_Достык_(Алма-Ата) |
| Television tower on Kok-Tobe | 1983 |  | E | Completed in the early 1980s; exact year not checked. Listed so that the floor rule does not remove it. |
| Old television mast west of Republic Square | 1970 |  | E | Believed Soviet; listed so that the floor rule does not remove it. Ask the owner. |
| Two towers and bent blocks north of Republic Square | 1980 |  | V | https://ru.wikipedia.org/wiki/Площадь_Республики_(Алма-Ата) (square and its ensemble, State Prize 1982) |
| Central Mosque (today's building) | 1999 |  | V | https://ru.wikipedia.org/wiki/Центральная_мечеть_(Алма-Ата): foundation 1993, finished 1999, on the site of the old mosque |
| Independence Monument | 1996 |  | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты; docs/sights/republic-square.md (16 December 1996) |
| Rahat Palace hotel | 1995 |  | V | https://www.businesstraveller.com/business-travel/2018/06/25/hyatt-hotels-to-reopen-hyatt-regency-almaty-rahat-palace/ |
| Almaty Towers | 2008 |  | V | https://ru.wikipedia.org/wiki/Список_самых_высоких_зданий_Алма-Аты (100 m, 25 floors, 2008) |
| InterContinental hotel (opened under another name) | 1996 |  | V | https://www.breakingtravelnews.com/focus/article/intercontinental-almaty-kazakhstan-has-it-all (opened December 1996, from a search extract); that w42648513 is this building is estimated from the hotel node 36 m away |
| Shopping mall in Samal-2 (first modern mall, 1999) | 1999 |  | E | Opened 14 May 1999: https://informburo.kz/special/v-ramstore-all-in-raspolozhitsya-golovnoy-ofis-alfa-bank-kazahstan.html (search extract). That today's Samal Mall is the same place is our reading of the address; its look was changed 2016-2018. |
| Nurly Tau business centre | 2008 |  | V | https://ru.wikipedia.org/wiki/Список_самых_высоких_зданий_Алма-Аты gives 2010, OSM w141608484 also 2010; parts opened from about 2008 (estimated) |
| Park View tower | 2009 |  | V | https://ru.wikipedia.org/wiki/Улица_Кунаева_(Алма-Ата) |
| Stolichny Tsentr flats | 2004 | The youth theatre stood here (a cinema from 1936, theatre from 1944) and burned down in the 1990s. Height and colour estimated. | V | https://ru.wikipedia.org/wiki/Улица_Кабанбай_батыра_(Алма-Ата) |
| Hotel on the site of the Pioneers' Palace | 2007 | Pioneers' Palace; look and height estimated | E | Palace demolished 2006: https://ru.wikipedia.org/wiki/Улица_Кабанбай_батыра_(Алма-Ата). Which footprint is the hotel is estimated. |
| Dostyk Plaza | 2014 | An almost finished sports and concert complex stood frozen here in the 1990s and was demolished in the 2000s (verified). Bare concrete on today's footprint, height and year of demolition estimated. | E | Opening year from memory. Before it: https://tengrinews.kz/article/oschuschenie-chego-to-ne-hvataet-almatyi-kotoryiy-nevozmojno-1894/ |
| Novotel | 2017 |  | E | Not there in the photo of the lower station being built (2015); year estimated |
| New Kok-Tobe lower station | 2016 |  | V | https://ru.wikipedia.org/wiki/Канатная_дорога_на_Кок-Тобе |
| New Kok-Tobe upper station | 2016 |  | V | https://ru.wikipedia.org/wiki/Канатная_дорога_на_Кок-Тобе |
| Glass fountain dome and mall entrances on Republic Square | 2012 |  | V | https://ru.wikipedia.org/wiki/Площадь_Республики_(Алма-Ата): mall built 2007-2012 |
| President's Residence | 1995 | The unfinished Lenin museum. Verified that a 90 % finished building stood here; its look is estimated. | V | https://ru.wikipedia.org/wiki/Проспект_Назарбаева_(Алма-Ата): begun as a Lenin museum, stopped at 90 % in 1986, finished 1995; the 1995 building is gone since 2022, today's shape is a rebuild |
| White Tower, Forum and other malls | 2019 |  | E | Newer than 2000 by common knowledge; exact years not checked |
| Afghan war memorial | 2003 |  | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты (15 February 2003) |
| TsUM, the central department store | 1961 |  | V | https://en.wikipedia.org/wiki/TsUM_(Almaty) and https://forbes.kz/articles/prospekt-zhibek-zholy-kak-menyalas-znamenitaya-ulitsa-almaty-d5c9d8: first building 1961, second 1969. The cinema in the courtyard and the panels over the glass front are of 2013-2014, so today's 6 floors on the whole footprint are too high for earlier years (4 floors then). |
| Universam No. 100 | 1979 |  | V | https://forbes.kz/articles/prospekt-zhibek-zholy-kak-menyalas-znamenitaya-ulitsa-almaty-d5c9d8: opened 1979 at Gorky and Furmanov streets |
| GUM on Kunaev Street | 1978 |  | E | https://krisha.kz/a/show/1013408735 (year given in letting adverts, read as a search extract) |
| Passage shopping arcade | 2002 |  | V | https://informburo.kz/stati/durno-posazhennyy-passazh-oblicovan-alyukobondom-10222.html: built within months and opened in 2002 as Silk Way, in the middle of the avenue |
| Symbat fashion house | 1980 |  | E | https://forbes.kz/articles/modnyiy_biznes_akademii_modyi_syimbat_70_let: a Soviet institution, the republic's fashion house of 1947, named Symbat in 1987. The year of the building is not known; that it is Soviet is estimated. |
| Business centre at Kunaev 38 | 1980 |  | E | No date found. A broad, plain five-floor block, now let as offices; kept because a missing block harms more than a newer one left standing. Ask the owner. |
| Business centre Saryarka, Seifullin 531 | 1980 |  | E | No date found. A plain eight-floor block with a flat roof, now let as offices; kept for the same reason as Kunaev 38. Ask the owner. |
| Offices at Zhibek Zholy 64 | 1994 |  | E | https://krisha.kz/a/show/1013956691 (year given in letting adverts, read as a search extract) |
| Business centre at Dostyk 43 | 1996 |  | E | https://krisha.kz/a/show/1005139242 (year given in letting adverts, read as a search extract) |
| Offices at Tole Bi 101 | 2008 |  | E | https://krisha.kz/a/show/1012161061 (year given in letting adverts, read as a search extract); another advert says 2012 |
| Business centre Karatal, Shevchenko 90 | 2010 |  | E | https://krisha.kz/a/show/1000969292 (year given in letting adverts, read as a search extract) |
| Offices at Abylai Khan 122a | 2014 |  | E | https://krisha.kz/a/show/1012986411 (year given in letting adverts, read as a search extract) |
| Abylai Khan Plaza | 2018 |  | V | https://www.renco.it/projects/abylai-khan-plaza-multifunctional-building |
| Mega Park mall | 2014 |  | V | https://www.nur.kz/society/2195517-10-let-mega-park-kak-torgovyy-centr-izmenil-zhizn-celogo-rayona/: opened 2014 on the site of the closed Kirov plant |
| Trading centres and market pavilions, looked at one by one | 2003 |  | E | Silk Way City, Zhibek Zholy, Colibri, Globus, Asia, Alma, Na Zelenom and the Merey pavilions: no dates found. Taken as new for their modern names and pavilion form. |
| Small hotel and office block with modern names | 2003 |  | E | Baitursynov 54 and Zhambyl 106: no dates found, taken as new for their names (Golden Palace, Zhambyl park office). |

Other changes, known but not all built in the game:

| What | Years | Status | Source |
|---|---|---|---|
| Lenin monument on the old square | until 1997 | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты (12 m, bronze on red granite, opened 7 November 1957, moved 1997) |
| Monument to Manshuk Mametova and Aliya Moldagulova | from 1997 | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты (25 October 1997) |
| New monument to Zhambyl on Dostyk | from 1996 | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты |
| Satpaev monument | from 1999 | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты |
| Shevchenko monument | from 2000 | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты |
| Abylai Khan monument at Almaty-2 station; Kalinin stood there until about 2000 | from 2000 | V | https://ru.wikipedia.org/wiki/Памятники_Алма-Аты |
| Cinema Oktyabr on Furmanov at Mametova | until 2012 | V | https://ru.wikipedia.org/wiki/Проспект_Назарбаева_(Алма-Ата) |
| Cinema Alatau on Tole Bi | until 2015 | V | https://www.caravan.kz/news/kinoteatr-alatau-snesli-v-almaty-355935/ (Wikipedia says 2016) |
| Interchange at Furmanov and Al-Farabi | from 2007 | V | https://ru.wikipedia.org/wiki/Проспект_Назарбаева_(Алма-Ата) |
| Tole Bi east of Kairbekov to the bypass | from 2016 | V | https://ru.wikipedia.org/wiki/Улица_Толе_би_(Алма-Ата) |
| Kok-Tobe hilltop park; the hill was closed after 2004 | from 2006 | V | docs/sights/koktobe.md |

Sources disagree about Lenin on the old square: the list of monuments says he was moved in 1997, a note in
`docs/sights/kbtu.md` says 1991. The game uses 1997. It also assumes he stood where the monument to Manshuk Mametova and
Aliya Moldagulova has stood since October 1997 (E).

## Street names

`until` is the year of the change: the old name shows in earlier years. For 1990-95 the game uses 1992, so streets renamed
in 1991 and 1992 (Kirov, Kalinin, Gorky, Sovetskaya) already have today's names, although people went on using the old ones.

| Today | Before | Changed | Status |
|---|---|---|---|
| улица Толе би | улица Комсомольская | 1993 | E |
| проспект Абылай Хана | проспект Коммунистический | 1993 | E |
| улица Желтоксан | улица Мира | 1993 | E |
| улица Наурызбай Батыра | улица Дзержинского | 1993 | E |
| улица Карасай Батыра | улица Виноградова | 1993 | E |
| улица Айтеке Би | улица Октябрьская | 1993 | E |
| улица Богенбай Батыра | улица Кирова | 1991 | V |
| улица Кабанбай Батыра | улица Калинина | 1991 | V |
| проспект Жибек Жолы | улица Горького | 1991 | V |
| улица Казыбек Би | улица Советская | 1992 | V |
| улица Байтурсынова | улица Космонавтов | 1993 | V |
| улица Кунаева | улица Карла Маркса | 1994 | V |
| проспект Достык | проспект Ленина | 1995 | V |
| проспект Назарбаева | улица Фурманова | 2017 | V |
| проспект Райымбека | проспект 50 лет Октября | 1993 | E |
| улица Манаса | улица Чапаева | 1995 | V |
| улица Калдаякова | улица 8 Марта | 1997 | V |
| улица Каирбекова | улица Талгарская | 1997 | V |
| улица Торекулова | улица Седова | 1997 | V |
| улица Есенова | улица Ильича | 1996 | V |
| улица Мауленова | улица Интернациональная | 1994 | V |
| улица Каратаева Мухамеджана | 4-я Кирпичнозаводская улица | 1997 | V |
| улица Зеина Шашкина | улица Университетская | 1997 | V |
| улица Бокейхана | улица Аэродромная | 1997 | V |
| улица Максима Зверева | улица Грушовая | 1997 | V |
| улица Ашимбаева | улица Кавалерийская | 1997 | V |
| улица Абдуллиных | улица Емелева | 1998 | V |
| улица Шокана Валиханова | улица Красина | 1993 | E |
| улица Досмухамедова | улица Мичурина | 1993 | E |
| улица Ади Шарипова | улица Мечникова | 1993 | E |
| улица Алимжанова | улица Юных Коммунаров | 1995 | E |
| улица Базарбаева | улица Гражданская | 1997 | E |
| улица Елебекова | улица Заводская | 1997 | E |
| Молдагуловой улица | улица Слободская | 1995 | E |
| бульвар Бухар Жырау | Ботанический бульвар | 1995 | E |
| улица Курмангалиева | улица Мельничная | 1997 | E |

Already renamed before 1990, so left alone: Suyunbai (1987), Zenkov (1981), Zhumaliev (1978), Esenberlin (1984), Musrepov
(1986), Begalin (1983), Kasteev (1975), Al-Farabi (1975). Stops named after a street follow its name.

## How it looked

- **Kiosks, 1992-1996** (V): Hundreds of alike metal kiosks and thousands of street sellers filled the city; around 1990-91 there were none yet. Source: https://informburo.kz/stati/optovka-baraholka-v-almaty-v-seredine-90-h.html
- **Kiosks, form, 1992-2000** (E): Box about 2.6 x 2.1 x 2.4 m, sheet metal, one barred window with goods, small canopy. Brown sheet-metal kiosks and pale corrugated sheds stand by the bazaar in 1995. Source: https://commons.wikimedia.org/wiki/File:Market_parking_lot_01_(Almaty,_1995).jpg
- **Cars, 1990-1995** (V): Few cars in the street, petrol was short. By 1995 mostly boxy saloons and estates, a few rounder foreign cars. Source: https://informburo.kz/stati/vremya-kogda-alma-ata-vyglyadela-pritihshey-priunyvshey-i-obrechyonnoy.html; https://commons.wikimedia.org/wiki/File:Market_parking_lot_02_(Almaty,_1995).jpg
- **Cars, 1998-2001** (V): Boxy saloons and used foreign cars about half and half; white, grey, dark blue, brown, some red. Yellow small buses. Source: https://commons.wikimedia.org/wiki/File:Tole_Bi_Street_(Almaty,_1998).jpg; https://commons.wikimedia.org/wiki/File:Astana_Square_(Almaty,_1999).jpg
- **Street light, 1992-1996** (V): Rolling power cuts left whole blocks dark; streets empty after ten in the evening. Source: https://informburo.kz/stati/chem-zhili-i-o-chyom-mechtali-kazahstancy-v-lihie-devyanostye.html
- **Street light, 2001-2001** (V): Strong yellow-orange lamps on arms, trees on both sides, banners hung across the street. Source: https://commons.wikimedia.org/wiki/File:Street_at_night_(Almaty,_2001).jpg
- **Flag, 1992** (V): The sky-blue flag of Kazakhstan was adopted on 4 June 1992; the red-and-blue Soviet flag before. Source: Law of 4 June 1992 (general knowledge, not looked up)
- **Billboards, 1998-1999** (V): A large painted patriotic billboard stood beside the old Government House. Source: https://commons.wikimedia.org/wiki/File:Astana_Square_(Almaty,_1999).jpg
- **Clothes, 1990-1995** (V): Plain Soviet clothes being worn out, checked shirts, dark jackets; plastic carrier bags as a fashion item. Source: https://informburo.kz/stati/vremya-kogda-alma-ata-vyglyadela-pritihshey-priunyvshey-i-obrechyonnoy.html; https://commons.wikimedia.org/wiki/File:Market_parking_lot_01_(Almaty,_1995).jpg
- **Firs on Furmanov Street, 2010-2011** (V): Many broadleaved trees were cut and firs planted instead. Source: https://ru.wikipedia.org/wiki/Проспект_Назарбаева_(Алма-Ата)

From these the game takes (all E, in `THEN` of `src/era.js`): a third of today's cars in 1990-95 and two thirds in 2000,
fewer parked ones, a quarter fewer lamp posts of which six in ten burn, weaker window light, kiosks at some corners.
Name plates at corners are white on blue: their colour then is not known to us.

## The first Kok-Tobe cable car, 1967 to 2014

1727 m, 2 cabins of 25 people that swap ends, 3 towers, longest span almost 1000 m, about
6.2 m/s, 6 minutes, 250 m up (V). Other sources give 1620 and 1672 m; the game uses the mapped line. Places and heights of the towers, cabin sizes and the colours in the 1990s are estimated from photos of 2007-2012: https://commons.wikimedia.org/wiki/File:Канатная_дорога_на_Кок-Тобе_2007_1.jpg
The hilltop of the time is only a plain lookout in the game: we found no plan or photo of it before 2006 (E).

## Not known, or not done

- Roads are today's. The eastern bypass and the end of Tole Bi beyond Kairbekov (2016) and the interchanges of 2007 are
  still there in earlier years.
- What stood on most of the plots that are now empty. A few trees stand there instead.
- The old mosque on the site of today's one: no picture found, so the plot is left empty.
- Republic Square's older layout, the colour of name plates and lamps, real kiosk positions, banners and flags.
- Trams, trolleybuses, metro and people of the time belong to their own builders, who read `YEAR` from `src/era.js`.
