# BKC i Gradska sportska dvorana

Za poređenje otvori [prilaz iz Druge ulice](http://127.0.0.1:8765/?walk=1016&pause=1), [ugao ADEN-a](http://127.0.0.1:8765/?walk=1025&pause=1), [ulaz BKC-a](http://127.0.0.1:8765/?site=bosanski) i [ulaz dvorane](http://127.0.0.1:8765/?site=sportska). Pogled iznad prolaza između zgrada najbolje pokazuje razliku u visini krovova.

## Šta se vidi na snimcima

* U lokalnoj šetnji Merak Video, `Reference/Walk01/walk.webm`, kadrovi 16:49, 16:56, 16:58, 17:01, 17:05 i 17:07 pokazuju zeleno natpisno polje ADEN, tanke nosače nadstrešnice, ilustracije prehrambenih proizvoda, tamnosivi okvir, lomljenu crvenu atiku, usku staklenu traku i blijedi viši dio sa tri antenska sklopa. U 17:12 kamera gleda prema suprotnoj strani ulice. Model koristi zasebnu poslovnicu u zapadnim poljima pročelja. [ADEN u Paše Gogića](aden.md) ostaje na svojoj lokaciji.
* Na [Zlatkovom snimku](https://www.youtube.com/watch?v=6q61ptRxYKU&t=426s) u 07:06 i 07:09 vide se prelaz između niskog i visokog krova, ormarić, antene i raspored zgrada prema pozornici. Kadrovi 07:15 i 07:20,9 pokazuju ružičasti servisni dio s uskim visokim otvorom, male prozore iznad njega, te limeni krov dvorane s tamnom kapom i podignutim rubom. Na strani dvorane uz parking vide se crveni paneli, dvije svijetle trake, zatvoreno krajnje polje, oluci, svjetla i mali donji prozori.
* Fotografije `Reference/District/roof0.jpg` do `roof5.jpg` prikazuju ranije stanje krova i antenskih sklopova. Slike `hall1.jpg` i `hall3.jpg` potvrđuju ritam velikih prozora iznutra. Slike s natpisom AP Arena prikazuju drugi objekat.

## Granice poređenja

Osnovni tlocrti ostaju oni iz [postojeće scene](culture.md). Broj polja, visine, granica trgovine i ulaznog prostora BKC-a, natpisi iznad glavnih vrata, završna obrada i boje su procjene. Krovište, krovna oprema i raspored prozora koriste snimke iz različitih godina. Nema provjerenog frontalnog snimka svih vrata. U igru su dodani geometrija i ručno iscrtane oznake, bez izvornog videa ili fotografija.

U `walk-route.js` dopunjene su pozicije kamere uz Drugu ulicu. U provjeri centra pomoću Three.js zrake su u sekundama 1008, 1016, 1021, 1025 i 1028 dosegle sredinu ADEN oznake bez presijecanja drugih dijelova kompleksa. Ovaj test pokriva geometriju BKC-a i dvorane iz `test-culture.mjs`. On ne mjeri grešku prema stvarnoj lokaciji i ne uključuje prolaznike, vozila ni sva stabla. Testovi iz direktorija Source su `node test-culture.mjs`, `node test-schools.mjs` i `node test-walk.mjs`.

## Nova obrada, decembar 2026.

Fasade i krovovi oba objekta sada su u `civic-bkc.js` i `civic-hall.js`. Prozori su uvučeni, imaju okvire, klupice i sobe iza stakla. Crvena površina dvorane je neprekinuta, sa dvije svijetle trake. Pregled mjera i odluka je u [culture.md](culture.md). Oznaka ADEN i raspored uz II ulicu nisu mijenjani, osnovni oblik je i dalje koncept Parkhaus, a stanje iz 2024. otvara `?aden=2024`.

## Dopuna, 24. decembar 2026.

* Razmak BKC i dvorane u OSM obrisima (198669879 i 238953628) je 15,23 m na najužem mjestu, središta su 50,9 m udaljena, a duže osi su paralelne (razlika 0,001 stepen). Snimak dronom na 419 do 428 s između njih pokazuje servisnu traku s automobilima i travnjak, što odgovara tom razmaku. Zgrade zato nisu pomjerene.
* Dvorana: uz dimnjak je na snimku samo tanka kapa zida (dron 417 i 422 s). Široka smeđa traka od 1,62 m je uklonjena, dimnjak nosi boje zida, zabat prati nagib krova. Kapa na sjeverozapadnom zabatu je procjena.
* Okrugla zakrpa na zadnjem zidu BKC je uklonjena na zahtjev vlasnika, iako se vidi na snimku u 441 s. Uklonjene su i okrugle mrlje maltera na BKC i dvorani.
* `district-lights.js`: reflektori na zabatu dvorane, svjetla u stropu ulaza, na ulazu biblioteke i ispod nadstrešnice trgovine. Reflektor na lijevom uglu je na noćnoj fotografiji, ostala mjesta su procjena.
* Klupe: `stageSeats` u `culture.js` ima osam klupa. Dvije uz scenu su s fotografije iz 2025, ostalih šest (dvije uz stazu, četiri uz Stari gater) imaju procijenjeno mjesto.
* Provjera: `node test-district-fronts.mjs`.
* Tlo (`park-layout.js`, `park-terraces.js`, `district-ground.js`): rupa i polomljeni ivičnjaci na uglu travnjaka kod dvorane su zatvoreni, ivica travnjaka je ispod staze, uglovi staza su zaobljeni, spojevi zakrivljenih staza su puni. Ivičnjak staje na uglu i ne prelazi preko druge staze. Betonske ploče su potamnjene sa 204,187,168 prema 185,182,176 sa filma. Poluprečnici uglova su procjena.
