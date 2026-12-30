// Real news of the town and the canton, for the people in the street. Only what a named page says,
// with its date. An item is told from `from` to the end of the day `until`, then it is silent by itself.
// No accidents, crime or private persons. Answers are opinions of invented people and add no facts.
// NOT RECORDED: text only. Rows as in folk-lines.js: t the news, a [what the player says, reply].
// Read on 26 December 2026. A new item needs its page opened first, not only a search result.
export const TOWN_NEWS=[
 {id:'docek27',from:'2026-12-22',until:'2026-12-31',who:'rso',src:'https://tuzlainfo.ba/index.php/bosna-i-hercegovina/item/325234-ko-ce-pjevati-na-trgovima-sirom-bih-u-novogodisnjoj-noci-donosimo-pregled-koncerata/',
  t:'Doček Nove godine je na parkingu iza Gradske uprave, počinje u devet navečer. Sviraju Go Comandos i Rock Ko Fol.',a:[
  ['Vidimo se tamo.','Važi. Obuci se toplo, pa da dočekamo ko ljudi.'],['Ja ću kod kuće.','I to je doček. Samo ostavi prozor malo otvoren, možda se čuje.']]},
 {id:'severina27',from:'2026-12-22',until:'2026-12-31',who:'rs',src:'https://tuzlainfo.ba/index.php/bosna-i-hercegovina/item/325234-ko-ce-pjevati-na-trgovima-sirom-bih-u-novogodisnjoj-noci-donosimo-pregled-koncerata/',
  t:'U Tuzli za Novu godinu na Trgu slobode pjeva Severina. A ja se još dvoumim, Tuzla ili naš parking.',a:[
  ['Naš parking.','Tako je! Bar znam gdje ću kad mi ozebu noge.'],['Tuzla.','Dobro, al ko te vraća kući? To prvo riješi.']]},
 {id:'vijece23',from:'2026-12-25',until:'2026-12-29',who:'ro',src:'https://rtvzivinice.tv/gradsko-vijece-u-utorak-pred-vaznim-zasjedanjima-na-dnevnom-redu-redovna-i-godisnja-sjednica/',
  t:'U utorak, dvadeset devetog decembra, zasjeda Gradsko vijeće. I redovna i godišnja sjednica.',a:[
  ['Pratiš li ti to?','Pratim. Kad se žalim, volim znati na šta se žalim.'],['Mene to ne zanima.','Zanimat će te kad ti zatreba put pred kućom.']]},
 {id:'basket4',from:'2026-12-24',until:'2027-01-03',who:'rs',src:'https://www.vijesti.ba/clanak/793545/poraz-kosarkasa-basketa-nakon-produzetka-u-aba-ligi-2',
  t:'Basket Živinice izgubio od Primorja u ABA 2 ligi, 76:79 poslije produžetka. A na poluvremenu vodili sedamnaest razlike!',a:[
  ['Kako se to izgubi?','Ne pitaj. Ja sam već na poluvremenu bio {miran|mirna}. Nikad više.'],['Bit će bolje.','Mora. Navija se i kad ne ide, tad najviše.']]},
 {id:'snijeznica',from:'2026-12-22',until:'2027-01-31',who:'rso',src:'https://infoplus.ba/jezero-snijeznica-dobija-setaliste-biciklisticke-staze-i-djecije-igraliste-vlada-tk-izdvojila-500-000-km/',
  t:'Jezero Sniježnica dobija šetalište, biciklističke staze i dječije igralište. Kanton izdvojio pola miliona maraka.',a:[
  ['Lijepo, ići ću.','I ja. Samo da prvo nađem pumpu za biciklo.'],['Vjerovat ću kad vidim.','Pošteno. I ja tako, al se svejedno radujem.']]},
 {id:'solar',from:'2026-12-18',until:'2027-01-31',who:'ro',src:'https://infoplus.ba/hrvatska-kompanija-koncar-gradit-ce-solarnu-elektranu-kod-zivinica-za-125-miliona-km/',
  t:'Kod Živinica će se graditi solarna elektrana, posao od dvanaest i po miliona maraka. Radi je Končar.',a:[
  ['Struja od sunca, dobro.','Dobro je. Samo nek nam ga neko objasni i u januaru.'],['Hoće li biti jeftinija struja?','To ti ne znam reći. Piše da će se graditi, ne piše koliko ću ja plaćati.']]},
 {id:'banovici',from:'2026-12-25',until:'2027-01-31',who:'rso',src:'https://zivinice.info/vijesti/banovici-besplatan-javni-prevoz-za-gradjane-naredne-tri-godine/',
  t:'Jesi li [čuo|čula] za Banoviće? Građanima besplatan javni prevoz naredne tri godine.',a:[
  ['Trebalo bi i kod nas.','E, to i ja kažem! Potpisujem odmah.'],['Svaka čast.','Vala jest. Dobro je, pohvali se.']]},
 {id:'medicinska',from:'2026-12-25',until:'2027-01-15',who:'rs',src:'https://www.vijesti.ba/clanak/793682/novi-nastavni-planovi-i-programi-za-sedam-zanimanja-medicinske-struke-u-tuzlanskom-kantonu',
  t:'U medicinskim školama u kantonu novi nastavni planovi, za sedam zanimanja. Stari su bili iz 2002.',a:[
  ['Bilo je vrijeme.','Jest. Neki đaci su mlađi od tog plana.'],['Je li to dobro za djecu?','Nadam se. Nek uče ono što će im sutra trebati.']]},
 {id:'kanton-pare',from:'2026-12-25',until:'2027-01-15',who:'ro',src:'https://n1info.ba/vijesti/vlada-tuzlanskog-kantona-donijela-odluku-o-privremenom-finansiranju',
  t:'Kanton prva tri mjeseca iduće godine ide na privremeno finansiranje, skoro 146 miliona maraka, dok ne usvoje budžet.',a:[
  ['Kod mene je stalno privremeno.','Ha! I kod mene, od prvog do petnaestog.'],['Šta to znači?','Da troše koliko i lani u to doba, dok se ne dogovore.']]},
 {id:'sazlije',from:'2026-12-16',until:'2027-01-10',who:'ro',src:'https://rtvzivinice.tv/promovisana-monografija-o-zivinickim-sazlijama/',
  t:'Izašla monografija o živiničkim sazlijama, bila je i promocija. Napokon da neko to zapiše.',a:[
  ['Voliš li saz?','Volim. Kad zasvira, u sobi svi utihnu, i oni što ne slušaju.'],['Pročitat ću.','Pročitaj, pa mi prepričaj. Ja više volim slušati.']]},
 {id:'poribljavanje',from:'2026-12-25',until:'2027-01-10',who:'mo',src:'https://rtvzivinice.tv/ugsr-mrena-izvrsilo-poribljavanje-jezera/',
  t:'Ribolovci iz „Mrene“ poribili jezero. Sad nema izgovora kad se vratiš praznih ruku.',a:[
  ['Ima, uvijek ima izgovor.','Znam, vjetar. Ili mjesec. Ili štap.'],['Ideš li na ribu?','Čim malo otopli. Riba nek se dotad navikne.']]}
]
const DAYS=['nedjelja','ponedjeljak','utorak','srijeda','četvrtak','petak','subota'],MONTHS=['januar','februar','mart','april','maj','juni','juli','august','septembar','oktobar','novembar','decembar']
// The calendar day in the town, wherever the player sits: '2026-12-26'.
export function townDay(ms=Date.now()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Sarajevo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms)).map(q=>[q.type,q.value]))
 return p.year+'-'+p.month+'-'+p.day
}
export function dayWords(ms=Date.now()){
 const [y,m,d]=townDay(ms).split('-').map(Number)
 return DAYS[new Date(Date.UTC(y,m-1,d)).getUTCDay()]+', '+d+'. '+MONTHS[m-1]+' '+y+'.'
}
export const freshNews=(ms=Date.now())=>{const day=townDay(ms);return TOWN_NEWS.filter(n=>n.from<=day&&day<=n.until)}
