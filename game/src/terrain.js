"use strict";
(function () {
  const {mix,clamp,smooth,noise,vec}=FW;
  const field={x:0,top:-1510,end:-2690,y:48,width:66};
  const hills=[
    [-650,510,320,440,139], [676,839,297,390,157], [-1020,1790,390,460,210],
    [980,2240,405,350,123],[-402,2320,108,130,23],[385,-72,150,246,49],
    [-2010,480,330,350,97],[-672,2940,170,215,52],[1830,-240,410,430,205]
  ];
  function heightFormula(x,z) {
    const n=noise(x*.00185+11,z*.00185+17),f=noise(x*.0042,z*.0042);
    const d=(Math.sqrt((x/1750)**2+((z-1110)/1800)**2)-1)*1710;
    const east=Math.sqrt(((x-1530)/1420)**2+((z-250)/855)**2);
    const west=Math.sqrt(((x+1450)/1240)**2+((z-580)/1060)**2);
    const shore=Math.min(d,(east-1)*870,(west-1)*1030)+n*225+f*85+noise(x*.015,z*.015)*19;
    const crag=(1-Math.abs(noise(x*.0022+7,z*.0022)))*.37+noise(x*.006,z*.006)*.13+noise(x*.013,z*.013)*.06;
    let h=shore<0?Math.max(-75,shore*.33):shore*(.14+crag*.55+n*.09)+noise(x*.009,z*.009)*Math.min(12,shore*.18);
    h*=1-smooth(1900,3300,shore)*.48;
    for(const [px,pz,rx,rz,y] of hills) {
      if(Math.abs(x-px)>rx*1.6||Math.abs(z-pz)>rz*1.6)continue;
      const r=Math.sqrt(((x-px)/rx)**2+((z-pz)/rz)**2);
      h=Math.max(h,y*(1.06-r+n*.24+f*.18+noise(x*.022,z*.022)*.058));
    }
    // The basin flattens into an alluvial fan under the airstrip.
    const runway=smooth(880,140,Math.abs(x+25))*smooth(-600,-1460,z)*smooth(-3700,-2740,z);
    h=mix(h,field.y+noise(x*.01,z*.01)*2*smooth(145,360,Math.abs(x)),runway);
    const valley=smooth(640,120,Math.abs(x))*smooth(250,-460,z)*smooth(-1640,-1310,z);
    h=mix(h,mix(-45,48,smooth(-350,-1210,z))+smooth(-490,-1000,z)*noise(x*.007,z*.007)*6,valley);
    if(Math.abs(x)<210&&z<-1460&&z>-2740)h=field.y;
    return Math.max(-75,h);
  }
  // One triangulated height field shared by the renderer, water, wheels and collision probes.
  const N=512, step=18, half=N*step/2, stride=N+1;
  const grid=new Float32Array(stride*stride);
  let ready=false;
  function buildTerrain(){
    if(ready)return;
    for(let z=0;z<=N;z++)for(let x=0;x<=N;x++)grid[z*stride+x]=heightFormula(x*step-half,z*step-half);
    ready=true;
  }
  function ground(x,z) {
    const s=clamp((x+half)/step,0,N-.0001),t=clamp((z+half)/step,0,N-.0001);
    const u=s|0,v=t|0,a=s-u,b=t-v,i=u+stride*v;
    if(a+b<1)return grid[i]+a*(grid[i+1]-grid[i])+b*(grid[i+stride]-grid[i]);
    return grid[i+stride+1]+(1-a)*(grid[i+stride]-grid[i+stride+1])+(1-b)*(grid[i+1]-grid[i+stride+1]);
  }
  const surface=(x,z)=>Math.max(0,ground(x,z));
  function slope(x,z){
    return vec(ground(x-12,z)-ground(x+12,z),24,ground(x,z-12)-ground(x,z+12)).normalize();
  }
  const onRunway=(x,z)=>Math.abs(x-field.x)<=field.width*.5 && z<field.top && z>field.end;
  const distanceToStrip=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-33),Math.max(z-field.top,field.end-z,0));
  const obstacles=[];
  function addObstacle(x,z,r,base,top,label){
    obstacles.push({x,z,r,base,top,label});
  }
  function obstruction(x,y,z) {
    if(Math.abs(z-75)<10&&Math.abs(x)<585){
      if(y>41&&y<49)return 1;
      if(y>=0&&Math.abs(Math.abs(x)-248)<9&&y<154)return 1;
      if(y>47&&y<146){
        const cable=Math.abs(x)<248?55+90*(x/248)**2:145-94*(Math.abs(x)-248)/337;
        if(y<cable+2)return 1;
      }
    }
    for(const p of obstacles){
      if(y>=p.base && y<p.top && Math.abs(x-p.x)<p.r && (x-p.x)**2+(z-p.z)**2<p.r*p.r)return p.label;
    }
    return 0;
  }
  Object.assign(FW,{field,hills,buildTerrain,grid,N,step,half,stride,ground,surface,slope,onRunway,distanceToStrip,obstacles,obstruction,addObstacle});
})();
