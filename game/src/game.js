let mode='menu',viewMode=0,view=null,run=null,selected=4,countdown=0,last=0,acc=0;
const audio=new FlightAudio(),$=s=>document.querySelector(s);
function resize(){
 const d=Math.min(2,devicePixelRatio);
 display.width=innerWidth*d;display.height=innerHeight*d;
 if(view?.world){view.resize();if(run&&mode!=='menu'){view.render(.01);drawHUD(run,view.camera)}}
}
addEventListener('resize',resize);
function start(index=selected){
 selected=index;mode='loading';audio.start();resetKeys();
 show('<h2>准备起飞</h2><p>正在准备 '+FW.missions[index].name[0]+' 的飞行航线…</p>');
 setTimeout(()=>{
  try{
   FW.buildTerrain();run=new FW.Sortie(index,k=>audio.cue(k));
   view??=new LakeView();view.prepare(run);viewMode=0;countdown=3;
   $('#start').hidden=true;$('#sim').hidden=false;
   $('[data-hold=action]').textContent=run.scenario.race?'加速':'操作';
   resize();$('#overlay').hidden=true;
   resumeFlight();
  }catch(e){console.error(e);show('<h2>无法启动飞行</h2><p>请启用浏览器硬件加速与 WebGL，然后重新加载。</p>'+btn('home','返回首页','home'))}
 },65);
}
function resumeFlight(){
 resetKeys();$('#overlay').hidden=true;mode='fly';last=performance.now();acc=0;audio.start();
 requestAnimationFrame(loop)
}
function loop(now){
 if(mode!=='fly')return;
 let elapsed=(now-last)/1000;last=now;
 let dt=FW.clamp(elapsed,0,.25);
 if(FW.cfg.quality==='auto'&&elapsed>0){
  view.avg=.94*view.avg+.06*elapsed;
  if(view.avg>.039&&view.level>0){view.level--;view.resize();view.avg=.02}
 }
 if(countdown>0){
  const prev=Math.ceil(countdown);countdown-=dt;
  if(Math.ceil(countdown)!==prev)audio.cue('go')
 }else{
  acc+=dt;
  while(acc>=1/120){
   run.step(input(),1/120);
   run.effects.forEach(e=>e.age+=1/120);acc-=1/120;
  }
 }
 audio.update(run.air,true,run.boost);
 view.render(dt);drawHUD(run,view.camera);
 if(run.status!=='airborne'){mode='done';audio.update(null,false);results();return}
 requestAnimationFrame(loop)
}
