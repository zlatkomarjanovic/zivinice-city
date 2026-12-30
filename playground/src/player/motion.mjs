export function createMotion(){
  const EYE=1.78,G=15,PI=Math.PI,MINA=12,MAXA=3200;
  const cl=(v,a,b)=>v<a?a:v>b?b:v,ex=(k,t)=>1-Math.exp(-k*t),n=v=>cl(+v||0,-1,1);
  let vx,vz,vy,yr,pr,jy,jv,ph,bob,land,gs,ta,lo,mode,jp;
  let turnRate=0,wallX=0,wallZ=0,runTime=0,driveOff=0;
  // Preserve acceleration through a quick Shift release and re-press.
  // A rolling change of gait has a different impulse from a standing start.
  let changing=false,wasRunning=false,paceRate=0;
  function endChange(){changing=wasRunning=false;paceRate=0;}
  let Y,stand,on,high,press,coyote,dip,twice,leaps=0,fell=0,see;
  // Stop for a conversation without losing the surface under our feet.
  function stop(){endChange();runTime=wallX=wallZ=turnRate=vx=vz=yr=pr=bob=press=coyote=dip=fell=0;jp=true;}
  function reset(){stop();vy=jy=jv=ph=land=0;gs=ta=lo=mode=null;jp=false;Y=see=null;stand=0;on=true;high=twice=false;}
  reset();
  function step(dt,s,i,blocked,ground){
    dt=cl(+dt||0,0,0.08);if(!dt)return false;
    const air=!!s.air,x0=s.x,z0=s.z,alt0=s.alt,yaw0=s.yaw,pitch0=s.pitch,gh=(x,z)=>+ground(x,z)||0;
    if(mode!==air){reset();mode=air;}
    if(ta===null)ta=air?+s.alt||MINA:EYE;
    if(air&&lo!==null&&Math.abs(s.alt-lo)>1e-9)ta+=s.alt-lo;
    const f=n(i.forward),sd=n(i.side),far=air?cl((ta-MINA)/250,0,1):1;
    // look: heavier damping and slower rates in close orbit
    const response=air?3+7*far:12,lk=ex(response,dt);
    const yawRate=n(i.turn)*(air?0.9+0.9*far:2.2),pitchRate=n(i.tilt)*(air?0.8+0.6*far:1.6);
    // Exact integral of the damped controller. Steer about its mid-frame heading.
    const dy=yawRate*dt+(yr-yawRate)*lk/response,dp=pitchRate*dt+(pr-pitchRate)*lk/response;
    yr+=(yawRate-yr)*lk;pr+=(pitchRate-pr)*lk;
    let y=s.yaw+dy;y-=Math.floor((y+PI)/(2*PI))*2*PI;s.yaw=y;
    const pm=air?PI/2-0.01:1.45;s.pitch=cl(s.pitch+dp,-pm,pm);
    const sy=Math.sin(yaw0+.5*dy),cy=Math.cos(yaw0+.5*dy);
    let mx=sd*cy+f*sy,mz=sd*sy-f*cy,m=Math.hypot(mx,mz);
    if(m>1){mx/=m;mz/=m;}
    let g=gh(s.x,s.z);
    if(air){
      const sp=cl(ta*0.7,6,1600)*(i.run?3:1),k=ex(2.5,dt);
      vx+=(mx*sp-vx)*k;vz+=(mz*sp-vz)*k;
      vy+=(n(i.lift)*cl(ta*0.8,6,1200)*(i.run?2:1)-vy)*ex(3,dt);
      ta+=vy*dt;
      if(ta<MINA){ta+=(MINA-ta)*ex(4,dt);if(vy<0)vy=0;}
      if(ta>MAXA){ta=MAXA;if(vy>0)vy=0;}
      s.x+=vx*dt;s.z+=vz*dt;
    }else{
      // The feet have a height of their own (Y). On plain ground it is the height of the
      // ground; in the air, on a roof or on a balcony it is not. What stands there is told by
      // i.floor(x,z,y): the highest surface under y, and i.sole(x,z): the ground as it is walked on.
      const base=(x,z)=>i.sole?i.sole(x,z):gh(x,z),under=(x,z,y)=>{const b=base(x,z),f=i.floor?i.floor(x,z,y):null;return f!=null&&f>b+.12?f:b};
      if(Y===null){on=true;high=false;}
      fell=0;
      if(on&&!high)Y=stand=i.sole?i.sole(s.x,s.z):g;
      // Constrain the command as well as velocity. Otherwise steering toward
      // a wall rebuilds lateral momentum even after releasing the strafe key.
      if(wallX||wallZ){
        if(wallX&&mx*wallX>0&&blocked(s.x+.16*wallX,s.z,Y,high||!on))mx=0;
        else wallX=0;
        if(wallZ&&mz*wallZ>0&&blocked(s.x,s.z+.16*wallZ,Y,high||!on))mz=0;
        else wallZ=0;
        m=Math.hypot(mx,mz);
      }
      const gr=on;
      let sp=i.run?5.4:1.55;
      if(m>0.01){
        const d=Math.hypot(mx,mz),h=high?under:gh,sl=(h(s.x+mx/d*0.6,s.z+mz/d*0.6,Y+.75)-(high?Y:g))/0.6;
        if(!high||Math.abs(sl)<1.4)sp*=sl>0?cl(1-sl*(high?.55:1.3),high?.45:0,1):1+Math.min(-sl,0.4)*0.4;
      }
      // Integrate in metres, independently of render cadence. Only the cheap
      // velocity math is substepped. Collision queries use the swept distance.
      let dx=0,dz=0;
      const drive=m>.045,mag=drive?Math.min(m,1):0;
      if(gr){
        const count=Math.ceil(dt*120),h=dt/count;
        const target=drive?Math.atan2(mx,-mz):0;
        let speed=Math.hypot(vx,vz),course=speed>.001?Math.atan2(vx,-vz):target;
        if(!drive||wallX||wallZ)endChange();
        else{
          if(wasRunning!==!!i.run&&speed>.72)changing=true;
          wasRunning=!!i.run;
        }
        for(let j=0;j<count;j++){
          const angle=drive?target-course:0;
          const error=angle>PI?angle-2*PI:angle< -PI?angle+2*PI:angle;
          const bend=Math.abs(error),reverse=bend>2.62;
          // A clean run-up earns a longer stride. Keep velocity on release.
          if(i.run&&mag>.86&&bend<(speed>5.41?.92:.27)&&!wallX&&!wallZ){
            // A course correction or a quick tap of Shift at speed is not a standing start.
            if(!runTime){
              driveOff=cl((3.65-speed)/3.2,0,1)*(changing?.33:1);
              if(speed>5.4)runTime=1+1.15*cl((speed-5.4)/1.836,0,1);
            }
            runTime=Math.min(2.15,runTime+h);
          }
          else runTime=0;
          // Plant, brake, then push off. An about-face must not turn into an arc.
          if(reverse){
            changing=false;paceRate=0;
            const brake=24.8,t=Math.min(h,speed/brake);
            const coast=(speed-.5*brake*t)*t;
            dx+=Math.sin(course)*coast;dz-=Math.cos(course)*coast;
            speed=Math.max(0,speed-brake*t);turnRate=0;
            if(t<h){
              course=target;
              speed=Math.min(mag*sp,(i.run?14:9.5)*(h-t));
              dx+=mx*speed*.5*(h-t)/mag;dz+=mz*speed*.5*(h-t)/mag;
            }
            continue;
          }
          const limit=cl(13-speed*1.33,5.8,12);
          const rate=!drive?0:cl(16*error,-limit,limit);
          turnRate+=cl(rate-turnRate,-105*h,105*h);
          const swing=!drive?0:cl(turnRate*h,Math.min(0,error),Math.max(0,error));
          const build=cl((runTime-1)/1.15,0,1);
          const want=mag*sp*(1+.34*build*build*(3-2*build))*(1-.46*cl((bend-.38)/1.62,0,1));
          const start=speed;
          // Decelerate hardest on the first plant, then ease into the last half step.
          const brake=!drive?cl(speed*4+6,8,25):14;
          const accel=!i.run?9.5:speed<1.6?14:16;
          if(changing){
            // Exact critical damping in speed space. Finish the next
            // support before full flight, allow longer to return to walk.
            const k=i.run?9.4:7.9,u=speed-want,q=paceRate+k*u,t=Math.exp(-k*h);
            const next=want+(u+q*h)*t;
            paceRate=(paceRate-k*q*h)*t;
            speed=cl(next,Math.max(0,speed-brake*h),speed+accel*h);
            if(Math.abs(speed-want)<.014&&Math.abs(paceRate)<.13){changing=false;paceRate=0;}
          }else speed+=cl(want-speed,-brake*h,accel*h);
          const travel=(start+speed)*.5*h;
          dx+=Math.sin(course+swing*.5)*travel;dz-=Math.cos(course+swing*.5)*travel;
          course+=swing;
          if(speed<.001||Math.abs(swing-error)<1e-6)turnRate=0;
        }
        if(speed>.001){vx=speed*Math.sin(course);vz=-speed*Math.cos(course);}
        else vx=vz=0;
      }else{
        changing=false;paceRate=turnRate=0;
        sp=Math.max(sp,Math.min(Math.hypot(vx,vz),7.25));
        const rate=drive?3.4:.35,k=ex(rate,dt),tx=drive?mx*sp:0,tz=drive?mz*sp:0;
        dx=tx*dt+(vx-tx)*k/rate;dz=tz*dt+(vz-tz)*k/rate;
        vx+=(tx-vx)*k;vz+=(tz-vz)*k;
      }
      // Space: remembered for a moment before the landing and after an edge.
      if(i.jump&&!jp)press=.13;else press-=dt;
      jp=!!i.jump;
      coyote=gr?.1:coyote-dt;
      if(press>0&&dip<=0&&coyote>0){press=0;coyote=0;dip=.075;}
      else if(press>0&&!gr&&dip<=0&&twice&&!i.singleJump){
        // The second one, off nothing but the swing of arms and knees.
        press=0;twice=false;jv=5.5;leaps++;if(m>0.01){vx+=mx*1.1;vz+=mz*1.1;}
      }
      let fly=dt;
      if(dip>0){dip-=dt;if(dip<=1e-9){fly=Math.max(0,-dip);dip=0;jv=i.singleJump?5.45:6.4;on=false;twice=true;leaps++;}}
      const wasY=Y;
      if(!on){
        if(jv>0){
          const up=i.jump?G:G*1.35,t=Math.min(fly,jv/up);
          Y+=(jv-.5*up*t)*t;jv-=up*t;fly-=t;
        }
        if(fly>0){const end=Math.max(-34,jv-G*1.4*fly);Y+=(jv+end)*.5*fly;jv=end}
      }
      const ns=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16)),no=(x,z)=>blocked(x,z,Y,high||!on);
      let ax=dx/ns,az=dz/ns;
      for(let q=0;q<ns&&(ax||az);q++){
        const nx=s.x+ax,nz=s.z+az;
        if(!no(nx,nz)){s.x=nx;s.z=nz;}
        else if(ax&&az&&!no(nx,s.z)){s.x=nx;wallZ=Math.sign(az);turnRate=az=vz=0;}
        else if(ax&&az&&!no(s.x,nz)){s.z=nz;wallX=Math.sign(ax);turnRate=ax=vx=0;}
        else{wallX=Math.sign(ax);wallZ=Math.sign(az);turnRate=vx=vz=0;break;}
      }
      if(wallX||wallZ)runTime=0;
      if(on){
        const h=high?under(s.x,s.z,Y+.5):base(s.x,s.z);
        // Off an edge: from here it falls, it is not set down.
        if(h<Y-.5){on=false;jv=0;twice=true;stand=Y;}
        else{stand=h;Y=h;high=high&&h>base(s.x,s.z)+.12;}
      }
      if(!on){
        const top=Math.max(wasY,Y),h=under(s.x,s.z,top+(jv<=0?.06:-.02));
        if(Y<=h&&(jv<=0||h>wasY+.02)){fell=Math.max(0,-jv);land=Math.min(0.2,fell*0.016);jv=0;Y=stand=h;on=true;high=h>base(s.x,s.z)+.12;twice=false;}
        else stand=Math.min(Y,h);
      }
      jy=on?0:Math.max(.003,Y-stand);
      const moved=Math.hypot(s.x-x0,s.z-z0);
      if(gr)ph+=moved/(.78+.72*cl((moved/dt-1.55)/3.85,0,1))*PI;
      const amp=gr?Math.min(moved/dt*0.012,0.04)*cl(i.motion??1,0,1):0;
      bob+=((Math.abs(Math.sin(ph))-0.5)*amp-bob)*ex(15,dt);
      land*=1-ex(9,dt);
      // The view behind his back rises late with a jump and comes down with a fall.
      see=see===null||on&&Math.abs(see-Y)<.6?Y:on?see+(Y-see)*ex(9,dt):Math.max(Y-.55,Math.min(Y+.15,see));
    }
    if(Math.abs(s.x)>3999){s.x=cl(s.x,-3999,3999);vx=0;}
    if(Math.abs(s.z)>2999){s.z=cl(s.z,-2999,2999);vz=0;}
    g=gh(s.x,s.z);
    if(gs===null)gs=g;
    gs+=(g-gs)*ex(air?2.5:14,dt);
    if(!air)gs=cl(gs,g-0.5,g+0.5);
    s.alt=air?cl(ta+gs-g,MINA,MAXA):Math.max(0.4,EYE+(high||!on?Y-(i.sole?i.sole(s.x,s.z):g):0)+bob-land+(high||!on?0:gs-g));
    lo=s.alt;
    return Math.abs(x0-s.x)>1e-7||Math.abs(z0-s.z)>1e-7||Math.abs(alt0-s.alt)>1e-7||Math.abs(yaw0-s.yaw)>1e-7||Math.abs(pitch0-s.pitch)>1e-7;
  }
  return{step,reset,stop,get jump(){return jy},
    // A glancing shoulder contact carries on along the tangent. Leave
    // vertical travel and the steering integrator alone.
    deflect(nx,nz,amount){
      const into=vx*nx+vz*nz;
      if(into>=0||!Number.isFinite(into+amount))return;
      const impulse=into*cl(amount,0,1);
      vx-=nx*impulse;vz-=nz*impulse;
      if(Math.hypot(vx,vz)<5.4){runTime=0;paceRate=0;changing=true;}
    },
    get launch(){const t=cl((runTime-.38)/.94,0,1);return runTime>0?driveOff*(1-t*t*(3-2*t)):0},
    // feet: their height in the town, stand: what is under them, high: not on the plain ground.
    get feet(){return Y},get stand(){return stand},get high(){return Y!==null&&(high||!on)},get grounded(){return on},get perched(){return high&&on},
    get fall(){return jv},get landed(){return fell},get dip(){return dip>0?1-dip/.075:0},get leaps(){return leaps},get twice(){return !on&&!twice},
    get vx(){return vx},get vz(){return vz},get eye(){return Y+EYE+bob-land},get view(){return see??Y},
    // Another movement (parkour-walk.js) has put the person somewhere, or lets go of him in the air.
    put(y,o={}){endChange();runTime=wallX=wallZ=turnRate=0;Y=stand=y;on=o.on??true;high=o.high??on;jv=o.up||0;vx=o.vx||0;vz=o.vz||0;jy=on?0:.003;twice=o.twice??!on;dip=press=coyote=0;jp=true;gs=null;see=see===null?y:Math.max(y-.6,Math.min(y+.6,see));}};
}
