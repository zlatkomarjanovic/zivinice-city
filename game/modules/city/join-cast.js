// Who a player can be: grown-ups of the town (people/who.py), no uniforms of the police, nobody
// under eighteen. One list for the entry screen, for the player's body and for the others.
export const GENDERS=[['m','On'],['f','Ona']]
// id of rigs.json, what stands below the picture
export const CAST={
 m:[['senad','Senad'],['adnan','Adnan'],['tarik','Tarik'],['haris','Haris'],['igor','Igor'],['nedim','Nedim'],['vedran','Vedran'],['mirza','Mirza'],['zoran','Zoran'],['majstor','Majstor'],['advokat','Advokat'],['trkac','Sportista'],['konobar','Konobar'],['mujo','Mujo'],['ismet','Ismet']],
 f:[['nina','Nina'],['sanja','Sanja'],['lejla','Lejla'],['azra','Azra'],['dina','Dina'],['mirela','Mirela'],['ivana','Ivana'],['amela','Amela'],['nora','Nora'],['fatima','Fatima'],['merjem','Merjem'],['direktorica','Direktorica'],['trkacica','Sportistkinja'],['jasna','Jasna'],['hatidza','Hatidža']]}
export const has=(g,id)=>!!CAST[g]?.some(c=>c[0]===id)
export const bodyId=(id,g='m')=>has('m',id)||has('f',id)?id:CAST[g==='f'?'f':'m'][0][0]
export const titleOf=id=>[...CAST.m,...CAST.f].find(c=>c[0]===id)?.[1]||''
// Outfits: the clothes as they were photographed, and dyes for top, trousers and scarf.
// 0 keeps a garment as it is.
const SETS={
 m:[[0,0,0],[0x23262b,0x3d4f6b,0],[0x7a2b2e,0x17181b,0],[0x5e6f52,0x8c7f69,0],[0xd9d6cc,0x2a3140,0],[0x31405a,0x3a3b3e,0]],
 f:[[0,0,0],[0x23262b,0x3d4f6b,0x9b8a86],[0x7a2b2e,0x17181b,0xe4dfd4],[0x9b5f68,0x2a3140,0x3b4358],[0xe7e2d6,0x5f7590,0x6f2f3a],[0x2f4a3b,0x3a3b3e,0xc7b299]]}
// The dyes a body can take are written in its list (t top, l trousers, s scarf).
export function garment(spec,n=0){
 const d=spec?.dyes||'',c=SETS[spec?.female?'f':'m'][n%6]||SETS.m[0]
 return [d.includes('t')?c[0]:0,d.includes('l')?c[1]:0,d.includes('s')?c[2]:0]
}
// What the round buttons show: the colours that really change. One entry when nothing can be dyed.
export function outfits(spec){
 const seen=new Set(),out=[]
 for(let n=0;n<6;n++){const g=garment(spec,n),k=g.join();if(!seen.has(k)){seen.add(k);out.push({n,colours:g})}}
 return out
}
