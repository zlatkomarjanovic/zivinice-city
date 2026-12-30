// Which ElevenLabs voice speaks which role, and the text that is sent for it.
//   node sound/cast.mjs [2]      the prompts of a session as JSON
// Every role has its own voice (take a), most have a second one (take b), so two
// waiters do not sound alike. All of a role is spoken in one go with long pauses
// between the lines, sound/cut-voices.py cuts it into one file per line.
// Voices only from the public library. The private clone of the owner is not used.
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
const dir=fileURLToPath(new URL('../../Assets/Sound/',import.meta.url))
// role: [how, a, b]  a and b: [voice_id, name in the library]
export const CAST={
 s01:['[cheerful] [quickly]',['olecVpv03asgm9w2Vs6l','Luka, approachable'],['jVBTQrP67HZEE22UqQGF','Mihael']],
 s02:['[elderly voice] [dry humour]',['mP6GNwIkel9neaN9zZIg','Jusuf Kazivač'],['GLN45KNb8awuFuikUQiQ','Vuk']],
 s03:['[elderly voice] [raspy] [slowly]',['NVQoCdKIRfHxJajHNODB','Bosanac'],['F2kYsMGahtg8auErVXgY','Dylan']],
 s04:['[loud and warm]',['iahPPG34ls0Mm3W0DBhh','Elena'],['eWKPI657Btpf4xbqX4x6','Ana SRB']],
 s05:['[lively]',['ORj2QX1ZOw3xbwFO9F41','Matijasevic Boris'],['ErUfHRm63bBA07FTUPZG','Marko, energetic']],
 s06:['[briskly]',['d3l4f3HgkE3P6Fo91lYA','Ida'],['NfdaqpoTPn7nF7WBBRTv','Ana, authoritative']],
 s07:['[friendly] [quickly]',['4vkn1E85GfXGoH86xgU7','Sara'],['rmUck1qkzTjuEjdC6Cav','Ana, warm']],
 s08:['[warmly] [a little tired]',['peXmQaCErbfrWCM5FqjH','Marko'],['FEuh1dGiuX8Don6bZygL','Luka, advisor']],
 s09:['[warmly]',['FXlzTee7Zx2caYKIAwBF','Nina'],['7IVTG9LKLYndnFiFDLU2','Milena']],
 s10:['[excited] [young voice]',['5yVJCbHWDunWzfyT4PLW','Dominik'],['CgDf4YS1Sotf0h6n2vtV','Martin']],
 s11:['[dry and confident]',['kpx2bGcCm6NK1UJ5jxMH','Davor'],['Jz0tYizseI7Df4mfO9FY','Nikola, deep']],
 s12:['[playful]',['L1kQ6rz0P1bI4L5Av3Ow','Lara'],['JDYfAX20MbYfJGIjPTZz','Ivana, calm']],
 s13:['[childlike voice] [impatient]',['0jvpZ98RZwx5FBOSZAc3','Maja']],
 s14:['[childlike voice] [happy]',['jEKeTj7nqDtk1QSNwXkO','Ivana, energetic']],
 s15:['[young voice] [lazily]',['yphrIdMc2DLlL0Ux5uvG','Christian'],['vFQACl5nAIV0owAavYxE','Ivan, twenties']],
 s16:['[young voice] [quickly]',['VnqrcpsIQtSAwCasY5CP','Anja']],
 s17:['[calm and firm]',['V5O4WAcdw7w3Ccfvma8Z','Zlata S'],['VB7D8zswiztJjyl8LI3a','Balkanika']],
 s18:['[matter of fact]',['adxhr4Ei7ASJ3Cz7fxwX','Slobodan'],['ocaele7kOTNS1wQzhbSM','Boris, deep']],
 s19:['[shyly] [softly]',['eqAqnItEUARzEkoDCTJ1','Mila']],
 s20:['[elderly voice] [gently] [slowly]',['XW0OMGihR3oFBaAg4Vmg','Semir'],['O9XgmQnaZveORWl6mTHm','Tomislav']],
 s21:['[quietly] [calmly]',['pTD8166KADi6ZFJ5FEXi','Karlo'],['FXFcxnjikw0naYO1PPrU','Adnan']],
 s22:['[elderly voice] [warmly] [slowly]',['x4lhBlIH7mD1srlRoolT','Mina']],
 s23:['[raspy] [impatient]',['DAGnQ7r9sMtV0Q44g1Mi','Nikola, Balkan'],['j96cp162VcYdsYfSp1nc','Ivan, deep']],
 s24:['[tired] [wry]',['TRnNlYQWHAJwo9K75wNE','Fran']]
}
// A tag holds until the next one, so it is written only where the loudness changes.
const TAG={quiet:'[softly] ',normal:'',loud:'[calling out] '}
// Session 2 (25 December 2026) holds the lines that were added later: the small talk and
// the second half of the greetings. A session is one recording per actor.
export const session=id=>id.startsWith('razgovor')||id.startsWith('igrac')&&+id.slice(6)>12?'2':''
export function prompts(part=''){
 const {lines}=JSON.parse(fs.readFileSync(dir+'voices.json','utf8')),out=[]
 for(const [role,[how,...takes]] of Object.entries(CAST))takes.forEach(([voice,name],i)=>{
  const own=lines.filter(l=>l.speaker===role&&session(l.id)===part)
  out.push({role,take:'ab'[i],voice,name,ids:own.map(l=>l.id),text:own.map((l,k)=>(k&&l.loudness===own[k-1].loudness?'':how+' '+TAG[l.loudness])+l.text).join('\n[long pause]\n')})
 })
 return out
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)console.log(JSON.stringify(prompts(process.argv[2]||''),null,1))
