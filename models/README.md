# Živinice za uvoz u drugu igru

Svaki GLB sadrži geometriju, materijale i sve slike potrebne za taj model. Za uvoz su dovoljni odabrani fajlovi i njihov pripadajući tekst licence. Nisu potrebni naš CDN, Git LFS, originalni projekat ni alat za izvoz.

| Mapa | Sadržaj |
| --- | --- |
| [city/landmarks](city/landmarks/) | 14 cjelina uključujući Islamski centar, crkvu, Omega Home, Konjuh, Gradsku upravu i škole |
| [city/districts](city/districts/) | Ulični blokovi, parkovi, spomenici, čaršija, trgovine i oprema |
| [city/streets](city/streets/), [terrain](city/terrain/), [housing](city/housing/) | Ulice, mostovi, teren, kuće i odvojeni slojevi detalja |
| [city/proxies](city/proxies/) | Zamjenski prikaz na daljinu. Njime zamijeni odgovarajuću detaljnu geometriju da se ne preklapaju |
| [library](library/) | 372 zasebna modela. Među njima je 38 vozila i 88 likova sa skeletom |
| [forest](forest/) | Prostorni raspored 222.159 stabala. Za pojedinačna stabla otvori [library/tree](library/tree/) |

## Three.js

U projektu s instaliranim paketom `three` koristi [load.mjs](load.mjs). Nazivi u [catalog.json](catalog.json) su relativni u odnosu na ovu mapu. Katalog sadrži veličine, SHA-256, potrebne ekstenzije, nazive animacija i brojeve ugrađenih novih grafika. Ako koristiš Vite ili drugi bundler, kopiraj GLB datoteke pod `public/models/` i zadrži putanje.

```js
import { loadModel } from './models/load.mjs'

const base = '/models/'
const hotel = await loadModel('city/landmarks/hotel-konjuh.glb', { base, local: true })
hotel.root.position.set(20, 0, -12)
scene.add(hotel.root)

const actor = await loadModel('library/people/player.glb', { base })
scene.add(actor.root)
actor.mixer.clipAction(actor.animations.find(clip => clip.name === 'Walk')).play()
// U postojećoj petlji za render pozovi actor.mixer.update(deltaSeconds)
```

Koordinatni sistem je Y gore, u metrima. Za sastavljanje grada učitaj slojeve `city` i `forest` bez opcije `local`. Ostavi ih na istoj ishodišnoj tački i izostavi `proxies`. Za samostalan objekat opcija `local: true` postavlja središte donje strane njegovog graničnog okvira na ishodište. Park, ograda ili prilaz mogu biti dio susjednog sloja. Biblioteka sadrži i pojedinačne elemente koji su već postavljeni u gradu.

Koristi učitavač koji podržava `EXT_mesh_gpu_instancing` za ponovljene elemente. Three.js r180 čita i njihove boje iz `_COLOR_0`. Uvozi slojeve po potrebi zbog memorije. Za Blender odaberi File > Import > glTF 2.0.

## Šta je sačuvano

Modeli prenose dnevnu scenu, UV koordinate, boje, teksture i standardne PBR materijale. Specijalizovani shaderi, sjene, simulacija saobraćaja, fizika, promjena godišnjih doba i timelapse pripadaju pokretaču igre. Kod je u [game](../game/) i [playground](../playground/). Igra na webu i dalje koristi vlastitu distribuciju resursa. Ovaj paket modela se može koristiti potpuno odvojeno.

Dio izloga koristi nove ilustracije izrađene uz ImageGen. Za druge natpise ostao je izvorni tekst s dodatom površinom materijala. Crkvene slike su zadržane. Dvije izdvojene fotografije zamijenjene su osnovnim materijalima, a privatno dvorište je izostavljeno. Prikaz je umjetnička rekonstrukcija.

Sačuvaj [izvore i licence za modele](library/CREDITS.md), [Rocketbox licencu](library/people/LICENSE-rocketbox.md), [izvore za grad](../docs/city/CREDITS.md) i atribuciju OpenStreetMap saradnicima (ODbL) i Microsoft Global ML Building Footprints (CDLA Permissive 2.0). Zahtjevi za atribuciju pojedinačnih vozila navedeni su i u GLB metapodacima.

Za lokalnu provjeru nakon `npm ci` pokreni `npm run test:models`. Provjera odbija udaljene slike, provjerava binarne podatke i učitava svaki model kroz GLTFLoader. Zatim testira postavljanje četiri znamenitosti i pokreće animaciju hoda.

## Ponovni izvoz iz autorskog projekta

Za uvoz gotovih GLB datoteka preskoči ovaj korak. Alati očekuju produkcijske ulazne podatke izvan Git repozitorija. Izvorni zapis grada je verzija `a871a0a963ce8615`. Prije rada pripremi module u `.build/game` komandom `npm run build`. U primjeru `../Assets` označava lokalnu mapu s izvornim modelima i materijalima.

```sh
node scripts/glb/library.mjs ../Assets models/library
node scripts/glb/signs.mjs ../Assets/Cooked/raw-10
node scripts/glb/city.mjs ../Assets/Cooked/raw-10 models
node scripts/glb/trees.mjs ../Assets/Cooked/raw-10 models
node scripts/glb/catalog.mjs
npm run test:models
```

Za izmjene natpisa u web igri pripremi BC7 pakete alatom [sign-patches.mjs](../game/engine/cook/sign-patches.mjs). Izvorne grafike su u [game/art/source](../game/art/source/), a gotove mape u [game/art/signs](../game/art/signs/).

`npm run test:release` spaja natpise s izvornim paketima prije objave i provjerava svaki nivo detalja. Prva izgradnja preuzima izvorne pakete i sprema ih u `.build/atlas-cache`. Igra preuzima gotove teksture bez dodatnog sloja natpisa. Nakon objave pokreni `node scripts/verify-paint.mjs --live` za poređenje javnih datoteka s lokalnim izdanjem. Samostalni GLB modeli već sadrže svoje slike.
