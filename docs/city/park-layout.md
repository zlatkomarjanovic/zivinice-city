# Park iza Ljetne scene

Komentari 22, 23 i 42 ukazali su na pogrešan raspored terena i na makadam koji nedostaje. U snimku vlasnika `Reference/Zlatko/Drone.mp4` u 07:08 i 07:11 vidi se staza između niza kuća i ograde terena. U 07:15 i 07:17 kamera se pomjera dovoljno da se iza zgrade vide oba igrališta. Pogled iz pravca pozornice prikazuje široki svijetli ulaz od makadama, tamnozelenu vještačku travu s niskom zelenom ogradom, zatim plavi teniski teren s višom mrežom. Sprave se vide istočno od njih pod krošnjama. Snimak šetnje od 12:39 do 12:58 služi za provjeru karaktera hotela. Taj snimak ne prikazuje granice oba igrališta.

Za približno preslikavanje kadra 07:17 na tlo korišteni su uglovi stambenih zgrada 942777932 i 238952188, kuće uz prilaz, osa ulice i položaj scene. U kadru smanjenom na 1920 × 1080 gol bliži kameri je približno na (886, 516), a udaljeniji je blizu (932, 487). Procjena koristi perspektivni model ravnog tla i dodatno prilagođavanje mreži staza i ulica iz lokalnog OSM izvoza. Najviše nesigurnosti unose zaklonjeni uglovi, različite visine terena i položaj kamere. Odstupanja mogu biti više metara. [Pogled odozgo](https://www.google.com/maps/@44.45355,18.65000,170m/data=!3m1!1e3) razdvaja teniski teren od zasebnog basketa. Nema terenskog mjerenja ni položaja iz GPS telemetrije. [Dron od 07:07](https://www.youtube.com/watch?v=6q61ptRxYKU&t=427s).

| Površina | Centar x, z u metrima | Dimenzije s rubom |
| --- | --- | --- |
| Plastično | -51, -626 | 16,1 × 25,1 m |
| Basket | 19,5, -662,5 | 13,3 × 14,2 m |
| Tenis | -46,65, -592,5 | 19,8 × 30,9 m |
| Sprave | -22.4, -631 | 18,7 × 15,2 m |

Dimenzije, tačne pozicije ulaza, visine mreža, boje, raspored sprava i rubovi staza su procjene. U modelu su sprave oko 55 m od centra ispravljenog gabarita Hotela Konjuh (238952186).

## Parking dvorane

Za komentare 47 i 48 upoređeni su [pogled iz zraka](https://www.google.com/maps/@44.45498,18.64843,195m/data=!3m1!1e3) i [prilaz](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.4551376,18.6484775&heading=185). Dva reda s ukupno 24 mjesta, devet vozila, makadamsko proširenje, ivičnjaci i položaj znaka kod prilaza predstavljaju procjenu rasporeda.

`culture.js` određuje gabarite, nivoe, oznake i sportske sprave. `park-layout.js` dodaje makadam, pješačke veze, ograde i prolaze. Pozvati `preparePark(D)` prije formiranja mreže sudara. U direktoriju Source pokrenuti `node test-culture.mjs` i `node test-park-layout.mjs`. Provjere pokrivaju položaj u odnosu na put i zgrade, prohodnost oba ulaza, visine tla, uklanjanje vegetacije sa staza i isključivanje udaljenih detalja. Tri dodatna poziva iscrtavanja odnose se samo na novu geometriju parka.

## Park i stambeni blokovi uz dvoranu

Na kadrovima a08, a10 i a28 u lokalnoj zbirci Reference/CivicStudy/Survey52 vidi se [prostor oko scene iz drona](https://www.youtube.com/watch?v=6q61ptRxYKU&t=437s). Parkiralište je uz kraću fasadu zgrade 942777932. Na dužoj strani su šetnica, travnjak i mali prilaz na udaljenom kraju. Preko ulice je zgrada 238952188 s četiri niza balkona i lomljenim krilom prema II ulici. Tlocrti ostaju u mreži sudara. Visine etaža, zaklonjene fasade, ispune, oprema krova i širine parkirnih mjesta su procjene. Pješačke površine preko iskopa i uređeni travnjaci prate opis završenih radova koji je dao korisnik.

Slojevi tla u park-layout.js režu se prema kolovozu i višim površinama prije podjele na manje trokute. Provjeriti spojeve pomoću node test-park-lanes.mjs. Poslije izmjena zgrada u civic-flats.js ili culture.js ponoviti izvoz u Blender prema uputama u civic-blender.py pa provjeriti node test-park-terraces.mjs. Izvorni snimci i BKC.blend ostaju lokalno.

## Položaj scene i Gatera, drugi prolaz

Skripta park-survey.py ponavlja procjenu prema snimcima a06, a10, a18 i a28 (Drone, 06:56, 07:00, 07:08 i 07:18). Koordinate su u metrima u odnosu na ishodište BKC-a u culture.js. Procjena kamere koristi pretpostavljene visine, ravno tlo, zajedničku žarišnu dužinu i ručno očitane piksele. Srednja kvadratna greška projekcije iznosi 13 do 28 piksela po kadru rezolucije 1280 x 720. To dopušta odstupanja od nekoliko metara.

Os pozornice je na v = -55,5 između bočnih zidova gledališta. Fiksna dužina modela ne poklapa se potpuno s procjenama udaljenosti od servisnih vrata do krajeva gledališta. Položaj zastora u = 37 predstavlja kompromis tih mjera. Za Gater je upotrijebljeno (39,25, -33,25) uz postojeću orijentaciju postolja. Položaj ograde iza njega procijenjen je prema kućici. Pločnici i mlada stabla uz uređeni park su interpretacija završenog prostora. Vrsta obloge klupa nije pouzdano utvrđena.

Isti koordinatni sistem koriste prijelazi staza, sudari, pozicije kamere i Blender. Za sjene tla civic-export.mjs izvozi nivoe terena. civic-blender.py izračunava vidljivost neba po uzorku za ambijentalno svjetlo. Ne zamjenjuje direktne sjene sunca. Poslije izmjene geometrije ponoviti oba koraka.

## Spoj dvorane, parka i II ulice

Kratka fasada dvorane prati tačke 4 i 5 obrisa 238953628 iz world.json. U koordinatama dvorane linija ide od (32.458, 2.592) do (32.600, 14.536). Na toj liniji je prednja strana stakla. Ishodište za opremu ulaza nalazi se 481 mm iza nje. Udaljenost nadstrešnice, dubina okvira, profili i rasvjeta su procjene. Pomjeranje ulaza zahtijeva novi izvoz u Blender i provjeru kontaktnog sjenčenja.

Kadrovi Survey52 a29 i a30 pokazuju zeleni pojas na krivini prema parkingu. Kadrovi b15, b17 i b18 pokazuju parking prema II ulici, ostrvo, znak ADEN i rasvjetu. Širine, broj parking mjesta, profil ivičnjaka i nove pješačke površine su procijenjeni. Radovi na starijim kadrovima prikazani su u završenom stanju prema opisu korisnika.

culture.js definiše prilaze, a park-layout.js ih spaja s kolovozom i ostatkom terena u browseru. Staze koriste paver_grey na skali snimljene površine od 1,8 m, a asfalt asphalt_worn. Travnate padine su oblikovane unutar granice travnjaka. Provjere položaja ulaza, podloge, parkinga i materijala su u test-park-lanes.mjs i test-park-terraces.mjs.

## Parking, ivičnjaci i zelenilo, decembar 2026.

Kadrovi Drone 414 do 444 s pokazuju i treći red parkinga uz sjevernu stranu zgrade 942777932. U modelu ima 14 mjesta širine 2,46 m, s trakom i zasađenim ostrvom. Izmjerene boje na suncu su sRGB 176 do 188 za stari asfalt, 199 za beton i približno (110, 125, 57) za travnjak. Asfalt i trava su podešeni prema njima.

`district-ground.js` postavlja ivičnjake duž svake vidljive ivice popločanja, spuštene ivičnjake na prelazima, brojeve mjesta, istrošene linije, šahtove, slivnike i mrlje. Vrste drveća su četvrta vrijednost u redovima D.trees. Položaji šest novih lampi očitani su sa snimaka, s greškom do oko jednog metra. Položaji drveća kod jugoistočnog ugla BKC-a su približni.

Podloge su crtane jedna po jedna, pa su između susjednih ostajale pukotine od nekoliko centimetara kroz koje se vidio zeleni teren. `sealSeams()` u `park-layout.js` obilazi rubove i zatvara svaku pukotinu užu od 45 cm. Rubovi pristupnih puteva, koji su oko 6 cm niži od okolne podloge, dobili su kosi asfaltni spoj ili kamenu ivicu. Mapirano igralište (`pitch`) iz vremena prije scene ležalo je 8 cm iznad terena i probijalo travnjak: `retire` u `culture.js` uklanja tih osam trouglova.

Zasađeni pojas između prilaza dvorani i parkinga u snimku na 441,3 s širok je oko 2 m, a u modelu ima 28 cm. Prilaz i prolaz između redova vežu ose ulica 256, 1080 i 1082 iz OSM-a, pa bi širi pojas tražio pomjeranje saobraćaja.
