"use strict";
const FW = {};
(function () {
  const TAU = 2 * Math.PI, D = Math.PI / 180;
  const clamp = (x, a=0, b=1) => Math.min(b,Math.max(a,x));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = (a,b,x) => { let t=clamp((x-a)/(b-a));return t*t*(3-2*t); };
  const decay = (a,b,rate,dt) => mix(a,b,1-Math.exp(-dt*rate));
  const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
  function rng(seed=7) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let n=Math.imul(seed ^ (seed>>>15),1 | seed);
      n^=n+Math.imul(n^(n>>>7),61|n);
      return ((n^(n>>>14))>>>0)/4294967296;
    };
  }
  const random=rng(8765), lut=Float32Array.from({length:65536},()=>random()*2-1);
  function noise(x,z) {
    let a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const i=(a+256*b)&65535;
    return mix(mix(lut[i],lut[(i+1)&65535],u),mix(lut[(i+256)&65535],lut[(i+257)&65535],u),v);
  }
  const vec = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  function canvas(w,h=w) {
    let c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c;
  }
  function texture(c,linear=false) {
    let tex=new THREE.CanvasTexture(c);
    if(!linear)tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=4;
    return tex;
  }
  function coloredMesh(g,color,unlit=false) {
    let C = unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    return new THREE.Mesh(g,new C({color,side:THREE.DoubleSide}));
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem("fw.2."+key)) ?? fallback; }
    catch(e){return fallback}
  }
  function store(key, obj) {
    try { localStorage.setItem("fw.2."+key,JSON.stringify(obj)) }catch(e){}
  }
  const cfg=Object.assign({language:'zh',assisted:true,quality:'auto',music:52,sfx:76,mute:false,invert:false,shake:true},read('settings',{}));
  const save=()=>store('settings',cfg);
  const tr=(zh,en)=>cfg.language==='zh'?zh:en;
  const records=read('log',[]);
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,0);
  const pad=(v,n=2)=>String(Math.round(v)).padStart(n,'0');
  Object.assign(FW,{TAU,D,clamp,mix,smooth,decay,wrap,rng,noise,vec,canvas,texture,coloredMesh,read,store,cfg,save,tr,records,clock,pad});
})();
