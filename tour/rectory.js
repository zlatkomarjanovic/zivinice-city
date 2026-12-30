// Parish residence facade, expressed in the church frame. The original
// block, gable, overhangs, window openings and drainage stay in place.
for(let side=0;side<4;side++){
 const a=side*PI/2,c=Math.cos(a),s=Math.sin(a)
 const n=side%2?4:5,depth=side%2?8.126:6.331
 const add=(color,u,y,v,w,h,t,key='wall',angle=0)=>rb(color,u*c-v*s,y,u*s+v*c,w,h,t,key,a+angle)
 for(let j=0;j<n;j++){
  if(!side&&j===2)continue
  const x=(j-(n-1)*.5)*3.057
  for(let k=0;k<2;k++){
   const y=1.16+k*3.163
   for(let sign of [-1,1]){
    add(0xddd6c3,x+sign*.948,y-.045,depth+.069,.115,1.775,.212)
    add(0xf2ede4,x+sign*.865,y+.036,depth+.148,.062,1.57,.097)
    add(0x60727c,x+sign*.439,y+.11,depth+.117,.747,1.039,.031,'transom')
    add(0x748996,x+sign*.439,y+1.226,depth+.122,.751,.29,.027,'transom')
    add(0x4e5251,x+sign*.077,y+.592,depth+.208,.023,.163,.027,'brass')
   }
   add(0x888173,x,y-.092,depth+.124,2.079,.044,.353,'stone')
   add(0xeee9dd,x,y+1.657,depth+.021,2.124,.114,.237)
   const shade=(side*13+j*31+k*17)%7
   for(let r=0;r<shade;r++)add(0xbbb8ad,x,y+1.48-r*.049,depth+.165,1.668,.044,.047)
  }
 }
 for(let j=0;j<10;j++)add(0x89857b,(j-4.5)*(side%2?1.19:1.54),.01,depth+.034,.021,.94,.047,'stone')
 for(let j=-7;j<=7;j++)if(!(side%2)){
  add(0x655044,j*1.112,6.657,6.613,.126,.194,.62)
  add(0xb5a79b,j*1.112,6.924,7.019,.026,.146,.12,'brass')
 }
}
rb(0x47362c,0,.285,8.206,2.09,2.599,.114,'oak')
for(const s of [-1,1]){
 rb(0x6a4836,s*.515,.329,8.281,.973,2.483,.062,'oak')
 rb(0x344c56,s*.515,1.073,8.323,.772,1.586,.056,'glass')
 for(let k=0;k<3;k++)rb(0xa78a60,s*.519,1.276+.45*k,8.371,.826,.029,.038,'brass')
 rb(0xdecfaa,s*.125,1.052,8.395,.041,.52,.056,'brass')
 rb(0x938e80,s*2.438,2.044,8.212,.226,.463,.27,'brass')
 rb(0xffecba,s*2.438,2.104,8.372,.16,.322,.106,'sconce')
 for(let j=0;j<4;j++)rb(0xb4b6ae,s*2.531,.72+.49*j,8.127,.184,.036,.093)
}
for(let j=-3;j<=3;j++)rb(0xf3ecdf,j*.612,3.897,8.201,.057,1.813,.072)
rb(0xe3dcd0,0,3.74,8.214,4.14,.127,.381,'stone')
rb(0x51453b,0,2.968,8.458,4.213,.11,.952,'brass')
rb(0xa8b9bb,0,3.069,8.424,4.32,.055,.981,'transom')
for(const s of [-1,1])beam(house,0x545257,rp(1.82*s,2.601,8.13),rp(1.82*s,2.996,8.834),.056,'brass')
for(let j=0;j<7;j++)rb(0x434d50,0,7.01+.137*j,8.056,1.235-j*.096,.081,.079,'brass')
for(let j=0;j<=28;j++){
 const x=-8.385+j*.599
 for(let s of [-1,1])beam(house,0xb2674a,rp(x,7.12,s*6.92),rp(x,10.622,0),.046,'wall')
}
for(let j=0;j<35;j++)beam(house,j%4===0?0xb6674d:0xa65a41,rp(-8.74+j*.5,10.617,0),rp(-8.254+j*.5,10.617,0),.192,'wall',rod)
rb(0xb7a491,4.86,9,-1.628,.83,2.294,.846)
rb(0x656160,4.86,11.267,-1.628,1.03,.127,1.051,'stone')
for(let i of [-1,1])rb(0x544d46,4.86+i*.198,11.394,-1.628,.197,.295,.201,'brass')
