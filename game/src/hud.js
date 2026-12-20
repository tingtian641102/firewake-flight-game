const display=document.querySelector('#instruments'),ctx=display.getContext('2d');
function stamp(t){return FW.pad(Math.floor(t/60))+':'+FW.pad(Math.floor(t)%60)+'.'+FW.pad(Math.floor(t*100)%100)}
function drawHUD(s,cam){
 const g=ctx,a=s.air,p=s.goal,race=s.scenario.race;
 let scale=Math.min(innerWidth/1090,innerHeight/660);
 if(innerWidth<innerHeight)scale=innerWidth/780;
 const w=innerWidth/scale,h=innerHeight/scale;
 const orange='#ff6728',gold='#ffcf65',mint='#6df5df',white='#fffdf0',dim='#b5d3d7',panel='rgba(4,24,36,.84)';
 g.setTransform(display.width/w,0,0,display.height/h,0,0);g.clearRect(0,0,w,h);
 function rect(x,y,W,H,c=panel,r=7){g.fillStyle=c;g.beginPath();g.roundRect(x,y,W,H,r);g.fill()}
 function txt(t,x,y,size=15,c=white,align='left',font='Barlow'){
  g.fillStyle=c;g.font='700 '+size+'px '+font+',sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)
 }
 function line(x,y,X,Y,c,width=1){g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 if(viewMode===1)cockpit(g,w,h,a);
 const center=w/2;
 rect(22,20,218,79);rect(22,20,5,79,orange,3);
 txt(s.scenario.name[0],40,42,17);txt(race?'TIME TRIAL':s.free?'EXPLORE':'RESCUE',224,42,13,gold,'right','Cond');
 txt(stamp(s.time),39,75,21,white,'left','Mono');txt(s.free?'∞':FW.pad(Math.min(s.stage+1,s.route.length))+' / '+FW.pad(s.route.length),224,75,13,dim,'right','Mono');
 rect(center-140,20,280,44);
 const heading=((a.hdg/FW.D+360)%360);
 for(let i=-17;i<=17;i++){
  let d=Math.round(heading)+i,x=center+(d-heading)*7;
  if(d%5===0){line(x,23,x,30,dim,1.3);if(Math.abs(i)>5)txt(['N','E','S','W'][((d+360)%360)/90]||((d+360)%360),x,46,13,dim,'center','Mono')}
 }
 rect(center-33,19,66,46,'#122c37');txt(FW.pad(Math.round(heading)%360,3)+'°',center,43,21,gold,'center','Mono');
 line(center-5,65,center+5,65,orange,4);
 if(p){
  const target=s.target,dist=Math.hypot(target.x-a.x,target.z-a.z),v=FW.vec(target.x,target.y,target.z).project(cam);
  let X=(v.x+1)*w/2,Y=(1-v.y)*h/2;
  let warning=v.z>1||X<45||X>w-45||Y<24||Y>h-30;
  if(warning){
   const side=Math.sign(FW.wrap(Math.atan2(target.x-a.x,a.z-target.z)-a.hdg));
   X=side>0?w-82:82;Y=h*.44;
  }
  let y=FW.clamp(Y-(p.type==='gate'?h*p.r/Math.max(1,dist):24)-28,105,h*.66);
  if(dist>p.r*1.6||warning||p.type!=='gate'){
   rect(X-48,y-13,96,26,'#092131eb',5);
   txt((warning?(X<center?'◀ ':'▶ '):'')+Math.round(dist)+' m',X,y,15,gold,'center','Mono');
  }
  if(p.type==='fire'){
   const spot=FW.predictDrop(a);const aim=FW.vec(spot.x,spot.y+4,spot.z).project(cam);
   const good=Math.hypot(spot.x-p.x,spot.z-p.z)<p.r;
   if(aim.z<1){g.beginPath();g.arc((aim.x+1)*w/2,(1-aim.y)*h/2,17,0,FW.TAU);g.strokeStyle=good?mint:white;g.lineWidth=3;g.stroke()}
   if(good&&!s.suppression){rect(center-113,h*.22,226,42,'#086455');txt('瞄准成功   SPACE 投水',center,h*.22+21,18,white,'center')}
  }
 }
 const top=h-111;
 for(let side of [-1,1]){
  const x=side<0?24:w-221;
  rect(x,top,197,89);
  txt(side<0?'空速   KM/H':'高度   M',x+14,top+20,13,dim);
  txt(side<0?'SPD':'ALT',x+180,top+20,15,mint,'right','Mono');
  txt(Math.round(side<0?a.v*3.6:a.y),x+14,top+53,45,white,'left','Cond');
  txt(side<0?'油门 '+Math.round(a.throttle*100)+'%':(a.vy>0?'+':'')+a.vy.toFixed(1)+' m/s',x+180,top+54,14,dim,'right');
  for(let i=0;i<27;i++)rect(x+15+i*6.3,top+75,4.6,5,i/27<(side<0?a.throttle:FW.clamp(a.y/280))?side<0?orange:mint:'#395362',1)
 }
 let y=viewMode===1?h-230:h-88;
 let msg=s.prompt?.msg||({gate:'穿越橙色航门',scoop:'降至 7 米内 · 按住空格汲水',fire:'瞄准火场 · 空格投水',land:a.rolling?'按住空格刹车':'对正跑道 36 · 减速降落'})[p?.type]||'自由飞行';
 if(a.stall>.21)msg='失速警告 · 压低机头并加油门';
 else if(a.v>99)msg='超速警告 · 松开加速';
 else if(s.boost)msg='加速中  /  BOOST';
 rect(center-143,y,286,64);
 txt(msg,center,y+18,16,s.prompt?gold:white,'center');
 const value=race?s.energy:a.water/46;
 txt(race?'BOOST':'WATER',center-125,y+44,14,mint,'left','Mono');
 rect(center-60,y+40,115,8,'#36515d',3);
 if(value>0)rect(center-60,y+40,115*value/100,8,mint,3);
 txt(race?Math.ceil(value)+'%':Math.round(a.water)+' L',center+127,y+44,14,white,'right','Mono');
 if(viewMode!==1&&h>540){
  rect(24,h-153,197,33);txt('燃油 '+Math.ceil(a.fuel)+'%     机体 '+Math.ceil(a.hull)+'%',122,h-136,14,white,'center');
  rect(w-221,h-153,197,33);txt('风速 '+s.scenario.wind+' m/s     '+a.load.toFixed(1)+' G',w-122,h-136,14,white,'center');
 }
 if(w>900){
  rect(w-205,76,181,70);
  txt(race?'金牌目标':'当前得分',w-190,96,13,dim);
  txt(race?stamp(s.scenario.par):s.points,w-37,96,14,gold,'right','Mono');
  txt(race?'个人最佳':'精准穿越',w-190,125,13,dim);
  txt(race?(FW.records[s.index]?stamp(FW.records[s.index].time):'--:--.--'):s.perfect,w-37,125,14,white,'right','Mono');
 }
 if(race&&w>900){
  const x=w-116,y=249;
  g.save();g.beginPath();g.arc(x,y,73,0,FW.TAU);g.fillStyle=panel;g.fill();g.clip();
  g.strokeStyle='#9bbbbb50';g.lineWidth=1;
  for(let r of [36,70]){g.beginPath();g.arc(x,y,r,0,FW.TAU);g.stroke()}
  const dot=q=>[x+((q.x-a.x)*Math.cos(a.hdg)+(q.z-a.z)*Math.sin(a.hdg))*.072,y+23+((q.z-a.z)*Math.cos(a.hdg)-(q.x-a.x)*Math.sin(a.hdg))*.072];
  let previous={x:s.scenario.start[0],z:s.scenario.start[2]};
  for(let [i,gate] of s.route.entries()){
   line(...dot(previous),...dot(gate),i<s.stage?'#455867':'#ffa355',2);
   let [X,Y]=dot(gate);rect(X-4,Y-4,8,8,i===s.stage?gold:white);previous=gate;
  }
  if(s.rival&&s.time<s.paceTime){let [X,Y]=dot(s.rival);rect(X-4,Y-4,8,8,mint)}
  txt('▲',x,y+23,17,white,'center');g.restore();
  rect(x-80,327,160,26);txt(s.reference+'  '+(s.delta==null?'—':(s.delta>0?'+':'')+s.delta.toFixed(2)+' s'),x,340,13,s.delta>0?gold:mint,'center');
 }
 if(s.time<5&&viewMode!==1){
  rect(center-209,h-139,418,37);txt('W S 升降   A D 转弯   Q E 油门   '+(race?'空格 加速':'C 切换视角'),center,h-120,15,white,'center');
 }
 if(countdown>0){
  rect(center-53,h*.34-42,106,84);txt(Math.ceil(countdown),center,h*.34,72,gold,'center','Cond')
 }
}
