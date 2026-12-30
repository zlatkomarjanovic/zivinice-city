// The permanent people of the town: who they are, where they live, what they do at
// which hour and what they talk about. All of them are invented. The first names are
// common ones in Bosnia, no line says anything about a real person or a real firm.
//
// x east, z south in metres, as everywhere. Every place is snapped to the nearest
// footpath when the game starts, so a few metres more or less do not matter.
export const PLACES={
 bulevar:{at:[62,-215],in:'na Bulevaru',to:'na Bulevar'},
 avenija:{at:[30,-268],in:'u Aveniji',to:'u Aveniju',cafe:true},
 merak:{at:[148,-380],in:'u Meraku na Trgu',to:'u Merak',cafe:true},
 trg:{at:[132,-368],in:'na Trgu',to:'na Trg'},
 fontana:{at:[118,-352],in:'kod fontane',to:'do fontane'},
 seta:{at:[100,-430],in:'na šetalištu',to:'na šetalište'},
 park:{at:[49,-301],in:'u parku',to:'u park'},
 pijaca:{at:[117,90],in:'na pijaci',to:'na pijacu'},
 stanica:{at:[-54,178],in:'na stanici',to:'na stanicu'},
 dzamija:{at:[146,-290],in:'kod džamije',to:'u džamiju'},
 skola:{at:[200,-55],in:'u školi',to:'u školu'},
 srednja:{at:[-430,-742],in:'u srednjoj',to:'u srednju'},
 dvorana:{at:[-128,-708],in:'kod dvorane',to:'do dvorane'},
 bingo:{at:[-560,-905],in:'kod Binga',to:'do Binga'},
 opcina:{at:[-18,-327],in:'u općini',to:'u općinu'},
 prodavnica:{at:[47,-262],in:'u prodavnici',to:'u prodavnicu'},
 bezistan:{at:[99,-108],in:'kod Bezistana',to:'do Bezistana'},
 prolaz:{at:[72,-250],in:'iza zgrada',to:'tu iza zgrada'}
}
// The day by kind of work: [hour, what, place]. work, home, cafe, spot, walk, bench.
const DAY={
 smjena:[[0,'home'],[5.6,'spot','stanica'],[6.3,'work'],[14.6,'cafe'],[16,'home'],[18.4,'walk','seta'],[20,'cafe'],[21.8,'home']],
 ured:[[0,'home'],[7.4,'cafe'],[8,'work'],[12,'cafe'],[12.6,'work'],[16,'spot','prodavnica'],[16.6,'home'],[18.6,'walk','bulevar'],[20.4,'home']],
 radnja:[[0,'home'],[7.6,'work'],[11.2,'spot','bulevar'],[11.6,'work'],[15.2,'cafe'],[16.4,'spot','trg'],[17.4,'home'],[19.4,'walk','seta'],[21,'home']],
 djak:[[0,'home'],[7.5,'work'],[13.2,'spot','fontana'],[14.4,'home'],[15.4,'spot','park'],[17,'spot','dvorana'],[18.6,'walk','bulevar'],[20.6,'home']],
 dijete:[[0,'home'],[7.6,'work'],[12.6,'home'],[14.6,'spot','park'],[16.8,'spot','fontana'],[19,'home']],
 student:[[0,'home'],[7.2,'spot','stanica'],[8,'work'],[14.4,'cafe'],[16.4,'spot','trg'],[18,'walk','seta'],[20,'cafe'],[23,'home']],
 penzija:[[0,'home'],[7.4,'spot','pijaca'],[9.4,'cafe'],[11.4,'home'],[14.8,'spot','park'],[16.6,'cafe'],[18.4,'spot','trg'],[20,'home']],
 nana:[[0,'home'],[8,'spot','pijaca'],[10,'home'],[14.8,'spot','fontana'],[16.4,'spot','bulevar'],[17.8,'home']],
 dzemat:[[0,'home'],[7.8,'cafe'],[9.4,'home'],[11.6,'spot','dzamija'],[13,'home'],[14.6,'spot','trg'],[16.4,'spot','dzamija'],[17.6,'cafe'],[19.4,'home']],
 noc:[[0,'spot','prolaz'],[2,'home'],[13.5,'spot','stanica'],[15.4,'spot','bezistan'],[17.4,'spot','prolaz'],[20,'walk','bulevar'],[22,'spot','prolaz']],
 luta:[[0,'spot','stanica'],[1.5,'home'],[9.6,'spot','stanica'],[11.8,'spot','pijaca'],[14,'spot','bezistan'],[16,'spot','bulevar'],[18.5,'spot','prolaz'],[21,'walk','bulevar']],
 prati:[[0,'home'],[12.5,'spot','bulevar'],[14.2,'walk','bulevar'],[16.5,'spot','trg'],[18,'walk','seta'],[20.5,'spot','prolaz'],[23,'home']],
 taksi:[[0,'home'],[5.4,'spot','stanica'],[9.6,'cafe'],[10.4,'spot','stanica'],[14.8,'home'],[17,'spot','bulevar'],[20,'cafe'],[21.4,'home']]
}
// cafe: the terrace of this person. q: [what the person says, [your answer, reply, next answers]...]
const P=(key,name,sex,age,body,voice,job,day,home,work,cafe,mood,q,more={})=>({key,name,sex,age,body,voice:voice.slice(0,3),take:voice[3]==='b'?1:0,job,day:DAY[day],kind:day,home,work,cafe,mood,q,...more})
export const RESIDENTS=[
 P('bakir','Bakir','m',24,'haris','s10','auto-limar','radnja',[20,-190],[-40,-120],'avenija','Dobro, brate, samo me leđa rasturaju od haube one.',[
  ['Ej, jesi li ti bio sinoć u Aveniji? Prevrnuh cijelu tacnu, svi se okrenuli.',['Bio sam, vidio sam sve.','Uh. Nemoj reći Lejli, molim te. Rekao sam joj da je konobar bio kriv.',[['Lejla već zna.','Ma ko joj kaza? Zlatko, sigurno Zlatko. Ubit ću ga na mjestu, u šali.'],['Tvoja tajna je sigurna.','E, legendo. Kafa kod mene, piši na račun.']]],['Nisam, šta je bilo?','Mahao rukama, pričao o golu, i ode sve: tri kafe i limunada. Jedna završi Adnanu u krilu.',[['Je li ljut Adnan?','Adnan? Kaže da su mu te hlače ionako bile stare. A bile su nove.'],['Pa jesi platio?','Platio, i još ostavio bakšiš. Sramota košta.']]]],
  ['Kupio sam felge. Stari ne zna koliko sam dao, pa ako te pita, bile su na akciji.',['Koliko si dao?','Eh. Recimo da ove zime ne idem na skijanje. Ni iduće.'],['Neću da lažem tvog starog.','Pošten si, šteta. Onda ga samo izbjegavaj do proljeća.']]],{sis:'lejla'}),
 P('zlatko','Zlatko','m',29,'mirza','s08','programer','ured',[80,-180],[60,-262],'avenija','Dobro sam, samo previše ekrana, a premalo sunca.',[
  ['Pravim cijele Živinice na računaru, svaku zgradu. Hodam gradom i brojim prozore, ljudi me čudno gledaju.',['Zašto brojiš prozore?','Jer će neko sigurno doći i reći: fali jedan na trećem spratu. I bit će u pravu.',[['I fali li?','Fali. Na Omegi. Popravljam večeras.'],['Imaš strpljenja.','Nemam, imam samo kafu. Isto radi.']]],['Jesam li i ja u tome?','Vidjet ćemo. Budi dobar pa ću ti nacrtati ljepšu jaknu.']],
  ['Bakir misli da sam ja rekao Lejli za tacnu. Nisam, života mi.',['A ko je?','Konobar Haris. On sve čuje, a ništa ne prešuti.'],['Vjerujem ti.','Fala. Reci to i njemu kad ga vidiš, mene ne sluša.']]]),
 P('lejla','Lejla','f',22,'lejla','s12','frizerka','radnja',[20,-190],[72,-236],'avenija','Super sam, danas me niko nije pitao za šiške. Zasad.',[
  ['Je li ti brat pričao o onoj tacni? Kaže da je konobar kriv.',['Rekao je istinu.','Lažeš jednako loše kao on. Slatko, ali loše.'],['Kriv je on, sto posto.','Znala sam! Mahao je kao da navodi avion.',[['Nemoj mu reći da znam.','Neću. Čuvam to za kad mi zatreba prevoz do Tuzle.'],['Šta ćeš mu uraditi?','Ništa. Samo ću ga svaki put pitati hoće li tacnu.']]]],
  ['Trebaš mi za mišljenje: da otvorim svoj salon ili da ostanem gdje jesam?',['Otvori svoj.','I ja tako mislim, samo mi stomak drugačije misli. Kad otvorim, prvo šišanje ti je gratis.'],['Ostani, sigurnije je.','To isto kaže mama. Sigurno je, ali se ujutro ne raduješ.',[['Onda ipak otvori.','Eto vidiš, sam si se predomislio. Možda to i jest odgovor.']]]]]),
 P('adnan','Adnan','m',27,'adnan','s08b','vozač dostave','radnja',[60,-480],[-60,-300],'avenija','Dobro, evo jurim. Tri paketa i jedan pas koji me mrzi.',[
  ['Vidiš ovu fleku? Limunada. Bakirova. Nove hlače.',['Ne vidi se ništa.','Vidi se kad sunce udari. Al fala ti na laži.'],['Neka ti kupi nove.','Obećao. Obećao je i da će mi vratiti bušilicu, prije dvije godine.']],
  ['Ima jedna ulica gdje niko nema broj na kući. Nosim paket i pitam: je li ovo kod Mirsada? Svi kažu jeste, svi su Mirsadi.',['I kome si dao paket?','Onom Mirsadu što je najbrže rekao hvala.'],['Trebaju table s brojevima.','Trebaju. Reci to Seniji u općini, ona skuplja prijedloge.']]]),
 P('haris','Haris','m',28,'konobar','s01','konobar','radnja',[0,-230],[32,-270],'merak','Na nogama od sedam, ali društvo drži.',[
  ['Pitaj me šta ko pije, sve znam napamet. Ime zaboravim, kafu nikad.',['Šta pije Bakir?','Produženu s dva šećera. I limunadu koju nikad ne popije, nego prospe.'],['Šta bih ja pio?','Ti si mi za bosansku. Sjedneš, gledaš, ne žuriš. Pogodio?',[['Pogodio.','Kažem ti. Dvanaest godina s tacnom, to ti je fakultet.'],['Ne, ja sam za čaj.','Čaj? E to nisam očekivao. Bilježim.']]]],
  ['Sinoć nam svirali harmoniku do ponoći. Ismet pjevao, ni struje mu nije trebalo.',['Je li dobro pjevao?','Glasno. Dobro je bilo dok nije počeo treću strofu, nju je izmislio.'],['Zovi me idući put.','Petak. Dođi ranije, poslije osam nema stolice.']]],{part:'waiter'}),
 P('ismet','Ismet','m',64,'ismet','s02','rudar u penziji','penzija',[-60,-240],null,'merak','Dobro, sinko, dok me noge drže i dok ima kafe.',[
  ['Znaš li ti da je pod nama rudnik hranio pola grada? Trideset godina sam silazio dolje.',['Kako je bilo dolje?','Mračno i toplo, a društvo najbolje na svijetu. Tamo se ne pita ko si, nego hoćeš li pružiti ruku.',[['Fali li ti?','Rudnik ne. Ljudi da. Zato idem na kafu, tamo smo opet smjena.'],['Hvala ti na tome.','Nemoj meni, reci onima što i danas silaze.']]],['Je li te bilo strah?','Svaki dan po malo. Koga nije strah, s tim nemoj u jamu.']],
  ['Kažu da sam sinoć pjevao treću strofu pogrešno. Nije pogrešno, to je starija verzija.',['Čuo sam da si je izmislio.','Haris ti to rekao? Eto mu bakšiša danas, dvadeset feninga.'],['Zapjevaj sad.','Ne može bez harmonike, a ni bez publike. Dođi u petak.']]]),
 P('mujo','Mujo','m',68,'mujo','s03','penzioner','penzija',[160,-420],null,'merak','Eto me, malo po malo. Bitno je da se ustane.',[
  ['Ja i Ismet igramo šah od osamdeset i treće. On kaže da vodi. Ne vodi.',['Koliko je zapravo?','Zapisano je u bilježnici, a bilježnica je kod njega. Pa ti sad vidi.'],['Hoćeš li sa mnom partiju?','Hoću, ali da znaš, pričam dok ti razmišljaš. To mi je najbolji potez.']],
  ['Vidiš ovu klupu? Tu sam upoznao rahmetli ženu. Nije bilo ove fontane, bila je samo klupa.',['Lijepa uspomena.','Lijepa. Zato ja ne sjedim na drugoj, pa makar ova bila mokra.'],['Kako si joj prišao?','Pitao sam je koliko je sati. A imao sam sat na ruci.',[['Je li primijetila?','Odmah. Rekla je: na tvom piše pola šest. I eto, četrdeset godina.']]]]]),
 P('amra','Amra','f',31,'azra','s09','medicinska sestra','smjena',[170,-150],[210,-150],'merak','Umorna, ali dobro. Noćna je bila mirna, hvala Bogu.',[
  ['Jesi li ti ikad mjerio pritisak? Nemoj mi reći poslije tridesete, svi to kažu.',['Nisam nikad.','Eto. Dođi do ambulante, pet minuta, i ne grize.'],['Jesam, dobar je.','Bravo. Još kad bi to Mujo naučio, on misli da se pritisak liječi kafom.']],
  ['Mali mi, Amar, danas ima priredbu. Glumi drvo. Tri sedmice vježba da stoji mirno.',['I ide li mu?','Najbolje drvo u gradu. Samo mahne kad vidi nanu.'],['Kakva je to uloga, drvo?','Najvažnija. Bez drveta nema šume, tako je rekla nastavnica Senija. Ja sam plakala na probi.']]],{kid:'amar'}),
 P('amar','Amar','m',9,'amar','s13','drugi razred','dijete',[170,-150],[200,-55],'merak','Super! Danas nismo imali zadaću!',[
  ['Znaš šta sam ja? Drvo! U priredbi! Ne smijem se pomjeriti ni kad me svrbi nos.',['Pokaži mi.','Evo! ... Jesi vidio? Nisam ni trepnuo!',[['Najbolje drvo ikad.','Znam! Hasna je oblak, ali ona se stalno smije.']]],['A šta ako kihneš?','Onda je to vjetar! Nastavnica rekla da može.']],
  ['Hoćeš na gol? Fali nam jedan, a Hasna neće da brani.',['Hoću, ali kratko.','Jeeej! Ali ne smiješ jako, ti si velik.'],['Ne mogu sad.','Svi veliki kažu ne mogu sad. Kad će biti moći?']]],{part:'child'}),
 P('hasna','Hasna','f',9,'sara','s14','drugi razred','dijete',[210,-110],[200,-55],'merak','Dobro sam! Ispao mi zub i dobila sam dvije marke!',[
  ['Moja mačka Mrvica se popela na drvo i neće dolje. Tata kaže sići će kad ogladni.',['Je li gladna?','Nije! Komšinica Fata joj baca salamu kroz prozor!',[['Pa reci Fati da ne baca.','Rekla sam, a ona meni dala kolač. Pa sam zaboravila.']]],['Hoćeš da ti pomognem?','Nećeš moći, ona se penje brže od Bakira. On je već probao i pao.']]],{part:'child'}),
 P('senija','Senija','f',47,'vesna','s17','nastavnica','ured',[210,-110],[200,-55],'merak','Dobro, hvala na pitanju. Đaci to nikad ne pitaju.',[
  ['Jesi li ti bio moj đak? Lice ti znam, samo ne znam jesi li bio dobar ili zanimljiv.',['Dobar, naravno.','Znači zanimljiv. Dobri nikad ne kažu naravno.'],['Nisam, ali sam mogao biti.','Nikad nije kasno. Dođi na priredbu, tražimo publiku koja zna tapšati.']],
  ['Pitala sam razred šta je Bosni najduže. Jedan digao ruku i rekao: sastanak u zbornici.',['Dajte mu peticu.','Dala sam. I sad mora na sljedeći sastanak kao vještak.'],['A šta je tačan odgovor?','Rijeka Drina, ili Sava, zavisi kako mjeriš. Ali njegov mi je bliži.']]]),
 P('fata','Fata','f',74,'hatidza','s22','penzionerka','nana',[190,-120],null,'merak','Dobro sam, sine, hvala Bogu. A ti si mi nešto blijed.',[
  ['Jesi li jeo? Nemoj lagati nanu, vidi se.',['Nisam, nano.','Eto ti! Imam pite od zelja, dođi da ti zamotam. I za sutra.'],['Jesam, hvala.','Šta si jeo? Ako kažeš sendvič, to se ne računa.',[['Sendvič.','Znala sam. Bježi kući po ćasu, eto me za tobom s pitom.'],['Grah kod mame.','E, to je odgovor. Poselami mamu, dobra je to žena, čim grah kuha.']]]],
  ['Hranim ja onu malu mačku na drvetu. Neće dolje, a ko bi sišao kad mu odozdo šalju salamu.',['Zato i neće dolje!','Neka, sine, i ona ima dušu. A i meni je društvo.'],['Dobra si ti, nano.','Nisam, samo mi je dosadno, nemoj nikom reći.']]]),
 P('selma','Selma','f',26,'dina','s19','studentica','student',[90,-460],[-54,178],'merak','Živa, a to je pred ispit već uspjeh.',[
  ['Pitaj me nešto iz anatomije. Bilo šta. Moram vježbati.',['Koliko kostiju ima čovjek?','Dvjesto šest! A beba više! Vidiš, znam ja, samo profesor ne zna da znam.'],['Koja je najduža kost?','Butna! Femur! Bože, daj da me to pita u petak.',[['Hoće, sretno.','Ako padnem, ti si kriv jer si rekao hoće.']]]],
  ['U autobusu za Tuzlu uvijek isti čovjek spava na mom ramenu. Ne znam mu ni ime, a znam kad ima loš dan.',['Kako znaš?','Tad ne spava.'],['Probudi ga.','Ma neka. Jednom je zadržao autobus dok sam trčala. Kvit smo.']]]),
 P('edin','Edin','m',45,'zoran','s11','automehaničar','radnja',[-60,-150],[-70,-110],'avenija','Ruke crne, duša čista. Dobro sam.',[
  ['Čujem ja auto prije nego skrene u ulicu. Onaj Bakirov, to pišti remen, a on kaže da je turbo.',['Jesi li mu rekao?','Jesam. Pojačao je radio.'],['Možeš li čuti šta je mojem?','Dovezi, stani, ugasi. Ako se i ugašen čuje, onda je ozbiljno.']],
  ['Dođe mi čovjek, kaže: majstore, svijetli lampica. Ja je izvadim. On oduševljen. Šalim se, šalim se.',['Baš bi to neko uradio.','Neki i jesu. Pa onda dođu meni, i to sa šlepom.'],['Šta je stvarno bilo?','Nije zatvorio čep od goriva. Naplatio sam mu kafu.']]]),
 P('nermina','Nermina','f',43,'mirela','s07','kasirka','radnja',[40,-160],[47,-262],'avenija','Dobro, još mi u ušima pišti kasa.',[
  ['Ljudi, a kesa. Donijeli smo platnene, i sad svi imaju po pedeset platnenih kod kuće.',['I ja ih imam.','Svi. I svi kažu: zaboravio sam je u autu.'],['Ja nosim u rukama.','Ti si onaj s jajima u džepu! Gledala sam te i molila Boga.']],
  ['Edin mi svaki dan kupi isto: hljeb, jogurt i sijalicu. Šta čovjek radi s tolikim sijalicama?',['Možda mu se sviđaš.','Ma hajde! ... Misliš? Uvijek dođe na moju kasu, i kad je kod kolegice prazno.',[['Pitaj ga za sijalice.','Hoću. Ako pocrveni, znamo.']]],['Možda je u radionici mrak.','Eh, nema u tebi romantike ni za feninge.']]]),
 P('mirsad','Mirsad','m',51,'majstor','s05','prodavač na pijaci','radnja',[150,40],[117,88],'merak','Kad se proda sve, dobro. Danas ostala samo blitva.',[
  ['Paradajz mi je iz bašte, a čovjek me pita je li domaći. Prijatelju, ima ime svaki!',['Kako se zove ovaj?','Hamdija. Tvrd je i neće da popusti.'],['Pošto je Hamdija?','Tri marke kila, ali za tebe Hamdija ide uz pola kile Fahre.']],
  ['Sutra dovozim bundeve iz Dubrava. Jedna je teška ko moj punac, a manje priča.',['Donesi je meni.','Donijet ću, al trebat će ti i komšija da je uneseš.'],['Kako je punac?','Dobro, traži da mu kupim onu istu bundevu. Kaže liči mu na nekog.']]]),
 P('zehra','Zehra','f',57,'zehra','s04','prodavačica na pijaci','radnja',[60,60],[114,96],'merak','Dobro, srećo, samo mi noge od jutros nisu moje.',[
  ['Jesi li probao moj kajmak? Nisi? Pa kako ti živiš?',['Teško, očigledno.','Teško i bljutavo. Dođi ujutro, dobiješ kašiku, a onda kupiš teglu. Svi kupe.'],['Probao, odličan je.','Naravno da jest. Krava mi se zove Princeza, i tako se i ponaša.']],
  ['Mirsad priča da mu paradajz ima imena. Ne vjeruj mu, prošle godine su se svi zvali Mirsad.',['Vas dvoje se stalno prepirete.','Dvadeset godina, srećo. Ako jednog dana ne počnemo, neko se od nas razbolio.'],['Čiji je bolji?','Njegov paradajz, moj sir. A salata je zajednička, eto ti mudrosti.']]]),
 P('kemal','Kemal','m',46,'nijaz','s23','taksista','taksi',[10,120],null,'avenija','Guram. Pola dana čekam, pola dana slušam.',[
  ['Vozio sam mladoženju na njegovu svadbu. Zaboravio je cipele, pa se vratili. Pa zaboravio cvijeće, pa se vratili.',['Je li stigao?','Stigao, u mojim cipelama. Ja u papučama vozio kući.'],['Znak je to.','I ja mu rekao! A eno ih, troje djece i još dolaze na taksi.']],
  ['Do Tuzle, do Lukavca, do mora ako treba. Jednom vozio nanu do Neuma, usput mi ispričala cijeli svoj život.',['I kakav je?','Bolji od serije. Plakao sam kod Jablanice, a ona se smijala.'],['Koliko si naplatio?','Pola. Druga polovina je bila priča.']]]),
 P('emina','Emina','f',38,'emina','s06','krojačica','radnja',[150,-250],[99,-108],'merak','Dobro, samo mi konac bježi, a oči za njim.',[
  ['Donesu mi hlače: suzi, proširi, skrati, produži. Ne pitam ništa, samo gledam kakva je bila zima.',['Ovo mi je malo usko.','Vidim ja. Donesi, i nemoj na dijetu, hlače je lakše promijeniti.'],['Adnanove hlače s limunadom?','Kod mene su! Fleka otišla, al sad su svjetlije na jednoj nozi. Reći ću mu da je to moda.']],
  ['Šijem kostime za priredbu. Drvo, oblak i jedan medvjed kojem je mama rekla da ne smije biti smeđi.',['Kakav će biti medvjed?','Plav. Neka djeca vide da svako može biti kakav hoće.'],['Drvo je Amar, zar ne?','Jest! Rekao mi: teta, samo da mi grane ne padnu. Umalo sam se rasplakala.']]]),
 P('tarik','Tarik','m',17,'emir','s15','srednjoškolac','djak',[-100,-640],[-430,-742],'avenija','Ma dobro, do prve kontrolne.',[
  ['Brate, imam test iz historije, a znam samo da je bilo i prošlo.',['Uči, možeš ti to.','Zvučiš ko moj stari, samo ljepše obučen.'],['Koja godina ti treba?','Hiljadu devetsto... nešto. Vidiš kakva je situacija.',[['Traži Seniju, ona će ti objasniti.','Ona predaje mojoj sestri. Ako odem, sutra zna cijela ulica.']]]],
  ['Ona Ajla iz trećeg cé mi se nasmijala. Ili meni ili psu iza mene.',['Tebi, sigurno.','Misliš? Dobro, sutra idem bez psa.'],['Kakav je bio pas?','Lijep, iskreno. Razumio bih je.']]],{part:'pupil'}),
 P('ajla','Ajla','f',17,'ema','s16','srednjoškolka','djak',[-140,-620],[-430,-742],'avenija','Hej, dobro! Osim hemije. O tome ne pričamo.',[
  ['Znaš onog Tarika? Juče sam se nasmijala njegovom psu, a on zacrvenio ko semafor.',['Mislim da mu se sviđaš.','Meni se sviđa pas! ... Dobro, i on je okej. Nemoj mu reći!',[['Neću reći ni riječ.','Zakuni se. Ma nemoj, vidi ti se da nećeš izdržati.'],['Već kasnim da mu kažem.','Nemoj!! Dobro, reci mu samo da pas treba češće van.']]],['To nije bio njegov pas.','Šta?! Znači čiji je? Pa ja sam ga mazila pola sata!']],
  ['Pravimo muziku za maturu, a niko se ne slaže. Pola hoće sevdah, pola hoće da spava.',['Sevdah.','To! Ismet je obećao da dođe pjevati. Treću strofu ćemo mu zabraniti.'],['Glasajte.','Glasali smo. Dobio je Bakir, a on ne ide u našu školu.']]],{part:'pupil'}),
 P('emir','Emir','m',33,'tarik','s21','električar','smjena',[130,-240],[-90,-60],'merak','Hvala Bogu dobro, spavam po dva sata, al dobro.',[
  ['Rodila mi se kćerka. Sad znam kako izgleda grad u četiri ujutro, i lijep je.',['Čestitam! Kako se zove?','Nejra. Teška tri kile i osamsto, a glas ko sirena na rudniku.',[['Neka je živa i zdrava.','Amin, hvala ti. Kad prođe četrdeset dana, dođite na kahvu.']]],['Spavaš li uopšte?','U pauzi, na kablovima. Najudobniji su oni debeli.']],
  ['Mijenjali smo sijalicu na šetalištu. Trojica radili, petorica gledala, a Mujo rekao da visi krivo.',['Je li krivo?','... Malo jest. Ne mogu sad više proći a da ne vidim.'],['Vi radite dobar posao.','Hvala. To se kod nas kaže samo kad nestane struje, i to obrnuto.']]]),
 P('hazim','Hazim','m',69,'sulejman','s20','penzioner','dzemat',[150,-230],null,'merak','Elhamdulillah, sinko. Zdravlje je pola svega, druga pola je mir.',[
  ['Kad sam ja došao u ovu mahalu, ovdje je bio voćnjak. Još u snu znam gdje je koja šljiva.',['Žao ti je?','Nije. Djeca trče gdje je bio šljivik. To je isto rod.'],['Kakve su bile šljive?','Slatke i tuđe. Zato i slatke, Bog da oprosti.']],
  ['Emiru se rodila kćerka. Zamolio me da joj proučim ezan na uho, a ona me uhvatila za bradu.',['Lijepo je to.','Lijepo, i boli. Jaka je, neka je Bog čuva.'],['Hoće li biti gladna sna?','Hoće roditelji. Tako je to uređeno, da se nauči strpljenje.']]]),
 P('damir','Damir','m',36,'igor','s18','vozač autobusa','smjena',[20,140],[-54,178],'avenija','Po redu vožnje. Ni minut prije, ni minut kasnije.',[
  ['Zadržao sam bus dok jedna studentica nije dotrčala. Poslije mi svi gledali na sat, a ja u retrovizor.',['To je Selma.','Tako se zove? Ima ispit u petak, čuo cijeli autobus. Navijamo.'],['Dobro si uradio.','Red vožnje je red vožnje, ali čovjek je čovjek.']],
  ['Znam svaku rupu do Tuzle po imenu. Ona kod raskrsnice se zove Direktor, jer je najveća i ništa ne radi.',['Haha, dobra.','Nemoj to ponavljati u općini, tamo imam izvod da dignem.'],['Kad će se zakrpati?','Kad se nađe ko će joj reći da ode u penziju.']]]),
 P('sanela','Sanela','f',35,'sanja','s09b','službenica u općini','ured',[-40,-360],[-18,-327],'avenija','Dobro, red je bio do vrata, ali svi pristojni. Skoro.',[
  ['Skupljamo prijedloge šta da se uradi u gradu. Dosad: više klupa, više sjene i jedan lift za Muju do prvog sprata kafane.',['Više zelenila.','Pišem. To je četrdeset i drugi put, znači ozbiljno je.'],['Brojeve na kućama.','To ti je Adnan rekao! Dobro, i to pišem, ima čovjek pravo.'],['Lift za Muju.','Onda smo na dva glasa. Mujo i ti.']],
  ['Dođe čovjek po uvjerenje da je živ. Stoji ispred mene i ja ga pitam ima li dokaz.',['I imao ga?','Imao ličnu kartu. Istekla. Na kraju smo mu povjerovali na riječ.'],['To je baš po naški.','Jest. Smijali smo se oboje, pa popili kafu, pa opet on u red.']]]),
 P('nedim','Nedim','m',21,'nedim','s10b','fudbaler','student',[-120,-680],[-128,-708],'avenija','Spreman, samo koljeno malo škripi.',[
  ['U nedjelju igramo. Trener kaže da sam na klupi, ali da je klupa važna.',['Klupa je važna.','Eto, i ti. Jedino klupa ne misli tako.'],['Ući ćeš u drugom poluvremenu.','Ako uđem, pokazat ću prstom na tebe kad zabijem. Dogovoreno?',[['Dogovoreno!','Budi iza gola, da te ne tražim po tribinama.']]]],
  ['Trčim svako jutro do Bulevara i nazad. Fata mi maše i viče da jedem.',['Slušaj Fatu.','Slušam! Od njene pite trčim sporije, ali sretnije.'],['Koliko ti treba?','Dvadeset i dva minuta. S pitom trideset i pet.']]]),
 P('almir','Almir','m',40,'dostavljac','s18b','radnik u pilani','smjena',[-20,60],[-120,40],'merak','Umoran, al pošteno umoran. To je druga vrsta.',[
  ['Napravio sam malom krevet u obliku auta. Sad neće da spava jer vozi.',['Stavi mu semafor.','E, to je ideja! Crveno, spavaj. Kod nas se to ne poštuje ni na cesti, al probat ću.'],['Možeš li i meni napraviti?','Mogu, al tebi s ručnom, da ne odeš daleko.']],
  ['Sutra vodim ženu na večeru. Petnaest godina braka, a ja još vježbam šta ću reći.',['Reci joj da je lijepa.','Rekao prošle godine, pitala me šta sam razbio.'],['Samo budi tu.','Pametan si ti. To ću. I cvijeće, za svaki slučaj.']]]),
 P('jasmina','Jasmina','f',50,'jasna','s17b','knjižničarka','ured',[110,-470],[100,-430],'merak','Dobro, okružena sam hiljadama ljudi, a svi šute. Divota.',[
  ['Vratili nam knjigu nakon devetnaest godina. Unutra oznaka na strani četrdeset, znači nije ni pročitao.',['Koja knjiga?','O upravljanju vremenom. Ne izmišljam.'],['Koliko je zakasnina?','Više nego krov. Oprostila sam mu, bar je vratio.']],
  ['Ako ti dam jednu knjigu, hoćeš li je pročitati ili ćeš je nositi pod rukom?',['Pročitat ću.','Onda dođi po Mešu Selimovića. I čitaj polako, kao što se pije kafa.'],['Nositi, iskreno.','I to je početak. Najgore je kad je ne smiješ ni nositi.']]]),
 P('huso','Huso','m',72,'huso','s03b','pčelar','penzija',[210,-40],null,'merak','Dobro, sinko, samo me jedna pčela jutros nije poštovala.',[
  ['Ove godine bagrem mirisao tri dana, pa kiša. Pčele se ljutile na mene, ko da sam ja naručio.',['Ima li meda?','Ima, al malo. Čuvam teglu za one što pitaju kako su pčele, a ne pošto je med.',[['Kako su pčele?','Eto vidiš. Dobro su, spavaju. Tvoja je tegla.']]],['Kako smiriš pčele?','Dišem polako. Vrijedi i za ženu, i za šalter.']]]),
 P('ivana','Ivana','f',30,'ivana','s12b','fotografkinja','student',[40,-330],[60,-300],'avenija','Super! Svjetlo je danas za poljubiti.',[
  ['Stani malo tako. Ne namještaj se! Eto. Sad si se namjestio.',['Mogu li vidjeti?','Kad razvijem. Snimam na film, pa se čeka. Ljudi zaborave kako je to, čekati.'],['Ne volim se slikati.','Niko ne voli, a svi poslije traže kopiju. Snimit ću ti samo sjenu.']],
  ['Slikam ruke starih ljudi u gradu. Ismetove su mapa rudnika, a Zehrine mirišu na sir čak i na slici.',['Kad je izložba?','Na proljeće, ako nađem ramove. I ako Ismet prestane pjevati dok pozira.'],['Lijepa ideja.','Hvala! Lica lažu, ruke ne znaju.']]]),
 // People one would rather not meet in the dark. They stay human: no goods, no prices, no advice.
 P('dzoni','Džoni','m',26,'senad','s11b','ne kaže čime se bavi','noc',[50,-200],null,'avenija','Šta te briga kako sam. Dobro sam.',[
  ['Šta gledaš, jarane? Treba li ti nešto?',['Šta to?','Ništa. Ako ne znaš, onda ti ništa ne treba. Hodaj.',[['Već hodam.','Pametno.'],['Prodaješ nešto, je l?','Prodajem dobar savjet: ne postavljaj pitanja po haustorima. Prvi ti je besplatan.']]],['Ne treba, hvala.','Onda se nismo ni vidjeli.'],['Zvat ću policiju.','Ooo, smiri se! Stojim na ulici, još to nije zabranjeno. Idem ja, evo.',[],'odlazi']],
  ['Opet ti? Šta hoćeš, da ti dam autogram?',['Zašto stalno stojiš ovdje?','Čekam nekog. Uvijek nekog čekam. To ti je moj posao, čekanje.'],['Ima pametnijih stvari od ovoga.','Ima. Mater mi to isto kaže svako jutro. ... Ajde, ne drži mi predavanje.']]],{shady:'diler',hood:0x17191c}),
 P('kiki','Kiki','m',31,'kenan','s15b','bez posla','luta',[-20,150],null,'avenija','Ma... kako-tako. Nije baš dan.',[
  ['Izvini, imaš li marku? Fali mi za autobus, stvarno za autobus.',['Evo ti marka.','Hvala ti, brate. Nisi morao. Većina samo ubrza.',[['Hoćeš li stvarno na autobus?','... Neću. Al ću jesti, to ti obećavam.'],['Čuvaj se.','Trudim se. Neki dan više, neki manje.']]],['Nemam sitno.','Znam, niko nema. Nema ljutnje.'],['Jesi li jeo šta danas?','Pitaš me to ozbiljno? ... Nisam. Od jučer.',[['Dođi, kupit ću ti burek.','Ne znam šta da ti kažem. Kod Zehre na pijaci mi nekad daju hljeb. Dobri ste vi, ljudi.'],['Ima u centru ko pomaže, javi se.','Znam. Dva puta sam ušao u hodnik i izašao. Možda treći put pokucam.']]]],
  ['Znaš li da sam ja nekad igrao fudbal? Lijevo krilo. Nedim me zna, pitaj ga.',['Šta se desilo?','Društvo. Pa jedno, pa drugo. Ne počne to odjednom, eto šta se desilo.'],['Možeš se vratiti.','Na krilo ne. Al da ustanem ujutro i da mi se ustaje, to bi bilo dosta.']]],{shady:'ovisnik',hood:0x3a3f38}),
 P('suki','Suki','f',28,'nora','s07b','bez posla','luta',[-10,130],null,'avenija','Hladno mi je. Uvijek mi je nešto hladno.',[
  ['Je l znaš koliko je sati? Telefon mi ... nemam telefon više.',['Znam, reći ću ti.','Hvala. Ma nije važno, samo volim da me neko nešto pita nazad.'],['Jesi li dobro?','Kakvo je to pitanje. ... Nisam. Al fala što si stao.',[['Hoćeš da nekog pozovem?','Sestru. Al ona se više ne javlja na moje brojeve. Možda sutra.'],['Amra radi u ambulanti, ona je dobra.','Znam Amru. Ona me zove po pravom imenu. Otići ću, možda.']]]]],{shady:'ovisnik',hood:0x54414a}),
 P('sjena','Nepoznati u kapuljači','m',34,'senad','s21b','niko ne zna','prati',[90,-300],null,'avenija','...',[
  ['Šta je? Slobodna ulica.',['Zašto me pratiš?','Ne pratim te. Idemo u istom pravcu. Već pola sata.',[['Onda idi ispred mene.','... Dobro. Nije bitno. Zamijenio sam te s nekim.',[],'odlazi'],['Šta hoćeš od mene?','Ličiš na Emira, on mi duguje bušilicu. Nisi Emir? Nisi. Izvini, stvarno.',[],'odlazi']]],['Ko si ti?','Neko ko puno hoda i malo priča. A ti si stao, svaka čast. Drugi potrče.'],['Ostavi me na miru.','Polako, polako. Ne grizem. Odoh.',[],'odlazi']],
  ['Opet smo se sreli. Mali je ovo grad, zar ne?',['Premali. Prestani.','Dobro. Nisam loš čovjek, samo mi je dosadno i ne spavam.',[],'odlazi'],['Zašto nosiš kapuljaču?','Da me ljudi ne pitaju kako sam. Djeluje, ti si prvi ove sedmice.']]],{shady:'prati',hood:0x202428}),
 P('zeka','Zeka','m',23,'jasmin','s01b','kaže da je u biznisu','prati',[120,-450],null,'merak','Odlično, biznis cvjeta. Ne pitaj koji.',[
  ['Psst. Ej. Jesi za sat? Pravi, švicarski. Piše Rolex, s jednim l, al to je rijetka serija.',['Rolex ima jedno l.','Je li? ... Znači ovaj s dva l je još rjeđi! Uzimaš?',[['Ne.','Greška ti je to. Za deset godina ćeš me se sjetiti.']]],['Zato si me pratio?','Nisam pratio, istraživao sam tržište. Imaš hod kupca.',[],'odlazi'],['Odakle ti?','Od rođaka. Svi pitaju odakle, niko ne pita koliko je sati. A staje u pola tri, da znaš.']]],{shady:'prati',hood:0x5b2f2c}),
 P('hoda','Čovjek što priča sam sa sobom','m',44,'rade','s24','luta gradom','luta',[70,-120],null,'merak','Sedamdeset i jedan. Sedamdeset i dva. Izvini, brojim.',[
  ['Sedamdeset i tri. Ti si sedamdeset i treći koji nije skrenuo pogled.',['Šta brojiš?','One što pogledaju. Rekord mi je sto dvanaest, na Bajram.'],['Je li ti dobro?','Dobro mi je kad je bučno. Kad je tiho, onda čujem sebe, a on stalno ima primjedbe.',[['Hoćeš društvo na klupi?','Hoću. Al ćutimo. Dvojica kad ćute, to je već razgovor.'],['Čuvaj se, čovječe.','I ti. Sedamdeset i tri, upisano.']]]]],{shady:'cudak',hood:0x35322a})
]
const byKey=new Map(RESIDENTS.map(p=>[p.key,p]))
export const resident=key=>byKey.get(key)
// Stagger errands, keeping shared school and shift times close.
// Talk and movement use the same timetable. Midnight always starts a day.
const agendas=new WeakMap()
function agenda(p){
 const seed=[...p.key].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)
 const rows=p.day.map(([at,what,where],k)=>{
  const minutes=what==='work'||p.kind==='djak'||p.kind==='dijete'?3:6
  const offset=k?Math.round((2*hash(seed+k*137)-1)*minutes)/60:0
  return {at:at+offset,what,where:what==='cafe'?p.cafe:where}
 })
 const plans=rows.map(({at,what,where},k)=>({k,from:at,what,where,next:rows[(k+1)%rows.length]}))
 agendas.set(p,plans)
 return plans
}
export function doing(p,h){
 const plans=agendas.get(p)||agenda(p)
 if(h>=24||h<0)h=((h%24)+24)%24
 let k=plans.length-1
 while(k>0&&h<plans[k].from)k--
 return plans[k]
}
// Where it happens, in metres.
export const siteOf=(p,d)=>d.what==='home'?p.home:d.what==='work'?p.work||p.home:PLACES[d.where].at
const clock=h=>{const m=Math.round(h*60/15)*15%1440;return Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'')}
// The same in words, for the talk: where somebody is now and where to next.
export function whereWords(p,h){
 const d=doing(p,h)
 return d.what==='home'?'kod kuće':d.what==='work'?(p.kind==='djak'||p.kind==='dijete'||p.key==='senija'?'u školi':'na poslu'):PLACES[d.where].in
}
export function nextWords(p,h){
 const {next}=doing(p,h)
 return (next.what==='home'?'kući':next.what==='work'?(p.kind==='djak'||p.kind==='dijete'?'u školu':'na posao'):PLACES[next.where].to)+' oko '+clock(next.at)
}
// Ordinary passers-by are permanent as well: the same first name, work and habit for the
// same person, today and tomorrow.
const NAMES={m:['Adnan','Amir','Almir','Armin','Damir','Dženan','Edin','Elvir','Emir','Haris','Jasmin','Kenan','Mirza','Muamer','Nermin','Samir','Sead','Senad','Tarik','Zlatan'],
 f:['Aida','Aldina','Alma','Amela','Amina','Amra','Azra','Belma','Dženana','Edina','Emina','Jasmina','Lejla','Maida','Merima','Mirela','Nermina','Samra','Selma','Senada'],
 om:['Avdo','Hasan','Hasib','Ibrahim','Mehmed','Mustafa','Nurija','Osman','Ramiz','Sulejman'],of:['Fatima','Hajra','Hanifa','Hatidža','Mejra','Mina','Muniba','Rasema','Zejna','Zumra'],
 bm:['Ahmed','Benjamin','Daris','Faris','Hamza','Imran','Tarik','Vedad'],bf:['Ajna','Asja','Džana','Emina','Esma','Lamija','Nejla','Sara']}
