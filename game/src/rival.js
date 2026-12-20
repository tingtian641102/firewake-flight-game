// Race the course record until a personal replay is available.
function pacePlane(scene,run){
 if(!run.scenario.race)return ()=>{};
 const {vec,clamp,mix,wrap}=FW;
 let best=FW.records[run.index],trace=best?.trace;
 let start=run.scenario.start;
 const path=new THREE.CatmullRomCurve3([vec(...start),...run.route.map(p=>vec(p.x,p.y,p.z))]);
 const model=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0x9fffff,transparent:true,opacity:.48,depthWrite:false});
 function shape(x,y,z,w,h,d){
  let m=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),mat);m.position.set(x,y,z);m.scale.set(w,h,d);model.add(m)
 }
 shape(0,0,0,1.7,1.7,10);shape(0,2,0,15,.41,2.32);shape(0,3,8,5,.3,1.32);shape(0,4,8,.22,3,1.85);
 for(let i of [-5,5])shape(i,2,-1,1,1,3.8);
 scene.add(model);
 const total=path.getLength(),par=run.scenario.par;
 run.paceTime=best?.time||par;run.reference=best?'个人幽灵':'金牌领航';
 return ()=>{
  const t=run.time;
  if(trace){
   let k=t/.15,i=Math.floor(k),a=trace[i],b=trace[i+1]||a;
   if(!a){model.visible=false;return}
   let lerp=j=>mix(a[j],b[j],k-i);
   model.position.set(lerp(0),lerp(1),lerp(2));
   model.rotation.set(lerp(5),-a[3]-wrap(b[3]-a[3])*(k-i),-lerp(4),'YXZ');
  }else{
   let u=clamp(t/par),pos=path.getPointAt(u),d=path.getTangentAt(u),future=path.getTangentAt(clamp(u+.023));
   model.position.copy(pos);
   model.rotation.set(d.y,Math.atan2(-d.x,-d.z),clamp((d.x*future.z-d.z*future.x)*-3,-.86,.86),'YXZ');
  }
  const a=run.air,distance=model.position.distanceTo(vec(a.x,a.y,a.z));
  model.visible=distance>22&&t<run.paceTime;
  run.rival=model.position;
  if(run.stage){
   const p=run.route[run.stage-1];
   const goal=best?.splits?.[run.stage-1]??par*path.getLengths(600)[Math.round(600*run.stage/run.route.length)]/total;
   run.delta=run.splits[run.stage-1]-goal;
  }else run.delta=null;
 }
}
