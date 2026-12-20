const icon=id=>'<svg class="icon"><use href="#'+id+'"/></svg>';
const tool=(id,title,act=id)=>'<button class="tool" title="'+title+'" aria-label="'+title+'" data-do="'+act+'">'+icon(id)+'</button>';
const btn=(act,title,id,style='glass')=>'<button class="'+style+'" data-do="'+act+'">'+icon(id)+title+'</button>';
const modes=[4,5,6,0,1,2,3],over=$('#overlay');
function toolbar(){
 $('.toolbar').innerHTML=tool(FW.cfg.mute?'muted':'sound',FW.cfg.mute?'开启声音':'静音','sound')+tool('gear','设置')+tool(document.fullscreenElement?'exitfs':'expand','全屏','expand');
 $('#tools').innerHTML=tool('view','切换视角 C')+tool('replay','回到航点 R','retry')+tool('pause','暂停 Esc');
}
function menu(){
 mode='menu';audio.update(null,false);$('#start').hidden=false;$('#sim').hidden=true;over.hidden=true;
 let s=FW.missions[selected];toolbar();
 $('#actions').innerHTML='<button data-do="list" class="dispatch"><strong>'+(s.race?'RACE 0'+(selected-3):'FLIGHT 0'+(selected+1))+'</strong><i></i>'+s.name[0]+icon('next')+'</button>'+
 btn('start',(s.race?'开始竞速':'开始飞行')+'<kbd>ENTER</kbd>','play','cta')+'<div class="secondary">'+btn('list','赛道选择','map')+btn('help','飞行手册','book')+'</div>';
}
function show(html,cls=''){
 over.hidden=false;over.innerHTML='<div class="panel '+cls+'" role="dialog">'+html+'</div>'
}
function head(title,tag,back='back'){return '<header><div><span class="tag">'+tag+'</span><h2>'+title+'</h2></div>'+tool('cross','关闭',back)+'</header>'}
function choose(){
 show(head('选择航线','FLIGHT PLAN')+modes.map(i=>{
  const s=FW.missions[i],rec=FW.records[i];
  return '<button class="contract '+(selected===i?'on':'')+'" data-do="pick'+i+'"><b>'+FW.pad(modes.indexOf(i)+1)+'</b><span>'+s.name[0]+'<small>'+(s.race?s.route.length+' 道航门 · 金牌 '+stamp(s.par):s.brief[0])+'</small></span><em>'+(rec?'★'.repeat(rec.stars)+' '+stamp(rec.time):s.race?'竞速':i===3?'探索':'救援')+'</em></button>'
 }).join('')+'<footer>'+btn('start','开始飞行','play','cta')+'</footer>');
}
function help(){
 show(head('飞行手册','PILOT HANDBOOK')+
 [['升高 / 降低','W / S'],['左转 / 右转','A / D'],['减油门 / 加油门','Q / E'],['方向舵微调','Z / X'],['起落架 · 手动模式','G'],['竞速加速 / 投水 / 汲水 / 刹车','SPACE'],['切换三种视角','C'],['返回航点（罚时 5 秒）','R'],['暂停','ESC']].map(([label,key])=>'<div class="row">'+label+'<kbd>'+key+'</kbd></div>').join('')+
 '<p class="hint"><b>竞速</b>　按顺序飞过橙色航门，青色飞机代表金牌配速或个人最佳纪录。精准穿过门心补充 24% 加速能量。弯前减速，出弯加速。按住左键拖动或用方向键也能飞行。辅助模式会自动修正航向和高度，可在设置关闭。<br><b>救援</b>　汲水时保持机翼水平，在离水面 7 米内按住空格。投水时等落点变绿再按空格。降落前减速到 230 km/h 以下，下降率低于 5.6 m/s，接地后按住空格。</p>');
}
function settings(){
 show(head('飞行设置','SETTINGS')+
 [['music','音乐音量'],['sfx','引擎与音效'],['assisted','辅助飞行'],['shake','机身振动'],['invert','反转升降']].map(([k,name])=>'<label class="row">'+name+'<input data-opt="'+k+'" '+(typeof FW.cfg[k]==='number'?'type="range" value="'+FW.cfg[k]+'"':'type="checkbox" '+(FW.cfg[k]?'checked':''))+'></label>').join('')+
 '<label class="row">画质<select data-opt="quality">'+['自动','流畅','标准','精细'].map((name,i)=>'<option value="'+(i?i-1:'auto')+'">'+name+'</option>').join('')+'</select></label><footer>'+btn('back','完成','tick','cta')+'</footer>');
 $('select').value=FW.cfg.quality
}
over.oninput=e=>{
 const t=e.target,k=t.dataset.opt;
 if(k){FW.cfg[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;FW.save();if(k==='quality'&&view)view.resize()}
};
function pauseGame(){
 mode='pause';resetKeys();audio.update(null,false);
 show(head('飞行暂停','PAUSED','resume')+'<div class="command">'+btn('resume','继续飞行','play','cta')+btn('retry','返回航点  +5 秒','replay')+btn('start','重新开始','plane')+btn('help','飞行手册','book')+btn('gear','设置','gear')+btn('home','返回首页','home')+'</div>','narrow')
}
function results(){
 const r=run,win=r.status==='complete',race=r.scenario.race;
 let reason={miss:'错过航门。提前开始转弯，降低油门以缩小转弯半径。',water:'入水姿态过陡。保持机翼水平，缓慢贴近水面。',terrain:'撞上地形。提前拉升，观察离地高度。',obstacle:'撞到建筑或桥梁，请留出足够翼展空间。',offtarget:'水落在火场之外。等准星变绿再投放。',late:'已飞过火场，请提前投水。',empty:'未完成汲水。在水面上方 7 米内按住空格。',gear:'起落架未放下，按 G 提前放轮。',hard:'着陆过重或姿态不稳，减速并放平机翼。',overrun:'冲出跑道。接地后按住空格刹车。',boundary:'已飞出湖区边界。',heat:'过于靠近火场。',speed:'超速导致机体损坏。',fuel:'燃油耗尽。',early:'请先完成任务再降落。',timeout:'超出任务时间，请重新起飞。'};
 show(head(win?(race?['','铜牌完赛','银牌完赛','金牌完赛'][r.stars]:'任务完成'):'飞行中断',r.scenario.name[0]+' / '+(win?'FINISH':'RETRY'),'home')+
 (win?'<div class="stars">'+'★'.repeat(r.stars)+'</div><p>'+(r.best?'刷新个人纪录！':'飞行已完成')+'</p>':'<p>'+ (reason[r.cause]||'机体受损，请重试。')+'</p>')+
 '<div class="results">'+[['用时',stamp(r.time)],['精准穿越',r.perfect+' / '+r.gates],['重试',r.retries]].map(([k,v])=>'<div><b>'+v+'</b><span>'+k+'</span></div>').join('')+'</div><div class="command">'+(win?btn('next','下一条航线','next','cta'):btn('retry','返回航点  +5 秒','replay','cta'))+btn('start','重新开始','plane')+btn('home','返回首页','home')+'</div>');
}
function act(id){
 if(mode==='loading')return;
 if(id.startsWith('pick')){selected=+id.slice(4);choose();return}
 switch(id){
  case 'start':start();break;
  case 'home':menu();break;
  case 'next':start(modes[(modes.indexOf(selected)+1)%modes.length]);break;
  case 'gear':settings();break;
  case 'list':choose();break;
  case 'help':help();break;
  case 'sound':FW.cfg.mute=!FW.cfg.mute;FW.save();toolbar();audio.start();audio.update(null,false);audio.cue('go');break;
  case 'expand':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});break;
  case 'pause':pauseGame();break;
  case 'back':mode==='pause'?pauseGame():menu();break;
  case 'resume':resumeFlight();break;
  case 'retry':run.retry();countdown=1.5;if(mode!=='fly')resumeFlight();break;
  case 'view':viewMode=(viewMode+1)%3;break;
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b){b.blur();act(b.dataset.do)}});
document.addEventListener('fullscreenchange',toolbar);
function shortcut(key){
 if(key==='Escape'){if(mode==='fly')pauseGame();else if(mode==='pause'&&$('[data-do="resume"]'))resumeFlight();else if(mode==='menu'||mode==='pause')act('back');else if(mode==='done')menu();return}
 if(key==='Enter'){if(mode==='menu')start();else if(mode==='pause')resumeFlight();else if(mode==='done')act(run.status==='complete'?'next':'retry');return}
 if(key==='KeyR'&&(mode==='fly'||mode==='done'&&run.status==='failed'))act('retry');
 if(mode==='fly'){
  if(key==='KeyC')act('view');
  if(key==='KeyG')run.air.gearCommand=!run.air.gearCommand;
  if(key==='KeyP')pauseGame();
 }
}
for(let i=0;i<39;i++){
 let el=document.createElement('i');el.style.cssText='left:'+(Math.random()*100)+'%;width:3px;height:5px;animation-delay:-'+Math.random()*9+'s;animation-duration:'+(5+Math.random()*5)+'s';$('.embers').append(el)
}
menu();
