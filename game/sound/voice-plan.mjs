// The exact plan for recording the 160 Bosnian lines with ElevenLabs. It calls nothing.
//   node sound/voice-plan.mjs   writes ../Assets/Sound/voice-plan.json
// Prices from the public pages of elevenlabs.io, read on 24 December 2026 (SOUND.md).
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('../../Assets/Sound/',import.meta.url)),{lines,speakers}=JSON.parse(fs.readFileSync(dir+'voices.json','utf8'))
// Descriptions for Voice Design (20 to 1000 characters). Invented people, no imitation of anybody.
const LOOK={
 s01:'Man in his late twenties, waiter. Bright baritone, quick and cheerful, speaks while walking, an audible smile.',
 s02:'Man of about sixty-two, retired coal miner. Deep, slightly rough voice, slow and dry-humoured, long vowels.',
 s03:'Man of about seventy-one on a park bench. Hoarse and quiet, calm, takes his time and leaves pauses.',
 s04:'Woman of about fifty-five, market seller. Strong chest voice used to calling over a crowd, loud and warm.',
 s05:'Man of about forty-eight, market seller. Penetrating tenor, lively and rhythmic.',
 s06:'Woman of about forty-four out shopping. Medium voice, brisk, practical and friendly.',
 s07:'Woman of about thirty-one, cashier. Bright voice, fast and kind, routine sentences without sounding artificial.',
 s08:'Man of about thirty-seven, a father. Warm baritone, patient, a little tired.',
 s09:'Woman of about thirty-four, a mother. Soft alto, caring, quickly turns to a warning tone.',
 s10:'Man of about twenty-two, car enthusiast. Young loud tenor, excited, swallows the ends of words.',
 s11:'Man of about forty-one, car mechanic. Dry baritone, short and sure of himself.',
 s12:'Woman of about twenty-three among friends. Bright alto, witty, a laugh at the end of the sentence.',
 s13:'Young-sounding light voice for a boy character of about ten in a game. Breathless, impatient, playful.',
 s14:'Young-sounding light voice for a girl character of about nine in a game. Clear, high and cheerful.',
 s15:'Youthful male voice for a high school character. Recently broken voice, relaxed, lazy drawl.',
 s16:'Youthful female voice for a high school character. Bright, fast, lots of melody.',
 s17:'Woman of about forty-six, teacher. Clear articulation, calm and firm.',
 s18:'Man of about fifty-two, bus driver. Low voice, slightly nasal, brief and correct.',
 s19:'Woman of about twenty, student. Soft, polite, a little shy.',
 s20:'Man of about sixty-seven, gentle elder. Quiet warm bass, slow.',
 s21:'Man of about thirty. Quiet calm baritone.',
 s22:'Woman of about seventy-three, a grandmother. Thin, slightly trembling, very warm voice.',
 s23:'Man of about forty-five, taxi driver. Rough baritone, impatient but polite, talks through the car window.',
 s24:'Man of about fifty after his shift. Low, slightly hoarse, tired and joking.'
}
const ACCENT=' Native speaker of Bosnian from north-eastern Bosnia (Tuzla region), everyday speech, not a newsreader. Dry close recording, no room, no music, no noise.'
const SETTINGS={quiet:{stability:.5,similarity_boost:.8,style:.2,speed:.95},normal:{stability:.45,similarity_boost:.8,style:.35,speed:1},loud:{stability:.35,similarity_boost:.8,style:.5,speed:1.03}}
const TAG={quiet:'[softly] ',normal:'',loud:'[calling out] '}
const voices=speakers.map(s=>{
 const own=lines.filter(l=>l.speaker===s.id).map(l=>l.text);let preview=own.join(' ')
 // The preview text has to be 100 to 1000 characters long.
 if(preview.length<100)preview+=' '+lines.filter(l=>l.tags.includes('weather')&&l.speaker!==s.id).map(l=>l.text).join(' ').slice(0,240).replace(/\s\S*$/,'')
 if(preview.length>260)preview=preview.slice(0,260).replace(/\s\S*$/,'')
 return {speaker:s.id,role:s.role,name:'zivinice-'+s.id,model_id:'eleven_ttv_v4',voice_description:LOOK[s.id]+ACCENT,text:preview,characters:preview.length,...(s.age<18?{minor:true}:{})}
})
const takes=lines.map(l=>({id:l.id,speaker:l.speaker,model_id:'eleven_v4',language_code:'bs',output_format:'mp3_44100_128',text:TAG[l.loudness]+l.text,voice_settings:SETTINGS[l.loudness],file:l.file}))
const sum=a=>a.reduce((n,v)=>n+v,0),speech=sum(takes.map(t=>t.text.length)),design=sum(voices.map(v=>v.characters)),usd=n=>+(n/1000*.08).toFixed(2)
const cost={date:'2026-12-24',source:['https://elevenlabs.io/pricing','https://elevenlabs.io/pricing/api'],perThousandUSD:.08,lines:lines.length,spokenCharacters:sum(lines.map(l=>l.text.length)),charactersWithTags:speech,
 oneTakeUSD:usd(speech),threeTakesUSD:usd(speech*3),designCharacters:design,designUSD:[usd(design),usd(design*3)],
 totalCharacters:[speech+design,speech*3+design*6],totalUSD:[usd(speech+design),usd(speech*3+design*6)],
 plan:'24 voices need 24 custom voice slots: Creator has 30 (22 USD a month, 11 USD in the first month, 275 thousand characters of v4 included). Starter has 10 slots (6 USD, 1 USD in the first month), enough in three batches of eight if the voices are deleted between them. Free has no commercial use.',
 unknown:'Whether Voice Design charges the preview text once or once per each of the three previews. The range covers both, the upper figure is three takes of each line and two design rounds.'}
if(voices.some(v=>v.text.length<100||v.voice_description.length>1000))throw Error('text outside the limits of Voice Design')
fs.writeFileSync(dir+'voice-plan.json',JSON.stringify({note:'Plan only. Nothing was generated. Every paid credit needs the yes of the owner.',cost,voices,takes},null,1)+'\n')
console.log(JSON.stringify(cost,null,1))
