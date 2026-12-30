// What people have to say beyond the recorded sentences of dialogue.js: work, season, weather, place,
// stories in several parts, advice, requests, news, and what stands between them and the player.
// NOT RECORDED YET: every sentence here is text only. newLines() lists them for a later recording.
// {on|ona} speaker is a man or a woman, [on|ona] the same for the player.
// Answers are rows as in dialogue.js: [what the player says, reply, more rows or null, effect].
// Effects (folk-talk.js): sorry, pay, mock, deny, warm, cold, call, fight, leave, end.
// who: d child, s pupil, o elder, r any grown-up, w woman, m man.
export const say=(t,me='m',you='m')=>t.replace(/\{([^{}|]*)\|([^{}|]*)\}/g,(_,a,b)=>me==='f'?b:a).replace(/\[([^\[\]|]*)\|([^\[\]|]*)\]/g,(_,a,b)=>you==='f'?b:a)

// ---- work ---- job: which work it belongs to. later: what is asked at the next meeting.
export const WORK=[
 {job:/kamiona|dostave/,t:'Od pet sam za volanom. Put uzak, kamion širok, a svako bi da me pretekne baš u krivini.',a:[
  ['I šta uradiš?','Usporim i pustim ga. Bolje da on stigne prije nego da ja stanem zauvijek.',[['Pametno.','Nije pametno, nego skupo {naučio|naučila}. Jednom sam vidio šta ostane od auta.'.replace('vidio','{vidio|vidjela}')],['Ja uvijek žurim.','Onda ti savjet: kreni pet minuta ranije. Jeftinije je od guma.']]],
  ['Isplati li se?','Isplati se kad ima posla. Kad stoji kamion, stoji i frižider.']],
  later:['Ej, sjetim te se na putu. Voziš li sad polakše ili još juriš?',['Vozim polakše.','Eto, neko me ipak sluša! Kod kuće me ne sluša niko.'],['Još jurim.','Onda me barem ne preteći u krivini. To te molim.']]},
 {job:/keramičar/,t:'Stavljam pločice u jednom kupatilu treću sedmicu. Tri puta su promijenili boju.',a:[
  ['Koju su sad izabrali?','Istu ko prvi put. Ja je nisam ni vraćao, čuvam je u kombiju.'],
  ['Trebaju mi pločice u kuhinji.','Koliko kvadrata? Izmjeri dva puta, pa dodaj deset posto. Svi zaborave na lom.',[['Izmjerit ću.','Kad izmjeriš, nađi me. Ako budem u gužvi, dat ću ti rođaka, isti je ko ja, samo tiši.'],['Koliko naplaćuješ?','Pošteno. Prvo vidim zid, pa onda pričamo. Krivi zid se plaća duplo.']]]],
  later:['Jesi li izmjerio onu kuhinju, il još gledaš u stari zid?'.replace('izmjerio','[izmjerio|izmjerila]'),['Dvanaest kvadrata.','Znači četrnaest da kupiš. Ne uzimaj sjajne, na njima se vidi svaka kap.'],['Još nisam.','Niko ne izmjeri prvi put. Papir i metar, pola sata posla.']]},
 {job:/rudnik|rudar(?! u penziji)/,t:'Jutros sam izašao iz jame i prvo pogledao u nebo. To ne prođe nikad, ni poslije dvadeset godina.',a:[
  ['Je li strašno dole?','Nije strah, nego poštovanje. Slušaš grede. Kad zašute, ti izlaziš.',[['Kako znaš kad je opasno?','Stari kopači nas nauče. Ko viče da ništa nije, od njega se skloni.'],['Svaka čast.','Hvala. Ko ima rudara u kući, zna šta znači čuti ključ u bravi.']]],
  ['Bi li sina pustio u jamu?'.replace('pustio','{pustio|pustila}'),'Ne bih. A i moj otac je isto govorio, pa vidiš gdje sam ja.']],
  later:['Pitao si me neki dan za jamu. Znaš šta sam poslije mislio? Da niko drugi nije pitao.'.replace('Pitao si','[Pitao si|Pitala si]'),['Zanima me kako živite.','Onda dođi na kafu kad budem slobodan. Priča ima za tri džezve.'],['Čuvaj se dole.','Hoću. I ti se čuvaj gore, vi imate aute.']]},
 {job:/trgovac|kasirka|prodavačica$/,t:'Danas svi pitaju pošto je, a malo ko kupi. Vidi se da je kraj mjeseca.',a:[
  ['Šta ljudi najviše uzimaju?','Hljeb, mlijeko, kafu. Na kafi niko ne štedi, to nam je zadnja linija odbrane.'],
  ['Je li naporno s ljudima?','Nisu ljudi naporni, nego umorni. Kad im se nasmiješ, polovina se i sama nasmije.',[['A druga polovina?','Druga traži šefa. Šef je na odmoru od februara.'],['Lijepo razmišljaš.','Moram. Inače bih {brojao|brojala} sate, a oni su dugački.']]]],
  later:['Opet ti! Danas mi je kasa mirna, pa mogu i ja nešto pitati. Kako si ti?',['Dobro, hvala.','E to se ne kaže tako brzo. Ali dobro, vjerujem ti.'],['Ima i boljih dana.','Ima. Zato sačuvaj jedan dobar za sutra. Tako moja mati kaže.']]},
 {job:/vodoinstalater/,t:'Zove me žena, kaže malo curi. Dođem, a dijete u gumenim čizmama lovi patku po hodniku.',a:[
  ['I jesi li popravio?'.replace('jesi li popravio','{jesi li popravio|jesi li popravila}'),'Za pet minuta. Pola sata smo tražili glavni ventil. Znaš li ti gdje je tvoj?',[['Ne znam.','Večeras ga nađi. Ozbiljno ti kažem. Obično je iza veš mašine ili u podrumu.'],['Znam, ispod sudopera.','Bravo. Jedan od deset. Kad pukne, vrijediš više od mene.']]],
  ['Kod mene slavina kaplje.','Gumica. Dvije marke i ključ. Ako dođem ja, onda je trideset, pa ti vidi.']],
  later:['Jesi li našao onaj ventil? Reci da jesi, spavat ću mirnije.'.replace('našao','[našao|našla]'),['Jesam.','E sad si [miran|mirna] narednih dvadeset godina.'],['Zaboravio sam.'.replace('Zaboravio','[Zaboravio|Zaboravila]'),'Svi zaborave, pa zovu u tri ujutro. Tad je tarifa druga.']]},
 {job:/stolar|pilani/,t:'Radim sto od oraha. Orah je pao od starosti, a dedo nije dao da se cijepa za vatru.',a:[
  ['Šta kaže dedo na sto?','Još ga nije vidio. Kaže samo da na jednoj dasci treba da se vidi gdje je bila ljuljačka.',[['I vidi li se?','Vidi se. Dva ureza od konopca. Tu dasku stavljam pred njega.'],['To je lijepo.','Zato i radim. Ploču može svako, a uspomenu ne prodaju na metar.']]],
  ['Koliko traje takav sto?','Ako ga ne ostave na kiši, nadživjet će i mene i onog ko ga kupi.']],
  later:['Onaj sto od oraha je gotov. Dedo spustio ruku na urez i šutio.',['Onda si pogodio.'.replace('pogodio','{pogodio|pogodila}'),'Jesam. A platio je kafom i jednom rečenicom. Dosta mi je.'],['Napravi i meni jedan.','Nađi drvo koje ti nešto znači. Bez toga je to samo sto.']]},
 {job:/magacioner/,t:'Tražim jednu kutiju od jutros. Po papiru je tu, po policama nije, a šef kaže da papir ne laže.',a:[
  ['Možda je pogrešno upisana.','To i ja kažem. Neko je zamijenio sedmicu i jedinicu, pa sad tražim po cijeloj hali.'],
  ['Pogledaj iza vrata.','Smij se ti, prošli put je baš bila iza vrata! Idem odmah poslije pauze.',[['Javi kako je prošlo.','Hoću. Ako je tamo, kupujem ti sok.'],['To svi zaborave.','Zato što niko ne zatvara vrata za sobom.']]]],
  later:['Bila je iza vrata! Ona kutija. Ne mogu vjerovati.',['Rekao sam ti!'.replace('Rekao','[Rekao|Rekla]'),'Jesi. Kad šef bude tražio savjetnika, dat ću mu tvoj broj.'],['Nova polica rješava to.','Reci to njemu. Meni kaže da polica košta, a moje noge ne.']]},
 {job:/tehničar/,t:'Cijeli dan ljudima govorim: ugasi, pa upali. I svaki put upali. Osjećam se ko varalica.',a:[
  ['A kad ne upali?','Onda izvadim šrafciger i ozbiljno klimam glavom. To smiruje ljude.'],
  ['Meni je računar spor.','Koliko imaš otvorenih stvari? ... Vidim ti po očima. Zatvori pola, bit će ko nov.',[['A ako ne bude?','Onda mu očisti prašinu. Unutra bude mačka, i to velika.'],['Znači ja sam kriv.'.replace('kriv','[kriv|kriva]'),'Ja to nikad ne kažem. Kažem: sistem je umoran.']]]],
  later:['Kako onaj tvoj računar? Jesi li ga {pitao|pitala} da se malo odmori?'.replace('{pitao|pitala}','[pustio|pustila]'),['Radi ko nov.','Vidiš. Besplatan savjet, a ljudi plaćaju za to.'],['Još je spor.','Onda mu dodaj memorije. Ili sebi strpljenja, šta je jeftinije.']]},
 {job:/zavarivač/,t:'Zovu me u Sloveniju, para tri puta više. A ja {rekao|rekla} da razmislim, i sad razmišljam već mjesec dana.',a:[
  ['Idi, probaj.','I žena kaže probaj. A mali pita hoću li gledati kako igra utakmicu. Šta njemu da kažem?',[['Istinu.','Istina je da ne znam. Al hvala ti, i to je neki odgovor.'],['Da se vraćaš svake subote.','Četiri sata puta. Može se. Nisam tako {gledao|gledala} na to.']]],
  ['Ostani ovdje.','Lako je reći. Ovdje ima posla, samo plata dođe kad se sjeti.']],
  later:['Sjećaš se one priče za Sloveniju? {Odlučio|Odlučila} sam.',['I, šta si odlučio?'.replace('odlučio','{odlučio|odlučila}'),'Idem na tri mjeseca, pa da vidimo. Mali dobio kalendar da križa dane.'],['Nadam se da je dobro.','I ja. Kad jednom kažeš naglas, odmah je lakše.']]},
 {job:/kuhar/,t:'Danas je grah. Kad skuham grah, ljudi pričaju tiše. Znak da valja.',a:[
  ['U čemu je tajna?','Da ne žuriš. I lovorov list, ali jedan. Ko stavi dva, taj kuha sapun.'],
  ['Moj uvijek zagori.','Vatra ti je jaka. Grah hoće da ga zaboraviš, ali ne skroz.',[['Kako to misliš?','Pogledaš ga svakih pola sata i ne diraš. Ko dijete kad spava.'],['Probat ću tako.','Pa mi javi. Ako opet zagori, mijenjaj lonac.']]]],
  later:['I, šta je bilo s onim grahom? Zagorio il nije?',['Ispao je odličan!','Eto! Još jedan kuhar više. Pazi da ne ostanem bez posla.'],['Opet je zagorio.','Nije do tebe, do lonca je. Traži onaj teški, od nane.']]},
 {job:/računovotkinja|administratorica|službenica/,t:'Kraj mjeseca. Fali mi jedna marka i trideset, i zbog nje sam ostala dva sata duže.',a:[
  ['Stavi svoju marku.','Prva misao svake početnice! Ne može, onda sutra fali dvije.',[['I jesi li je našla?','Jesam. Parking u Tuzli, račun zgužvan u torbi direktora.'],['Ti si stroga.','Brojke su stroge. Ja sam u stvari dosta blaga.']]],
  ['Ljudi ne znaju koliko je to posla.','Ne znaju. Misle da pijem kafu i lupam pečate. Kafu pijem, to je tačno.']],
  later:['Ovaj mjesec mi se sve složilo iz prve. U marku! Morala sam nekom reći.',['Bravo!','Hvala. Kod kuće niko ne razumije kakav je to osjećaj.'],['Sad možeš na odmor.','Mogu, do petog. Petog sve kreće ispočetka.']]},
 {job:/medicinska sestra|apotekarka/,t:'Danas mi došao čovjek sa receptom iz devedeset i osme. Kaže, tad mu je pomoglo.',a:[
  ['I šta si mu rekla?','Da je lijek stariji od moje kolegice. Izmjerila sam mu pritisak i poslala ga doktoru.',[['Je li mu dobro?','Jest. Sutradan donio jabuke. Ne za mene, za sve nas.'],['Stari ne vole doktore.','Ne vole čekati. Kad im neko kaže tačno kad da dođu, dođu.']]],
  ['Mene boli glava ovih dana.','Koliko vode piješ? A koliko kafe? Eto. Ako ne prođe za tri dana, dođi u dom zdravlja.']],
  later:['Kako glava? Jesi li pio vode kako sam rekla?'.replace('pio','[pio|pila]'),['Bolje je, hvala.','Drago mi je. Voda, san i manje živciranja. Zadnje niko ne može kupiti.'],['Još boli.','Onda nemoj čekati. Idi da ti izmjere pritisak, pet minuta posla.']]},
 {job:/šivaoni|krojačica/,t:'Sašijem dvjesto rukava na dan, a svoj kaput krpim već drugu zimu. Tako ti je to.',a:[
  ['Kome idu ti kaputi?','Vani. Vidjela sam jedan na internetu, pet puta skuplji od moje plate za taj dan.',[['To nije pošteno.','Nije. Al ima žena koje bi i ovo radile. Zato šutimo, dok ne prestanemo.'],['Bar znaš da je dobro sašiveno.','To da! Kad vidiš ravan šav, možda je moj.']]],
  ['Trebaš otvoriti svoju radnju.','Imam mašinu i dvije mušterije. Još trideset i dajem otkaz.']],
  later:['Imam pet mušterija! Sjećaš se, govorila sam ti za svoju radnju.',['Znači još dvadeset i pet.','Računaš ko moj muž! Ali da, dvadeset i pet.'],['Donijet ću ti jaknu.','Donesi! Šesta mušterija. Prvi rajsferšlus ti je džaba.']]},
 {job:/učiteljica|nastavnica|knjižničarka/,t:'Jedan mi je napisao u sastavu da je proljeće kad dedo ponovo sjedi pred kućom. Nisam imala šta ispraviti.',a:[
  ['Koju ocjenu je dobio?','Pet. A pravopis tri. Al to su dvije različite stvari u životu.'],
  ['Čitaju li djeca danas?','Čitaju kad im neko pokaže šta. Ne čita ni otac, pa ne čita ni dijete.',[['Šta bi mi preporučila?','Nešto kratko, naše. Pa deset minuta prije spavanja, bez telefona. Probaj sedam dana.'],['Istina, i ja sam prestao.'.replace('prestao','[prestao|prestala]'),'Nikad nije kasno. Knjiga se ne ljuti što je čekala.']]]],
  later:['I, onih deset minuta prije spavanja? Jesi li čitao ili si gledao u telefon?'.replace('čitao','[čitao|čitala]').replace('gledao','[gledao|gledala]'),['Čitao sam!'.replace('Čitao','[Čitao|Čitala]'),'Odlično. Vidiš da se može. Sad drugih sedam dana.'],['Telefon, priznajem.','Pošteno. Ostavi ga večeras u kuhinji, neće pobjeći.']]},
 {job:/konobar/,t:'Čovjek sjedi tri sata uz jednu kafu i kaže mi da sam spor. A ja mu donio čašu vode četiri puta.',a:[
  ['Bakšiš?','Dvadeset feninga i savjet da promijenim posao. Savjet sam vratio.'],
  ['Šta kažeš na to?','Kažem: samo vi sjedite. Možda nema s kim kod kuće. Zato i dolaze, nije do kafe.',[['Dobar si čovjek.','Umoran sam čovjek. Ali hvala.'],['Ja bih ga izbacio.'.replace('izbacio','[izbacio|izbacila]'),'Pa bi sutra {ostao|ostala} bez posla. Smij se i nosi.'.replace('{ostao|ostala}','[ostao|ostala]')]]]],
  later:['Onaj što sjedi tri sata, sjećaš se? Donio mi tortu. Kaže, rođendan, a nema kome.',['I šta si uradio?','Sjeo s njim pet minuta. Šef gledao, al ništa nije rekao.'],['Eto vidiš.','Vidim. Ljude treba čekati, ne samo služiti.']]},
 {job:/polic/,t:'Dan ko dan. Dva krivo parkirana, jedan izgubljen pas i gospođa kojoj se učinilo da neko gleda u prozor.',a:[
  ['I je li neko gledao?','Jest. Pas. Tako sam riješio dva slučaja odjednom.'],
  ['Šta vas najviše nervira?','Kad svi snimaju, a niko ne zove. Vidiš nešto, zovi 122. Snimak nek čeka.',[['Zapamtit ću.','Dobro je. I kaži tačno gdje si. Kod one zgrade, to nam ne znači puno.'],['A brza vožnja?','To posebno. Pred školom nemam razumijevanja, da se odmah znamo.']]]],
  later:['Zdravo. Je li danas mirno na tvojoj strani ulice?',['Mirno je.','Tako volim. Ako čuješ nešto, znaš broj.'],['Malo previše jure auta.','Znam. Stat ćemo s radarom, samo ne pričaj gdje.']]},
 {job:/čuvar/,t:'Ljudi misle da stojim. A ja pamtim: ko je ušao, šta nosi, i ko je izašao deblji nego što je ušao.',a:[
  ['Kradu li puno?','Sitnice. Čokolade i žilete. Neku noć i mrkvu, jednu. Pustio sam ga s mrkvom.'.replace('Pustio','{Pustio|Pustila}')],
  ['Ne dosadi ti stajanje?','Noge bole, glava putuje. {Prošao|Prošla} sam u mislima cijelo more, stajući ovdje.']]},
 {job:/pijac/,t:'Pogledaj ovaj paradajz. Nije ravan, nije isti, al miriše. Onaj ravni je putovao više nego ja.',a:[
  ['Daj kilo.','Danas ti ne dam ovaj, nego iz one gajbe, taman je za jesti večeras. Ovaj ostavi za prekosutra.',[['Pošteno.','Mušterija koju prevariš dođe jednom. Ova druga dolazi trideset godina.'],['Koliko je?','Za tebe ko za rođaka. Rođacima je isto, samo se duže rukujemo.']]],
  ['Skupo je na pijaci.','Skupo? Dođi u pet ujutro u baštu, pa mi reci je li skupo.']],
  later:['I, kakav je bio onaj paradajz? Iskreno.',['Ko nekad.','Eto! Reci to svima, a meni nemoj, pocrvenjet ću više od njega.'],['Još ga nisam jeo.'.replace('jeo','[jeo|jela]'),'Pa pojedi ga večeras! Paradajz ti nije konzerva.']]},
 {job:/taksist|autobusa/,t:'Vozio sam jutros porodilju. Tri crvena, i na svakom ona meni kaže: samo vi polako.',a:[
  ['Jeste li stigli?','Stigli smo. Dječak. Otac poslije zove i pita koliko je dužan. Ništa, rekoh, samo mu ne daj ime po meni.'],
  ['A šta najgore bude?','Kad neko sjedne i šuti. Osjetiš da mu je teško. Onda ugasim radio i vozim polako.',[['Pričaš li s njima?','Kažem: ako hoćeš, tu sam, ako nećeš, tu je prozor. Većina pred kraj progovori.'],['Težak posao.','Nije težak. Samo nije onaj za koji misle da je.']]]]},
 {job:/mehaničar|limar|električar/,t:'Doveze mi čovjek auto i kaže: samo malo zuji. Otvorim haubu, unutra gnijezdo i dva ptića.',a:[
  ['Šta si uradio?','Šta ću, rekao mu da dođe za tri sedmice. Nije mu bilo pravo, al žena mu je na mojoj strani.'],
  ['I moj nešto lupa.','Kad lupa, na rupi ili kad koči? Ako na rupi, biće kugla. S tim se ne čeka.',[['Koliko to košta?','Manje nego jarak. Dovezi, pogledam džaba, a onda ti odluči.'],['Čekat ću do plate.','Onda vozi polako i ne idi na magistralu. To te ozbiljno molim.']]]],
  later:['Jesi li sredio ono lupanje na autu?'.replace('sredio','[sredio|sredila]'),['Jesam, bila kugla.','Znao sam! Sad ga čuvaj, i ne preko ležećih ko da ih nema.'],['Nisam stigao.'.replace('stigao','[stigao|stigla]'),'Nemoj se igrati s tim. Ozbiljno. Navrati kad god hoćeš.']]},
 {job:/drugi razred|učeni/,t:'Učiteljica nas pitala šta ćemo biti. Ja {rekao|rekla} da ću voziti voz. Svi se smijali, a poslije svi htjeli isto.',a:[
  ['A kuda bi vozio?'.replace('vozio','{vozio|vozila}'),'Do mora! Pa bi svi iz zgrade išli džaba. I nana, al ona mora sjediti naprijed.'],
  ['Voz je super.','Znam! Ima sirenu i niko te ne može preteći!',[['A škola?','Pa i strojovođa mora znati računati. Koliko ljudi, koliko mjesta. Znam tablicu do sedam.'],['Čuvaj se kod pruge.','Znam, mama mi rekla sto puta. Samo gledam s mosta.']]]],
  later:['Ej! Naučio sam tablicu do osam! Pitaj me nešto!'.replace('Naučio','{Naučio|Naučila}'),['Sedam puta osam?','Pedeset šest! To svi pitaju, to je najteže!'],['Bravo, majstore.'.replace('majstore','{majstore|majstorice}'),'Fala! Još devet i deset, a deset je lako.']]},
 {job:/srednjoško/,t:'Moram birati fakultet, a ne znam ni šta ću večerati. Svi pitaju, niko ne kaže šta oni misle.',a:[
  ['Šta voliš raditi?','To me niko nije pitao. ... Volim popravljati stvari. Radio, biciklo, bilo šta.'.replace('pitao','pitao'),[['Onda idi za tim.','Mašinski, možda. Hvala. Ozbiljno, ovo je prvi normalan razgovor o tome.'],['Od toga se živi.','Stvarno misliš? Reci to mom starom, on misli da su samo doktori ljudi.']]],
  ['Imaš još vremena.','Do juna. Zvuči dugo, a svi kažu da proleti.']],
  later:['{Razmišljao|Razmišljala} sam o onom što si rekao. Prijavljujem se na mašinski.'.replace('rekao','[rekao|rekla]'),['Bravo, sretno!','Hvala! Ako upišem, častim. Ako ne upišem, isto, samo jeftinije.'],['A šta kažu tvoji?','Mama plakala, stari šutio. Kod njega je to dobro.']]},
 {job:/penzion|pčelar/,t:'Otkad sam u penziji, dan mi je duži, a godina kraća. Objasni ti meni to.',a:[
  ['Čime puniš dan?','Bašta, hljeb, pa sjednem i gledam ko prolazi. Ti si mi danas četvrti s kojim sam pričao.'.replace('pričao','{pričao|pričala}'),[['A ko su prva tri?','Poštar, komšija i jedan mačor. Mačor me najbolje sluša.'],['Drago mi je da smo stali.','I meni. Mladi obično prođu ko voz kroz malu stanicu.']]],
  ['Fali li ti posao?','Posao ne. Fale ljudi. Onih deset minuta prije smjene, kad se svi smiju.']],
  later:['Eto tebe opet. Mačor te pozdravio, kaže da si dobar sagovornik.'.replace('dobar sagovornik','[dobar sagovornik|dobra sagovornica]'),['Pozdravi i ti njega.','Hoću, ako me primi. Od jutros je uvrijeđen, dao sam mu suhi hljeb.'.replace('dao','{dao|dala}')],['Jesi li danas izlazio?'.replace('izlazio','{izlazio|izlazila}'),'Jesam, do pekare i nazad. Dva semafora i tri razgovora. Pun dan.']]}
]
// ---- the season, the sky, the hour, the place ----
// s: season, w: weather, h: hours, at: places of people-talk.js
export const NOW=[
 {id:'zima1',s:'winter',who:'r',t:'Grijanje opet poskupjelo. {Naložio|Naložila} sam jednu sobu, pa se svi skupili ko nekad. Nije ni loše.',a:[
  ['Drva ili pelet?','Drva. Cijepam po malo svaki dan, ugrije me dva puta.'],['I kod mene jedna soba.','Eto, a kažu da se porodice rijetko viđaju. Samo zavrni radijator.']]},
 {id:'zima2',s:'winter',who:'dsr',w:'winter',t:'Kod dvorane se već sanka pola grada. Neko donio i poklopac od bureta, i taj ide najbrže.',a:[
  ['Idem i ja!','Čuvaj se krivine kod topole. Svake godine neko tamo ostavi rukavicu.'],['Samo da niko ne izleti na cestu.','I ja o tome mislim. Odrasli neka stoje dole i gledaju aute.']]},
 {id:'zima3',s:'winter',who:'o',w:'winter',t:'Trotoar niko nije posolio. Hodam ko po jajima, držim se za ogradu i razgovaram s njom.',a:[
  ['Hoćeš da te otpratim?','Neka, fala ti. Samo mi reci ima li leda dole kod prelaza.',[['Ima, idi okolo.','E, to mi vrijedi više od kapuljače. Idem okolo.'],['Nema, posoljeno je.','Neka je neko pametan i u ovom gradu.']]],['Zovi komunalno.','Zvao sam. Kažu da je so na putu. I ja sam na putu, pa klizim.'.replace('Zvao','{Zvao|Zvala}')]]},
 {id:'prolj1',s:'spring',who:'ro',t:'Procvjetala šljiva u komšiluku. Sad samo da ne udari mraz, pa da opet plačemo do jeseni.',a:[
  ['Prošle godine je udario.','Jest, u aprilu. Od deset stabala dvije tegle pekmeza. Čuvam jednu ko zlato.'],['Bit će dobra godina.','Iz tvojih usta. Ako rodi, dođi po gajbu, neću stići sve pobrati.']]},
 {id:'prolj2',s:'spring',who:'r',t:'Sadim luk i krompir ove sedmice. Leđa mi kažu nemoj, a zemlja kaže sad ili nikad.',a:[
  ['Kad je najbolje?','Kad se zemlja mrvi u ruci. Ako se lijepi, čekaj. To me naučila nana, a nju njena.'],['Mogao bih i ja nešto posaditi.'.replace('Mogao','[Mogao|Mogla]'),'Počni s mladim lukom, u saksiji na prozoru. Ne može ni naša opština da ga upropasti.']]},
 {id:'ljeto1',s:'summer',who:'r',h:[11,18],t:'Ovo sunce danas prži ko tava. Ko mora na asfalt, neka ide uz zid, tamo ima hlada.',a:[
  ['Idem na Modrac.','Ponesi vode i ne ulazi odmah, hladno je ispod. Svako ljeto neko misli da je riba.'],['Meni prija.','Prija do dva. Poslije dva prija samo gušterima.']]},
 {id:'ljeto2',s:'summer',who:'rs',h:[18,24],t:'Ljeti se vrate naši iz Njemačke i Austrije, pa na Bulevaru ne možeš proći od zagrljaja.',a:[
  ['Lijepo je kad je puno.','Jest. A onda dođe septembar, i čuješ vlastite korake.',[['Tebi neko ode?','Sestra. Svake godine kaže još jedna zima. Već jedanaest zima.'],['Zato treba izaći sad.','Tačno. Zato sam i {izašao|izašla}.']]],['I tablice svih boja.','Djeca broje. Neki dan {rekao|rekla} mi mali: tri Švicarca i jedan zalutali Danac.'.replace('{rekao|rekla} mi mali','kaže mi mali')]]},
 {id:'jesen1',s:'autumn',who:'ow',t:'Pečem paprike od subote. Cijela ulica miriše, a ja se perem dva puta i opet mirišem na ajvar.',a:[
  ['Koliko tegli?','Trideset i dvije. Dvanaest nama, a ostalo se samo razdijeli. Ne znam ni {sam|sama} kako.'],['Ima li za probu?','Kad se ohladi, donijet ću ti teglu. Samo vrati praznu, tegle su skuplje od paprike.']]},
 {id:'jesen2',s:'autumn',who:'r',t:'Magla i lišće, pa ujutro ne znaš gdje je trotoar, a gdje jarak. Pazi kad voziš.',a:[
  ['Vozim polako.','Kratka svjetla u magli, ne duga. Duga ti samo osvijetle zid od mlijeka.'],['Volim jesen.','I ja, od deset do četiri. Prije i poslije toga volim dekicu.']]},
 {id:'kisa1',w:'rain',who:'rowm',t:'Slivnik kod prelaza opet začepljen. Neki dan mi auto {uzeo|uzeo} pola lokve i meni je poklonio.'.replace('{uzeo|uzeo}','uzeo'),a:[
  ['Trebalo bi to prijaviti.','{Prijavio|Prijavila} sam. Došli, slikali, otišli. Sad imamo sliku začepljenog slivnika.'],['Vozači ne gledaju.','Gledaju, al ne vide. Kad ti voziš po kiši, uspori kraj ljudi, zlata vrijediš.',[['Hoću, obećavam.','Držim te za riječ.'],['Nije uvijek moguće.','Uvijek je moguće. Nije uvijek zgodno, to je druga stvar.']]]]},
 {id:'magla1',w:'cool',who:'row',t:'Ovakvo vrijeme ti se uvuče u kosti. {Obukao|Obukla} sam dva džempera i opet mi vjetar zna ime.',a:[
  ['Čaj i limun.','I kašika meda. Al meda od pčela, ne od one mašine iz marketa.'],['Bit će bolje do vikenda.','Tako kažu na televiziji. Komšijino koljeno kaže drugačije, a ono rjeđe griješi.']]},
 {id:'noc1',h:[22,5],who:'rm',t:'Noću se u ovom gradu sve čuje. Voz, pas iz drugog sokaka i nečija svađa oko daljinskog.',a:[
  ['Ne možeš spavati?','Ne mogu. Izađem, obiđem krug, i misli ostanu negdje kod semafora.',[['I meni to pomaže.','Onda ćemo se sretati. Klub besanih, članarina je jedan pozdrav.'],['Pričaj s nekim o tome.','Eto pričam s tobom. Već je lakše, života mi.']]],['Volim kad je mirno.','I ja. Danju grad pripada poslu, a noću nama što hodamo.']]},
 {id:'jutro1',h:[5,9],who:'rwm',t:'Ujutro prepoznaš ljude po hodu. Ko ide na posao, gleda u sat, ko se vraća, gleda u zemlju.',a:[
  ['A ja?','Ti gledaš u ljude. To je rijetko prije kafe.'],['Rani li svi ovdje?','Pekari, vozači i penzioneri. Pekari moraju, penzioneri ne znaju drugačije.']]},
 {id:'stanica1',at:'bus',who:'rso',t:'Autobus kasni. Red vožnje na stubu je iz vremena kad su autobusi bili narandžasti.',a:[
  ['Kuda putuješ?','Do Tuzle, u bolnicu, u posjetu. Nosim pidžamu i sok. Uvijek se nosi sok, ne znam zašto.',[['Nadam se da nije ozbiljno.','Žuč. Kaže da ga više nervira hrana nego operacija. Hvala što pitaš.'],['Pozdravi ga.','Hoću. Reći ću da ga je pozdravio cijeli grad, odmah će ustati.']]],['Doći će za pet minuta.','To mi je rekao i čovjek prije pet minuta. On je otišao pješke.']]},
 {id:'pijaca1',at:'market',who:'rwo',t:'Dolazim subotom na pijacu i kad mi ništa ne treba. Neko te uvijek upita za zdravlje.',a:[
  ['I šta na kraju kupiš?','Sir, i to uvijek kod iste žene. Ne pitaj kod koje, posvađat će se druge.'],['Jeftinije je u marketu.','Jest. Al u marketu mi niko nije {rekao|rekao} da sam smršao.'.replace('{rekao|rekao}','rekao').replace('smršao','{smršao|smršala}')]]},
 {id:'skola1',at:'school',who:'rw',t:'Čekam svoje iz škole. Pet minuta poslije zvona izlete ko voda iz crijeva.',a:[
  ['Voze li ovdje brzo?','Voze. Mi bismo htjeli dva ležeća i jednog policajca. Dobili smo znak, pa ga je neko udario.',[['Usporit ću kad vozim.','Hvala ti. Od srca. Neka te vide i drugi.'],['Djeca moraju paziti.','Moraju, al djeca su. Mi smo ti koji imamo kočnicu.']]],['Koji razred?','Treći. Zna sve o dinosaurima, a gdje mu je kapa, ne zna.']]},
 {id:'dzamija1',at:'mosque',who:'o',t:'Dođem malo ranije, sjednem u hlad i slušam vodu. Tu mi se dan posloži sam.',a:[
  ['Lijepo je ovdje.','Lijepo. I ko klanja i ko ne klanja, sjedi. Mir nikog ne pita odakle je.'],['Neću smetati.','Ne smetaš. Samo tiše koračaj, i to je sve što ovo mjesto traži.']]},
 {id:'kafa1',at:'cafe',who:'rm',t:'Dogovorili smo se u pet. Sad je pola šest i svi pišu da su krenuli. Krenuli iz kreveta.',a:[
  ['Možda su u gužvi.','U kojoj gužvi, tri ulice su nam dijele! Al dobro, kad dođu, oni plaćaju.'],['Čekaj ih još malo.','Hoću. Ko kasni, taj sluša moju priču o nogometu. Od početka.']]},
 {id:'bingo1',at:'bingo',who:'rw',t:'Došla sam po deterdžent, izašla s hranom za tri dana i jednom lopatom. Kome treba lopata u ovo doba?'.replace('Došla','{Došao|Došla}').replace('izašla','{izašao|izašla}'),a:[
  ['Bila na akciji?','Bila! Eto, ti razumiješ. Kod kuće me neće razumjeti.'],['Trebat će kad padne snijeg.','Tako ću i reći. Dugoročno planiranje.']]},
 {id:'trg1',at:'square',who:'ro',t:'Kad je na Trgu puno djece, fontana se i ne čuje. Kad je tiho, znaš da je škola ili kiša.',a:[
  ['Sjećaš li se trga prije?','Sjećam. Prašina, dvije klupe i sve isto društvo. Klupe su nove, društvo je malo tanje.'],['Volim ovdje sjediti.','Onda uzmi onu stranu, poslije četiri ima sunca, a ne puše.']]},
 {id:'auta1',who:'rmo',t:'Neki voze kroz centar ko da bježe od samih sebe. Zebra im je ukras.',a:[
  ['I ja znam prebrzo voziti.','Pošteno da priznaš. Samo se sjeti da iza svakog auta neko izviri, a ne vidi se.',[['Imaš pravo.','Znam da imam. Bilo bi mi draže da nemam.'],['Pazim ja.','Svi paze, dok ne zazvoni telefon.']]],['Treba više policije.','Treba više pameti. Policija ne može sjediti svakom na suvozaču.']]},
 {id:'djeca1',who:'d',t:'Napravili smo kućicu od kartona iza zgrade. Ima prozor i lozinku. Lozinku ne smijem reći.',a:[
  ['Ni slovo?','Dobro, počinje na P, a završava na ALAČINKE. Joj!'],['A kad padne kiša?','Onda imamo najlon! Amar je rekao da je to kao na Mjesecu.']]},
 {id:'djeca2',who:'d',s:'winter',t:'Mi smo napravili Snješka i stavili mu dedinu kapu. Sad dedo traži kapu, a mi šutimo.',a:[
  ['Vratite mu kapu.','Hoćemo, sutra. Snješko se mora naviknuti da je ćelav.'],['Neću ništa reći.','Ti si super! Dođi, možeš mu staviti nos.']]},
 {id:'mladi1',who:'s',t:'Svi pričaju ko će gdje poslije mature. Pola razreda već uči njemački, a drugima lažu da ne uče.',a:[
  ['A ti?','Ja učim, al volim ovdje. Je li to glupo?',[['Nije. Može i jedno i drugo.','Možda. Jezik ne zauzima mjesta u koferu, kaže nastavnica.'],['Ovdje te trebamo.','To mi još niko odrastao nije rekao. Zapamtit ću.']]],['Neka putuju, vratit će se.','Neki hoće. Bit će to neka lijepa, prazna učionica do tad.']]}
].filter(n=>n.t)

