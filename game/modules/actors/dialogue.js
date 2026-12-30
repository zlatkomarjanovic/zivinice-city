// Talks with the player: somebody says something, the player picks an answer, the answer
// has a consequence. What is said comes from the person (residents.js), from what the town
// has seen lately (NEWS) and from the hour. Nobody forgets: who was met, what was told.
//   const talks=createTalks({hour,when,at,recall})
//   const s=talks.open(actor)      s.text, s.line (recorded sentence or null), s.options
//   s.choose(k)                    the next sentence, s.over once the talk has ended
import {choose,lineOf,placesAt,roleFor,ROLES} from './people-talk.js'
import {VOICES} from './sound-files.js'
import {createMind} from './folk-mind.js'
import {RESIDENTS,saidId,resident,identity,whereWords,nextWords,doing} from './residents.js'
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
// [about whom, what is told, [your answer, reply]...]
export const NEWS=[
 ['bakir','Jesi čuo šta je bilo u Aveniji? Bakir prevrnuo cijelu tacnu, limunada završila Adnanu u krilu!',['Nisam! I šta je Adnan rekao?','Ništa, samo sjedio mokar i gledao u daljinu. Ko u filmu.'],['Čuo sam već, cijeli grad priča.','Eto, a kažu da nam treba internet.']],
 ['ismet','Ismet sinoć u Meraku pjevao do ponoći. Treću strofu izmislio, a svi pjevali s njim.',['Zna li je iko pravu?','Zna Hazim, ali on se samo smijao u čašu.'],['Šteta što nisam bio.','U petak opet. Dođi ranije, stolice idu ko vruć burek.']],
 ['emir','Emiru se rodila kćerka, Nejra. Čovjek hoda gradom i svakom pokazuje istu sliku.',['Baš lijepo.','Lijepo, samo vidi mu podočnjake. Zaspao je na merdevinama.'],['Vidio sam sliku, dvaput.','Samo dvaput? Meni je poslao i video kako kiše.']],
 ['nermina','Edin u prodavnici svaki dan kupuje sijalice, a uvijek na Nermininoj kasi. Šta misliš, zašto?',['Zaljubljen je.','Svi znaju osim njih dvoje. Tako to uvijek bude.'],['Možda mu pregorijevaju.','Trideset sijalica mjesečno? To bi se vidjelo s Konjuha.']],
 ['mujo','Mujo i Ismet se opet posvađali oko šaha. Pa zajedno otišli na kafu da se nastave svađati.',['Ko vodi?','Po Muji Mujo, po Ismetu Ismet. Bilježnicu niko nije vidio.'],['To je prijateljstvo.','Četrdeset godina. Brak ti toliko ne traje.']],
 ['zlatko','Zlatko hoda i broji prozore na zgradama. Kaže pravi cijeli grad na računaru.',['Vidio sam ga, i mene će nacrtati.','Reci mu da ti skine koju kilu, kad već crta.'],['Čudan lik.','Čudan, al ako mi nacrta fasadu, možda je opština i okreči.']],
 ['hasna','Hasnina mačka već treći dan na drvetu. Bakir se popeo po nju, pa su onda skidali Bakira.',['Je li dobro?','Mačka odlično. Bakir hoda malo ukoso.'],['Zašto ne siđe?','Fata joj baca salamu kroz prozor. Ni ja ne bih sišao.']],
 ['amar','U petak je priredba u školi. Amar glumi drvo, kažu da će svi plakati.',['Doći ću.','Dođi ranije i ponesi maramice. Prošle godine je zvijezda pala s bine.'],['Drvo? Baš uloga.','Nemoj to reći pred Amrom. Ona kaže da je drvo glavno.']],
 ['selma','Damir zadržao autobus dok Selma nije dotrčala. Cijeli bus tapšao, a nju stid.',['Lijepo od njega.','Jest. A kad ja trčim, vozač ko da gleda film.'],['Kasni li ona stalno?','Uči do tri ujutro. U petak ima ispit, svi znamo, i oni u Tuzli.']],
 ['kiki','Vidiš li ti onog Kikija? Nekad je igrao lijevo krilo ko niko. Šteta je to gledati.',['Može li mu se pomoći?','Može. Zehra mu da jesti, a on se zastidi. Nemoj proći pored njega ko pored klupe.'],['Znam, pričao sam s njim.','Neka si. Većina samo gleda u telefon dok ne prođe.']],
 ['dzoni','Čuvaj se iza zgrada predveče, tamo ti stoji onaj Džoni. Uvijek nekog čeka.',['Koga čeka?','Ne znam i ne želim znati. Djeci sam rekla... rekli smo svi, da idu okolo.'],['Ne bojim se ja.','Ne treba se bojati. Treba samo proći i ne zastajkivati.']],
 ['sjena','Hoda po gradu neki s kapuljačom, ide ti za petama i ništa ne kaže. Je li i tebe pratio?',['Jest! Šta hoće?','Niko ne zna. Kemal ga upitao, a on njega pitao koliko je sati.'],['Nije još.','Kad te bude pratio, samo se okreni i pitaj šta hoće. Odmah skrene.']],
 ['zeka','Zeka mi prodavao sat na kojem piše Rollex. S dva l. Kaže rijetka serija.',['Jesi kupio?','Bože sačuvaj! ... Dobro, pitao sam za cijenu.'],['I mene je pratio zbog toga.','Prati svakog ko polako hoda. Hodaj brže, to je recept.']],
 ['almir','Almir napravio malom krevet ko auto. Sad se dijete budi u tri i traži da toči gorivo.',['Haha, genijalno.','Genijalno dok nije tvoje dijete.'],['Vrijedne ruke.','Zlatne. I meni je popravio vrata, i nije htio ni marke, samo kafu.']],
 ['jasmina','Neko vratio Jasmini knjigu nakon devetnaest godina. Pogodi o čemu je knjiga.',['O upravljanju vremenom?','Jest! Ti si već čuo! Ovaj grad ne može čuvati ni vic.'],['O čemu?','O upravljanju vremenom. Nije je pročitao, naravno.']],
 ['fata','Fata danas pekla pitu, miriše do Bulevara. Ko god prođe, mora sjesti.',['Idem i ja da prođem.','Samo polako i izgledaj gladno. To je cijela tajna.'],['I mene je tjerala da jedem.','Znači zavolila te. Od nas otalih traži da operemo tanjir.']]
]
// Something everybody could say, by kind of person: [who, words, answers]. who: d child, s pupil,
// o elder, r any grown-up, w woman, m man.
const SMALL=[
 ['d','Znaš li ti skočiti preko one lokve bez zaleta? Ja znam!',['Pokaži.','Ne sad, imam nove patike! Mama bi me ubila.'],['Ne smijem ni probati.','Ma smiješ! Samo reci da te neko gurnuo, ja tako.']],
 ['d','Ako nađem još tri sličice, dobijem cijeli album. Imaš li ti sličica?',['Nemam više.','Šteta. Odrasli uvijek sve dobre stvari bace.'],['Imam jednu, ali je stara.','Stare su najbolje! Kad je doneseš, dat ću ti dvije za nju!']],
 ['s','Danas nam odgođen test, znači imam još dan da ne učim.',['Bolje uči.','Zvučiš ko razrednik. Okej, pola sata. Sutra.'],['Pametan plan.','Napokon neko ko me razumije!']],
 ['s','Idemo poslije na Bulevar, pa krug, pa opet Bulevar. Šta drugo da radimo?',['Idite na Modrac.','Ko će nas voziti? Ti imaš auto? Šalim se. Osim ako imaš.'],['I mi smo isto tako.','Znači nismo mi krivi, to je nasljedno.']],
 ['o','Nekad si na ovoj ulici čuo konja, pa onda auto. Sad čuješ auto, pa auto.',['Je li bilo bolje?','Nije bilo bolje, bili smo mlađi. To ljudi pomiješaju.'],['A šta je bilo na mjestu zgrada?','Livada i jedna krava, Šarulja. Sve smo je znali po imenu.']],
 ['o','Sinovi mi u Njemačkoj, zovu na video. Vide mi samo čelo, a ja njima plafon.',['Okrenite telefon malo dolje.','Unuka mi isto kaže. Al ja mislim da je njima ljepše čelo.'],['Kad dolaze?','Na ljeto, ako Bog da. Već sam sofru u glavi postavio.']],
 ['w','Rekla sam sebi samo hljeb, a evo me s dvije kese i saksijom. Ne pitaj za saksiju.',['Šta je u saksiji?','Zasad zemlja i nada.'],['Daj da ponesem.','Hvala ti! Ima još kavaljera u Živinicama, reći ću komšinici.']],
 ['w','Kćerka mi hoće da se vjenča u ljeto, a ja još nisam oprala prozore.',['Čestitam!','Hvala! Mladić dobar, samo tih. A kod nas tih ne može dugo ostati.'],['Kakve veze imaju prozori?','Sinko, prijatelji dolaze. Prozori su prvo što gledaju.']],
 ['m','Komšija kosi travu nedjeljom u sedam. Ja mu u ponedjeljak bušim zid. I tako se volimo.',['Popričajte.','Pričamo, svaki dan. Samo o tome nikad.'],['Pravedno.','Eto! Žena kaže da smo oboje djeca. U pravu je.']],
 ['m','Ako popravim onaj kran, žena će tražiti i pločice. Zato ja kran samo gledam.',['Mudro.','Dvadeset godina braka, prijatelju. Curi, al drži mir.'],['Popravi ga, nije teško.','Nemoj to pred njom ponoviti!']],
 ['r','Jesi li čuo da će iduće sedmice opet kopati ulicu? Tek su je zakrpili.',['Šta kopaju?','Traže ono što su zakopali prošli put.'],['Nek kopaju, bit će bolje.','Optimista. Dođi za mjesec dana na ovo isto mjesto.']],
 ['r','Sanjao sam da sam našao parking odmah ispred zgrade. Probudio se sretan.',['Znak je to.','Znak da treba prodati auto i kupiti biciklo.'],['To se ne dešava.','Zato i jeste san.']],
 ['r','Išao bih na Konjuh za vikend, da malo čujem kako šuti. Ideš li ti kad na planinu?',['Idem, volim.','Onda se vidimo gore. Ko prvi stigne, pristavlja kafu.'],['Rijetko, nemam kad.','Niko nema, a planina čeka. Strpljiva je ona.']],
 ['r','Bio sam na Modracu juče. Tri ribe i jedna hladovina, a dobio sam i sunčanicu.',['Koliko su velike?','Ovolike. ... Dobro, ovolike. Nemoj me tako gledati.'],['Povedi me idući put.','Može, al ti nosiš stolice.']]
]
// Recorded sentences that people like to talk on about: id, then answers.
const SPOKEN={
 'razgovor-06':[['Daj da pogledam.','Evo ga. Ne diraj crveno, tad mi zove hitnu.'],['I moji su takvi.','Eto, a mi smo sa žicom i lončićem pričali do Đurđevika.']],
 'razgovor-07':[['Ko je najbolji?','Ja. A svako za stolom će ti reći isto.'],['Mogu li i ja?','Sjedi. Ali ko izgubi, plaća čaj.']],
 'razgovor-10':[['I šta se vidi danas?','Dvoje se posvadilo, jedno se pomirilo. Taman za prvi dnevnik.'],['Smijem li sjesti?','Smiješ, nije klupa moja. Samo je pola moja.']],
 'razgovor-12':[['Fale li ti?','Fale, al kad ih čujem da su dobro, i ja budem dobro.'],['Dođu li često?','Za Bajram i na ljeto. Tad ova kuća diše.']],
 'razgovor-13':[['Odmori malo.','Odmorit ću kad se proda. Hoćeš ti kupiti, pa da odmorim ranije?'],['Svaka ti čast.','Hvala, srećo. To mi danas prvi kaže.']],
 'razgovor-15':[['Šta studira?','Farmaciju! Bit će apotekarka, a ja ću dobijati kreme.'],['Čestitam!','Hvala ti. Svaka ova gajba joj je po jedna knjiga.']],
 'razgovor-21':[['Onda, pola cijene?','Ooo, polako! Prvo se pitamo za zdravlje.'],['Ne znam se cjenkati.','Lako je. Uzdahneš, kreneš, i čekaš da te vratim.']],
 'razgovor-26':[['Istina, sve skuplje.','Hljeb, struja, sve. Samo savjeti još besplatni.'],['Snađemo se nekako.','Moramo. Zato ja više kuham, a manje kupujem.']],
 'razgovor-29':[['Ostavi i meni.','Dođi oko sedam! Ako kasniš, bit će samo tepsija.'],['S lukom ili bez?','Bez luka to nije krompiruša, nego nesporazum.']],
 'razgovor-34':[['Šta ja kupujem?','Ti si hljeb, sir i nešto što nisi planirao.'],['To je malo strašno.','Ma kakvi. Samo se pravi da ne vidiš koliko ko uzme čokolade.']],
 'razgovor-38':[['Kakav hoće?','Crveni. Kaže da crveni idu brže.'],['Obećanje je obećanje.','Znam, on me podsjeti svako jutro u šest.']],
 'razgovor-42':[['Sačuvaj jedan zid.','Rekla sam isto! Odredili smo joj hodnik, a ona ga već popunila.'],['Možda bude umjetnica.','Možda. Za sad bojim, a ona kritikuje.']],
 'razgovor-47':[['A rupe?','Rupe obilazim po sjećanju. Znam ih bolje od rodbine.'],['Dobar je.','Znam! Hvala! Reci to i mom starom.']],
 'razgovor-49':[['Neću mu reći.','Legendo. Ako pita, dobio sam ih na poklon.'],['Saznat će.','Znam. Zato perem i njegov auto ove sedmice.']],
 'razgovor-51':[['Moj malo škripi.','Kad kočiš ili kad skrećeš? Ako oboje, odmah dođi.'],['Radio pomaže.','Pomaže meni, naplatim duplo.']],
 'razgovor-56':[['I koliko kasniš?','Relativno. Oni znaju da je moje pet minuta drugačije.'],['Svi smo takvi.','Eto, napokon razumijevanje!']],
 'razgovor-61':[['Znam!','Lažeš! Pokaži! ... Ma dobro, vjerujem ti malo.'],['Ne znam.','Ja mogu do onog stuba. Skoro.']],
 'razgovor-62':[['Čija je ograda?','Od onog dede što kaže da neće vratiti, pa uvijek vrati.'],['Idem ja po nju.','Stvarno?! Ti si najbolji!']],
 'razgovor-68':[['Kakva je?','Siva i debela. Kad spava, izgleda ko papuča.'],['Lijepo ime.','Zato što je bila mala kad smo je našli. Sad je cijeli hljeb.']],
 'razgovor-74':[['Pokaži.','Vidi! Jedan, dva, tri... dobro, nisam se zagrijala.'],['Znao sam to nekad.','Pa probaj! Odrasli isto smiju skakati.']],
 'razgovor-77':[['Sutra je test?','Kako znaš?! Jesi ti iz škole?'],['I ja sam tako.','I šta je bilo s tobom? Nemoj mi reći, bojim se.']],
 'razgovor-80':[['I klupa se grije.','E to ću reći treneru. Grijač klupe, to je pozicija.'],['Doći će prilika.','Doći će. Samo da onaj visoki dobije prehladu.']],
 'razgovor-81':[['Neću reći.','Hvala! Popravit ću do srijede, mama ne mora znati.'],['Iz čega?','Iz geografije. Pomiješala sam Drinu i Dunav. Obje mokre!']],
 'razgovor-82':[['Javi mu se ti.','Ja?! Nikad! ... Šta da napišem?'],['Možda spava.','U pet popodne? Ako spava, ne zaslužuje me.']],
 'razgovor-90':[['Šta te đaci nauče?','Da na svako pitanje postoje tri odgovora, a četvrti je najsmješniji.'],['Hvala vam za to.','Hvala tebi. To se čuje jednom godišnje, i to pogrešnog dana.']],
 'razgovor-94':[['Prepoznate li ih?','Po osmijehu. Brade me zbune, ali osmijeh ostane.'],['Sigurno ste bili strogi.','Strogo sam gledala. Iznutra sam se smijala.']],
 'razgovor-98':[['Kako se zove najveća?','Direktor. Velika je i ne radi ništa.'],['Žao mi autobusa.','I meni. On ne može na bolovanje.']],
 'razgovor-105':[['Sretno!','Hvala! Ako padnem s nogu prije petka, reci im da sam znala.'],['Odspavaj.','Hoću, čim naučim još četrdeset strana.']],
 'razgovor-109':[['Šta poslije?','Posao ovdje, ako ga bude. Ne bih u bijeli svijet.'],['Možeš ti to.','Hvala ti. Zapisat ću to iznad stola.']],
 'razgovor-114':[['Ne dosadi?','Put je isti, ljudi nisu. Svaki dan sretnem nekog kao tebe.'],['To je lijepo.','Lijepo je dok te noge slušaju. Čuvaj svoje.']],
 'razgovor-116':[['Koje sorte?','Kožara i petrovača. Prva za zimu, druga za radost.'],['Baš plemenito.','Meni je djed sadio, ja jeo. Sad je red na meni.']],
 'razgovor-122':[['Čestitam!','Hvala, brate. Mala je ko lubenica, a glasna ko utakmica.'],['Izdrži.','Izdržat ću. Kad se nasmije, zaboravim da nisam spavao.']],
 'razgovor-125':[['Kakva pita?','Zeljanica. I sirnica. I malo burek, da se ne uvrijedi.'],['Hvala, nano.','Nemoj hvala, nego dođi. Hvala se ne jede.']],
 'razgovor-126':[['Naš, živinički.','Znala sam! Po ušima vidim. Nemoj se ljutiti, lijepe su.'],['Ne biste znali.','Sine, ja sve znam. Samo reci kako ti se zove dedo.']],
 'razgovor-134':[['Pazi da ne zaspiš.','Ne mogu, putnici pričaju. To je bolje od kafe.'],['Koliko još danas?','Dok ne postane gluho. Oko deset.']],
 'razgovor-138':[['Koja je najbolja?','Ne mogu reći, povjerljivo. Al imala je mladu, tetku i kombi.'],['Treba da pišeš knjigu.','Žena to isto kaže. Al ko će onda voziti?']],
 'razgovor-141':[['Hrčeš, sigurno.','I ti na njenoj strani! Ko te poslao?'],['Snimi se.','Snimila me ona. Zvuči ko bager, al ja kažem da je montaža.']],
 'razgovor-143':[['Dug dan?','Dug, a cipele uske. Najgora kombinacija.'],['Još malo.','Još malo, tako govorim od ponedjeljka.']]
}
const recorded=new Map(Object.entries(SPOKEN).map(([id,answers])=>[id,answers]).filter(([id])=>lineOf(id)))
// The sentences of the residents that have a recording, with its length.
const own=new Map(VOICES.filter(r=>r.id.startsWith('r-')).map(r=>[r.id,r]))
export function ownLine(key,text){const r=own.get(saidId(key,text));return r?{id:r.id,text,speaker:r.speaker,seconds:r.takes[0].seconds}:null}
export const spokenIds=[...recorded.keys()]
const f=(a,m,w)=>a.sex==='f'?w:m
// Everything the player can say. The recordings (sound/resident-lines.mjs) are made from
// this list, so an answer added anywhere above is missing there until it is recorded.
export const ME='igrac'
export function playerLines(){
 const all=new Set(),rows=r=>{for(const [label,,more] of r||[]){all.add(label);if(Array.isArray(more))rows(more)}}
 for(const n of NEWS)rows(n.slice(2));for(const n of SMALL)rows(n.slice(2));for(const v of Object.values(SPOKEN))rows(v)
 for(const p of RESIDENTS){for(const q of p.q||[])rows(q.slice(1));if(!p.shady)all.add('Gdje je sad '+p.name+'?')}
 for(const t of ['Idem ja.','Ćao!','Moram ići. Vidimo se.','Nego, drugo sam htio pitati.','Šta još hoćeš?','Opet ti?','Šta hoćeš?','Jesi li dobro?','Ima li još šta?','Šta ima novo?','Kako si?','Kako ste, kako zdravlje?','Kako si, šta radiš?','Kud si krenuo?','Kud si krenula?','Kud ste krenuli?'])all.add(t)
 return [...all]
}
// ---- what a voice of the street can say ----
// Everybody without a story of their own speaks with one of the 24 roles. Each role has a
// small set of its own, complete for a whole talk, so that nothing is said that nobody has
// recorded: greeting, mood, way, one thing of its own, one from the town and its answers.
const byRole=new Map(ROLES.map((r,i)=>[r.id,cardOf(r,i)]))
function cardOf(r,i){
 const m=r.sex!=='f',g=(a,b)=>m?a:b,kid=r.age<13,pupil=!kid&&r.age<19,old=r.age>=60,type=kid?'d':pupil?'s':old?'o':m?'m':'w'
 // Words that only a man or only a woman can say.
 const fits=t=>m?!/Rekla sam|sam rekla/.test(t):!/Sanjao sam|Išao bih|Bio sam|sam postavio|sofru u glavi|pitao sam/.test(t)
 const pick=(rows,n)=>rows.length?rows[n%rows.length]:null,text=r=>JSON.stringify(r)
 const small=pick(SMALL.map((n,k)=>[k,n]).filter(([,n])=>(n[0]===type||n[0]==='r'&&!kid&&!pupil)&&fits(text(n))),i),news=pick(NEWS.map((n,k)=>[k,n]).filter(([k,n])=>!(kid&&k>8)&&fits(text(n))),i*5+3)
 return {
  hello:h=>kid?'Zdravo!':h<10?'Dobro jutro!':h>=19?'Dobro veče!':'Dobar dan!',
  again:kid?'O, opet ti! Hoćeš da se igramo?':old?'O, eto nama i tebe. Šta ima?':['Opet se mi srećemo! Mali je ovo grad.','Eto te! Taman sam na tebe '+g('mislio','mislila')+'.','Ej, šta ima? Dugo te nema, cijeli sat.'][i%3],
  bye:h=>kid?'Ćaooo!':h>=21?'Laku noć, čuvaj se.':old?'Hajde, sinko, sretno ti bilo.':['Ajd, vidimo se.','Hajde, prijatno!','Pozdravi kod kuće.','Čujemo se!'][i%4],
  ask:kid?'Pitaj!':'Reci, slušam te.',
  dry:kid?'Ne znam više ništa novo!':g('Sve sam ti ispričao, sad ti meni nešto.','Sve sam ti ispričala, sad ti meni nešto.'),
  mood:w=>kid?['Dobro! Nemam zadaće!','Super, idem na igralište!'][i%2]:w==='rain'?g('Mokar, al živ. ','Mokra, al živa. ')+'Ova kiša ne zna kad je dosta.':w==='winter'?'Dobro, samo mi se nos smrznuo.':r.id==='s01'?'Trčim od stola do stola, al ne žalim se.':old?['Hvala Bogu, guramo. Koljeno zna kad će kiša, ja ne.','Dobro, sinko, dok ima s kim popričati.','Polako. Sve je polako, pa i stigne.'][i%3]:['Dobro, evo, malo zraka uhvatim.','Kako-tako. Plata mala, društvo dobro.','Dobro sam, hvala što pitaš. Rijetko ko pita.'][i%3],
  way:(h,at)=>kid?'Na igralište, pa kući.':at==='work'?'Nigdje, na poslu sam. Ovdje me uvijek možeš naći.':at==='cafe'?'Nigdje još, dok ne popijem kafu do kraja.':at==='errand'?'Imam nešto obaviti, pa kući.':h<11?'Po hljeb i novine.':h<17?'Kući na ručak.':'Malo da prošetam, pa kući.',
  topics:[small&&['s'+small[0],small[1][1],small[1].slice(2)],news&&['n'+news[0],news[1][1],news[1].slice(2)]].filter(Boolean)
 }
}
const HOURS=[...Array(24).keys()]
// All of it, and the answers to the recorded sentences of the role: for the recording.
export function streetLines(role){
 const c=byRole.get(role),all=new Set([c.again,c.ask,c.dry]),rows=r=>{for(const [,answer,more] of r||[]){all.add(answer);if(Array.isArray(more))rows(more)}}
 for(const h of HOURS){all.add(c.hello(h));all.add(c.bye(h));for(const at of ['','work','cafe','errand'])all.add(c.way(h,at))}
 for(const w of ['rain','winter','mild'])all.add(c.mood(w))
 for(const [,t,answers] of c.topics){all.add(t);rows(answers)}
 for(const [id,answers] of recorded)if(lineOf(id).speaker===role)rows(answers)
 return [...all]
}
// The people with a life of their own: what they say around their stories (residents.js).
const small=(p,h)=>({
 hello:p.shady?(p.shady==='cudak'?'Psst. Polako, da ne izgubim broj.':p.shady==='prati'?'...':'Ej.'):p.age<13?'Zdravo!':h<10?'Dobro jutro!':h>=19?'Dobro veče!':'Dobar dan!',
 again:p.shady?'Opet ti.':p.age<13?'O, opet ti! Hoćeš da se igramo?':p.age>60?'O, eto nama i tebe. Šta ima?':['Opet se mi srećemo! Mali je ovo grad.','Eto te! Taman sam na tebe '+(p.sex==='f'?'mislila':'mislio')+'.','Ej, šta ima? Dugo te nema, cijeli sat.'][p.key.length%3],
 bye:p.shady?'Hajde, hajde.':p.age<13?'Ćaooo!':h>=21?'Laku noć, čuvaj se.':p.age>60?'Hajde, sinko, sretno ti bilo.':['Ajd, vidimo se.','Hajde, prijatno!','Pozdravi kod kuće.','Čujemo se!'][p.key.charCodeAt(1)%4],
 ask:p.age<13?'Pitaj!':'Reci, slušam te.',
 dry:p.shady?'Rekao sam ti sve što imam.':p.age<13?'Ne znam više ništa novo!':p.sex==='f'?'Sve sam ti ispričala, sad ti meni nešto.':'Sve sam ti ispričao, sad ti meni nešto.',
 // Students are catching the bus during the transfer, not going to work.
 way:p.kind==='student'&&doing(p,h).where==='stanica'?'Idem na stanicu.':'Idem '+nextWords(p,h).replace(/ oko .*/,'')+'.',
})
// Include short trips entirely between whole hours.
export function aroundLines(p,hours=HOURS.concat(p.day.map(([at])=>at+.12))){
 const all=new Set()
 for(const h of hours){const c=small(p,h);for(const k of ['hello','again','bye','ask','dry',...(p.shady?[]:['way'])])all.add(c[k])}
 all.delete('...');return [...all]
}
const store=()=>{try{return globalThis.localStorage}catch{return null}}
export function createTalks({hour=()=>12,when=()=>'mild',memory=store(),mind=createMind(memory),depth=null}={}){
 // What each person remembers of the player: folk-mind.js. What goes beyond small talk: folk-talk.js.
 const known=mind.known,save=mind.save
 let serial=0
 function open(a,{x=a.x,z=a.z}={}){
  const live=!!a.resident,p=a.resident||identity(a),role=live?null:roleFor(a),card=byRole.get(role),past=mind.of(p.key),h=hour(),seed=(a.id||1)*3.1+past.met*7.7
  const s={n:++serial,who:a,name:p.name,role:p.job,text:'',line:null,options:[],over:false,act:'',turns:0}
  const asked=new Set(),shady=p.shady,kid=live?p.age<13:!!a.child,here=placesAt(x,z)
  let last=''
  const line=id=>lineOf(id)
  function tell(text,options,{line:l=null,act=''}={}){
   l||=ownLine(live?p.key:role,text)
   s.text=l?l.text:text;s.line=l;s.act=act;s.turns++;s.n=++serial;last=s.text
   s.options=options||menu()
  }
  const bye=()=>({label:shady?'Idem ja.':kid?'Ćao!':'Moram ići. Vidimo se.',go(){
   mind.deed(p.key,'talked');s.text=live?small(p,h).bye:card.bye(h);s.line=ownLine(live?p.key:role,s.text);s.options=[];s.over=true;s.n=++serial
  }})
  const reply=rows=>{
   const list=rows.map(([label,answer,more,act])=>({label,go(){tell(answer,more?.length?reply(more):act?[]:null,{act});if(act)s.over=true}}))
   // One answer only is no choice: the talk can also go on to something else.
   if(list.length<2)list.push({label:'Nego, drugo sam htio pitati.',go(){tell(live?small(p,h).ask:card.ask)}})
   return list
  }
  // Something of their own first, then what the town talks about, then small talk.
  function topic(){
   const own=live?p.q.findIndex((_,k)=>!past.used.includes('q'+k)):-1
   if(own>=0){past.used.push('q'+own);save();const [text,...answers]=p.q[own];return tell(text,reply(answers))}
   const mix=[]
   if(!live){
    for(const [key,t,answers] of card.topics)if(!past.used.includes(key))mix.push([hash(seed+key.length*1.7+t.length),key,t,answers])
    for(const [id,answers] of recorded){const l=line(id);if(l.speaker===role&&!past.used.includes(id))mix.push([hash(seed+id.length*3+id.charCodeAt(id.length-1))*.55,id,l.text,answers,l])}
   }
   mix.sort((q,r)=>q[0]-r[0])
   if(!mix.length){s.dry=true;return tell(live?small(p,h).dry:card.dry,null)}
   const [,key,text,answers,l]=mix[0];past.used.push(key);save();tell(text,reply(answers),{line:l})
  }
  function menu(){
   const more=depth?depth.items(ctx).filter(q=>!asked.has(q.key)):[],most=depth?5:3
   const list=[],put=(key,label,go)=>{if(!asked.has(key)&&list.length<most)list.push({label,go(){asked.add(key);go()}})}
   // Somebody was just named: where is that person now? The answer is true.
   const other=RESIDENTS.find(r=>r.key!==p.key&&!r.shady&&new RegExp('(^|[^a-zčćžšđ])'+r.name.replace(/a$/,'')+'(a|e|i|u|o|om|ova|ina|inoj|inom)?([^a-zčćžšđ]|$)','i').test(last))
   if(live&&other&&!asked.has('gdje'+other.key))put('gdje'+other.key,'Gdje je sad '+other.name+'?',()=>{const w=whereWords(other,h);tell(other.name+'? U ovo doba je '+w+(doing(other,h).what==='home'?', sigurno se odmara.':', tu ćeš '+f(other,'ga','je')+' naći.'))})
   if(shady){if(!s.dry)put('sta'+s.turns,s.turns>1?'Šta još hoćeš?':past.met>1?'Opet ti?':'Šta hoćeš?',topic);put('kako','Jesi li dobro?',()=>tell(p.mood));list.push(bye());return list}
   const talkOn=asked.size?'Ima li još šta?':'Šta ima novo?'
   if(!s.dry){const k='nov'+s.turns;put(k,talkOn,topic)}
   for(const q of more.slice(0,2))put(q.key,q.label,q.go)
   put('kako',kid?'Kako si?':p.age>60?'Kako ste, kako zdravlje?':'Kako si, šta radiš?',()=>tell(live?p.mood:card.mood(when())))
   put('kud',f(p,'Kud si krenuo?','Kud si krenula?').replace('si ',p.age>60?'ste ':'si ').replace(/krenu(o|la)/,p.age>60?'krenuli':'krenu$1'),()=>tell(way()))
   list.push(bye());return list
  }
  const duty=a.known==='vendor'||['waiter','guard','police'].includes(a.part)
  const way=()=>live?small(p,h).way:card.way(h,duty?'work':a.atCafe?'cafe':a.goal?'errand':'')
  const ctx={a,p,s,tell,live,kid,shady,here,h,weather:when(),ask:live?small(p,h).ask:card.ask}
  s.choose=k=>{const o=s.options[k];if(!o||s.over)return false;o.go();return true}
  s.here=here;s.key=p.key
  // The first word. Recorded, in the voice of the person, when there is one that fits.
  past.met++;save()
  const again=past.met>1,mine=(live?a.voice:role)?choose({who:a,tags:['player'],hour:h,when:when(),seed,voice:live?a.voice:role}):null
  const c=live?small(p,h):{hello:card.hello(h),again:card.again}
  if(depth?.open(ctx));
  else if(again&&(live||past.met%2===0))tell(c.again)
  else if(mine&&!shady)tell('',null,{line:mine})
  else tell(c.hello)
  return s
 }
 return {open,known,mind,forget(){for(const k in known)delete known[k];save()}}
}
