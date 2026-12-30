# Benzinske pumpe u Živinicama

Lokalni izrez [OpenStreetMapa](https://www.openstreetmap.org/copyright) od 16. 12. 2026. ima sedam tačaka amenity=fuel unutar 8 × 6 km. Polo (385114249) i INA (396904972) su izvan granica igre. Ovaj skup ne obuhvata nužno sve aktivne firme iz [federalnog registra od 9. 6. 2026.](https://fmt.gov.ba/dokumenti/zapis/popis-benzinskih-crpnih-stanica-na-dan-09-06-2026-godine/datoteka).

| Lokacija | Izvor tlocrta i provjera identiteta |
| --- | --- |
| [IN VIVO, centar](https://www.openstreetmap.org/node/8230214371) | Objekat 885024105. Federalni registar navodi Željezničku 4. |
| [IN VIVO na sjeverozapadu](https://www.openstreetmap.org/node/842390977) | Objekat 123452436 sa zadnjim krilom. Za boje oba objekta služi [primjer iz Ljepunica](https://faktor.ba/nije-odabrano/nije-odabrano/razbojnik-pobjegao-opljackana-benzinska-pumpa-u-tuzlanskom-naselju-ljepunice/148830). |
| [HIFA Petrol](https://www.openstreetmap.org/node/3718769978) | Objekat 885025216 i [I ulica 224](https://www.mylpg.eu/stations/bosnia-and-herzegovina/station/Hifa-Petrol-bp-Zivinice-93AAAAE8-6497-3E77-B746-91D5444F9C51). Crveno-bijela nadstrešnica i HP SHOP se oslanjaju na [drugu poslovnicu u Živinicama](https://www.klix.ba/biznis/otvorena-43-benzinska-pumpa-kompanije-hifa-petrol-u-zivinicama/200903082). |
| [Bingo Petrol, M-18](https://www.openstreetmap.org/node/4786179738) | Tlocrt 966830326. [Stari naziv Šabanović](https://ba.near-place.com/sabanovic-m18-bb-zivinice-grad) povezuje isti broj telefona sa [HIFA-OIL](https://isomax.ba/zivinice/). [Službeni list](https://sllist.ba/page/akt/L5agztz5k76kjn45hzUgztz5k76kjn45hV5Ic%3D) i [Bingo Petrol br. 14](https://www.bingotuzla.ba/bingopetrol_radnovrijeme/) potvrđuju adresu Magistralni put do broja 189. Zeleno-bijele boje su prema [primjeru iz Bihaća](https://dijasporainfo.net/2024/05/03/bingo-otvorio-benzinsku-pumpu-u-bihacu-foto/). Datum izmjene natpisa na objektu nije potvrđen. |
| [Energopetrol, Kovači](https://www.openstreetmap.org/node/842390972) | Položaj prema pristupnom putu 1232132332. [Operater](https://ina.ba/posveceni-sigurnosti-holdina-i-energopetrol-obiljezili-mjesec-zastite-od-pozara/) spominje Fresh Corner u Živinicama. |
| [Raskrsnica M-18 i M-17.1](https://www.openstreetmap.org/node/4755125572) | Samo tačka. Bez naziva i bez zasebne prodavnice. |
| [Istočni prilaz](https://www.openstreetmap.org/node/2317021142) | Objekat 222765620 bez potvrđenog naziva. |
| [Hifa Oslobođenja](https://hifa.ba/benzinska-pumpa-zivinice-grad/) | Gabarit 238964241, [dron u 08:18](https://www.youtube.com/watch?v=6q61ptRxYKU&t=498s) i [ulični pogled](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.4507525,18.6544227&heading=322). Žuta nadstrešnica i prodavnica imaju odvojene zone sudara. |

## Granice modela

Položaji dolaze iz OSM-a. Na šest lokacija obris zgrade usmjerava podjelu na zatvoreni objekat i otvorenu nadstrešnicu. Preostale dvije lokacije imaju procijenjene dimenzije. IN VIVO u Željezničkoj, HIFA Petrol i HIFA OptiMax vide se na snimcima vlasnika i na snimku drona, pa se njihovi krovovi, boje, ostrva i zidovi oslanjaju na te kadrove. Broj i položaj točionika, popločanje, detalji stakala, visina i oblik natpisa su interpretacije. Nedostaju potvrđene frontalne fotografije svih osam konkretnih lokacija. Igra ne prikazuje cijene goriva.

Modul fuel.js čuva izvorni redoslijed sedam lokacija, dodaje osmu na kraju i uvodi kolizije oko objekata, ostrva i reklamnih stubova. Sadrži svoja odredišta, masku asfaltiranih površina i dvije razine prikaza.

## Izmjene od 23. decembra 2026.

- `pink-station.js`: IN VIVO u Željezničkoj prema šetnji 36:36 do 37:14. Prodavnica ispunjava ucrtani obris, nadstrešnica ide skoro do trotoara, plato je jedna asfaltna površina.
- `station-yards.js`: ostrva, ulazi sa puta i dvorišta. HIFA Petrol je od 24. decembra poseban modul. OptiMax (dron 8:10 do 8:26) ima tri žuta stuba, reklamni toranj na ostrvu i travnjak s kamenjem. Ulazi ostalih pumpi su mjera iz prakse, 7 do 8 m, bez snimka.
- Obris 238964241 (OptiMax) je sada povučen kao i ostali, jer se na njemu crtala kuća.
- Pumpe uz M-18 dobijaju ravan plato kroz `D.benches`, koji čita `bridges.js`. Bez te izmjene plato prati kosinu nasipa.
- Natpisi koji se na snimku ne čitaju ostavljeni su prazni ili neutralni.

## HIFA Petrol, I ulica, 24. decembra 2026.

- `bingo-hifa.js` u koordinatama tržnog centra, položaj samo u `bingo-levels.js` (`HIFA`). Izvor: Drone.mp4, maj 2026, kadrovi 374 do 397.
- Izmjereno (0,3 do 0,5 m): uglovi obje nadstrešnice, visine krova, oba zida, obris servisa i praonice, dva stuba kod točionika, ostrvo, rešetkasti stub, žuti kavez. Stanica je ranije stajala 6 do 10 m predaleko prema sjeveru, a nadstrešnica je bila preširoka.
- Oslonci za položaj: isti uglovi krova iz više položaja kamere, mjereni prema prednjem zidu tržnog centra. Drugi oslonac, obris 885025216 sa karte (u -47 do -10,5, v 24,5 do 47), slaže se po dubini do 1,5 m, a po dužini leži 4 do 8 m sjevernije. Snimak ima prednost.
- Procijenjeno: točionici, prodavnica pod manjom nadstrešnicom, dubina boksova, tabla servisa, tekst na totemu. Cijene se ne prikazuju.

Provjera: `node test-roadside.mjs`, `node test-bingo.mjs`.

## Prodavnice u koje se ulazi, 25. decembra 2026.

- `room-sites.js` (mjesta i vrata), `room-enter.js` (raspored, namještaj, gdje se može hodati), `room-live.js` (gradnja u malim koracima, vrata, radnik, kupovina, točenje, pljačka, radno vrijeme). Sve izmišljeno: unutrašnjost nijedne pumpe nije snimljena.
- Svih osam pumpi ima prodavnicu. Na raskrsnici M-18 i M-17.1 prodavnica iza nadstrešnice je izmišljena, na karti i snimcima je nema. Mala je (8,4 x 6 m) i na njoj piše samo PRODAVNICA.
- Točenje: autom uz pumpu, stati, tipka E, ponovo E prekida. Cijena 2,60 KM po litru je igračka cijena. Gorivo postoji samo jednom, u `city.fuel` ({litres,capacity,empty,share,set,add,use,burn}); rezervoar od 55 l i potrošnja su u `hud-tank.js`, prikaz u vožnji čita `share`. Prazan rezervoar gasi motor.
- Kasa: E kupuje, R pljačka. Pljačka daje 90 do 260 KM, uključi alarm i policiju, kasa je zatim prazna 20 minuta.
- Događaj `station` iz `world-events.js` zatvara prodavnicu, `station-over` je ponovo otvara.

Provjera: `node test-room-enter.mjs`, `node test-rooms-kinds.mjs`, `node test-room-kinds.mjs`.
