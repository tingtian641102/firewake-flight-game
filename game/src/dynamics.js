"use strict";
(function () {
  const {D,vec,wrap,clamp,mix,smooth,decay,surface,ground,onRunway,obstruction,cfg}=FW;
  const G=9.80665, AREA=104, CAPACITY=4600, DRY=11840, FUEL=1250;
  const probes=[[0,-1,-8],[-13.7,.96,1],[13.7,.96,1],[0,.4,8],[-12,-1.2,1],[12,-1.2,1]];
  function newAircraft([x,y,z,course,water],fuel=100){
    const a={x,y,z,hdg:course*D,bank:0,pitch:0,gamma:0,alpha:.074,slip:0,
      rollRate:0,load:1,throttle:.67,rpm:.67,v:62,vx:0,vy:0,vz:-62,water,
      fuel,hull:100,gear:0,gearCommand:false,flaps:0,braking:false,
      shake:0,splash:0,scooping:false,rolling:false,stall:0,damageTime:0,
      right:0,up:0,agl:y-surface(x,z),sink:0,impact:0,fallen:'',elevator:0,
      rudder:0,groundSpeed:62,release:0,prop:0,windX:0,windZ:0,trim:0};
    a.vx=a.v*Math.sin(a.hdg);a.vz=-a.v*Math.cos(a.hdg);
    return a;
  }
  function windAt(s,t,x,y,z) {
    const k=s.wind*(.48+.52*smooth(10,145,y)), gust=.25*Math.sin(.56*t+x*.003)+.15*Math.sin(z*.015+t*1.2);
    return [k*(Math.sin(s.bearing*D)+gust),k*(-Math.cos(s.bearing*D)+.24*Math.cos(.74*t+x*.006))];
  }
  function aeroCoefficients(aoa,flaps,groundEffect,gear,airbrake){
    const onset=.255+.035*flaps;
    const stall=smooth(onset,onset+.11,aoa);
    const linear=.28+5.45*aoa+flaps*.39;
    const cl=mix(linear,.6*Math.sin(2*aoa)+.52,stall);
    const cd=.044+(.054-.021*groundEffect)*cl*cl+.018*gear+.033*flaps+.115*airbrake+.23*stall;
    return {cl,cd,stall};
  }
  function stepFlight(a,stick,course,dt) {
    const {turn,pull,thrust,action}=stick;
    const {landing,skim,wx,wz,thermal,rollGuide,pitchGuide,autoPower}=course;
    a.windX=wx;a.windZ=wz;
    a.right=decay(a.right,turn,7,dt);
    a.up=decay(a.up,pull,7,dt);
    a.splash=Math.max(0,a.splash-dt*2.7);
    a.release=Math.max(0,a.release-dt);
    a.shake=decay(a.shake,0,3,dt);
    a.damageTime=Math.max(0,a.damageTime-dt);
    a.prop=(a.prop+dt*(40+109*a.rpm))%(Math.PI*2);
    a.scooping=false;
    a.throttle=clamp(a.throttle+thrust*dt*.48);
    if(autoPower>=0&&!thrust)a.throttle=decay(a.throttle,autoPower,1.42,dt);
    if(a.fuel<=0)a.throttle=0;
    a.rpm=decay(a.rpm,a.throttle,2.24,dt);
    a.fuel=Math.max(0,a.fuel-(a.rpm*2.8+.55)/FUEL*100*dt);
    a.gear=clamp(a.gear+(a.gearCommand?1:-1)*dt*.78);
    a.flaps=decay(a.flaps,landing?1:skim?.7:smooth(54,40,a.v)*.6,1.68,dt);
    a.braking=a.rolling&&action;
    if(a.rolling){
      // Differential braking, rudder authority and the strut settling after flare.
      a.v=Math.max(0,a.v+dt*(a.rpm*3.15-.00067*a.v*a.v-1.22-(action?6.2:0)));
      a.hdg=wrap(a.hdg+dt*(a.right*.32+clamp(-a.hdg*2.2-a.x*.014,-.28,.28)*(cfg.assisted?1:0))*clamp(a.v/15));
      a.bank=decay(a.bank,0,4,dt);a.pitch=decay(a.pitch,0,3,dt);
      a.vx=a.v*Math.sin(a.hdg);a.vz=-a.v*Math.cos(a.hdg);a.vy=0;
      a.x+=dt*a.vx;a.z+=dt*a.vz;a.groundSpeed=a.v;
      if(!onRunway(a.x,a.z))a.fallen='overrun';
      return;
    }
    const mass=DRY+a.water+FUEL*a.fuel*.01;
    const qS=.6125*Math.exp(-a.y/9100)*a.v*a.v*AREA;
    const authority=clamp(qS/150000,.25,1.16);
    const near=surface(a.x,a.z);
    a.agl=a.y-near;
    const bankLimit=(cfg.assisted?54:67)*D*(.115+.885*smooth(3,23,a.agl));
    const bankDemand=clamp(a.right*bankLimit+(1-Math.abs(a.right))*rollGuide,-bankLimit,bankLimit);
    // Damped roll servo. Full tanks add inertia and cost lift during steep turns.
    const torque=(bankDemand-a.bank)*15*authority*(15300/mass)-a.rollRate*6;
    a.rollRate=clamp(a.rollRate+torque*dt,-1.55,1.55);
    a.bank+=a.rollRate*dt;
    const gravity=G*Math.cos(a.gamma);
    const flare=near<=0&&skim&&a.agl<6&&a.v>37;
    let desired=clamp(a.up*(a.up>0?.36:.37)+(1-Math.abs(a.up))*pitchGuide,-.4,.41);
    if(flare&&cfg.assisted)desired=Math.max(desired,-.03);
    const pitchError=desired-a.gamma;
    const gDemand=clamp(gravity+pitchError*1.95*a.v,-6,25)/Math.max(.48,Math.cos(a.bank));
    const incidence=(mass*gDemand/Math.max(qS,7000)-.28-.39*a.flaps)/5.45;
    a.alpha=decay(a.alpha,clamp(incidence,-.145,.252+.03*a.flaps+(a.v<39?.098:0)),7*authority,dt);
    const aero=aeroCoefficients(a.alpha,a.flaps,smooth(13,1.7,a.agl),a.gear,(thrust<-.5||landing||skim)&&a.throttle<.16?1:0);
    a.stall=Math.max(aero.stall,smooth(41-a.flaps*3,32-a.flaps*3,a.v));
    const lift=aero.cl*qS,drag=aero.cd*qS;
    const propForce=34600*a.rpm*(.62+.38*a.hull*.01)*clamp(1.48-a.v/130,.27,1.14);
    a.load=lift/(mass*G);
    const angular=(lift*Math.cos(a.bank)/mass-gravity+thermal)/Math.max(18,a.v);
    a.gamma=clamp(a.gamma+angular*dt,-.88,.53);
    a.v=clamp(a.v+dt*((propForce-drag)/mass-G*Math.sin(a.gamma)),19,116);
    a.slip=decay(a.slip,-a.rollRate*.047+stick.yaw*.095,2.8,dt);
    a.rudder=stick.yaw;
    a.hdg=wrap(a.hdg+dt*(lift*Math.sin(a.bank)/(mass*Math.max(17,a.v*Math.cos(a.gamma)))+.12*stick.yaw));
    a.pitch=decay(a.pitch,a.gamma+a.alpha*.56-.03+.025*a.flaps,5,dt);
    a.elevator=decay(a.elevator,clamp(pitchError*5,-1,1),6,dt);
    const horizontal=a.v*Math.cos(a.gamma);
    a.vx=horizontal*Math.sin(a.hdg+a.slip)+wx;
    a.vz=-horizontal*Math.cos(a.hdg+a.slip)+wz;
    a.vy=a.v*Math.sin(a.gamma);
    a.groundSpeed=Math.hypot(a.vx,a.vz);
    a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;
    const h=ground(a.x,a.z);
    a.agl=a.y-Math.max(h,0);
    if(h<=0)hydroplane(a,action,dt);
    else if(a.agl<1.7+a.gear*1.2)touchdown(a,landing);
    if(a.agl<15||Math.abs(a.z-75)<25||h>0)testClearance(a);
    if(a.v>101)damage(a,(a.v-101)*1.1*dt,'speed');
    if(Math.abs(a.x)>4350||Math.abs(a.z)>4350)a.fallen='boundary';
    if(a.hull<=0&&!a.fallen)a.fallen='damage';
  }
  function damage(a,amount,cause) {
    a.hull=Math.max(0,a.hull-amount);
    a.shake=Math.max(a.shake,Math.min(1,amount*.055));
    a.damageTime=.42;
    if(a.hull<=0&&!a.fallen)a.fallen=cause;
  }
  function hydroplane(a,action,dt){
    if(a.y>7.5)return;
    if(a.y<=1.84){
      if(a.gear>.25||a.vy< -7.3||Math.abs(a.bank)>.36||a.v>78||a.v<25){
        a.fallen='water';return;
      }
      if(a.vy< -4.4)damage(a,(-a.vy-4.4)*10,'water');
      a.y=1.84;a.vy=Math.max(0,a.vy);a.gamma=Math.max(a.gamma,-.005);
      a.pitch=Math.max(a.pitch,.025);a.v-=dt*.64;
    }
    if(a.y<4)a.splash=1;
    if(action&&a.water<CAPACITY&&Math.abs(a.bank)<.27&&a.gear<.15&&a.v<72&&a.v>32){
      a.scooping=true;
      a.water=Math.min(CAPACITY,a.water+dt*1410);
      a.shake=.087;a.splash=1;a.v-=dt*1.65;
    }
  }
  function touchdown(a,landing){
    if(!onRunway(a.x,a.z)){a.fallen='terrain';return}
    if(a.gear<.94){a.fallen='gear';return}
    if(a.v>64||a.v<28||a.vy< -5.6||Math.abs(a.bank)>.22||Math.abs(a.hdg)>.27||a.pitch<-.16){
      a.fallen='hard';return;
    }
    if(!landing){a.fallen='early';return}
    a.impact=Math.abs(a.vy);a.sink=a.vy;
    a.rolling=true;a.y=FW.field.y+2.88;a.gamma=0;a.throttle=0;
    a.shake=clamp(.1+a.impact*.1);a.agl=2.88;
    a.touchX=a.x;a.touchZ=a.z;a.touchSpeed=a.v;
    if(a.impact>3.5)damage(a,9*(a.impact-3.5),'hard');
  }
  function testClearance(a){
    const cs=Math.cos(a.hdg),sn=Math.sin(a.hdg),sb=Math.sin(a.bank),sp=Math.sin(a.pitch);
    for(let i=-1;i<probes.length;i++){
      const p=probes[i]||[0,0,0];
      const x=a.x+p[0]*cs-p[2]*sn,z=a.z+p[0]*sn+p[2]*cs,y=a.y+p[1]-p[0]*sb-p[2]*sp;
      if(obstruction(x,y,z)){a.fallen='obstacle';return}
      if((y<-.38||y<ground(x,z)-.1)&&!a.rolling){a.fallen=ground(x,z)<0?'water':'terrain';return}
    }
  }
  function predictDrop(a) {
    let x=a.x,y=a.y-1,z=a.z,vx=a.vx,vy=a.vy-2,vz=a.vz,t=0;
    while(t<18&&y>surface(x,z)){
      let h=.065;
      vx+=(a.windX-vx)*.129*h;vz+=(a.windZ-vz)*.129*h;vy-=h*(G+.09*vy);
      x+=vx*h;y+=vy*h;z+=vz*h;t+=h;
    }
    return {x,z,y:surface(x,z),t};
  }
  Object.assign(FW,{newAircraft,windAt,stepFlight,predictDrop,damage,CAPACITY});
})();
