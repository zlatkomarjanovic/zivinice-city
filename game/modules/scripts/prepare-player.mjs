// Build the player from its sources: ../Assets/Street/player.glb.
//   node prepare-player.mjs
// Microsoft Rocketbox (MIT), https://github.com/microsoft/Microsoft-Rocketbox:
//   body Male_Adult_20, head Police_Male_07, recordings of the motion library.
// 1. blender/player_convert.py reads the FBX files into .venv/player2 (once, needs Blender 4.5)
// 2. people/player.py joins head and body, paints, and writes the file (18 s)
import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
if(!existsSync('.venv/player2/body.npz')||!existsSync('.venv/player2/head.npz'))throw Error('First run blender/player_convert.py: -- body <Male_Adult_20.fbx> .venv/player2/body.npz, -- body <Police_Male_07.fbx> .venv/player2/head.npz, -- motion .venv/player2/motion <recordings>')
const run=spawnSync('.venv/Scripts/python.exe',['people/player.py'],{stdio:'inherit'})
if(run.status)throw Error('people/player.py failed')
const b=readFileSync('../Assets/Street/player.glb'),info=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
if(info.animations.length<16||!info.skins.length)throw Error('Incomplete player')
console.log('Player',b.length,info.animations.map(a=>a.name).join(' '))
