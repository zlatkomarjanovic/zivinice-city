# Živinice 3D | Poligon

Na maloj stazi možeš provjeriti kako se promjene u fizici i kameri odražavaju na šetnju, let i vožnju. Poligon koristi iste module kretanja kao [igra](../README.md).

## Pokretanje

Koristi Node.js 22.12 ili noviji. Sve naredbe pokreni iz korijena repozitorija.

```sh
npm ci
npm run playground
```

Otvori [lokalni poligon](http://127.0.0.1:8795/contributors/). Nakon izmjene JavaScripta osvježi stranicu. Server zaustavi kombinacijom `Ctrl+C`.

## Komande

| Način | Kretanje | Dodatne komande |
| --- | --- | --- |
| Z za šetnju | WASD, Shift za trčanje | Space za skok |
| J za let | WASD, Shift za ubrzanje | Q za spuštanje, E za podizanje |
| F za vožnju | W za gas, A i D za skretanje, S za kočenje i rikverc | Space za ručnu kočnicu, V za kameru, R za povratak na start |

Tokom šetnje i leta mijenjaj pogled strelicama ili povlačenjem miša.

## Kako provjeriti upravljanje

Ubrzaj do 40 km/h. Kratko pritisni A i prati kako se volan vraća u sredinu. Vrati se na start pa ponovi pri istoj brzini s dužim pritiskom. Za provjeru prelaska u rikverc drži S i nakon što se auto zaustavi.

Za provjeru kretanja pri različitim učestalostima simulacije pogledaj [test šetnje i leta](tests/test-motion-feel.mjs) i [test vožnje](tests/test-drive-feel.mjs). Sve testove pokreće `npm test`. Za uži skup odaberi jednu od naredbi.

```sh
npm --prefix playground run test:movement
npm --prefix playground run test:drive
```

## Moduli

| Putanja | Sadržaj |
| --- | --- |
| [src/player](src/player/) | Hod, sprint, skok i kamera iza lika |
| [src/parkour](src/parkour/) | Kontakt s podlogom i položaj tijela na preprekama |
| [src/people](src/people/) | Pokreti pješaka i animacija govora |
| [src/flight](src/flight/) | Let i provjera prepreka |
| [src/vehicle](src/vehicle/) | Motor, prianjanje, sudari, kamera i instrumenti |
| [src/render](src/render/) | Prikaz i učitavanje modela |
| [contributors](contributors/) | Probna staza, komande i prikaz brzine |

Udaljenosti su u metrima, a vrijeme u sekundama. Osa Y označava visinu. Pri uglu nula igrač gleda prema negativnom Z. Pozitivan ugao okreće ga prema pozitivnom X.
