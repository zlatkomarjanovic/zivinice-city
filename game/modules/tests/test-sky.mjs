// The night above the town, the year in leaves and grass, the wet street and the mist.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STARS,readStars} from './sky-stars.js'
import {starCells} from './sky-night.js'
import {yearly,zvYear} from './sky-year.js'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
{
 const list=readStars(STARS);assert(list.length>7000&&list.length<9200)
 const near=(ra,dec,mag)=>assert(list.some(s=>Math.abs(s[0]-ra*Math.PI/180)<.002&&Math.abs(s[1]-dec*Math.PI/180)<.002&&Math.abs(s[2]-mag)<.06),'star at '+ra+' '+dec)
 near(101.287,-16.716,-1.46);near(279.235,38.784,.03);near(37.95,89.264,2.02) // Sirius, Vega, Polaris
 for(let i=1;i<list.length;i++)assert(list[i][2]>=list[i-1][2]-.034,'brightest first')
 const {data,kept}=starCells(list);assert(kept/list.length>.9,'stars lost to full cells: '+kept);assert.equal(data.length,256*256*4)
}
{
 yearly({turn:.7,bare:.2,bloom:0,dry:.4});assert.deepEqual(zvYear.value.toArray().map(v=>+v.toFixed(3)),[.7,.2,0,.4])
 // A winter that the player chose takes the leaves in every season, as before.
 yearly({turn:0,bare:0,bloom:1,dry:0},{snow:1,fog:.2});assert.equal(zvYear.value.y,1);assert.equal(zvYear.value.z,0)
}
{
 // Whole wet streets mirror, not only puddles, in the classic ground and in the tiles.
 for(const f of ['daylight.js','engine/surface.js'])assert(read(f).includes('max(.5*zvFilm*zvSheet'),f)
 assert(read('fog.glsl').includes('thick*exp(')&&read('lens.js').includes('u.fogOn.value=outside>.001?1:0'),'mist is there by day too')
 // Sizes of the air and shade passes do not hang on the size of the picture: that was a step in light.
 assert(!/scale>\.8|scale>=\.72/.test(read('lens.js')))
 const shot=[];for(const f of ['sky-night.js','sky-year.js','sky-astro.js','world-clock.js','fog.glsl','resolve.glsl'])if(read(f).includes(String.fromCharCode(0x2014)))shot.push(f)
 assert.deepEqual(shot,[])
}
console.log('PASS catalogued stars, year of leaves, wet streets, mist')
