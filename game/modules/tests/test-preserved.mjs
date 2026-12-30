// The engine work improves an existing game. This check compares the working
// tree with the state before it (tag baseline-20261223) and fails when
// something the game had is gone:
//   files, interface elements, named places, public functions of modules,
//   modules of the page, approved landmark blocks, checks inside the tests,
//   the silence before the first input and the absence of music, and the originals of replaced assets.
//
//   node test-preserved.mjs            all checks, a few seconds
//
// A deliberate change is written down in ALLOWED with its reason.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {dirname,join,normalize} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const START='baseline-20261223',old='.venv/baseline-src/'

// kind:file:name -> reason
const ALLOWED={
 'element:index.html:guest':'name, gender and character are chosen on the first screen now (join-screen.js), also from the menu',
 'element:index.html:profile':'the signed profile gave way to a random key of the browser, which keeps the identity without a question (net-client.js)',
 'element:index.html:join':'the button is called enterRoom, playWorld and playSolo stand beside it',
 'module:app.js:identity.mjs':'only old pages sign in with it, the server still knows it (net-protocol.mjs)',
 'place:app.js:Omega · 25. novembra':'the wrong building was replaced, the place is called TC Omega · Bulevar now',
 'export:landmark-gallery.js:omega':'the wrong building was replaced by omega-mall.js, the gallery shows that one',
 'test:test-city.mjs:checks 61 before, 58 now':'the signals have a new plan. The test asserts over two full cycles that crossing streets are never open together, instead of single seconds.',
 'module:app.js:monte-traffic.js':'the lanes of the whole town, the stretch at Monte included, come from traffic-graph.js now',
 'export:court-walk.js:gaitPhase':'it belonged to the old cast of people, nobody uses it any more',
 'export:court-walk.js:templateIndex':'it belonged to the old cast of people, nobody uses it any more',
 'export:school-chapel.js:chapelCraft':'the chapel was rebuilt from the film, its parts are in school-chapel.js and school-kit.js',
 'module:app.js:radiance-sky.json':'the environment map is painted from the sky of the game itself and follows the time of day (light work, compared with the film)',
 'file::court-fronts.js':'the houses around the Sebilj court were rebuilt from the film in merak.js, court-north.js and court-ground.js',
 'file::court-roof.js':'the houses around the Sebilj court were rebuilt from the film in merak.js, court-north.js and court-ground.js',
 'module:app.js:court-roof.js':'the houses around the Sebilj court were rebuilt from the film in merak.js, court-north.js and court-ground.js',
 'module:app.js:court-fronts.js':'the houses around the Sebilj court were rebuilt from the film in merak.js, court-north.js and court-ground.js',
 'place:centre-square.js:Fontana Â· park':'the name had a broken letter, it now reads Fontana · park',
 'test:test-civic-surface.mjs:checks 28 before, 27 now':'the stain marks of BKC and the hall belonged to their old walls. The test now asserts that they are gone.'
}

const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1<<28})
const commit=git('rev-parse',START+'^{commit}').trim(),stamp=old+'.commit-'+commit
if(!existsSync(stamp)){
 rmSync(old,{recursive:true,force:true});mkdirSync(old,{recursive:true})
 // Paths stay relative: some tar programs read "C:" as the name of a computer.
 git('archive','--format=tar','-o',old+'src.tar',commit)
 execFileSync('tar',['-xf','src.tar'],{cwd:old});rmSync(old+'src.tar')
 mkdirSync(stamp)
}
const text=p=>readFileSync(p,'utf8').replaceAll('\r\n','\n')
const files=git('ls-tree','-r','--name-only',commit).trim().split('\n').map(f=>f.replace(/^"|"$/g,''))
const lost=[],seen={}
const need=(kind,file,name,ok)=>{
 seen[kind]=(seen[kind]||0)+1
 if(!ok&&!ALLOWED[kind+':'+file+':'+name])lost.push(kind+': '+name+(file?' ('+file+')':''))
}

for(const f of files)need('file','',f,existsSync(f))

