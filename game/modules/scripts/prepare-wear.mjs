// Draws the wear atlas of the first district once and saves it as district-wear.webp.
// The drawing takes about 6 s in a browser and always gives the same picture.
//   node prepare-wear.mjs     after every change of the drawing in district-wear.js
import {buildSync} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
const chrome=['/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const js=buildSync({stdin:{contents:"import {paint} from './district-wear.js';const c=document.createElement('canvas');c.width=c.height=2048;paint(c.getContext('2d',{willReadFrequently:true}));document.body.textContent=c.toDataURL('image/webp',.92)",resolveDir:process.cwd()},bundle:true,write:false,format:'iife'}).outputFiles[0].text
const dir=resolve('.venv/wear');mkdirSync(dir,{recursive:true});writeFileSync(dir+'/page.html','<!doctype html><meta charset=utf-8><body><script>'+js.replaceAll('</script','<\\/script')+'</script>')
const dom=execFileSync(chrome,['--headless=new','--disable-gpu','--user-data-dir='+dir+'/profile','--virtual-time-budget=60000','--dump-dom','file:///'+dir.replaceAll('\\','/')+'/page.html'],{encoding:'utf8',maxBuffer:1<<27,timeout:90e3,stdio:['ignore','pipe','ignore']})
const data=/data:image\/webp;base64,([A-Za-z0-9+/=]+)/.exec(dom);if(!data)throw Error('The browser gave no picture')
writeFileSync('district-wear.webp',Buffer.from(data[1],'base64'));rmSync(dir,{recursive:true,force:true})
console.log('district-wear.webp',Buffer.from(data[1],'base64').length)
