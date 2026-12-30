import {buildSpans} from './history-buildings.js'

// A phase describes visible work in the reconstruction. It never assigns
// a historic date to a component for which there is no construction log.
const steps={
 dzamija:['U iskopu se vidi kružni temelj molitvenog prostora. Sa strane su dva odvojena oslonca za munare.','Iznad temelja nastaje prsten koji nosi kupolu. Ispred njega radnici podižu ulazni trijem.','Iza skele na ulazu nižu se lukovi. Dvije munare izrastaju s obje strane molitvenog prostora.','Na glavnoj kupoli slažu se zakrivljena rebra. Tri manje kupole prate ulaz, a još po dvije stoje sa svake strane.','Radnici dovršavaju ograde na šerefama i krovove munara. Prilaz ostaje otvoren za posljednje isporuke.'],
 crkva:['Teren na kojem će stajati crkva bio je močvaran. Prije temelja trebalo ga je nasuti.','Nad temeljima se ocrtava prostor za vjernike. Zvonik ima zaseban oslonac.','Zidovi omeđuju lađu. Visoki otvori ostavljaju mjesto za svjetlo.','Krov se zatvara, a zvonik se izdiže iznad dvorišta.','Uz završne radove na zvoniku ostaje još urediti prilaz crkvi.'],
 kapelica:['Na zemlji porodice Tadić ocrtava se tlocrt male kapelice.','Na kamenoj osnovi podižu se zidovi uz ulaz.','Otvori u zidovima dobivaju okvire.','Majstori postavljaju građu za kosi krov.','Obris kapelice dovršava mali zvonik iznad ulaza.'],
 kugla:['Na tlu se priprema oslonac vodotornja.','Radnici sastavljaju središnji nosač.','Na nosaču se spajaju dijelovi konstrukcije spremnika.','Čelična rebra daju spremniku prepoznatljiv okrugli oblik.','Zatvaranjem oplate nastaje živinička „lopta“.'],
 konjuh:['Na mjestu pilane nastaju temelji pogona.','Stupovi određuju razmake između radnih prostora.','Nizovi nosača povezuju pogone.','Krovni prozori propuštaju svjetlo u dubinu hala.','U krugu fabrike vide se odvojene hale i putevi između njih.'],
 bulevar:['Ucrtava se pravac pješačke ulice.','Uz trasu se uređuju rubovi budućeg šetališta.','Pločnik se širi u povezane dionice.','Uz pješačku stazu ostaju otvori za stabla.','Šetalište povezuje trgove i ulaze u lokale.']
}
const buildings=['Na terenu su označeni temelji i mjesta za nosive stupove.','Na prvom dijelu zgrade podižu se stupovi i zidovi prizemlja.','Međuspratne ploče povezuju nosive zidove. Na gradilište stiže materijal za sljedeću etažu.','Radovi se sele na krov i fasadu. Na završenim dijelovima ugrađuju se prozori.','S pročelja se skidaju skele. Dovršavaju se ulazi i prilazi.']
const labels=['Temelji','Prizemlje','Konstrukcija','Oplata i pokrov','Završni radovi']
const linear=['Priprema','Prva dionica','Popločavanje','Drvored','Šetalište']
const tower=['Temelji','Nosač','Spremnik','Montaža','Oplata']
export function phaseNote(id,year){
 if(id==='mjesovita'||id==='gimnazija'){
  if(year>=2006)id='gimnazija'
  else id='mjesovita'
 }
 const span=buildSpans[id]
 if(!span||year<span[0]||year>=span[1])return null
 const progress=(year-span[0])/(span[1]-span[0])
 const i=progress<.105?0:progress<.29?1:progress<.54?2:progress<.82?3:4
 const phase=(id==='bulevar'?linear:id==='kugla'?tower:labels)[i]
 const caption=id==='dzamija'&&i===3?'Kupole i munare':phase
 return {caption:'Ilustracija · '+caption,description:(steps[id]||buildings)[i],id,i}
}