// ---- stories in parts ---- one part at a meeting, or the next when asked for it
export const STORIES=[
 {id:'fico',who:'m',title:'onom fići',parts:[
  ['Imao sam ja fiću, crvenog. Kupio ga od čovjeka koji je plakao kad je davao ključeve. Mislio sam, dobar glumac.',['A nije glumio?','Nije. Auto je imao rupu u podu. Žena je vidjela cestu i mislila da je to nova moda.'],['Koliko si platio?','Tri plate i jednog ovna. Ovna su mi poslije vratili, bio je neposlušan.']],
  ['Dakle, taj fićo. Krenemo mi na more, nas petero, i na Ivan sedlu on stane. Ni naprijed, ni nazad.',['I šta ste uradili?','Gurali. Naišao kamion pun lubenica, pa nas vukao do Konjica. Platili smo pjesmom.'],['Petero u fići?','Šestero, ako računaš punicu u svakom razgovoru.']],
  ['Kraj priče o fići: prodao sam ga devedesete momku iz Đurđevika. I znaš šta? Plakao sam kad sam davao ključeve.',['Znači nije bio glumac.','Nije. Tek tad sam mu povjerovao. Eto, nekad ti treba dvadeset godina da nekog shvatiš.'],['Vozi li se još?','Vidio sam ga lani, u nečijoj bašti. Crven, a u njemu kokoške. I dalje puno putnika.']]]},
 {id:'pismo',who:'w',title:'onom pismu',parts:[
  ['Našla sam u starom ormaru pismo. Nije otvoreno. Rukopis lijep, a pečat iz šezdeset i osme.',['Čije je?','Na njemu piše ime moje sestre. A ona ga nikad nije vidjela, sigurna sam.'],['Jesi li ga otvorila?','Nisam. Tuđe pismo se ne otvara, pa makar ležalo i pola vijeka.']],
  ['Zvala sam sestru zbog onog pisma. Šutjela je na telefonu, pa pitala samo: je li plava tinta?',['I jeste li plava?'.replace('jeste li','je li'),'Plava je. Kaže, znala sam da će pisati. Mislila je da ju je zaboravio.'],['Zna li ko ga je sakrio?','Zna. Naša mati. Nije htjela da ide daleko. Sad se više nema na koga ljutiti.']],
  ['Sestra došla iz Zenice i otvorila pismo za mojim stolom. Pet redova. Pitao ju je hoće li ga čekati do proljeća.',['Šta je rekla?','Nasmijala se. Kaže: pa čekala sam, samo nisam znala koga.'],['Je li on živ?','Jest, u Banovićima, udovac. Idu na kafu u nedjelju. Imaju sedamdeset i šest godina, da se zna.']]]},
 {id:'pas',who:'r',title:'onom psu sa stanice',parts:[
  ['Na stanici ima pas koji svako jutro isprati prvi autobus za Tuzlu. Sjedne, gleda, i kad krene, on se okrene i ode.',['Čiji je?','Ničiji i svačiji. Vozači ga zovu Kondukter. Ima i svoju zdjelu iza kioska.'],['Zašto to radi?','Kažu da je neko tim autobusom otišao. A pas ne zna za bolje karte.']],
  ['Sjećaš se psa što ga zovu Kondukter? Neku noć ga nije bilo, pa ga je tražilo pola stanice s baterijama.',['Jeste li ga našli?','Kod vatrogasaca. Spavao na crijevu, ko gospodin. Vratili ga autom, s rotacijom.'],['Lijepo da se neko brine.','Vidiš, posvađa se cijela stanica oko parkinga, al oko psa nikad.']],
  ['Za onog Konduktera: došla neka djevojka iz Graza, sjela na klupu, a on joj stavio glavu na koljeno i nije se pomakao.',['To je bila ona?','Ona. Dvije godine je štedjela da dođe po njega. Vozač zaustavio polazak, svi plakali.'],['Odveo se iz grada?'.replace('Odveo se','Je li otišao'),'Otišao. Prvim autobusom za Tuzlu. A zdjelu smo ostavili, da se zna čija je.']]]},
 {id:'harmonika',who:'m',title:'onoj harmonici',parts:[
  ['Babo mi je ostavio harmoniku, a ja ne znam ni dugmad pobrojati. Stoji na ormaru i gleda me.',['Nauči svirati.','U mojim godinama? Prsti su mi za lopatu, ne za sevdalinku. ... Al razmišljam.'],['Prodaj je.','Nudili su mi. Kad {je|je} čovjek otvorio kofer, zamirisala na babin duhan. Zatvorio sam ga.'.replace('{je|je}','je')]],
  ['Počeo sam ići na časove harmonike. Učitelj ima sedamnaest godina, a zove me kolega.',['Kako ide?','Znam jednu pjesmu i pola druge. Komšija kuca u zid, al ko da kuca u ritmu.'],['Svaka čast.','Nemoj još. Čekaj da čuješ. Mačka mi se odselila na sprat.']],
  ['Sviro sam na bajramskom ručku onu babinu. Pogriješio tri puta, i niko nije primijetio, svi gledali u tanjir.'.replace('Sviro','Svirao'),['Zašto u tanjir?','Zato što se ne plače za stolom. Majka mi poslije stavila ruku na harmoniku, i to je bilo to.'],['Hoćeš li nastaviti?','Hoću. Sad učim drugu. Komšija više ne kuca, nego naručuje.']]]},
 {id:'krov',who:'w',title:'onom krovu',parts:[
  ['Kiša mi dvije godine kaplje u hodnik. Tri majstora gledala krov, i svaki rekao da je onaj prije njega budala.',['I ko je kriv?','Izgleda ja, jer sam ih zvala. Kanta mi je sad dio namještaja.'],['Pitaj komšije.','{Pitala|Pitala} sam. Njima ne kaplje, pa misle da izmišljam.'.replace('{Pitala|Pitala}','Pitala')]],
  ['Sjećaš se mog krova? Popela sam se sama. Djeca vrištala, a ja našla jedan jedini crijep, napukao ko tanjir.',['Sama na krov?!','Vezala se konopcem za dimnjak. Muž bi umro od straha da nije na baušteli u Beču.'],['I to je bilo sve?','Sve! Dvije godine, tri majstora, a rupa ko dlan.']],
  ['Otkad sam popravila krov, zovu me žene iz ulice da i njima pogledam. Naplaćujem kafom i kolačem.',['Otvori firmu.','Kćerka mi već crta reklamu. Piše: Krovopokrivačica, bez izgovora.'],['Muž ponosan?','Kad sam mu poslala sliku, pet minuta tipkao. Onda došlo samo: vežem ti se za te noge.'.replace('vežem ti se za te noge','svaka čast, i siđi dole')]]]},
 {id:'utakmica',who:'sm',title:'onoj utakmici',parts:[
  ['Igramo protiv Đurđevika u nedjelju. Nemamo golmana, slomio prst na vratima od frižidera.',['Na frižideru?','U dva ujutro, išao po sutlijaš. Sad mu cijela ekipa nosi sutlijaš, da ga ne zaboravi.'],['Stani ti na gol.','Ja? Zadnji put sam {primio|primila} osam. Od toga dva od svojih.']],
  ['Bila utakmica s Đurđevikom. Na golu nam stajao vozač autobusa, u radnim cipelama.',['I koliko ste primili?','Jedan! Odbranio penal, a poslije pogledao na sat i rekao da ima polazak u šest.'],['Jeste li pobijedili?','Dva jedan. Prvi put u četiri godine. Trener otišao iza svlačionice da ga niko ne vidi.']],
  ['Znaš onog vozača što nam je branio? Zvali su ga da potpiše. On pitao ima li pauza za užinu.',['I potpisao je?','Jest. Trenira srijedom, a petkom vozi noćnu. Na dresu mu piše Zadnji polazak.'],['Bolji je od vas?','Čitav život gleda ko će utrčati pred njega. To ti je najbolji trening.']]]}
]

