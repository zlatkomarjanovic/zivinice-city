import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {shopKit} from './shopkit.js'

globalThis.document={createElement:()=>createCanvas(2,2)}
const scene=new T.Scene(),rows=new Map()
const kit={names:()=>[],has:()=>true,field:(name,list)=>{rows.set(name,list);return {group:new T.Group()}}}
const sk=shopKit({T,scene,kit})
sk.frontage({x:10,y:2,z:12,yaw:Math.PI/2,w:4.74,title:'NEW SNACK',kind:'cafe'})
sk.frontage({x:20,y:1,z:2,yaw:0,w:3,title:'CAFFE',kind:'cafe'})
sk.frontage({x:20,y:1,z:12,yaw:0,w:3,title:'HAME',kind:'grocery'})
sk.flush()
assert.equal(rows.get('shop_int_cafe')?.length,1,'takeaway accidentally furnished as another bar')
assert.equal(rows.get('shop_int_clothes')?.length,1)
assert(!rows.has('shop_int_grocery'))
const group=sk.root.getObjectByName('Izlozi lokala')
assert(group?.children.length>3,'missing kitchen')
const bounds=new T.Box3().setFromObject(group)
assert(bounds.min.x>=6.79&&bounds.max.x<=9.71&&bounds.min.z>=9.62&&bounds.max.z<=14.38,'display projects beyond the turned frontage')
assert(scene.userData.fixtures.some(p=>bounds.containsPoint(new T.Vector3(p.x,p.y,p.z))),'room has no actual light')
console.log('shopkit: kitchen in turned bay, separate cafe and boutique')
