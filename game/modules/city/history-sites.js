// Eye/target are [x, height above the anchor's ground, z] in metres.
// "from" marks the first story, not the age of today's building. A scenario
// year is never a construction date.
const fact = (year,text,url) => ({year,text,url})
const plan = (year,text,url) => ({year,text,url,plan:true})
const town = 'https://gradzivinice.ba/historijat/'
const law = 'https://www.fbihvlada.gov.ba/bosanski/zakoni/2019/Zakoni/10.htm'
const urban = 'https://bastina.ba/wp-content/uploads/2015/03/159-Nusret-Mujagic-172-1.pdf'
const centre = 'https://bastina.ba/wp-content/uploads/2019/10/167-NUSRET-MUJAGIC-190.pdf'
const promenade = 'https://zivinice.ba/dogadjaji/zivinicama-368-000-km-za-dva-setalista-90253.html'
const parish = 'https://www.nedjelja.ba/hr/iz-zivota/reportaza/zivinice-prostrana-zupa-pod-zastitom-svetoga-ive/5863'
const chapel = 'https://tzgz.ba/lokacije/kapelica-sv-ante-padovanskoga/'
const first = 'https://juposzivinice.skolatk.edu.ba/historijat-skole'
const second = 'https://drugaoszivinice.skolatk.edu.ba/historijat-skole'
const grammar = 'https://gim.zivinice.skolatk.edu.ba/historijat-skole'
const mixed = 'https://msszivinice.skolatk.edu.ba/historijat-skole'
const quiz = 'https://msszivinice.skolatk.edu.ba/view-more/titula-sampioni-znanja-za-nase-ucenice/618'
const factory = 'https://www.fipa.gov.ba/projekti/INFO_MEMO_Konjuh_dd_Zivinice_28_3_2013.pdf#page=11'
const founded = fact(1959,'Narodna skupština NR Bosne i Hercegovine osnovala je općinu Živinice 19. juna.',town)
const city = fact(2019,'Živinice su zakonom dobile status grada.',law)

