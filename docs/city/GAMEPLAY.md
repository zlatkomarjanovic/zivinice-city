# Živinice 3D | Kretanje i vožnja

## Brza provjera

Igra je na https://zivinice-3d.vercel.app/igra. Za lokalni pregled koristi Node.js 22.12 ili noviji i Python 3. Iz korijena projekta pokreni ove komande.

```sh
npm ci
node test-motion.mjs
node test-motion-feel.mjs
node test-drive-feel.mjs
node test-hud-touch.mjs
node production.cjs
python -m http.server 8782 --bind 127.0.0.1 --directory web-tour/public
```

Otvori http://127.0.0.1:8782/world.html. Na Windowsu možeš koristiti `py -3`, a na macOS-u `python3`. Izgradnja ponovo stvara direktorij `web-tour/public`. Za izgradnju i igru potrebna je internet veza. Preglednik preuzima modele i teksture sa servera igre. Ako promijeniš kod, ponovo pokreni `node production.cjs` i osvježi stranicu.

## Gdje početi čitati

- `app.js` povezuje tastaturu i dodir s kretanjem, kolizijama i kamerom. Potraži `move(dt)`, `drive(dt)`, `motor(value)` i `steerView(dt)`.
- `motion.mjs` obrađuje zalet, oštre promjene pravca, usporavanje, nagib, skok i doskok. Igra koristi jedan skok po odrazu. Kratak pritisak daje niži skok.
- `gait.js` povezuje dužinu koraka s pređenim putem i drži stopalo na tlu tokom oslonca. `player.js` upravlja kamerom iza igrača. Testovi animacije sa stvarnim modelom dodatno traže lokalni `../Assets/Street/player.glb`.
- `car-physics.js`, `car-specs.js` i `car-camera.js` pokrivaju gume, upravljanje, prijenos, asistencije i kameru. `fpv.mjs` je kontroler leta.
- `engine/tile-worker.js` i `public-world.json` su polazišta za učitavanje grada. U repozitoriju nema kompletne biblioteke izvornih modela.

## Probna ruta

1. Pritisni Z. Kreni sa W, dodaj Shift, skreni pod pravim uglom, pa se okreni nazad. Probaj brzi i duži pritisak na Space. Zatim pritisni V i ponovi iz prvog lica.
2. Pritisni J za let, koristi Q i E za visinu. Pritisni F za vožnju. Provjeri kratke korekcije volana i puni zaokret pri parkiranju.
3. Koči sa S. Pusti tipku kad auto stane ili je zadrži za rikverc. Space aktivira ručnu kočnicu. Q mijenja nivo pomoći u vožnji, a V pogled iz kabine.
4. Izađi iz auta pomoću F. Provjeri da se ručna kočnica ne prenese u skok pri izlasku i da kamera ne trza kad prođeš uz zid.
