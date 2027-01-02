# Živinice 3D

## 3D modeli za druge igre

[Biblioteka modela](models/README.md) sadrži 531 GLB datoteku s ugrađenim teksturama, ukupno 3,43 GB. Otvori [znamenitosti](models/city/landmarks/), [vozila](models/library/car/), [likove](models/library/people/) ili [katalog](models/catalog.json). Za uvoz odabranog modela nije potrebno pokrenuti našu igru ni pristupiti njenom CDN-u.

Za posljednju verziju bez historije preuzmi repozitorij ovom komandom.

```sh
git clone --depth 1 https://github.com/zlatkomarjanovic/zivinice-city.git
```

[Istraži grad](https://zivinice-3d.vercel.app/igra) pješice, autom ili u letu. Za vođenu turu otvori [obilazak Živinica](https://zivinice-3d.vercel.app/obilazak.html).

## Lokalno pokretanje cijele igre

Koristi Node.js 22.12 ili noviji. Za instalaciju paketa i preuzimanje resursa s CDN-a potrebna je internetska veza. U korijenu repozitorija pokreni

```sh
npm ci
npm run build
npm start
```

Otvori [igru](http://127.0.0.1:8794/igra) ili [obilazak](http://127.0.0.1:8794/obilazak.html). Server zaustavi kombinacijom `Ctrl+C`. Nakon izmjena izvornog koda ponovo pokreni `npm run build` prije provjere u gradu.

Za rad na kretanju i kameri dovoljno je nakon instalacije pokrenuti `npm run playground`. [Poligon](http://127.0.0.1:8795/contributors/) koristi malu probnu stazu i zajedničke module igre. Pogledaj [komande i primjere provjera](playground/README.md).

## Gdje mijenjati kod

| Putanja | Sadržaj |
| --- | --- |
| [game/modules/runtime](game/modules/runtime/) | Glavna petlja igre, interfejs, zvuk i mrežni klijent |
| [game/modules](game/modules/) | Grad, okolina, likovi i saobraćaj |
| [game/engine](game/engine/) | Prikaz scene, materijali i obrada geometrije |
| [playground/src](playground/src/) | Kretanje igrača i pješaka, let, vozila i kamera |
| [tour](tour/) | Vođeni obilazak, putanja kamere i prikaz terena |

Tokom izgradnje skripta spaja module iz podmapa `game/modules/` i `playground/src/` u `.build/game/`. Datoteke `drone-clearance.js` i `gzip.js` smješta u podmapu `engine/` uz kod iz `game/engine/`. Za nove module odaberi jedinstvena imena datoteka kako se pri spajanju ne bi preklapala.

Skripta priprema `dist/` za objavu koristeći određene verzije resursa s CDN-a. Mijenjaj izvorne datoteke jer se sadržaj mapa `.build/` i `dist/` generiše iznova. Privatni izvorni modeli trećih strana nisu uključeni u repozitorij.

## Provjera izmjena

- Pokreni `npm test` za testove zajedničkih modula.
- Pokreni `npm run test:runtime` za provjeru zvuka motora i timelapsea, pješaka, saobraćaja, vremenskih efekata i učitavanja tekstura. Priprema igre koristi CDN. Za ove testove ne treba ti privatna zbirka modela i snimaka.
- Pokreni `npm run test:release` za provjeru izdanja.
- U opisu pull requesta navedi kako ponoviti problem, šta se promijenilo i koje si provjere izvršio. Za promjene u upravljanju navedi i odabranu kameru i način kretanja.

## Izvori i licence

Podaci o gradu uključuju doprinose [OpenStreetMap zajednice](https://www.openstreetmap.org/copyright) pod licencom ODbL i Microsoft Global ML Building Footprints pod licencom [CDLA Permissive 2.0](game/modules/resources/CDLA-Permissive-2.0.txt). Pogledaj [porijeklo podataka](game/engine/provenance.mjs). Javna dostupnost koda ne prenosi prava na fotografije, zvukove i modele koji se učitavaju s CDN-a.

[Izvori materijala za grad](docs/city/CREDITS.md) navode autore i licence pojedinih resursa. Three.js koristi licencu MIT. Animacije u `forge-clips.js` potpisuje Quaternius ([ActionForge](https://actionforge.app/), CC0 1.0). Za dubinu zamaha noge pri sprintu korišten je snimak `143_01` iz [baze podataka Carnegie Mellon](https://mocap.cs.cmu.edu/), čiju je izradu finansirao NSF kroz projekat EIA-0196217.
