function raceEffects(scene,run){
 const {vec,TAU,canvas,texture,rng}=FW;
 function ring(r,color,thick,arc=TAU){
  return new THREE.Mesh(new THREE.TorusGeometry(r,thick,6,Math.ceil(92*arc/TAU),arc),new THREE.MeshBasicMaterial({color}));
 }
 const rival=pacePlane(scene,run);
 const gates=run.route.map((p,i)=>{
  let m=new THREE.Group();scene.add(m);m.position.set(p.x,p.y,p.z);
  if(p.type==='gate'){
   m.rotation.y=-p.angle;
   const finish=i===run.route.length-1;
   m.add(ring(p.r,finish?0x0debd8:0xff5310,3.9),ring(p.r-3.6,0xffef94,1.22),ring(p.r+6,0xffdd62,.57));
   for(let k=0;k<16;k++){
    let s=ring(p.r,0xfff7d1,4.08,finish?.19:.061);
    s.rotation.z=k*TAU/16;m.add(s);
   }
   for(let side of [-1,1]){
    let t=new THREE.Mesh(new THREE.ConeGeometry(4.9,10,3),new THREE.MeshBasicMaterial({color:0xfff4b8}));
    t.rotation.z=side*Math.PI/2;t.position.x=(p.r-11)*side;m.add(t);
   }
  }else if(p.type!=='land'){
   m.rotation.x=-Math.PI/2;m.position.y+=7;
   m.add(ring(p.r,p.type==='scoop'?0x24faff:0xff5b16,5));
  }
  return m
 });
 const random=rng(9);
 function fuzz(){
  let c=canvas(64),g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'white');grad.addColorStop(.56,'#ffffffbc');grad.addColorStop(1,'#ffffff00');g.fillStyle=grad;g.fillRect(0,0,64,64);return texture(c)
 }
 const map=fuzz();
 function puff(c){
  let s=new THREE.Sprite(new THREE.SpriteMaterial({map,color:c,transparent:true,depthWrite:false}));scene.add(s);return s;
 }
 const smoke=run.fires.map(f=>Array.from({length:96},(_,i)=>({s:puff(i<63?i%2?0xff6012:0xffc433:0x59474b),x:random()*144-72,z:random()*120-60,u:random()})));
 const spray=Array.from({length:58},()=>puff(0xe8ffff));
 const shade=new THREE.Mesh(new THREE.PlaneGeometry(33,18),new THREE.MeshBasicMaterial({map,color:0x001c2b,transparent:true,opacity:.54,depthWrite:false}));
 scene.add(shade);shade.rotation.x=-Math.PI/2;
 return ()=>{
  const a=run.air,t=run.time;
  rival();
  shade.position.set(a.x,FW.surface(a.x,a.z)+.42,a.z);shade.material.opacity=.56*Math.exp(-a.agl*.019);
  gates.forEach((m,i)=>{m.visible=i>=run.stage&&i<=run.stage+2;if(m.visible)m.scale.setScalar(i===run.stage?1:.95)});
  smoke.forEach((cloud,j)=>cloud.forEach(({s,x,z,u},i)=>{
   let f=run.fires[j],h=(u+t*(i<63?.65:.077))%1;
   s.visible=!f.out;let size=i<63?34+h*25:62+105*h;
   let y=FW.surface(f.x+x,f.z+z);
   s.position.set(f.x+x+h*(i<63?7:137),y+h*(i<63?49:349),f.z+z);
   s.scale.set(size,size*(i<63?1.65:1.2),1);s.material.opacity=(1-h)*.94;
  }));
  let drop=run.effects.filter(e=>e.type==='water').at(-1);
  spray.forEach((s,i)=>{
   let k=i/58,side=i%2?1:-1;
   s.visible=false;
   if(drop&&drop.age<drop.hit.t+1.2){
    let d=drop.age-k*1.2;if(d<0||d>drop.hit.t)return;
    const o=drop.air,l=1-Math.exp(-.129*d);
    s.position.set(o.x+o.vx*l/.129+side*d*2+o.vx*k*.9,o.y-2+(o.vy-2)*d-4.32*d*d,o.z+o.vz*l/.129+o.vz*k*.9);
    s.scale.setScalar(5+d*6);s.visible=true;
   }else if(a.splash||run.boost){
    const h=run.boost?13.6:3;
    s.position.set(a.x+side*h*Math.cos(a.hdg)-a.vx*k*.62,a.y+(run.boost?2.8-side*h*Math.sin(a.bank):k*4-1),a.z+side*h*Math.sin(a.hdg)-a.vz*k*.62);
    s.scale.setScalar(run.boost?1.4+k:2+k*9);s.visible=true;
   }
   s.material.opacity=(1-k)*.7;
  });
 };
}
