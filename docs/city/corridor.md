# Magistrala i industrijske zone Živinica

Pokreni `python corridor.py` iz mape Source u projektnom Python okruženju nakon svake izmjene baze. Skripta koristi Shapely 2.1 ili noviji, NumPy, Reference/city.json i datoteke world.json, recipe.json i shops.json iz Assets. Rezultat ide u Assets/Street/corridor.json. Parametar `--check` provjerava obradu bez upisa, a `--stdout` vraća JSON.

## Šta obuhvata ovaj izvoz

Osam OSM dionica magistrale s oznakama `highway=primary` i `ref=M-18` unutar karte ima ukupno 7.299,3 m. Skup `highway` obuhvata svih 359 tlocrta čija je najkraća udaljenost od osi ceste do 35 m. `industrial` sadrži 139 tlocrta koji dodiruju ili presijecaju barem jednu od 16 evidentiranih zona `landuse=industrial`. Presjek skupova ima 13 tlocrta. Ukupno je u tim dvjema grupama 485 različitih objekata. Mapa obuhvata i druge škole, poslovnice i prodavnice.

Popis `inventory` ima 516 zapisa uključujući dodatna pročelja izvan ta dva područja. Svaki zapis ima indeks u world.json, izvor tlocrta, površinu i udaljenost u metrima, ID zona, vrstu prikaza i otvorena pitanja. OSM objekti imaju ID elementa way. Za detekcije Microsoftovog skupa polje osm ostaje prazno. Oznaka ms je lokalni broj u ovom izvodu. Položaj u industrijskoj zoni sam za sebe ne određuje namjenu zgrade.

## Prikaz

Ruta kroz 100 odabranih mjesta dostupna je kroz `major`, s ID-ovima elemenata node ili way. Prednost imaju evidentirane zgrade i imenovani sadržaji, zatim anonimni javni objekti poput škola i igrališta. Brojevi uz ponovljena imena razlikuju zapise na karti. Svako mjesto ima predloženi položaj kamere i smjer s obližnjeg puta. Postoje 26 veza s novom procijenjenom fasadom, 13 s ranijim znamenitostima, šest s pumpama, dvije s Konjuhom i 14 s osnovnim zgradama. Preostalih 39 mjesta mogu se pronaći na karti, a nemaju pojedinačno utvrđen model.

Preglednik dodaje 99 procijenjenih pročelja, od čega 16 uz magistralu, 57 u zonama industrije i ostatak prema poslovnim i javnim sadržajima. Neke zgrade pripadaju objema grupama. Ugrađeno je 49 pretpostavljenih hala, 15 industrijskih objekata, osam komercijalnih, 12 manjih radnji, sedam većih prodajnih objekata, pet servisa i tri škole. Za 23 natpisa korišteni su nazivi sa zgrade ili prodajnog mjesta unutar tlocrta. Font, izgled natpisa, boje, visine, raspored otvora, istovarne rampe i krovni opšavi su ilustrativni. Članstvo građevine u skupu ne potvrđuje trenutnu djelatnost ili zakupca.

Poligoni platoa prate odabranu stranu tlocrta i završavaju do 17 m od pročelja ili do 34 m za industrijske hale unutar zone. Od površina se oduzimaju drugi objekti, putevi, pruge, vodene površine, parkovi, igrališta i ranije dodani platoi. Uklanja se 21 generisanih stabala uz novonastale površine. Prostorni indeks služi i za izostavljanje trave. Poređenje s geodetskim mjerenjima, stvarnim granicama parcela i novim fotografijama ostaje otvoreno.

## Provjere

Prije proširenja platoa i dodavanja lampi iznad vrata, lokalni test s bibliotekom Three.js u Nodeu i simuliranim Canvas kontekstom koristio je stvarne podatke igre. Provjereni su centri svih trokuta platoa, smjerovi normala, konačne koordinate i svih 32.235 transformacija geometrije. Na 99 položaja uz pročelja prebrojano je najviše 5.765 uključenih instanci prije provjere vidnog polja. Test ne mjeri broj sličica u sekundi niti čitljivost natpisa.

Podaci karte pripadaju autorima OpenStreetMapa pod licencom ODbL i skupu Microsoft Global ML Building Footprints prema napomenama projekta.

## Izbor fizičkih objekata

Nakon corridor.py pokreni industrial.py pa inventory.py. U kartici Top 100 nalazi se 10 zasebnih objekata iz ranijih modela i 90 od 99 novih procijenjenih pročelja. Kartica 100 sites sadrži odvojeni popis usluga i mjesta. Glavni izbor se ne popunjava samostalnim oznakama. Ista zgrada se može pojaviti u više kartica. Datoteka Deliverables/Zivinice-objekti.csv povezuje sva 526 zapisa s igrom. Za svaki pristupni položaj provjeren je slobodan prostor u odnosu na izvorne tlocrte. To ne garantuje da je stvarni pristup dopušten ili da nema prepreka na terenu.

## Trgovine uz M-18 i hale, 23. decembra 2026.

- `m18-strip.js`: potez od autobuske stanice do Zeke (Veren stan, BM centar, Mega, KAVGIĆ, Konzum i Zeka) prema dronu 7:27 do 8:26, sa asfaltom, parking mjestima, zelenim pojasom i tablama. Zamjenjuje obrise iz `REPLACED`.
- `halls.js`: 69 hala u četiri vrste (sendvič panel, lim, betonska konstrukcija, zidana), izabrane prema površini, širini, upotrebi i zoni. Vrata stoje samo tamo gdje je ispred asfalt. Pilana iza Bingo Petrola i dvije hale kod stanice su prema snimku drona, ostale visine i boje su procjena.
- Raspored trupaca na pilani dobijen je iz trinaest uglova krovova sa kadra 0:28, uz odstupanje do 3 m.
- `clearRoadside` uklanja prilaze i vrata povučenih kuća, izdignute trotoare i usjeve sa tih površina.
- Uspon od 7 cm na kraju tabele u `highway.js` (7.120 m) je uklonjen.
