// Small tables for the connection between the game and the others, without three.
export const LOOK=['r','g','b','metal','dirt','plate']
export const packLook=l=>l?LOOK.map(k=>+Math.max(-2,Math.min(4,+l[k]||0)).toFixed(3)):null
export const openLook=(l,model)=>l&&{...Object.fromEntries(LOOK.map((k,i)=>[k,l[i]])),model}
// Harm of one shot or blow with a thing in the hand. The server allows 45 at most.
const ARMS=[[/shotgun|sacm/i,34],[/rifle|pusk|ak|m70/i,24],[/smg|uzi/i,13],[/pistol|pist|gun/i,28],[/bat|palic|pipe|sipk|knife|noz/i,18]]
export const melee=name=>/bat|palic|pipe|sipk|knife|noz/i.test(name)
export const isWeapon=name=>({harm:ARMS.find(([r])=>r.test(name))?.[1]??15,shake:1.4})
