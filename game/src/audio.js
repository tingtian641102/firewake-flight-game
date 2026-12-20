class FlightAudio{
 start(){
  if(this.ctx){this.ctx.resume();return}
  let c=this.ctx=new AudioContext();
  const gain=()=>{let g=c.createGain();g.gain.value=0;g.connect(c.destination);return g};
  this.music=gain();this.motor=gain();this.fx=gain();
  this.engines=[1,1.021,2,4.02].map((v,i)=>{
   let o=c.createOscillator(),g=c.createGain();g.gain.value=.13/(1+i*.65);o.type=i<2?'triangle':'sine';o.connect(g).connect(this.motor);o.start();return o
  });
  let b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),data=b.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  let wind=c.createBufferSource();wind.buffer=b;wind.loop=true;
  this.filter=c.createBiquadFilter();wind.connect(this.filter).connect(this.motor);wind.start();
  this.note=0;this.next=c.currentTime;
  setInterval(()=>this.sequence(),70);
 }
 tone(f,t,len,gain,type='sine',dest=this.fx,end=f){
  const c=this.ctx,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(dest);o.start(t);o.stop(t+len+.01);
 }
 sequence(){
  let t=this.ctx.currentTime;
  if(this.next<t)this.next=t;
  while(this.next<t+.21){
   let i=this.note++,r=[146.83,116.54,174.61,130.81,146.83,116.54,196,130.81][i>>4&7],k=i%16;
   let n=[1,1.5,2,2.5,3,2,1.5,3,2.5,2,1.5,2,3,4,3,1.5][k];
   if([0,4,6].includes(i>>4&7)&&n===2.5)n=2.378;
   let m=this.music;
   this.tone(r*n,this.next,.44,.085,'triangle',m);
   if(!(i%4)){this.tone(137,this.next,.22,.32,'sine',m,38);this.tone(r/2,this.next,.56,.21,'triangle',m)}
   if(!(i%8))for(let step of [1,1.5,2])this.tone(r*step,this.next,1.7,.075,'sine',m);
   if(i%4===2)this.tone(7000,this.next,.045,.022,'triangle',m,3390);
   this.next+=.126;
  }
 }
 cue(type){
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  if(['crash','deny'].includes(type)){this.tone(170,t,.96,.32,'sawtooth',this.fx,26);return}
  const notes=type==='win'?[440,554,659,880,1109,1320]:type==='drop'?[430,295,185]:[660,990];
  notes.forEach((f,i)=>this.tone(f,t+i*.09,.45,.15));
 }
 update(a,live,boost){
  if(!this.ctx)return;
  let t=this.ctx.currentTime,vol=FW.cfg.mute?0:FW.cfg.sfx*.008;
  this.motor.gain.setTargetAtTime(live?vol:0,t,.08);this.fx.gain.setTargetAtTime(vol,t,.04);
  this.music.gain.setTargetAtTime(live&&!FW.cfg.mute?FW.cfg.music*.009:0,t,.16);
  if(!a)return;
  this.filter.frequency.setTargetAtTime(120+a.v*5+(boost||a.splash?1260:0),t,.08);
  this.engines.forEach((o,i)=>o.frequency.setTargetAtTime((36+44*a.rpm+a.v*.23+(boost?19:0))*[1,1.021,2,4.02][i],t,.08));
 }
}