const JOBS={m:['vozač kamiona','keramičar','radnik u rudniku','trgovac','vodoinstalater','stolar','magacioner','tehničar','zavarivač','kuhar'],f:['prodavačica','računovotkinja','medicinska sestra','radnica u šivaoni','učiteljica','kuharica','apotekarka','administratorica']}
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
export function identity(a){
 if(a.card)return a.card
 const s=a.female?'f':'m',list=NAMES[a.child?'b'+s:a.elder?'o'+s:s]
 const name=list[Math.floor(hash(a.id*3.7+2)*list.length)]
 const job=a.part==='waiter'?'konobar':a.part==='police'?'policajac':a.part==='guard'?(a.female?'čuvarka':'čuvar'):a.known==='vendor'?(a.female?'prodavačica na pijaci':'prodavač na pijaci'):
  a.child?(a.female?'učenica':'učenik'):a.school?(a.female?'srednjoškolka':'srednjoškolac'):a.elder?(a.female?'penzionerka':'penzioner'):JOBS[s][Math.floor(hash(a.id*5.1+9)*JOBS[s].length)]
 return a.card={key:'p'+a.id,name,sex:s,job,age:a.child?10:a.elder?66:35}
}
// Every sentence that belongs to one person alone: the mood, the stories, the replies. These
// have recordings (sound/resident-lines.mjs). The id holds the text, so an edited sentence is
// read as text until it is recorded again.
export function sentencesOf(r){
 const out=[],add=t=>{if(/\p{L}{2}/u.test(t||'')&&!out.includes(t))out.push(t)}
 const replies=rows=>{for(const [,t,more] of rows){add(t);if(Array.isArray(more))replies(more)}}
 add(r.mood);for(const [t,...answers] of r.q){add(t);replies(answers)}
 return out
}
export function saidId(key,text){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return 'r-'+key+'-'+(h>>>0).toString(36)}
