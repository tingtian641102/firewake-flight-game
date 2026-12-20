"use strict";
(function () {
  const {vec,tr,D,clamp,mix,wrap,smooth,cfg,pad,surface,CAPACITY,predictDrop}=FW;
  const gate=(x,y,z,r=77)=>({type:'gate',x,y,z,r});
  const fire=(x,z,r=115)=>({type:'fire',x,y:0,z,r});
  const lake=(x,z,dx,dz)=>({type:'scoop',x,y:4,z,r:125,dx,dz});
  const strip=()=>({type:'land',x:0,y:51,z:-1680,r:35});
  const missions=[
    {
      name:['松湾初航','Pine Bay'], region:['松湾 · 晴','PINE BAY · CLEAR'],
      brief:['满载起飞。穿过三道航标，扑灭护林站附近的山火，然后在 36 号跑道降落。','Fly three gates with a full tank. Quench the ranger station fire and land on runway 36.'],
      route:[gate(-41,145,1070),gate(60,137,497),gate(5,118,-247,85),fire(0,-994,135),strip()],
      start:[-125,154,1630,9,CAPACITY],wind:1.2,bearing:240,light:'day',par:75
    },
    {
      name:['穿峡汲水','Narrows Run'],region:['赤杉峡 · 侧风','REDWOOD PASS · CROSSWIND'],
      brief:['空舱出发，沿湖面汲水。拉升飞越红桥，扑灭西岸火点，左转穿过峡谷出口。','Skim the lake to fill your tank. Clear the bridge, douse the fire on the west shore and turn left through the canyon exit.'],
      route:[gate(-18,62,2440,60),lake(0,2020,0,-1),gate(31,114,578,87),gate(-110,155,-156,102),
        fire(-445,-845,146),gate(-1180,238,-772,148),gate(-1700,150,-322,118),gate(-2350,101,180,109)],
      start:[-76,114,3040,6,0],wind:4.2,bearing:91,light:'morning',par:115
    },
    {
      name:['暮色防线','Last Light'],region:['双峰岭 · 暮色','TWIN PEAKS · DUSK'],
      brief:['日落前控制两处火场。在东湾补水，扑灭岛上第二处火点，沿灯光返航降落。','Contain both fires before dark. Refill in East Bay, hit the island blaze and follow the lights back to runway 36.'],
      route:[gate(487,192,-1120,105),fire(618,-588,147),gate(1080,113,120,125),lake(1360,754,.015,1),
        gate(1292,117,1584,96),fire(873,2194,165),gate(95,223,2300,137),gate(-131,154,1630,113),
        gate(-10,135,599,90),gate(0,120,-270,90),strip()],
      start:[290,230,-1710,162,CAPACITY],wind:6.7,bearing:205,light:'dusk',par:181
    },
    {
      name:['自由飞行','Free Flight'],region:['云杉湖 · 自由探索','SPRUCE LAKE · OPEN SKY'],
      brief:['自由探索湖区。练习汲水、投水和降落，试试驾驶舱视角。无航标限制，燃油不限。','Explore the lake without gates or fuel limits. Practice scooping, dropping water or landing in cockpit view.'],
      route:[],start:[298,225,2060,-18,CAPACITY],wind:2.5,bearing:15,light:'day',par:0
    }
  ];
  function prepareRoute(s) {
    let [px,py,pz]=s.start;
    for(const p of s.route) {
      if(p.type==='fire')p.y=surface(p.x,p.z);
      const dist=Math.hypot(p.x-px,p.z-pz);
      p.nx=(p.x-px)/dist;p.nz=(p.z-pz)/dist;
      p.angle=Math.atan2(p.nx,-p.nz);
      px=p.x;py=p.y;pz=p.z;
    }
  }
  function getAdvice(run,a,p){
    const land=p?.type==='land'||(run.free&&a.z< -560&&Math.abs(a.x)<450&&Math.abs(a.hdg)<1);
    const skim=p?.type==='scoop'||(run.free&&a.y<12);
    const [wx,wz]=FW.windAt(run.scenario,run.time,a.x,a.y,a.z);
    let thermal=0;
    for(const f of run.fires){
      const d=Math.hypot(a.x-f.x,a.z-f.z);
      if(d>260||f.out)continue;
      thermal+=3.7*smooth(260,50,d)*(1+.46*Math.sin(run.time*4.1));
      if(d<122&&a.y-f.y<46)FW.damage(a,(46-a.y+f.y)*.9*run.dt,'heat');
    }
    
    const guide={landing:land,skim,wx,wz,thermal,rollGuide:0,pitchGuide:0,autoPower:-1};
    if(!p||!cfg.assisted||a.rolling)return guide;
    const d=Math.hypot(p.x-a.x,p.z-a.z);
    let x=p.x,z=p.z,y=p.y,rate=.16,roll=(run.index===4?17:30)*D;
    if(p.type==='fire'){
      y=p.y+99;
      rate=.12;
    }
    if(land){
      const lead=clamp((a.z+1790)*.48,123,400);
      z=a.z-lead;x=0;
      y=50.64+Math.max(0,a.z+1690)*.081;
      roll=Math.min(32*D,4*D+smooth(50,110,a.y)*27*D);
      rate=.132;
      guide.autoPower=clamp(.345+(49-a.v)*.072-.12*smooth(75,52,a.y),.03,.73);
      guide.pitchGuide=clamp((y-a.y)*.016-.078,-.155,-.014);
      if(a.y<60)guide.pitchGuide=clamp((50.37-a.y)*.012,-.071,-.014);
    }else if(skim){
      const along=(a.x-p.x)*p.dx+(a.z-p.z)*p.dz;
      x=p.x+Math.max(0,along+255)*p.dx;z=p.z+Math.max(0,along+255)*p.dz;
      y=3.6;rate=.172;
      guide.autoPower=clamp(.52+(52-a.v)*.067,.14,.94);
      guide.pitchGuide=clamp((y-a.y)*.015,-rate,.1);
      roll=40*D;
    }else{
      guide.pitchGuide=clamp((y-a.y)/Math.max(95,d*.64),-rate,rate);
      if(p.y>a.y&&a.agl<40)guide.pitchGuide=clamp((y-a.y)*.018,0,.245);
      if(a.v<49)guide.pitchGuide=Math.min(guide.pitchGuide,.04);
    }
    const desired=Math.atan2(x-a.x,-(z-a.z)),crosswind=wx*Math.cos(desired)+wz*Math.sin(desired);
    const error=wrap(desired-a.hdg-Math.asin(clamp(crosswind/a.v,-.5,.5)));
    const k=land?3.8:2.35;
    guide.rollGuide=clamp(error*k-a.rollRate*.3,-roll,roll);
    if(!land&&d<115)guide.rollGuide*=d/115;
    if(a.v<38)guide.pitchGuide=-.19;
    return guide;
  }
  class Sortie {
    constructor(index,notify=()=>{}){
      this.trace=[];this.energy=70;this.boost=false;
      this.index=index;this.scenario=missions[index];this.free=index===3;
      prepareRoute(this.scenario);
      this.air=FW.newAircraft(this.scenario.start);
      this.route=this.scenario.route;
      this.fires=this.route.filter(p=>p.type==='fire').map(p=>({...p,out:false}));
      this.stage=this.time=this.points=this.gates=this.perfect=this.accuracy=this.drops=this.retries=this.stageTime=0;
      this.passTime=0;this.status='airborne';this.notify=notify;
      this.effects=[];this.dt=0;this.prompt=null;this.suppression=null;this.previousAction=false;
      this.currentCheckpoint();
    }
    get goal(){return this.route[this.stage]}
    get target(){
      let p=this.goal;
      if(!p)return null;
      if(p.type==='scoop'){
        const u=clamp((this.air.x-p.x)*p.dx+(this.air.z-p.z)*p.dz+180,0,675);
        return {...p,x:p.x+u*p.dx,z:p.z+u*p.dz};
      }
      return p;
    }
    signal(kind,msg,duration=2.2){
      this.prompt={msg,until:this.time+duration,kind};
      this.notify(kind,msg);
    }
    currentCheckpoint(){
      this.checkpoint={energy:this.energy,air:{...this.air},stage:this.stage,gates:this.gates,perfect:this.perfect,
        points:this.points,drops:this.drops,accuracy:this.accuracy,fires:this.fires.map(f=>({...f}))};
    }
    retry(){
      const {air,fires,...other}=this.checkpoint;
      Object.assign(this,other);
      this.air={...air,fallen:''};this.fires=fires.map(f=>({...f}));
      this.effects=[];this.suppression=null;this.stageTime=0;this.passTime=0;
      this.retries++;this.time+=5;while(this.scenario.race&&this.trace.length*.15<this.time)this.trace.push([air.x,air.y,air.z,air.hdg,air.bank,air.pitch]);this.status='airborne';
      this.air.fuel=Math.max(30,this.air.fuel);this.air.hull=Math.max(50,this.air.hull);
      this.signal('resume',tr('已返回航点  +5 秒','CHECKPOINT  +5 s'),1.45);
    }
    advance(){
      if(this.scenario.race){this.splits??=[];this.splits[this.stage]=this.time;this.energy=Math.min(100,this.energy+((this.prompt?.msg||"").includes("250")?24:9))}
      this.stage++;this.stageTime=this.passTime=0;
      if(!this.goal){this.finish();return}
      if(!this.suppression)this.currentCheckpoint();
    }
    finish(){
      if(this.status==='complete')return;
      this.status='complete';
      let s=this.scenario,a=this.air;
      if(s.race){this.stars=1+Number(this.time<=s.par*1.19)+Number(this.time<=s.par);let prev=FW.records[this.index];this.best=!prev||this.time<prev.time;if(this.best){FW.records[this.index]={stars:this.stars,time:this.time,splits:this.splits,trace:this.trace};FW.store("log",FW.records)}this.notify("win");return}
      const condition=a.hull>84&&this.retries===0;
      this.points+=Math.round(a.hull*4+a.fuel*2+Math.max(0,s.par-this.time)*12);
      if(a.rolling)this.points+=Math.round(500+Math.max(0,250-40*a.impact-6*Math.abs(a.touchX)));
      this.points=Math.max(0,this.points-this.retries*125);
      this.stars=this.free?0:1+Number(this.time<=s.par)+Number(condition&&this.accuracy/this.drops>.52&&(!a.rolling||a.impact<3.95));
      if(!this.free){
        const prev=FW.records[this.index];
        this.best=!prev||prev.points<this.points;
        FW.records[this.index]={stars:Math.max(prev?.stars||0,this.stars),points:Math.max(prev?.points||0,this.points),time:Math.min(prev?.time||Infinity,this.time)};
        FW.store('log',FW.records);
      }
      this.notify('win');
    }
    drop(){
      let a=this.air,p=this.goal;
      if(a.release>0||a.rolling)return;
      if(a.water<500){this.signal('deny',tr('水舱空 · 贴水长按空格汲水','TANK EMPTY  /  SKIM + HOLD SPACE'));return}
      const hit=predictDrop(a);
      const amount=a.water;
      this.effects.push({type:'water',age:0,hit,air:{...a},amount});
      a.water=0;a.release=1.4;
      if(cfg.assisted&&this.route[this.stage+1]?.type==="land")a.throttle=.18;
      this.notify('drop');this.drops++;
      if(p?.type==='fire'){
        const error=Math.hypot(p.x-hit.x,p.z-hit.z);
        const quality=clamp(1-error/(p.r*1.36));
        this.suppression={p,hit,quality,success:error<=p.r&&amount>=2800,delay:hit.t};
        this.signal('release',tr('已投水','WATER AWAY')+'   ·   '+Math.round(amount)+' L',1.7);
      }
    }
    step(input,dt){
      if(this.status!=='airborne')return;
      const a=this.air,p=this.goal;
      this.dt=dt;this.time+=dt;if(this.scenario.race&&this.time>=this.trace.length*.15)this.trace.push([a.x,a.y,a.z,a.hdg,a.bank,a.pitch].map(v=>Math.round(v*1000)/1000));this.stageTime+=dt;
      if(this.prompt?.until<this.time)this.prompt=null;
      const advice=getAdvice(this,a,p);
      if(!a.rolling&&cfg.assisted&&(advice.landing||advice.skim))a.gearCommand=advice.landing;
      const pressed=input.action&&!this.previousAction;
      this.previousAction=input.action;
      if(pressed&&(p?.type==='fire'||(this.free&&!advice.skim&&!advice.landing)))this.drop();
      const wasGround=a.rolling,scooping=a.scooping;
      FW.stepFlight(a,input,advice,dt);
      if(this.scenario.race){this.boost=input.action&&this.energy>0;if(this.boost){a.v=Math.min(105,a.v+dt*5.4);this.energy=Math.max(0,this.energy-dt*12)}}
      if(this.free)a.fuel=100;
      if(a.fallen||a.fuel<=0){
        if(!a.fallen)a.fallen='fuel';
        this.fail(a.fallen);return;
      }
      if(a.rolling&&!wasGround)this.signal('land',tr('接地 · 按住空格刹车','TOUCHDOWN  /  HOLD SPACE TO BRAKE'),3);
      if(a.rolling&&a.v<1.45){this.finish();return}
      if(a.scooping&&!scooping)this.notify('scoop');
      if(!p)return;
      const dist=Math.hypot(a.x-p.x,a.z-p.z);
      const along=(a.x-p.x)*p.nx+(a.z-p.z)*p.nz;
      if(p.type==='gate'&&along>=0){
        const error=Math.hypot((a.x-p.x)*p.nz-(a.z-p.z)*p.nx,a.y-p.y);
        if(error<p.r&&along<16){
          const bull=error<p.r*.39;
          this.gates++;this.perfect+=Number(bull);this.points+=bull?250:150;
          this.effects.push({type:'gate',p,age:0});
          this.signal('gate',bull?tr('精准穿越  +250','BULLSEYE  +250'):tr('航标通过  +150','GATE CLEAR  +150'),1.45);
          this.advance();return;
        }
        if(along>90)this.fail('miss');
      }
      if(p.type==='scoop'){
        const travel=(a.x-p.x)*p.dx+(a.z-p.z)*p.dz;
        if(a.water>=CAPACITY-.001){
          if(cfg.assisted)a.throttle=.91;
          this.points+=400;this.signal('filled',tr('水舱已满 · 拉升！','TANK FULL  /  CLIMB!'),2.2);
          this.advance();return;
        }
        if(travel>700)this.fail('empty');
      }
      if(this.suppression){
        let s=this.suppression;
        s.delay-=dt;
        if(s.delay<=0){
          this.suppression=null;
          if(!s.success){this.fail('offtarget');return}
          this.fires.find(f=>f.x===p.x&&f.z===p.z).out=true;
          this.accuracy+=s.quality;let score=500+Math.round(s.quality*500);
          this.points+=score;
          this.signal('out',tr('火势扑灭','FIRE OUT')+'  +'+score);
          this.advance();
        }
      }else if(p.type==='fire'&&along>25)this.fail('late');
      if(p.type==='land'&&!a.rolling&&a.z< -2290)this.fail('overrun');
      if(!this.free&&this.time>this.scenario.par*2.5+5*this.retries)this.fail('timeout');
    }
    fail(why){
      this.status='failed';this.cause=why;
      this.notify(this.air.fallen?'crash':'deny');
    }
  }
  Object.assign(FW,{missions,prepareRoute,Sortie,getAdvice});
})();
(function(){
 const track=(name,light,wind,par,start,path)=>FW.missions.push({name:[name,name],light,wind,bearing:246,par,race:true,start:[...start,0],route:path.map(([x,y,z,r=88])=>({type:'gate',x,y,z,r}))});
 track('松湾冲刺','day',2,68,[-102,164,2990,6],[
 [-42,148,2460],[74,112,1950],[125,83,1450],[37,117,913],[-68,134,375],[-16,118,-183],[77,95,-720],[32,120,-1300],[0,109,-1900]]);
 track('红桥极速','morning',4,91,[-2390,152,1090,92],[
 [-1890,139,1100],[-1350,105,1190],[-821,103,1230],[-279,88,1130],[66,124,727,115],[65,120,202,112],[-89,105,-318],[-511,157,-627,123],[-1067,210,-602,117],[-1610,170,-450],[-2090,129,-150]]);
 track('落日回旋','dusk',6,126,[130,177,-1280,177],[
 [160,145,-730],[101,120,-155],[28,115,400],[55,91,928],[214,105,1487],[502,169,1905,121],[1020,243,2110,123],[1500,213,1900,121],[1710,151,1390,130],[1610,105,820],[1340,107,292],[924,123,-58,113],[542,139,-476],[332,184,-1010],[243,217,-1570]]);
})();
