const cityFacts=[
  // https://www.inatbosanski.com/tekstovi/sta-je-zapravo-zivinicka-lopta
  "Živinička „lopta“ je vodotoranj. Visina na kojoj stoji spremnik daje vodi pritisak.",
  // https://nubt.ba/zivinice-vodotoranj-konjuh/
  "Konjuhova kugla već se vidi na razglednici Živinica iz sedamdesetih godina.",
  // https://bastina.ba/wp-content/uploads/2019/10/167-NUSRET-MUJAGIC-190.pdf
  "Pogledajte grad iz zraka. Zbog luka ceste i zavoja pruge centar je dobio nadimak „Riba“.",
  "Pilana u Višći iz 1901. dobila je vlastiti prilaz dug 12 kilometara uz Oskovu.",
  "Kad je izgorjela pilana u Višći, u Živinicama je 1908. nikla nova, na parni pogon.",
  "Trupci su s obližnjih planina do pilane putovali vodom, niz Oskovu i Gostelju.",
  "Brana nizvodno od sastava dviju rijeka zaustavljala je trupce da ih radnici izvuku na obalu.",
  "Iz Živinica je rezana građa putovala zaprežnim kolima do Šiminog Hana, pa vozom prema Evropi.",
  "Uz živiničku pilanu radile su i kovačnica, livnica i tri sušare za drvo.",
  "Dimnjak koji je pilana dobila 1927. bio je visok 52 metra.",
  "Živinice i Bukinje dobili su željezničku vezu 1928. godine.",
  "Prije Drugog svjetskog rata istočno od ceste kroz centar prostiralo se močvarno zemljište.",
  "Prva asfaltirana cesta u općini vodila je iz Živinica prema Donjim i Gornjim Dubravama.",
  "Nekadašnja šumska pruga prema Bišini ustupila je svoju trasu cesti.",
  "Razvoj rudnika u Banovićima potaknuo je gradnju ceste iz Živinica sredinom pedesetih.",
  "Godine 1986. veći dio ceste prema Banovićima premješten je na lijevu obalu Oskove.",
  // https://bastina.ba/wp-content/uploads/2015/03/159-Nusret-Mujagic-172-1.pdf
  "Prvi živinički trg nastao je uz glavnu kapiju Konjuha i nosio je ime Moše Pijade.",
  "Prve gostionice i trgovine otvorene su u prizemnicama uz malu pijacu ispred pilane.",
  "Pionirska i Ulica 16. septembra nastale su od dva slijepa sokaka.",
  "Prvu gradsku ulicu, današnju Pionirsku, ucrtali su 1946. godine.",
  "Uz zgradu uprave Konjuha u Pionirskoj su 1948. dovršene četiri zgrade s ukupno 20 stanova.",
  "Od škole „Vladimir Nazor“ do željezničke stanice 1957. je položena kaldrma.",
  "Trg ispred Konjuhove kapije bio je među prvim asfaltiranim površinama u gradu.",
  "Živinički vatrogasni dom „Kutić“ imao je i kuglanu.",
  "Na starom gradskom trgu 1960. je izgrađen Expres restoran.",
  "Stara robna kuća u Živinicama sagrađena je 1962. godine.",
  "Zgrada Gradske biblioteke potječe iz 1966. godine.",
  "Prva ambulanta u Živinicama nalazila se u Ulici oslobođenja.",
  "Općinska uprava uselila je u zgrade prvobitno namijenjene samcima u Ulici maršala Tita.",
  "Još 1970. urbanisti su zamislili ulicu dugu 700 metara prema današnjoj Drugoj osnovnoj školi.",
  "Živinička pošta dobila je svoju zgradu 1981. godine.",
  "Bezistan i Baščaršija otvoreni su iste godine, 1997.",
  // https://www.fipa.gov.ba/projekti/INFO_MEMO_Konjuh_dd_Zivinice_28_3_2013.pdf#page=11
  "Sredinom osamdesetih u Konjuhu je radilo oko 5.300 ljudi.",
  "Namještaj iz Živinica osamdesetih je stizao do kupaca na pet kontinenata.",
  // https://rtvzivinice.tv/pocela-isplata-potrazivanja-radnicima-%CB%9Dkonjuha%CB%9D/
  "Pet godina nakon otvaranja stečaja radnici Konjuha i dalje su pravili stolove i stolice.",
  // https://www.tk.gov.ba/index.php/clanak/svecano-polozen-kamen-temeljac-za-izgradnju-novog-objekta-policijske-uprave-zivinice
  "Na zemljištu Konjuha u aprilu 2026. položen je kamen temeljac nove zgrade Policijske uprave.",
  // https://gradzivinice.ba/wp-content/uploads/2022/12/sl.glasnik12-2022.pdf#page=1
  "Ispod obrisa grada na grbu Živinica piše 1533.",
  // https://tzgz.ba/o-zivinicama/
  "Za porijeklo imena Živinice u starijoj literaturi postoje čak tri objašnjenja.",
  "Jedan osmanski dokument iz 1764. spominje Živinice u tuzlanskoj nahiji.",
  "Općina Živinice osnovana je 19. juna 1959. godine.",
  "Područje Živinica prostire se na oko 300 kvadratnih kilometara.",
  "Iznad Bašigovaca nekada je stajala srednjovjekovna utvrda Jasičak.",
  "Iznad Gornje Višće nalaze se tragovi srednjovjekovne utvrde Grad-Čaršija.",
  "U živiničkom kraju zabilježeno je oko 25 nekropola stećaka.",
  "Stećak u Vrpolju kod Đurđevika izdvaja se po uklesanom tekstu.",
  // https://www.fbihvlada.gov.ba/bosanski/zakoni/2019/Zakoni/10.htm
  "Živinice su 2019. zakonom dobile status grada.",
  // https://gradzivinice.ba/svecano-otvorena-sebilj-cesma-i-moderna-fontana-na-gradskom-bulevaru-u-zivinicama/
  "Sebilj i fontana na živiničkom Bulevaru otvoreni su u septembru 2020.",
  // https://bastina.ba/wp-content/uploads/2019/10/167-NUSRET-MUJAGIC-190.pdf#page=9
  "Na mjestu današnjeg Islamskog centra nekada je bila montažna škola.",
  "Plan „Riba“ iz 1992. predvidio je Islamski centar uz budući Bulevar.",
  // https://medzlis-zepce.info/nastavak-projekta-zajedno-ka-ljepsoj-buducnosti-medureligijski-susreti-zepce-zivinice/
  "Gradnja džamije Islamskog centra počela je 1995. novcem koji su prikupile džematlije.",
  // https://rtvzivinice.tv/hafiske-mukabele-u-dzamiji-ic-zivinice/
  "Za ramazan 2023. u Islamskom centru hafizi su pred okupljenima učili Kur’an napamet.",
  // https://tzgz.ba/lokacije/kapelica-sv-ante-padovanskoga/
  "Anto i Mijo Tadić podigli su 1912. kapelicu sv. Ante na vlastitoj zemlji i darovali je Crkvi.",
  "Kad je živinička župa osnovana 1969. godine, kapelica sv. Ante bila je njena jedina bogomolja.",
  "Za zaštitnika živiničke župe razmatrali su sv. Ivana Vianneya, a izabrali sv. Ivana Krstitelja.",
  "U kapelici se slave dva sveta Ante, Padovanski i Pustinjak.",
  // https://www.nedjelja.ba/hr/iz-zivota/reportaza/zivinice-prostrana-zupa-pod-zastitom-svetoga-ive/5863
  "Duško Abramušić naslikao je 2004. sv. Ivana Krstitelja za oltar živiničke crkve.",
  "Središnji luster u crkvi sv. Ivana Krstitelja težak je 450 kilograma.",
  // https://tzgz.ba/lokacije/crkva-sv-ane/
  "Crkva sv. Ane stoji na tromeđi Živinica, Donjih Dubrava i Par Sela.",
  // https://tzgz.ba/lokacije/stara-dzamija-u-priluku/
  "Među hrastovima u Priluku stoji drvena džamija iz 1735. godine.",
  "Na staroj džamiji u Priluku i munara je drvena. Izdiže se iz krova na četiri vode.",
  "Oko džamije u Priluku raste više od stotinu starih hrastova lužnjaka.",
  "U haremu stare džamije u Priluku sačuvani su ukrašeni nišani iz osmanskog doba.",
  // https://tzgz.ba/lokacije/dzebarska-dzamija-i-muzej/
  "Prema predanju, građa za Džebarsku džamiju preko noći je premještena bliže vodi.",
  "Prve subote u augustu hodočasnici se okupljaju u Džebarima.",
  "Uz Džebarsku džamiju je muzej sa starim predmetima i dokumentima iz živiničkog kraja.",
  // https://juposzivinice.skolatk.edu.ba/historijat-skole
  "Prva osnovna škola počela je 1933. s jednim učiteljem i jednim odjeljenjem.",
  "Prva osnovna škola postala je osmogodišnja 1948. godine.",
  // https://drugaoszivinice.skolatk.edu.ba/historijat-skole
  "Druga osnovna škola osnovana je 1980. pod imenom „Midhat Haćam - Aćim“.",
  // https://gim.zivinice.skolatk.edu.ba/historijat-skole
  "Prvi živinički gimnazijalci 1964. dijelili su zgradu s osnovcima škole „Vladimir Nazor“.",
  "Gimnazija u Živinicama dobila je 1966. ime po književniku Petru Kočiću.",
  "Nakon prekida od 1983. do 1996. gimnazijska nastava vratila se u Živinice.",
  // https://vladatk.kim.ba/Vlada/Novosti_2010/Novosti_oktobar.html
  "Gimnazija je dočekala otvaranje vlastite zgrade 1. oktobra 2010.",
  // https://msszivinice.skolatk.edu.ba/historijat-skole
  "Još 1937. u Živinicama se školovalo posebno odjeljenje za rad u drvnoj industriji.",
  "Srednjoškolski centar dobio je novu zgradu 1977. godine.",
  "Školsku 1978/79. u Srednjoškolskom centru započela su 1.224 učenika u 33 odjeljenja.",
  // https://tzgz.ba/lokacije/bosanska-kuca-puzic/
  "U Baricama je Mirsad Puzić obnovio porodičnu kuću u stilu stare bosanske arhitekture.",
  "U kući Puzić u Baricama izložene su narodne nošnje iz radionice Ajše Puzić.",
  // https://tzgz.ba/lokacije/agroturizam/
  "U staroj školi u Gračanici danas se uči o poljoprivredi i seoskom turizmu.",
  "Članice „Modračkih mornara“ prenose mlađima umijeće veza, tkanja i keranja.",
  // https://tzgz.ba/lokacije/biciklizam/
  "U Ciljugama se uz pistu sportskog aerodroma proteže biciklistička staza duga 2,5 kilometara.",
  "Biciklistički klub Živinice uredio je i označio staze u biciklističkom parku na Rudini.",
  "Vrh Rudine leži na 425 metara nadmorske visine, manje od osam kilometara od centra.",
  // https://tzgz.ba/lokacije/izletiste-rudine/
  "Na izletištu Rudina možete vidjeti i crni i bijeli bor.",
  "Od Prisada do vrha Rudine ostaje oko kilometar pješice.",
  // https://tzgz.ba/lokacije/djedinska-planina/
  "Djedinska planina zapravo je krajnji sjeveroistočni greben Konjuha.",
  "Dolinom Gostelje, duž istočnog ruba Djedinske planine, prolazi magistrala M18.",
  // https://tzgz.ba/lokacije/planina-konjuh/
  "Greben Konjuha savija se poput potkovice.",
  "S padina Konjuha voda otječe u tri sliva, prema Krivaji, Spreči i Drinjači.",
  "Veliki Konjuh, najviši vrh planine, doseže 1.327 metara.",
  "Na Konjuhu raste zaštićena lincura, poznata i kao srčanik.",
  "Planinari koji na Konjuh kreću iz pravca Živinica često započinju uspon u Zobiku.",
  // https://tzgz.ba/sta-posjetiti/
  "Na izvoru Toplice temperatura vode tokom cijele godine ostaje između 20 i 22 °C.",
  "Rajsko jezero u Bašigovcima nastalo je na mjestu nekadašnjeg kopa.",
  "Na jezeru Modrac mogu se posmatrati brojne močvarne ptice.",
  "Jezero Bare-Šljunkara jedno je od okupljališta sportskih ribolovaca u živiničkom kraju.",
  "Živinice leže u Sprečkom polju, u podnožju šumovitih brda.",
  "Među planinarskim odredištima živiničkog kraja je i vrh neobičnog imena Šuplji javor.",
  "Hajdučka i Zenunovačka dvije su pećine živiničkog kraja.",
  "Pravoslavna crkva u Podgajevima sagrađena je 1910. godine.",
  "Na izletištu uz Sušku rijeku ima mjesta i za ribolov i za odmor uz vodu.",
]