export const historySites = [
  {
    id:'gradska', title:'Gradska uprava', x:6, z:-330, eye:[-31,30,-314], target:[6,7,-330], from:1959,
    events:[
      founded,
      fact(1964,'U Ulici maršala Tita izgrađene su zgrade za samce u koje se kasnije uselila općinska uprava.',urban),
      city,
    ]
  },
  {
    id:'dzamija', title:'Islamski centar', x:115.63, z:-305.72, eye:[68.39,31,-327.47], target:[115.63,12,-305.72], from:1992,
    events:[
      fact(1992,'Plan „Riba“ predvidio je Islamski centar uz budući Bulevar. Na ovom mjestu ranije je bila montažna škola.','https://bastina.ba/wp-content/uploads/2019/10/167-NUSRET-MUJAGIC-190.pdf#page=9'),
      fact(1995,'Gradnja džamije počela je 1995. Novac za radove prikupile su džematlije.','https://medzlis-zepce.info/nastavak-projekta-zajedno-ka-ljepsoj-buducnosti-medureligijski-susreti-zepce-zivinice/'),
      fact(1996,'Dio Bulevara uz gradilište već je bio prohodan. Odavde se formiralo novo gradsko središte.','https://bastina.ba/wp-content/uploads/2019/10/167-NUSRET-MUJAGIC-190.pdf#page=10'),
      fact(2002,'Pregled izgradnje grada do 2002. bilježi Islamski centar. Tačan datum završetka džamije nije naveden.',urban+'#page=8'),
      fact(2023,'Tokom ramazana vjernici su se u džamiji okupljali na hafiskim mukabelama. Hafizi su pred njima učili Kur’an napamet.','https://rtvzivinice.tv/hafiske-mukabele-u-dzamiji-ic-zivinice/'),
      fact(2026,'U džamiji Islamskog centra 13. februara održana je Skupština Medžlisa Islamske zajednice Živinice.','https://mizzivinice.ba/nekategorisano/odrzana-skupstina-medzlisa-islamske-zajednice-zivince/')
    ]
  },
  {
    id:'crkva', title:'Crkva sv. Ivana Krstitelja', x:-722.44, z:-1272.56, eye:[-706.4,13,-1225.2], target:[-722.44,8,-1272.56], from:1969,
    events:[
      fact(1969,'Živinice su se odvojile od župe Morančani. Prvi župljani okupljali su se u kapelici sv. Ante.',parish),
      fact(1972,'Župna crkva sagrađena je 1972. Na močvarnom tlu trebalo je prvo pripremiti nasip.','https://zupa-novoselo-balegovac.com/wp-content/uploads/2024/08/arhitektonska-ostvarenja-tablicaI.pdf#page=15'),
      fact(2004,'Duško Abramušić naslikao je sv. Ivana Krstitelja za oltar živiničke crkve.',parish),
      fact(2008,'Bože Žepić darovao je župi lustere. Središnji je težak 450 kilograma.',parish),
      fact(2026,'Na blagdan sv. Ivana Krstitelja, zaštitnika župe, posvećena je župna crkva.','https://www.ktabkbih.net/hr/crkva-u-hrvata/zivinice-posveta-crkve-i-proslava-patrona-sv-ivana-krstitelja/132172')
    ]
  },
  {
    id:'kapelica', title:'Kapelica sv. Ante Padovanskoga', x:-487.3, z:-752.6, eye:[-501.36,2.3,-752.26], target:[-487.3,3.1,-752.6], from:1912, built:1912,
    events:[
      fact(1912,'Anto i Mijo Tadić sagradili su kapelicu na svojoj zemlji i darovali je Crkvi.',chapel),
      fact(1969,'Kad je osnovana župa sv. Ivana Krstitelja, ovo je bila njena jedina kapelica.',chapel),
      fact(2014,'Kapelica je obnovljena. Ovdje se misa slavi i na spomendan sv. Ante Padovanskog i na spomendan sv. Ante Pustinjaka.',chapel)
    ]
  },
  {
    id:'prva', title:'Prva osnovna škola', x:-439, z:-744, eye:[-423,17,-712], target:[-440,5,-743], from:1933,
    events:[
      fact(1933,'Škola je počela raditi s jednim odjeljenjem i jednim učiteljem.',first),
      fact(1948,'Škola je prerasla u osmogodišnju.',first),
      fact(1964,'U učionicama tadašnje škole „Vladimir Nazor“ prve su časove imala i dva odjeljenja živiničke gimnazije.',grammar),
      fact(1993,'Škola je registrovana pod imenom Prva osnovna škola Živinice.',first),
      fact(2026,'Na svečanosti „Šampioni znanja“ 20. novembra u Prvoj osnovnoj dodijeljena su priznanja učenicima.',quiz),
    ]
  },
  {
    id:'druga', title:'Druga osnovna škola', x:322.6, z:246.5, eye:[295,15,266], target:[322.6,5,246.5], from:1980,
    events:[
      fact(1980,'Škola je osnovana 30. jula pod imenom „Midhat Haćam - Aćim“.',second),
      fact(1993,'Od 10. jula nosi ime Druga osnovna škola Živinice.',second),
      fact(2026,'Učenici su prikupljali stare električne i elektronske uređaje u sklopu projekta „Moja eko škola 2026“.','https://drugaoszivinice.skolatk.edu.ba/'),
    ]
  },
  {
    id:'gimnazija', title:'Gimnazija Živinice', x:200, z:-68, eye:[226,12,-94], target:[205.6,5,-70.9], from:1964,
    events:[
      fact(1964,'Prva dva odjeljenja gimnazijalaca krenula su na nastavu u Osnovnoj školi „Vladimir Nazor“.',grammar),
      fact(1965,'Gimnazijalci su se preselili u montažnu zgradu između današnje Gradske uprave i džamije.',grammar),
      fact(1966,'Gimnazija je dobila ime po književniku Petru Kočiću.',grammar),
      fact(1978,'Gimnazija se preselila u novi Srednjoškolski centar.','https://rtvzivinice.tv/ucenici-i-profesori-ju-gimnazija-zivinice-na-svecanoj-akademiji-obiljezili-dan-skole/'),
      fact(1983,'Školovanje je završila posljednja generacija prije višegodišnjeg prekida rada gimnazije.',grammar),
      fact(1996,'Gimnazijska nastava ponovo je počela u sklopu Mješovite srednje škole.',grammar),
      fact(2004,'Gimnazija je 19. jula postala samostalna ustanova.',grammar),
      fact(2006,'Prema izvještaju Vlade TK, radovi na zasebnoj zgradi Gimnazije trajali su oko četiri godine.','https://vladatk.kim.ba/Vlada/Novosti_2010/Novosti_oktobar.html'),
      fact(2010,'Gimnazija je dobila svoju zgradu. Svečano otvaranje održano je 1. oktobra.','https://vladatk.kim.ba/Vlada/Novosti_2010/Novosti_oktobar.html'),
    ]
  },
  {
    id:'mjesovita', title:'Mješovita srednja škola', x:166, z:-60, eye:[126.77,14,-39.22], target:[159.41,4,-56.1], from:1937, built:1977,
    events:[
      fact(1937,'Tuzlanska zanatska škola otvorila je u Živinicama odjeljenje za radnike drvne industrije.',mixed),
      fact(1974,'Osnovan je Srednjoškolski centar Živinice.',mixed),
      fact(1976,'Kamen temeljac nove školske zgrade položen je 4. oktobra.',mixed),
      fact(1977,'Srednjoškolski centar dobio je novu zgradu.',mixed),
      fact(1978,'Školsku 1978/79. započela su 1.224 učenika u 33 odjeljenja.',mixed),
      fact(1995,'Od septembra škola nosi naziv Mješovita srednja škola Živinice.',mixed),
      fact(2026,'Učenice Mješovite srednje škole osvojile su titulu „Šampioni znanja“.',quiz),
    ]
  },
  {
    id:'bulevar', track:[1976,1997], title:'Bulevar Nesiba Malkića', x:108, z:-391, eye:[136,34,-337], target:[106,3,-397], from:1970,
    events:[
      fact(1970,'Urbanisti su zamislili ulicu dugu 700 metara koja bi vodila prema današnjoj Drugoj osnovnoj školi.',urban+'#page=8'),
      fact(1992,'Do 1992. uz buduće šetalište već su stajali Blokovi I, II i III te Bosanka. Počela je i gradnja dijela Čardaklije.',centre+'#page=8'),
      fact(1996,'Dionica između tadašnjih ulica Tuzlanskog odreda i Oslobođenja povezala je gradilišta Islamskog centra i Čardaklije.',centre+'#page=11'),
      fact(2002,'Do 2002. uređeno je šetalište i park s njegove zapadne strane.',urban+'#page=9'),
      fact(2020,'U septembru su na Bulevaru otvorene Sebilj česma i fontana.','https://gradzivinice.ba/svecano-otvorena-sebilj-cesma-i-moderna-fontana-na-gradskom-bulevaru-u-zivinicama/'),
      fact(2026,'Javnim pozivom za novogodišnji bazar ponuđeno je šest drvenih kućica na Bulevaru.','https://rtvzivinice.tv/javni-poziv-za-izbor-izlagaca-na-novogodisnjem-bazaru-zivinice-2026-2027/')
    ]
  },
  {
    id:'kugla', title:'Vodotoranj Konjuh', x:-411.37, z:-452.67, eye:[-390.5,33,-431], target:[-411.37,31.79,-452.67], from:1970,
    events:[
      fact(1970,'Na razglednici iz sedamdesetih godina prošlog stoljeća vidi se Konjuhov vodotoranj. Tačna godina snimanja nije poznata.','https://nubt.ba/zivinice-vodotoranj-konjuh/'),
      fact(2026,'Živinička „lopta“ je spremnik za vodu. Visina spremnika omogućava da voda pod pritiskom stiže do potrošača.','https://www.inatbosanski.com/tekstovi/sta-je-zapravo-zivinicka-lopta')
    ]
  },
  {
    id:'konjuh', title:'Industrijski kompleks Konjuh', x:-366, z:-322, eye:[-155,212,-492], target:[-366,8,-322], from:1885,
    events:[
      fact(1885,'Korijeni Konjuha sežu u doba Austro-Ugarske, kad je ovdje počela industrijska prerada drveta.',factory),
      fact(1908,'Nakon požara u Višći pilana je premještena na prostor današnjeg Konjuha.','https://bastina.ba/wp-content/uploads/2019/10/167-NUSRET-MUJAGIC-190.pdf#page=2'),
      fact(1948,'U Pionirskoj ulici dovršene su zgrada uprave Konjuha i četiri stambene zgrade.',urban),
      fact(1985,'Sredinom osamdesetih Konjuh je zapošljavao oko 5.300 ljudi i izvozio na pet kontinenata.',factory),
      fact(2000,'Konjuh je prešao u privatno vlasništvo dioničara.',factory),
      fact(2026,'Grad je pozvao građane da pregledaju nacrt izmjena urbanističkog projekta „Dio Konjuha i Autosaobraćaj“ i predlože izmjene.','https://gradzivinice.ba/poziv-na-javni-uvid-i-raspravu-nacrta-izmjena-i-dopuna-urbanistickog-projekta-dio-konjuha-autosaobracaj-zivinice/'),
    ]
  },
  {
    id:'grad', title:'Živinice iz zraka', x:-120, z:-365, eye:[-120,680,-346], target:[-120,0,-365], from:1533,
    events:[
      fact(1533,'Na grbu Živinica ispod obrisa grada upisana je 1533. godina.','https://gradzivinice.ba/wp-content/uploads/2022/12/sl.glasnik12-2022.pdf#page=1'),
      fact(1764,'U osmanskom dokumentu koji navodi gradski historijat Živinice se spominju u tuzlanskoj nahiji.',town),
      fact(1946,'Ucrtana je prva gradska ulica, Pionirska.',urban),
      fact(1949,'Živinice su dobile željezničku stanicu.',urban),
      founded,
      fact(1981,'Izgrađena je zgrada pošte.',urban),
      fact(1997,'U centru grada otvoreni su Bezistan i Baščaršija.',urban),
      city,
      fact(2026,'Za pripremne radove na šetalištu uz lijevu obalu Oskove izdvojeno je 99.335,26 KM.',promenade),
      plan(2030,'Uz lijevu obalu Oskove mogao bi se prostirati park sa šetalištem. Plan predviđa uređenje u fazama, bez potvrđenog roka završetka.',promenade)
    ]
  }
].map(site=>({...site,until:site.events.some(e=>e.plan&&e.url&&e.year===2030)?2030:2026}))
