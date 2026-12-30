# Južna strana Oslobođenja u browseru

Modeli prate [stambeni niz 238953781](https://www.openstreetmap.org/way/238953781) i [viši blok 238964237](https://www.openstreetmap.org/way/238964237) iz lokalnog OpenStreetMap izvoda. Sloj `south.js` dodaje detalje na 22 odabrana ruba složenog tlocrta i tri pročelja višeg bloka preko puta Islamskog centra. Visinske kote računaju se kao u Blenderovom modelu iz `city.py`. Niz je u projektu visok pet etaža, viši blok sedam. Ni visine ni broj otvora nisu terenski izmjereni.

## Dokazi i procjene

[Fotografija čaršije](https://enovosti.ba/carsija-zivinice/) u lokalnoj arhivi `Reference/Architecture/cen2.jpg` pokazuje razuđenu fasadu, crvenkastu ciglu i svijetli malter, tamnu dograđenu etažu, otvorene i zatvorene balkone, žućkasti viši blok s kosim krovom i dimnjake. [Pogled s ulice](https://zivinice.info/crna-hronika/na-danasnji-dan-zivinicki-borci-33/) u `cen3.jpg` daje dodatni primjer zatvorenih balkona, klima uređaja i žardinjera. Fotografije služe za vizuelnu procjenu. Nijedna nije tekstura u modelu.

Raspored prozora, izlozi, tende, namještaj, roba, roletne i naprave na fasadi su procjene. [Mapirana lokacija bankomata](https://www.openstreetmap.org/node/1602273852) približno određuje smještaj jedinog natpisa ATM. Trenutni operater i zakupci nisu potvrđeni. Broj modeliranih izloga ne označava broj radnji. Prikazana unutrašnjost izloga je plitka scenografija. Poslovni prostori nisu prohodni.

## Izvedba i provjera

Modul koristi jednu proceduralnu teksturu od 1536 × 1536 piksela, reljef površine i odvojeno reflektujuće staklo. Poziv `south({T,scene,D,ground})` vraća funkciju za provjeru udaljenosti `updateSouth(x,z)`. Dvije serije instanci po zgradi daju četiri objekta za osnovno iscrtavanje. Na lokalnim podacima provjereno je 10.570 transformacija, odnosno 126.840 dodatnih trouglova pri punom prikazu. Proračun vrhova geometrije ispod 2,12 m ostavlja oko 1,06 m do ruba mapiranog kolovoza Oslobođenja. Mali detalji koriste postojeći obris zgrade za koliziju, pa treba dodatno provjeriti kretanje uz same izloge.
