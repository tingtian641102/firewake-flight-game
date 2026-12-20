class LakeView{
 constructor(){
  this.renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#landscape'),antialias:true,powerPreference:'high-performance'});
  this.camera=new THREE.PerspectiveCamera(53,1,.48,20000);
  const gl=this.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  this.software=!!info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  this.level=this.software?0:1;this.avg=.017;
 }
 prepare(run){
  this.run=run;this.angle=run.air.hdg;this.zoom=0;
  if(!this.world){
   const w=this.world=new THREE.Scene();
   FW.configureSky(w,run.scenario.light);FW.alpineRange(w);
   this.lake=FW.lakeSurface(w);this.land=FW.createLandscape(w);
   this.plane=FW.buildBomber();
  }else{
   FW.configureSky(new THREE.Scene(),run.scenario.light);
   this.world.children.find(m=>m.isDirectionalLight).position.copy(FW.uniforms.sun.value);
  }
  if(this.racing)this.racing.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});
  this.racing=new THREE.Group();this.fx=raceEffects(this.racing,run);
  this.resize();
 }
 resize(){
  this.camera.aspect=innerWidth/innerHeight;
  this.level=FW.cfg.quality==='auto'?this.level:Number(FW.cfg.quality);
  let px=Math.min(devicePixelRatio,Math.sqrt([this.software?300000:590000,1550000,3400000][this.level]/(innerWidth*innerHeight)));
  this.renderer.setSize(Math.round(innerWidth*px),Math.round(innerHeight*px),false);
 }
 render(dt){
  const {camera:c,world:w,renderer:r,run:s}=this,a=s.air;
  this.angle+=FW.wrap(a.hdg-this.angle)*(1-Math.exp(-dt*4.3));
  let theta=this.angle,front=viewMode===1;
  const d=(viewMode===2?62:38)*Math.max(1,1.44/c.aspect);
  const dir=FW.vec(Math.sin(theta),0,-Math.cos(theta)),pos=FW.vec(a.x,a.y,a.z);
  c.fov=(front?67:54)+(s.boost?7:0)+FW.clamp((a.v-64)/6,-3,7);
  this.zoom=FW.decay(this.zoom,c.fov,6,dt);if(this.zoom<34)this.zoom=c.fov;c.fov=this.zoom;
  c.updateProjectionMatrix();
  c.position.copy(pos).addScaledVector(dir,front?6:-d);
  c.position.y+=front?1.9:d*(.292-a.gamma*.68);
  c.position.y=Math.max(c.position.y,FW.surface(c.position.x,c.position.z)+3);
  c.lookAt(pos.addScaledVector(dir,front?70:3).add(FW.vec(0,front?a.pitch*60-5:d*.177,0)));
  c.rotateZ(-a.bank*(front?.75:.17));
  if(FW.cfg.shake)c.position.y+=Math.sin(s.time*61)*(.13*a.shake+(s.boost?.044:.009));
  c.updateMatrixWorld();
  FW.uniforms.clock.value=s.time;
  this.land.update(a,s.fires,this.level);
  this.plane.update(a,s.time,front);this.fx();
  this.lake.reflect(r,c,this.level);
  w.add(this.plane.root,this.racing);r.render(w,c);w.remove(this.plane.root,this.racing);
 }
}
