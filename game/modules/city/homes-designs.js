// The house library of Živinice: 100 designs, every row its own combination of body, roof, front, balcony,
// entrance and finish. homes-form.js builds a row on the true outline of a building, homes-choose.js decides
// which row a building gets. The forms follow what the drone film and the walk of 2024 show in the town:
// white and beige plaster, orange clay tiles and dark metal, a deep gable over the balconies of the street
// front, hip roofs of the seventies, raw brick floors. Which building has which row is an estimate
// (status 'estimate'), no row is a survey of a private house.
//
// fl storeys · w front width from..to · a area from..to · roof gable half hip asym gambrel shed flat slab ·
// ridge f gable to the street, s ridge along the street · oh eaves, gv gable overhang · knee raised attic wall ·
// bal {f storey (1 first upper, a attic), at f street s side b back, u part of the wall, d depth, posts} ·
// log recessed loggia · split lower part of the outline · dor dormers · zabat cross gable ·
// raw 1 brick upper floor 2 all brick 3 blocks · shop · stairs outside stair · tile, pal, acc, two: colours
export const STATUS='estimate'
const R=[],T=(type,rows)=>{for(const [name,o] of rows)R.push({n:R.length+1,name,type,...o})}
const L=[0,1],lft=[0,.52],mid=[.22,.78]