// ---- advice ---- the player asks, the answer goes with who is asked
export const ADVICE=[
 {q:'S kim se posvađati, a s kim ne?',who:'or',t:'Sa komšijom nikad. S njim dijeliš zid, a zid ne možeš prodati. Sa šefom samo kad imaš drugi posao.'},
 {q:'Gdje da jedem u gradu?',who:'rsd',t:'Gdje vidiš radnike u jedan sat, tu uđi. Oni nemaju ni para ni vremena za lošu hranu.'},
 {q:'Kako da upoznam ljude ovdje?',who:'rwos',t:'Sjedni dva puta na isto mjesto u isto vrijeme. Treći put te već pitaju čiji si.'},
 {q:'Kako da zaradim koju marku?',who:'rmo',t:'Pitaj ljude treba li im šta. Pola grada nešto čeka, a drugi dio ima auto. Budi ti taj s autom.'},
 {q:'Kako se smiri policija?',who:'rms',t:'Stani i razgovaraj, za sitnice bude kazna i gotovo. Ko bježi, taj im tek postane zanimljiv.'},
 {q:'Šta da radim kad pogriješim?',who:'owr',t:'Odeš i kažeš. Prvi minut je najgori, a poslije se ispostavi da su i oni jednom isto.'},
 {q:'Koja je tajna dugog života?',who:'od',t:'Ne sjedi dugo, ne ljuti se dugo i ne jedi poslije osam. Ja poštujem dva od tri.'}
]
// What a child says to all of it.
export const CHILD_ADVICE='Mama kaže da uvijek treba reći istinu i obući čarape. Ja mislim da je dosta i čarape.'
// ---- what stands between them ---- t: first words, by how often. a: the answers.
// Something stands between the two: a car of the player that was too close.
export const GRUDGE={
 near:{t:['Nije li to bio tvoj auto što me umalo nije pokupio? Osjetio sam retrovizor!'.replace('Osjetio','{Osjetio|Osjetila}')],a:[
  ['Jest, izvini. Uplašio sam se i ja.'.replace('Uplašio','[Uplašio|Uplašila]'),'Dobro je dok se plašiš. Kad se prestaneš plašiti, ostavi ključeve.',null,'sorry']]}
}
// Somebody of flesh and blood came into the town (joined).
export const JOINED=['Vidim novo lice u gradu, zove se {n}. Hoda okolo i sve zagleda. Je li ti to društvo?',['Znam, idemo zajedno.','Onda mu pokaži Bulevar predveče. To je naš muzej, samo živ.'.replace('mu pokaži','pokaži')],['Ne znam ko je.','Pa pozdravi! Tako su i s tobom počeli.']]
// What the player can say besides the answers above. Not recorded either.
export const LABELS={work:'Kako ide posao?',schoolwork:'Kako je u školi?',advice:'Treba mi savjet.',now:'Kako ti je ovih dana?',more:'Šta je dalje bilo s {t}?',warm:'Drago mi je da smo pričali.'}
export const COLDA=[['Žao mi je zbog svega.','Riječi su lake. Al eto, bar si [došao|došla] da ih kažeš. Vidjet ćemo.',null,'sorry'],['Dobro, neću smetati.','Neka. Prijatno.',null,'end']]
export const WARMED=['I meni. Navrati opet, znaš gdje me nađeš.','Lijepo je kad neko stane i pita. Čuvaj se.']
export const COLD=['Nemam ja s tobom šta pričati.','Danas ne pričam s tobom. Možda kad se dogovorimo oko onog od prije.']