// Interface: every element of the page the program or the visitor uses.
const page=text('index.html')
for(const [,id] of text(old+'index.html').matchAll(/\bid="?([\w-]+)/g))need('element','index.html',id,new RegExp('\\bid="?'+id+'\\b').test(page))

// Source of the page: modules reachable from app.js, before and now.
function graph(root){
 const found=new Map(),open=['app.js']
 while(open.length){
  const f=open.pop();if(found.has(f)||!existsSync(root+f))continue
  const s=text(root+f);found.set(f,s)
  for(const [,p] of s.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g))open.push(normalize(join(dirname(f),p)).replaceAll('\\','/'))
 }
 return found
}
const before=graph(old),after=graph('./'),all=[...after.values()].join('\n')
for(const f of before.keys())need('module','app.js',f,after.has(f))

// Places of the map, the tour and the spoken names of the town.
for(const [f,s] of before)for(const [,name] of s.matchAll(/\[\s*'([^'\n]{3,60})'\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+/g))
 if(/[A-Za-zČčĆćŽžŠšĐđ]{3}/.test(name)&&!/^[a-z_0-9/.-]+$/.test(name))need('place',f,name,all.includes(name))

// What modules offer to each other.
const names=s=>new Set([...s.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/gm)].map(m=>m[1]))
for(const [f,s] of before)if(after.has(f)){const now=names(after.get(f));for(const n of names(s))need('export',f,n,now.has(n))}

// Approved work that stays as it is, line by line.
const block=(file,from,to)=>text(old+file).split('\n').slice(from-1,to).join('\n')
need('approved','culture.js','mural by Dženo Brčaninović on the outer wall of Ljetna scena',text('culture.js').includes(block('culture.js',1175,1214)))
// The IN VIVO station at the end of the row moved to pink-station.js. Everything before and after it is compared.
// The bushes in its planters may become rounder (the owner wants nothing low poly), the building not.
const adenOnly=all=>{const t=all.split('\n').filter(l=>!/\b(crown|shoot)\b|,pine\)|round-kit/.test(l)).join('\n'),i=t.indexOf(' // 36:25 through 37:1'),j=t.indexOf(' // The long factory fence.');return i>0&&j>i?t.slice(0,i)+t.slice(j):t}
need('approved','walk-end.js','Parkhaus concept of ADEN and the shopping row',adenOnly(text('walk-end.js'))===adenOnly(text(old+'walk-end.js')))
const choice=text(old+'app.js').match(/adenConcept:[^,}\n]+/)?.[0]
need('approved','app.js','concept as the default, ?aden=2024 as the other form',!!choice&&text('app.js').includes(choice))

// A test may be rewritten, not thinned out.
const checks=s=>(s.match(/\bassert\b[.(]|\bok\(|\bequal\(|\bthrow\b/g)||[]).length
for(const f of files)if(/^test-.*\.mjs$|^check\.py$/.test(f)&&existsSync(f)){
 const a=checks(text(old+f)),b=checks(text(f));need('test',f,'checks '+a+' before, '+b+' now',b>=a)
}

// Until 23 December 2026 the game was silent. Since then the owner wants the sounds of
// the town, but nothing before the first input of the player and no music. So the one
// AudioContext is made in sound.js, inside begin(), which only inputs call.
{
 const player=text('sound.js'),others=[...after].filter(([f])=>!/(^|\/)(sound(-[\w]+)?\.js|test-[\w-]+\.mjs)$/.test(f)).map(([,s])=>s).join('\n')
 need('silence','','sound only through sound.js',!/\bnew\s+(?:webkit)?Audio(?:Context)?\b|\bT\.(?:PositionalAudio|AudioListener)\b|<audio\b/.test(others+page))
 need('silence','','no sound before the first input',(player.match(/new Context\(/g)||[]).length===2&&!/^ begin\(\)/m.test(player)&&!/autoplay/i.test(player+page)&&/'pointerup','touchend','click','keydown'/.test(player))
 need('silence','','no music',!/music|glazba|muzika|song|melody/i.test(Object.keys(JSON.parse(text('../Assets/Sound/clips/clips.json'))).join(' ')))
}

// Assets outside Git: the archive of replaced originals is complete and intact.
const vault='../Archive/assets-20261223/',list=JSON.parse(text(vault+'index.json')).files
for(const e of list)need('original','Archive',e.file,existsSync(vault+e.file)&&createHash('sha256').update(readFileSync(vault+e.file)).digest('hex')===e.sha256)
const kit=new Set(readdirSync('../Assets/Kit'))
for(const e of list)if(e.file.startsWith('Kit/'))need('model','../Assets/Kit',e.file.slice(4),kit.has(e.file.slice(4)))

console.log(Object.entries(seen).map(([k,n])=>n+' '+k).join(', '))
if(lost.length){console.error('MISSING, compared with '+START+':\n'+lost.map(l=>'  '+l).join('\n'));process.exit(1)}
console.log('Everything the game had on 23 December 2026 is still there.')