T('starija porodična kuća',[
 ['Prizemnica na četiri vode, stari crijep',{fl:[1],w:[6.5,14],a:[48,150],roof:'hip',pitch:34,oh:.5,tile:['aged'],pal:'WK',age:.6,fin:'weath',frame:['brown'],sh:2,shutC:[0x5d6b4c,0x74482a],w0:[.9,1.4],bay:2.4,porch:'gable',raise:.45,ch:1,chk:'a'}],
 ['Prizemnica sa doksatom i drvenim zabatom',{fl:[1],w:[6,12],a:[46,140],roof:'gable',ridge:'f',pitch:42,gv:.9,oh:.5,tile:['aged','brown'],pal:'W',age:.4,clad:1,cladHex:'6b4630',frame:['brown'],sh:2,shutC:[0x6b4630],w0:[.9,1.4],gw:1,porch:'posts',raise:.6,ch:1}],
 ['Kuća na visokom soklu sa podrumom',{fl:[1],w:[7,13],a:[60,160],roof:'hip',pitch:38,oh:.45,tile:['red','aged'],pal:'KS',age:.35,socle:'stone',frame:['brown','white'],sh:0,sur:1,w0:[1.2,1.4],raise:1.25,porch:'gable',ch:2}],
 ['Duga prizemnica sa trijemom',{fl:[1],w:[9,22],a:[70,220],roof:'gable',ridge:'s',pitch:30,gs:.4,oh:.45,tile:['aged','red'],pal:'WK',age:.5,fin:'weath',frame:['brown','white'],split:{at:'front',w:1.7,in:.42,roof:'shed'},w0:[.9,1.2],bay:2.5,ch:2}],
 ['Kuća sa poluskošenim zabatima',{fl:[1],w:[7,13],a:[55,170],roof:'half',ridge:'s',pitch:40,oh:.55,tile:['aged'],pal:'WY',age:.3,frame:['brown'],sh:2,shutC:[0x6b4630,0x3f5a45],w0:[1.2,1.4],raise:.5,porch:'gable',ch:1}],
 ['Spratna kuća sa kamenim prizemljem',{fl:[2],w:[6.5,12],a:[50,150],roof:'hip',pitch:34,oh:.7,tile:['aged'],pal:'W',acc:'S',two:'g',age:.35,socle:'stone',frame:['brown'],sh:2,shutC:[0x6b4630],w0:[.9,1.2],w1:[.9,1.4],bay:2.2,porch:'none',ch:1}],
 ['Stara kuća sa drvenim balkonom',{fl:[2],w:[7,13],a:[60,170],roof:'gable',ridge:'s',pitch:36,oh:.95,gs:.6,tile:['aged','brown'],pal:'WK',age:.4,frame:['brown'],bal:[{f:1,u:mid,d:1.1,posts:true}],rail:'wood',w0:[.9,1.4],w1:[.9,1.4],postC:'6d4529',ch:2}],
 ['Drvena vikend kuća',{fl:[1],w:[5.5,10],a:[36,100],roof:'gable',ridge:'f',pitch:46,gv:1.25,oh:.6,knee:.2,att:1,tile:['dark','brown'],pal:'S',wood:1,cladHex:'8a5a36',bal:[{f:'a',u:[.12,.88]}],rail:'wood',frame:['brown'],w0:[.9,1.2],raise:.5,porch:'none',ch:1,wt:.35}],
])
T('kuća iz sedamdesetih',[
 ['Kocka na četiri vode',{fl:[2],w:[7.5,12],a:[64,150],roof:'hip',pitch:24,oh:.75,tile:['red','orange'],pal:'WG',frame:['white','brown'],bal:[{f:1,u:lft,d:1.2}],rail:'bar',porch:'none',w0:[1.5,1.4],w1:[1.5,1.4],ch:2}],
 ['Kocka sa vanjskim stepeništem',{fl:[2],w:[7,12],a:[62,160],roof:'hip',pitch:23,oh:.7,tile:['red','brown'],pal:'KW',age:.2,stairs:1,bal:[{f:1,u:L,d:1.15}],rail:'iron',frame:['brown','white'],ch:2,course:1}],
 ['Mala kocka sa piramidalnim krovom',{fl:[1],w:[6.5,11],a:[45,120],roof:'hip',pitch:27,oh:.65,tile:['red','orange'],pal:'WKY',frame:['white'],sh:1,w0:[1.5,1.4],porch:'flat',raise:.7,ch:1}],
 ['Kuća sa lođom na spratu',{fl:[2],w:[8.5,13],a:[80,180],roof:'hip',pitch:24,oh:.6,tile:['brown','red'],pal:'WG',acc:'SD',two:'g',log:{f:1,u:[.48,.95],d:1.4},rail:'conc',frame:['white'],ch:1}],
 ['Ravni krov, bijela kocka',{fl:[2],w:[7.5,14],a:[70,190],roof:'flat',para:.5,tile:['dark'],pal:'WG',age:.25,bal:[{f:1,u:[.35,1],d:1.3}],rail:'bar',frame:['white'],w0:[1.8,1.4],w1:[1.8,1.4],bay:3.2,ch:2,ant:1}],
 ['Ravni krov sa trijemom u širini kuće',{fl:[2],w:[8,14],a:[80,200],roof:'slab',oh:.55,tile:['dark'],pal:'W',acc:'R',bal:[{f:1,u:L,d:1.5,posts:true}],rail:'bar',frame:['brown'],w0:[1.5,1.4],ch:1}],
 ['Prizemnica sa blagim dvovodnim krovom',{fl:[1],w:[8,16],a:[70,190],roof:'gable',ridge:'s',pitch:22,oh:.6,gs:.5,tile:['red','salonit'],pal:'WKG',frame:['white'],w0:[1.8,1.4],bay:3.1,porch:'flat',ch:1,sh:1}],
])
T('kuća iz osamdesetih',[
 ['Zabat na ulicu, dva balkona u širini',{fl:[2],w:[7.5,11.5],a:[66,170],roof:'gable',ridge:'f',pitch:35,gv:1.35,gb:.5,oh:.65,knee:.5,att:1,tile:['orange','red'],pal:'WG',bal:[{f:1,u:L},{f:'a',u:L}],rail:'bar',railC:0xf2f2ee,frame:['white','brown'],ch:2}],
 ['Zabat na ulicu, drveni balkoni',{fl:[2],w:[7.5,12],a:[66,180],roof:'gable',ridge:'f',pitch:37,gv:1.4,oh:.7,knee:.7,att:1,tile:['orange','red'],pal:'W',edge:'3d2a1e',bal:[{f:1,u:L},{f:'a',u:L}],rail:'wood',frame:['brown'],ch:1,sky:1}],
 ['Zabat sa jednim balkonom u potkrovlju',{fl:[2],w:[7,11],a:[60,150],roof:'gable',ridge:'f',pitch:36,gv:1.3,oh:.6,knee:.4,att:1,tile:['red'],pal:'KWS',bal:[{f:'a',u:L}],rail:'iron',frame:['brown','white'],w1:[1.5,1.4],ch:1}],
 ['Visoko prizemlje sa potkrovljem i zabatom',{fl:[1],w:[7,12],a:[58,160],roof:'gable',ridge:'f',pitch:42,gv:1.3,oh:.7,knee:.9,att:1,tile:['orange','red'],pal:'WKG',bal:[{f:'a',u:L}],rail:'bar',raise:.9,porch:'posts',ch:1}],
 ['Kuća sa streljastim kovanim balkonom',{fl:[2],w:[8,13],a:[74,190],roof:'gable',ridge:'s',pitch:33,oh:.7,gs:.7,knee:.4,att:1,tile:['red','brown'],pal:'KWP',bal:[{f:1,u:lft,d:1.3,posts:'round'}],rail:'bow',railC:0xf2f2ee,frame:['white','brown'],ch:2,sur:1}],
 ['Kuća sa zabatom u sredini fasade',{fl:[2],w:[9,16],a:[86,230],roof:'gable',ridge:'s',zabat:{w:4.6,at:'mid'},pitch:36,oh:.6,gs:.5,knee:.3,tile:['orange','red'],pal:'WKY',bal:[{f:1,u:[.3,.7],d:1.2,posts:true}],rail:'bal',trim:'f4f2ec',frame:['white'],ch:2}],
 ['Dvije etaže i garaža u prizemlju',{fl:[2],w:[8,12.5],a:[74,170],roof:'gable',ridge:'f',pitch:32,gv:1.3,oh:.6,knee:.4,att:1,tile:['red'],pal:'WG',acc:'DS',two:'g',bal:[{f:1,u:L}],rail:'iron',frame:['brown'],need:'garage',ch:1}],
 ['Vrlo strm krov, kuća kao planinska',{fl:[1],w:[7,12],a:[56,150],roof:'gable',ridge:'f',pitch:49,gv:1.25,oh:.45,knee:.3,att:1,tile:['dark','brown'],pal:'W',clad:1,cladHex:'5c3b27',bal:[{f:'a',u:[.1,.9]}],rail:'cross',frame:['brown'],sh:2,shutC:[0x5c3b27],raise:.6,ch:1}],
])
T('kuća iz devedesetih',[
 ['Stubovi, balustrade i četverovodni krov',{fl:[2],w:[9,15],a:[90,230],roof:'hip',pitch:29,oh:.75,tile:['orange','wine'],pal:'KYO',trim:'f6f3ea',bal:[{f:1,u:mid,d:1.7,posts:true}],rail:'bal',quoin:1,sur:1,frame:['white'],w0:[1.5,1.4],ch:2,course:1}],
 ['Balustrade u punoj širini',{fl:[2],w:[8,13],a:[76,190],roof:'gable',ridge:'f',pitch:34,gv:1.45,oh:.65,knee:.8,att:1,tile:['orange','red'],pal:'WKP',trim:'f6f3ea',bal:[{f:1,u:L},{f:'a',u:L}],rail:'bal',frame:['white'],sur:1,ch:1}],
 ['Poluskošeni zabat sa balkonom',{fl:[2],w:[8,13],a:[74,190],roof:'half',ridge:'f',pitch:38,gv:1.3,oh:.7,knee:.7,att:1,hipAt:.62,tile:['red','brown'],pal:'YKO',bal:[{f:1,u:L},{f:'a',u:[.12,.88]}],rail:'bow',frame:['white','brown'],ch:2}],
 ['Mansarda sa dva krovna prozora',{fl:[1],w:[8,14],a:[74,200],roof:'gambrel',ridge:'s',gs:.35,oh:.5,tile:['brown','dark'],pal:'WG',frame:['white'],raise:.6,porch:'gable',ch:2,gw2:2}],
 ['Mansarda na sprat, zabat na ulicu',{fl:[2],w:[8,12],a:[74,170],roof:'gambrel',ridge:'f',gv:.5,oh:.5,tile:['wine','dark'],pal:'WS',bal:[{f:1,u:[.15,.85],d:1.3}],rail:'iron',frame:['white','brown'],ch:1,gw:2}],
 ['Krovne kućice i crveni lim',{fl:[2],w:[9,16],a:[86,240],roof:'gable',ridge:'s',pitch:36,oh:.55,gs:.4,knee:.3,tile:['tinr'],pal:'WG',dor:[{k:'gable',w:1.8,u:[.28,.72]}],frame:['white'],w0:[1.5,1.4],ch:2,sh:1}],
 ['Pastelna kuća sa erkerom',{fl:[2],w:[8.5,14],a:[82,200],roof:'gable',ridge:'s',zabat:{w:3.8,at:.3},pitch:37,oh:.6,knee:.2,tile:['orange','red'],pal:'NBP',sur:1,bal:[{f:1,u:[.55,1],d:1.3}],rail:'bow',railC:0xf2f2ee,frame:['white'],ch:1,course:1}],
 ['Prizemlje i potkrovlje sa tri kućice',{fl:[1],w:[11,20],a:[96,260],roof:'gable',ridge:'s',pitch:40,oh:.6,gs:.4,knee:.3,tile:['orange','red'],pal:'WKY',dor:[{k:'gable',w:1.7,u:[.2,.5,.8]}],raise:.5,porch:'posts',ch:2,frame:['white','brown']}],
])
T('poslijeratna obnovljena kuća',[
 ['Jednostavna donacijska kuća',{fl:[1],w:[6.5,11],a:[46,110],roof:'gable',ridge:'s',pitch:33,oh:.4,gs:.3,tile:['orange','red'],pal:'W',frame:['white'],w0:[1.2,1.4],porch:'flat',raise:.35,ch:1}],
 ['Donacijska kuća, zabat na ulicu',{fl:[1],w:[6,10],a:[46,110],roof:'gable',ridge:'f',pitch:35,gv:.4,oh:.4,knee:.2,tile:['orange'],pal:'WK',frame:['white'],w0:[1.2,1.4],porch:'gable',ch:1,gw:1}],
 ['Spratna kuća bez balkona',{fl:[2],w:[6.5,11],a:[50,130],roof:'gable',ridge:'s',pitch:30,oh:.45,gs:.35,tile:['orange','red'],pal:'WGK',frame:['white'],sh:1,w0:[1.5,1.4],w1:[1.2,1.4],porch:'flat',ch:1}],
 ['Neomalterisani boci, gotovo prednje lice',{fl:[2],w:[7,12],a:[60,160],roof:'gable',ridge:'f',pitch:34,gv:1.2,oh:.55,knee:.5,att:1,tile:['orange','red'],pal:'WKY',raw:4,bal:[{f:1,u:L}],rail:'iron',frame:['white'],ch:1}],
 ['Kuća sa neujednačenim krovnim padom',{fl:[2],w:[7.5,13],a:[66,180],roof:'asym',ridge:'f',asym:.32,pitch:38,gv:.7,oh:.55,tile:['red','brown'],pal:'WG',bal:[{f:1,u:[0,.5],d:1.3}],rail:'bar',frame:['white'],ch:1,gw:1}],
 ['Dvovodna prizemnica sa nižim dodatkom',{fl:[1],w:[9,18],a:[76,200],roof:'gable',ridge:'f',pitch:34,gv:.6,oh:.5,knee:.3,tile:['red','orange'],pal:'WKS',split:{at:'side',w:3.3,back:1.6,roof:'shed'},frame:['white','brown'],porch:'gable',ch:1}],
 ['Kuća sa dogradnjom na zadnjoj strani',{fl:[2],w:[7,13],a:[86,210],roof:'gable',ridge:'s',pitch:31,oh:.55,gs:.45,tile:['red','orange'],pal:'WY',split:{at:'back',w:3.2,in:.3,roof:'shed'},bal:[{f:1,u:lft,d:1.2}],rail:'bar',frame:['white'],ch:2}],
])
T('obnovljena savremena fasada',[
 ['Bijela i antracit, zabat bez strehe',{fl:[2],w:[7.5,13],a:[66,190],roof:'gable',ridge:'f',pitch:38,gv:.12,gb:.12,oh:.18,knee:.8,att:1,tile:['dark','tind'],pal:'W',acc:'D',two:'g',fin:'insul',frame:['dark'],sh:0,edge:'3d3f42',new:1,w0:[1.8,1.4],w1:[1.5,1.4],porch:'flat',ch:1,sky:2,ant:0}],
 ['Siva fasada, tamni prozori, stakleni balkon',{fl:[2],w:[8,14],a:[74,200],roof:'gable',ridge:'s',pitch:28,oh:.5,gs:.3,tile:['dark','tind'],pal:'G',acc:'W',two:'u',fin:'insul',frame:['dark'],bal:[{f:1,u:mid,d:1.35}],rail:'glass',edge:'3d3f42',new:1,w0:[1.8,1.4],ch:1,ant:0}],
 ['Stara kocka sa novom toplotnom fasadom',{fl:[2],w:[7.5,12],a:[64,160],roof:'hip',pitch:25,oh:.6,tile:['dark'],pal:'WG',acc:'DT',two:'g',fin:'insul',frame:['dark','white'],bal:[{f:1,u:lft,d:1.25}],rail:'glass',edge:'3d3f42',new:1,ch:1,sh:1}],
 ['Narandžasta toplotna fasada sa bijelim okvirima',{fl:[2],w:[7,12],a:[60,170],roof:'gable',ridge:'f',pitch:35,gv:1.1,oh:.55,knee:.5,att:1,tile:['orange'],pal:'O',acc:'W',sur:1,fin:'insul',bal:[{f:1,u:L}],rail:'bar',railC:0xb9bcbe,frame:['white'],new:1,ch:1}],
 ['Crvena traka i svijetla fasada',{fl:[2],w:[8,14],a:[74,200],roof:'hip',pitch:27,oh:.55,tile:['wine','dark'],pal:'W',acc:'R',two:'g',fin:'insul',frame:['white','dark'],bal:[{f:1,u:[.4,1],d:1.3,posts:'round'}],rail:'bar',railC:0xb9bcbe,course:1,new:1,ch:1}],
 ['Prizemnica sa novom fasadom i trijemom',{fl:[1],w:[8,15],a:[70,200],roof:'gable',ridge:'s',pitch:27,oh:.6,gs:.4,tile:['dark','tind'],pal:'WG',fin:'insul',split:{at:'front',w:1.8,in:.5,roof:'shed'},frame:['dark'],edge:'3d3f42',new:1,ch:1,w0:[1.8,1.4],ant:0}],
 ['Žuta kuća sa smeđim kapcima',{fl:[2],w:[7,12],a:[60,160],roof:'half',ridge:'s',pitch:35,oh:.65,tile:['red','brown'],pal:'Y',fin:'insul',sh:2,shutC:[0x6b4630],sur:1,frame:['brown'],bal:[{f:1,u:mid,d:1.1}],rail:'wood',ch:2}],
 ['Kuća sa solarnim panelima',{fl:[2],w:[8.5,15],a:[80,220],roof:'gable',ridge:'s',pitch:33,oh:.6,gs:.4,knee:.3,tile:['orange','red'],pal:'WG',fin:'insul',solar:5,frame:['white','dark'],bal:[{f:1,u:lft,d:1.3}],rail:'bar',railC:0xb9bcbe,new:1,ch:2,sh:1}],
])
T('savremena vila',[
 ['Dva kubusa sa konzolnom terasom',{fl:[2],w:[10,20],a:[100,300],roof:'flat',para:.35,tile:['dark'],pal:'W',acc:'D',two:'g',fin:'insul',frame:['dark'],split:{at:'side',w:3.6,roof:'terrace'},rail:'glass',w0:[1.8,1.4],w1:[1.8,1.4],bay:3,new:1,sh:0,ch:0,ant:0,porch:'none',bal:[{f:1,u:[.3,1],d:1.5}]}],
 ['Ravna ploča preko spratne lođe',{fl:[2],w:[9,16],a:[86,240],roof:'slab',oh:.7,tile:['dark'],pal:'W',acc:'S',two:'g',log:{f:1,u:[.42,.96],d:1.6},rail:'glass',frame:['dark'],new:1,sh:0,ch:1,w0:[1.8,1.4],ant:0,fin:'insul'}],
 ['Tamna kuća sa drvenom oblogom zabata',{fl:[2],w:[7.5,13],a:[70,190],roof:'gable',ridge:'f',pitch:40,gv:.15,gb:.15,oh:.2,knee:.6,att:1,tile:['tind'],pal:'D',clad:1,cladHex:'9a6a43',fin:'insul',frame:['dark'],edge:'33363a',w0:[1.8,1.4],new:1,sh:0,ch:0,ant:0,porch:'flat'}],
 ['Jednovodni krov prema dvorištu',{fl:[2],w:[8,15],a:[74,210],roof:'shed',shed:'f',pitch:11,oh:.6,gv:.4,tile:['tind','dark'],pal:'W',acc:'D',two:'g',fin:'insul',frame:['dark'],bal:[{f:1,u:[.35,1],d:1.4}],rail:'glass',edge:'33363a',new:1,sh:0,ch:0,ant:0,w0:[1.8,1.4],w1:[1.8,1.4]}],
 ['Prizemna savremena kuća, ravan krov',{fl:[1],w:[9,20],a:[86,260],roof:'slab',oh:.75,tile:['dark'],pal:'W',acc:'D',fin:'insul',frame:['dark'],w0:[1.8,1.4],bay:2.7,new:1,sh:0,ch:1,ant:0,porch:'posts',rail:'glass'}],
 ['Prizemna kuća sa jednovodnim krovom',{fl:[1],w:[8,18],a:[66,220],roof:'shed',shed:'b',pitch:12,oh:.7,gv:.45,tile:['tind'],pal:'GW',fin:'insul',frame:['dark'],w0:[1.8,1.4],bay:2.8,edge:'33363a',new:1,sh:0,ch:1,ant:0,porch:'flat'}],
 ['Nova kuća, smeđi crijep i svijetli kamen',{fl:[2],w:[9,16],a:[90,240],roof:'hip',pitch:26,oh:.7,tile:['brown','dark'],pal:'W',acc:'S',two:'g',fin:'insul',socle:'stone',log:{f:1,u:[.05,.5],d:1.4},rail:'glass',frame:['brown','dark'],new:1,sh:1,ch:1,ant:0}],
 ['Strmi zabat sa uvučenom lođom',{fl:[2],w:[8,13],a:[74,190],roof:'gable',ridge:'f',pitch:43,gv:.2,gb:.15,oh:.25,knee:.4,att:1,tile:['dark','tind'],pal:'W',acc:'S',two:'u',fin:'insul',log:{f:1,u:[.14,.86],d:1.5},rail:'glass',frame:['dark'],edge:'33363a',w0:[1.8,1.4],new:1,sh:0,ch:1,ant:0,sky:1,porch:'flat'}],
])
T('kuća sa poslovnim prostorom',[
 ['Trgovina u prizemlju, stan na spratu',{fl:[2],w:[8,18],a:[76,280],roof:'gable',ridge:'s',pitch:30,oh:.5,gs:.35,tile:['red','orange'],pal:'WK',shop:'awn',frame:['white'],bal:[{f:1,u:mid,d:1.2}],rail:'bar',raise:.2,ch:1,need:'street'}],
 ['Frizerski salon i stan pod zabatom',{fl:[2],w:[7,12],a:[60,180],roof:'gable',ridge:'f',pitch:36,gv:1.2,oh:.55,knee:.5,att:1,tile:['orange','red'],pal:'PKW',shop:'sign',bal:[{f:1,u:L}],rail:'bow',frame:['white'],raise:.2,ch:1,need:'street'}],
 ['Zanatska radnja sa ravnim krovom',{fl:[1],w:[7,16],a:[56,200],roof:'flat',para:.6,tile:['dark'],pal:'WGY',shop:'sign',frame:['white','dark'],raise:.15,ch:0,need:'street'}],
 ['Savremeni lokal i dva stana',{fl:[3],w:[9,20],a:[96,330],roof:'flat',para:.5,tile:['dark'],pal:'W',acc:'D',two:'g',shop:'sign',fin:'insul',bal:[{f:1,u:[0,.45],d:1.3},{f:2,u:[0,.45],d:1.3}],rail:'glass',frame:['dark'],new:1,raise:.15,ch:1,need:'street'}],
 ['Lokal, dva sprata i mansarda',{fl:[3],w:[8,16],a:[86,280],roof:'gable',ridge:'s',pitch:37,oh:.5,gs:.3,knee:.3,tile:['red','wine'],pal:'YKW',shop:'awn',dor:[{k:'gable',w:1.7,u:[.3,.7]}],bal:[{f:1,u:mid,d:1.2},{f:2,u:mid,d:1.2}],rail:'iron',frame:['white','brown'],raise:.2,ch:2,need:'street'}],
 ['Kafana u prizemlju, stan i veliki balkon',{fl:[2],w:[8,16],a:[80,240],roof:'hip',pitch:28,oh:.7,tile:['brown','red'],pal:'KS',acc:'T',two:'g',shop:'awn',frame:['brown'],bal:[{f:1,u:L,d:1.5,posts:'round'}],rail:'iron',raise:.2,ch:2,need:'street'}],
])
T('nedovršena kuća',[
 ['Gotovo prizemlje, sprat od crvenog bloka',{fl:[2],w:[7,13],a:[60,190],roof:'gable',ridge:'s',pitch:31,oh:.6,gs:.45,tile:['orange','red'],pal:'WKY',raw:1,bal:[{f:1,u:lft,d:1.25}],rail:'iron',frame:['white'],ch:2,nogut:0}],
 ['Zabat od crvenog bloka, balkoni bez završne obrade',{fl:[2],w:[7,12],a:[60,180],roof:'gable',ridge:'f',pitch:35,gv:1.3,oh:.6,knee:.6,att:1,tile:['orange'],pal:'WG',raw:1,bal:[{f:1,u:L},{f:'a',u:L}],rail:'iron',railC:0x5b3d2a,frame:['white'],ch:1}],
 ['Cijela kuća od crvenog bloka',{fl:[2],w:[7,13],a:[60,180],roof:'hip',pitch:27,oh:.6,tile:['red','orange'],pal:'W',raw:2,bal:[{f:1,u:[.4,1],d:1.3}],rail:'conc',trim:'bab7af',frame:['white','brown'],ch:2}],
 ['Ploča sa ankerima za sljedeći sprat',{fl:[2],w:[7,14],a:[60,200],roof:'slab',oh:.35,tile:['dark'],pal:'WK',raw:1,rebar:1,bal:[{f:1,u:lft,d:1.3}],rail:'iron',frame:['white'],ch:1,trim:'b4b2ab'}],
 ['Prizemnica od bloka, novi krov',{fl:[1],w:[6.5,13],a:[50,160],roof:'gable',ridge:'f',pitch:36,gv:.7,oh:.5,knee:.4,tile:['orange','red'],pal:'W',raw:3,frame:['white'],w0:[1.2,1.4],ch:1,porch:'none'}],
 ['Puna cigla i dvovodni krov',{fl:[1,2],w:[6.5,12],a:[48,160],roof:'gable',ridge:'s',pitch:32,oh:.5,gs:.35,tile:['red','aged'],pal:'W',raw:2,brick:'old',frame:['brown','white'],porch:'flat',ch:1}],
 ['Tri etaže, malter samo na ulici',{fl:[3],w:[8,14],a:[74,230],roof:'gable',ridge:'f',pitch:32,gv:1.3,oh:.6,knee:.3,tile:['orange','red'],pal:'WKO',raw:4,bal:[{f:1,u:L},{f:2,u:L}],rail:'bar',frame:['white'],ch:2}],
])
T('manja stara gradska kuća',[
 ['Čaršijska kuća sa isturenim spratom',{fl:[2],w:[5.6,10],a:[34,110],roof:'hip',pitch:33,oh:.8,tile:['aged'],pal:'W',age:.3,frame:['brown'],sh:2,shutC:[0x5c3b27],w0:[1.2,1.4],w1:[.9,1.4],bay:1.9,bal:[],course:1,porch:'none',edge:'5c3b27',ch:1}],
 ['Austrougarska prizemnica',{fl:[1],w:[8,16],a:[66,200],roof:'gable',ridge:'s',pitch:38,oh:.4,gs:.15,tile:['aged','red'],pal:'YKN',age:.2,quoin:1,sur:1,frame:['brown','white'],w0:[.9,1.4],bay:2.1,raise:.75,porch:'none',ch:2,socle:'stone'}],
 ['Austrougarska spratnica',{fl:[2],w:[8,18],a:[76,260],roof:'half',ridge:'s',pitch:36,oh:.45,tile:['red','aged'],pal:'KOP',age:.15,quoin:1,sur:1,course:1,frame:['white','brown'],w0:[.9,1.4],w1:[.9,1.4],bay:2.2,bal:[{f:1,u:[.4,.6],d:.95}],rail:'iron',railC:0x24272a,raise:.55,porch:'none',ch:2}],
 ['Uska gradska kuća u nizu',{fl:[2],w:[4.6,7.6],a:[34,120],roof:'gable',ridge:'s',pitch:33,oh:.45,gs:.05,tile:['red','aged'],pal:'WYPN',frame:['white','brown'],w0:[1.2,1.4],w1:[1.2,1.4],bay:2.1,porch:'none',ch:1}],
 ['Uska spratna kuća sa zabatom',{fl:[2],w:[4.8,7.4],a:[36,120],roof:'gable',ridge:'f',pitch:40,gv:.45,oh:.4,knee:.4,att:1,tile:['red','brown'],pal:'WKB',frame:['white','brown'],bay:2.1,bal:[{f:1,u:mid,d:1}],rail:'iron',ch:1}],
])
T('porodična kuća, niz i varijante',[
 ['Dvije stambene jedinice, simetrična fasada',{fl:[2],w:[11,20],a:[110,300],roof:'gable',ridge:'s',pitch:30,oh:.55,gs:.4,tile:['red','orange'],pal:'WK',bal:[{f:1,u:[0,.3],d:1.25},{f:1,u:[.7,1],d:1.25}],rail:'bar',frame:['white'],ent:'mid',porch:'posts',ch:2}],
 ['Kuća sa garažom i terasom na njoj',{fl:[2],w:[9.5,17],a:[90,240],roof:'gable',ridge:'f',pitch:34,gv:1.2,oh:.55,knee:.5,att:1,tile:['orange','red'],pal:'WGK',split:{at:'side',w:3.4,roof:'terrace'},bal:[{f:1,u:L}],rail:'bar',frame:['white','brown'],ch:1}],
 ['Hip krov, niži dodatak i kosi krov nad ulazom',{fl:[2],w:[9.5,18],a:[90,250],roof:'hip',pitch:27,oh:.65,tile:['brown','red'],pal:'KW',split:{at:'side',w:3.2,back:1,roof:'shed'},log:{f:1,u:[.35,.9],d:1.3},rail:'iron',frame:['brown'],ch:2}],
 ['Ugaoni balkon na stubovima',{fl:[2],w:[8,13],a:[72,180],roof:'hip',pitch:30,oh:.8,tile:['orange','red'],pal:'WGB',bal:[{f:1,u:[.45,1],d:1.6,posts:'round'},{f:1,at:'s',u:[0,.4],d:1.2}],rail:'bow',frame:['white'],ch:1}],
 ['Zabat na ulicu i smeđe letve',{fl:[2],w:[7.5,12],a:[64,170],roof:'gable',ridge:'f',pitch:39,gv:1.3,oh:.7,knee:.4,att:1,clad:1,cladHex:'7d5234',tile:['brown','dark'],pal:'WS',bal:[{f:1,u:L},{f:'a',u:[.18,.82]}],rail:'cross',frame:['brown'],ch:2}],
 ['Plava kuća sa bijelim okvirima',{fl:[2],w:[7,12],a:[58,160],roof:'gable',ridge:'s',pitch:32,oh:.5,gs:.4,knee:.3,tile:['dark','red'],pal:'B',sur:1,quoin:1,trim:'f6f5f0',bal:[{f:1,u:lft,d:1.2}],rail:'bar',railC:0xf2f2ee,frame:['white'],ch:1,porch:'gable'}],
 ['Zelena kuća sa dva zabata',{fl:[2],w:[10,18],a:[95,260],roof:'gable',ridge:'s',zabat:{w:4.4,at:.26},pitch:35,oh:.6,gs:.5,knee:.3,tile:['red','brown'],pal:'N',dor:[{k:'gable',w:1.7,u:[.76]}],bal:[{f:1,u:[.55,.95],d:1.3}],rail:'wood',frame:['brown','white'],ch:2}],
 ['Kuća sa kosim krovnim kućicama',{fl:[1],w:[9,17],a:[80,220],roof:'gable',ridge:'s',pitch:43,oh:.55,gs:.4,knee:.3,tile:['dark','brown'],pal:'WG',dor:[{k:'shed',w:2.3,u:[.3,.7]}],frame:['white','dark'],raise:.45,porch:'gable',ch:1}],
 ['Betonska ograda balkona, terakota',{fl:[2],w:[7.5,13],a:[66,180],roof:'hip',pitch:25,oh:.7,tile:['red'],pal:'TS',trim:'ece6d6',bal:[{f:1,u:L,d:1.25}],rail:'conc',frame:['brown'],w0:[1.5,1.4],ch:2,age:.2}],
 ['Prizemnica sa dva zabata u L osnovi',{fl:[1],w:[8,20],a:[70,240],roof:'gable',ridge:'f',pitch:35,gv:.7,oh:.55,knee:.3,tile:['orange','brown'],pal:'WKS',frame:['white','brown'],w0:[1.5,1.4],raise:.45,porch:'posts',ch:2,sur:1}],
 ['Spratna kuća, kovani ukrasi i kameni sokl',{fl:[2],w:[8,14],a:[74,200],roof:'half',ridge:'f',pitch:36,gv:1.25,oh:.6,knee:.6,att:1,tile:['wine','red'],pal:'KS',socle:'stone',bal:[{f:1,u:L},{f:'a',u:[.15,.85]}],rail:'iron',railC:0x24272a,bars:1,frame:['brown'],ch:1}],
 ['Siva prizemnica, bijela ograda na trijemu',{fl:[1],w:[7.5,14],a:[62,170],roof:'hip',pitch:29,oh:.65,tile:['tinb','brown'],pal:'G',split:{at:'front',w:1.7,in:.6,roof:'shed'},frame:['white'],sh:1,w0:[1.5,1.4],ch:1,raise:.5}],
 ['Stambena trojka sa balkonima lijevo',{fl:[3],w:[8,14],a:[76,240],roof:'hip',pitch:25,oh:.6,tile:['red','brown'],pal:'WGK',bal:[{f:1,u:lft,d:1.3},{f:2,u:lft,d:1.3}],rail:'bar',frame:['white'],ch:2,w0:[1.5,1.4]}],
 ['Tri etaže sa zabatom i punim balkonima',{fl:[3],w:[8,13],a:[76,220],roof:'gable',ridge:'f',pitch:33,gv:1.35,oh:.6,knee:.4,att:1,tile:['orange','red'],pal:'WYO',bal:[{f:1,u:L},{f:2,u:L},{f:'a',u:[.1,.9]}],rail:'bow',frame:['white','brown'],ch:2}],
 ['Tri etaže, antracit i bijela',{fl:[3],w:[8,18],a:[80,300],roof:'slab',oh:.55,tile:['dark'],pal:'W',acc:'D',two:'g',fin:'insul',log:{f:2,u:[.45,.95],d:1.4},bal:[{f:1,u:[.45,1],d:1.4}],rail:'glass',frame:['dark'],new:1,sh:0,ch:1,ant:0,w0:[1.8,1.4]}],
 ['Tri etaže sa mansardom i kućicama',{fl:[3],w:[9,20],a:[90,340],roof:'gable',ridge:'s',pitch:38,oh:.5,gs:.3,knee:.2,tile:['wine','dark'],pal:'WP',dor:[{k:'gable',w:1.7,u:[.22,.5,.78]}],bal:[{f:1,u:mid,d:1.3},{f:2,u:mid,d:1.3}],rail:'iron',frame:['white'],ch:2,course:1}],
 ['Tri etaže, lođe jedna iznad druge',{fl:[3],w:[8.5,16],a:[82,260],roof:'half',ridge:'s',pitch:32,oh:.55,tile:['red','orange'],pal:'WKB',log:{f:1,u:[.5,.95],d:1.4},bal:[{f:2,u:[.5,1],d:1.2}],rail:'bar',frame:['white'],ch:2}],
 ['Kuća sa visokim soklom i dva kraka stepenica',{fl:[1],w:[8,14],a:[70,180],roof:'gable',ridge:'s',pitch:34,oh:.65,gs:.5,knee:.4,tile:['orange','red'],pal:'WY',raise:1.45,porch:'posts',rail:'bal',trim:'f6f3ea',frame:['white'],w0:[1.5,1.4],ch:1,course:1}],
 ['Niska kuća, limeni krov boje cigle',{fl:[1],w:[7,16],a:[56,190],roof:'gable',ridge:'s',pitch:25,oh:.5,gs:.4,tile:['tinr','tinb'],pal:'WKG',frame:['white'],sh:1,w0:[1.5,1.4],porch:'gable',ch:1}],
 ['Kuća u nizu sa ravnom strehom',{fl:[2],w:[5.6,10],a:[44,130],roof:'gable',ridge:'s',pitch:27,oh:.55,gs:.05,tile:['red','dark'],pal:'WGY',acc:'SD',two:'g',frame:['white'],bal:[{f:1,u:[.1,.9],d:1.1}],rail:'bar',ch:1,porch:'none'}],
])
T('pomoćni objekat',[
 ['Garaža sa ravnom pločom',{fl:[1],w:[2.8,6.6],a:[8,60],aux:1,roof:'slab',oh:.18,tile:['dark'],pal:'CGW',gar:1,raise:.08,ch:0,ant:0,age:.4,sh:0,fh:2.55}],
 ['Garaža pod dvovodnim krovom',{fl:[1],w:[3,6.6],a:[10,60],aux:1,roof:'gable',ridge:'f',pitch:28,gv:.35,gb:.2,oh:.35,tile:['red','brown'],pal:'WKC',gar:1,raise:.08,ch:0,ant:0,sh:0,fh:2.55}],
 ['Dvojna garaža',{fl:[1],w:[6.6,12],a:[34,90],aux:1,roof:'shed',shed:'f',pitch:8,oh:.3,gv:.25,tile:['tinr','tind'],pal:'WG',gar:2,raise:.08,ch:0,ant:0,sh:0,fh:2.6}],
 ['Ljetna kuhinja',{fl:[1],w:[4,9],a:[18,64],aux:1,roof:'gable',ridge:'s',pitch:27,oh:.4,gs:.25,tile:['red','orange'],pal:'WK',frame:['brown','white'],w0:[1.2,1.4],porch:'none',raise:.15,ch:1,ant:0,sh:0,fh:2.6}],
 ['Šupa od punih dasaka',{fl:[1],w:[2.5,8],a:[6,50],aux:1,roof:'gable',ridge:'s',pitch:30,oh:.35,gs:.25,tile:['aged','salonit'],pal:'S',wood:1,frame:['brown'],w0:[.6,.6],sill:1.3,porch:'none',raise:.1,ch:0,ant:0,sh:0,nogut:1,fh:2.35}],
 ['Ostava od bloka sa salonitom',{fl:[1],w:[2.8,10],a:[8,64],aux:1,roof:'shed',shed:'f',pitch:10,oh:.3,gv:.2,tile:['salonit'],pal:'C',raw:3,frame:['white'],w0:[.6,.6],sill:1.35,porch:'none',raise:.08,ch:0,ant:0,sh:0,nogut:1,fh:2.35}],
 ['Stara štala od cigle',{fl:[1],w:[5,14],a:[30,130],aux:1,roof:'gable',ridge:'s',pitch:38,oh:.45,gs:.3,knee:.6,tile:['aged'],pal:'C',raw:2,brick:'old',clad:1,cladHex:'6a5240',frame:['brown'],w0:[.6,.6],sill:1.35,porch:'none',raise:.1,ch:0,ant:0,sh:0,nogut:1,fh:2.5}],
 ['Mala stara kuća za jednu porodicu',{fl:[1],w:[4.6,9],a:[24,66],aux:1,roof:'hip',pitch:36,oh:.4,tile:['aged'],pal:'WK',age:.6,fin:'weath',frame:['brown'],sh:2,shutC:[0x5d6b4c,0x6b4630],w0:[.9,1.2],bay:2.2,porch:'none',raise:.3,ch:1,fh:2.55}],
])
export const DESIGNS=R
if(R.length!==100)throw Error('homes-designs.js has '+R.length+' rows')