// Every sentence that nobody has recorded yet, for whoever makes the recordings. who: kind of speaker.
export function newLines(){
 const out=new Map(),add=(t,who)=>{if(typeof t==='string'&&/\p{L}{2}/u.test(t)&&!out.has(t))out.set(t,{text:t,who,recorded:false})}
 const rows=(list,who)=>{for(const [label,reply,more] of list||[]){add(label,'igrac');add(reply,who);if(Array.isArray(more))rows(more,who)}}
 const part=(list,who)=>{add(list[0],who);rows(list.slice(1),who)}
 for(const w of WORK){const who=String(w.job).slice(1,-1);add(w.t,who);rows(w.a,who);if(w.later)part(w.later,who)}
 for(const n of NOW){add(n.t,n.who);rows(n.a,n.who)}
 for(const s of STORIES)for(const p of s.parts)part(p,s.who)
 for(const a of ADVICE){add(a.q,'igrac');add(a.t,a.who)}add(CHILD_ADVICE,'d')
 for(const g of Object.values(GRUDGE)){for(const t of g.t)add(t,'r');rows(g.a,'r')}
 part(JOINED,'r');rows(COLDA,'r')
 for(const t of Object.values(LABELS))add(t,'igrac');for(const l of [WARMED,COLD])for(const t of l)add(t,'r')
 return [...out.values()]
}
