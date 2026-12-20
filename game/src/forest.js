"use strict";
(function(){
  const {TAU,mix,clamp,noise,rng,vec,canvas,texture,smooth,N,step,half,ground,slope,onRunway,distanceToStrip,uniforms,atmosphere}=FW;
  // Static landmarks share one vertex-coloured mesh. Keep the number of draw calls independent of detail.
  class SceneryBatch{
    constructor(){this.vertices=[];this.colors=[];this.normals=[];this.library=new Map()}
    primitive(key,make,x,y,z,w,h,l,paint,rotation){
      let g=this.library.get(key);
      if(!g){g=make();if(g.index)g=g.toNonIndexed();this.library.set(key,g)}
      const c=new THREE.Color(paint),m=new THREE.Matrix4(),q=new THREE.Quaternion();
      if(rotation?.isQuaternion)q.copy(rotation);
      else if(rotation)q.setFromEuler(new THREE.Euler(...rotation));
      m.compose(vec(x,y,z),q,vec(w,h,l));
      const normalMatrix=new THREE.Matrix3().getNormalMatrix(m);
      const p=vec(),n=vec();
      for(let i=0;i<g.attributes.position.count;i++){
        p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m);
        n.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(normalMatrix).normalize();
        this.vertices.push(p.x,p.y,p.z);this.normals.push(n.x,n.y,n.z);this.colors.push(c.r,c.g,c.b);
      }
    }
    box(x,y,z,w,h,l,c,rot){this.primitive('b',()=>new THREE.BoxGeometry(),x,y,z,w,h,l,c,rot)}
    post(x,y,z,w,h,c,top=1){this.primitive('p'+top,()=>new THREE.CylinderGeometry(top,1,1,8),x,y,z,w,h,w,c)}
    rock(x,y,z,w,h,l,c,rot){this.primitive('r',()=>new THREE.DodecahedronGeometry(.6),x,y,z,w,h,l,c,rot)}
    beam(x,y,z,X,Y,Z,size,c){
      const d=vec(X-x,Y-y,Z-z),l=d.length();
      const q=new THREE.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize());
      this.box((x+X)*.5,(y+Y)*.5,(z+Z)*.5,size,l,size,c,q);
    }
    finish(scene,lit=true){
      let g=new THREE.BufferGeometry();
      for(let [key,arr] of [['position',this.vertices],['normal',this.normals],['color',this.colors]])g.setAttribute(key,new THREE.Float32BufferAttribute(arr,3));
      const mat=lit?new THREE.MeshLambertMaterial({vertexColors:true}):new THREE.MeshBasicMaterial({vertexColors:true});
      let m=new THREE.Mesh(g,mat);scene.add(m);return m;
    }
  }
  function firAtlas(){
    const c=canvas(1024,320),ctx=c.getContext('2d'),rand=rng(4512);
    for(let k=0;k<6;k++){
      ctx.save();ctx.translate((k+.5)*170,0);
      ctx.fillStyle='#626262';ctx.fillRect(-3,35,6,285);
      for(let j=100;j>0;j--){
        const y=j*2.61+6,w=(8+57*(y/260)**.85)*(.58+.44*rand());
        const side=j%2?-1:1;
        const b=Math.round(98+rand()*45+45*(1-j*.01)+side*20);
        ctx.fillStyle='rgb('+b+','+b+','+b+')';
        ctx.beginPath();ctx.moveTo(-side*6,y-27);ctx.lineTo(side*w,y+rand()*27);
        for(let i=6;i>=0;i--){
          const q=w*i/6;
          ctx.lineTo(side*q,y+19+q*.27+rand()*12);ctx.lineTo(side*(q-1),y+q*.28+6+rand()*10);
        }
        ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
    return texture(c,true);
  }
  function plants(scene,batch,quality){
    const rand=rng(817),trees=[],c=canvas(2048),g=c.getContext('2d');
    const sun=uniforms.sun.value;
    g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
    g.translate(1024,1024);g.scale(1024/half,1024/half);
    g.fillStyle='rgba(0,0,0,.38)';
    for(let j=0;j<122000;j++){
      const x=(rand()-.5)*7400,z=(rand()-.5)*7300;
      let h=ground(x,z);
      if(h<2||h>680||distanceToStrip(x,z)<154||Math.abs(x)<206&&z< -975&&z> -2740)continue;
      let nr=noise(x*.004,z*.004),f=noise(x*.021,z*.021);
      const s=slope(x,z).y;
      if(h<24&&j%19===0||s<.81&&j%43===0){
        let r=4+rand()*21;
        batch.rock(x,h-3,z,r,.86*r,r*1.4,['#827a66','#685d52','#8d8776','#62675d'][j%4],[rand(),rand(),rand()]);
      }
      if(h<5||s<.71||nr*.72+f*.23+rand()-.35<.07||rand()<smooth(400,670,h))continue;
      const size=(17+rand()*25+nr*9)*smooth(1,24,h)*(.86+rand()*.25);
      if(size<6)continue;
      const gold=nr+f*.4+noise(x*.011+24,z*.011)>.98;
      const bright=(.78+rand()*.35)*clamp(.76+.54*slope(x,z).dot(sun),.5,1.24);
      trees.push([x,h-size*.055,z,size,rand(),gold,bright]);
      g.beginPath();g.ellipse(x-sun.x*size*.43,z-sun.z*size*.43,size*.21,size*.58,Math.atan2(sun.x,-sun.z),0,TAU);g.fill();
    }
    const mat=new THREE.ShaderMaterial({
      uniforms:{...uniforms,firs:{value:firAtlas()}},
      vertexShader:`
        attribute vec3 center;
        attribute vec3 shade;
        varying vec3 vc;
        varying vec2 vUv;
        ${atmosphere}
        void main(){
          vec3 side=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
          vec3 w=center+side*position.x+vec3(0.,position.y,0.);
          vec3 eye=w-cameraPosition;
          vc=aerial(shade*(.5+uv.y*.67),normalize(eye),length(eye));
          vUv=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
        }`,
      fragmentShader:`
        uniform sampler2D firs;
        varying vec3 vc;
        varying vec2 vUv;
        void main(){
          vec4 mask=texture2D(firs,vUv);
          if(mask.a<.39)discard;
          gl_FragColor=vec4(vc*(.68+.54*mask.r),1.);
        }`
    });
    const groups=new Map();
    for(let i=0;i<trees.length;i++){
      const [x,y,z,h,v,gold,b]=trees[i];
      const key=((x+5000)/950|0)+16*((z+5000)/950|0);
      let tile=groups.get(key);
      if(!tile){tile={pos:[],uv:[],center:[],shade:[],ix:[],x,z};groups.set(key,tile)}
      let start=tile.pos.length/3,w=h*.33,atlas=Math.floor(v*6)/6;
      const col=gold?[.83,.55,.18]:[.065+v*.095,.21+v*.13,.17+v*.045];
      tile.pos.push(-w,0,0,w,0,0,w,h,0,-w,h,0);
      tile.uv.push(atlas,0,atlas+.164,0,atlas+.164,1,atlas,1);
      for(let k=0;k<4;k++){tile.center.push(x,y,z);tile.shade.push(col[0]*b,col[1]*b,col[2]*b)}
      tile.ix.push(start,start+1,start+2,start,start+2,start+3);
    }
    const clusters=[];
    for(let tile of groups.values()){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(tile.pos,3));
      for(const k of ['uv','center','shade'])geo.setAttribute(k,new THREE.Float32BufferAttribute(tile[k],k==='uv'?2:3));
      geo.setIndex(tile.ix);
      geo.boundingSphere=new THREE.Box3().setFromBufferAttribute(geo.attributes.center).expandByScalar(45).getBoundingSphere(new THREE.Sphere());
      let m=new THREE.Mesh(geo,mat);scene.add(m);clusters.push(m);
    }
    return {shadow:texture(c,true),clusters};
  }
  function surfaceMaterial(shadow){
    return new THREE.ShaderMaterial({
      uniforms:{...uniforms,shadow:{value:shadow},fireA:{value:vec(0,-1,0)},fireB:{value:vec(0,-1,0)}},
      vertexShader:`
        varying vec3 world;
        varying vec3 vNormal;
        varying float occ;
        attribute float ao;
        void main(){
          world=position;vNormal=normal;occ=ao;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        ${atmosphere}
        varying vec3 world,vNormal;
        varying float occ;
        uniform vec3 fireA,fireB;
        uniform sampler2D grain,shadow;
        void main(){
          if(world.y<-.12)discard;
          vec3 eye=world-cameraPosition;
          float d=length(eye);eye/=d;
          vec2 uv=world.xz;
          vec3 grainA=texture2D(grain,uv*.00148).rgb;
          vec3 grainB=texture2D(grain,uv*.009).rgb;
          vec3 n=normalize(mix(vNormal,normalize(cross(dFdx(world),dFdy(world))),.36));
          float h=world.y;
          float m=grainA.r+grainB.r*.28;
          float rock=smoothstep(.06,.22,1.-n.y+(m-.65)*.25);
          float lit=smoothstep(-.14,.78,dot(n,sun)+.11*(grainB.g-.5))*occ;
          vec3 trees=mix(vec3(.06,.205,.19),vec3(.47,.57,.23),lit);
          vec3 plain=mix(vec3(.24,.35,.25),vec3(.81,.71,.34),lit);
          vec3 grass=mix(trees,plain,smoothstep(.53,.85,m));
          vec3 stone=mix(vec3(.145,.206,.25),vec3(.67,.52,.39),lit);
          stone+=.18*(grainA.g-.5)+.13*(grainB.g-.5);
          vec3 land=mix(grass,stone,rock);
          float beach=smoothstep(11.,1.5,h+grainA.g*5.);
          land=mix(land,mix(vec3(.49,.435,.36),vec3(.98,.82,.54),lit),beach);
          float shadowing=texture2D(shadow,vec2(.5)+uv*vec2(1.,-1.)/9216.).r;
          land*=.85+.22*grainA.g+.14*grainB.g;
          land*=.52+.48*shadowing;
          float ash=min(distance(uv,fireA.xz)-fireA.y,distance(uv,fireB.xz)-fireB.y);
          land=mix(land,vec3(.21,.105,.066)*(.43+grainB.g),smoothstep(20.,-4.,ash+(m-.66)*53.));
          gl_FragColor=vec4(aerial(land,eye,d),1.);
        }`
    });
  }
  function terrainTiles(scene,shadow){
    const mat=surfaceMaterial(shadow),sun=uniforms.sun.value,tiles=[];
    const brightness=new Float32Array(FW.grid.length).fill(1);
    for(let i=0;i<FW.grid.length;i++){
      if(FW.grid[i]<0)continue;
      const x=(i%(N+1))*step-half,z=Math.floor(i/(N+1))*step-half;
      let o=0;
      for(let d=24;d<710;d*=1.33){
        let diff=ground(x+sun.x*d,z+sun.z*d)-FW.grid[i]-sun.y*d;
        o=Math.max(o,smooth(0,d*.15,diff));
      }
      brightness[i]=1-o*.81;
    }
    for(let row=0;row<N;row+=64)for(let col=0;col<N;col+=64){
      const points=[],normals=[],ao=[],ix=[],lo=[],far=[];
      for(let j=0;j<=64;j++)for(let k=0;k<=64;k++){
        let u=col+k,v=row+j,x=u*step-half,z=v*step-half,index=v*(N+1)+u;
        let h=FW.grid[index],n=slope(x,z);
        points.push(x,h,z);normals.push(n.x,n.y,n.z);ao.push(brightness[index]);
        if(j===64||k===64)continue;
        if(h< -38)continue;
        let i=j*65+k;
        ix.push(i,i+65,i+1,i+1,i+65,i+66);
        if((j|k)%4===0)far.push(i,i+260,i+4,i+4,i+260,i+264);
        if((j|k)%2===0)lo.push(i,i+130,i+2,i+2,i+130,i+132);
      }
      if(!ix.length)continue;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      geo.setAttribute('ao',new THREE.Float32BufferAttribute(ao,1));
      geo.setIndex(ix);geo.computeBoundingSphere();
      let tile=new THREE.Mesh(geo,mat);
      tile.userData.far=new THREE.Uint16BufferAttribute(far,1);tile.userData.hi=geo.index;tile.userData.low=new THREE.Uint16BufferAttribute(lo,1);
      scene.add(tile);tiles.push(tile);
    }
    return {tiles,mat};
  }
  function spanBridge(b,lamps){
    const red='#cf4321',light='#ff6327',dark='#8c382d',z=75;
    b.box(0,44,z,1220,5,22,dark);
    b.box(0,47,z,1220,1,21,0x5e6261);
    for(let x=-578;x<582;x+=18)b.box(x,47.55,z,9,.08,.39,0xffdd9b);
    for(const s of [-1,1]){
      let x=248*s;
      b.box(x,4,z,24,17,43,0xae9b80);
      for(let d of [-1,1]){
        b.box(x,77,z+13*d,11,149,7,red);
        b.box(x,145,z+13*d,13,11,9,light);
        b.box(x,41,z+13*d,13,10,8,red);
        lamps.box(x,152,z+13*d,1.8,3,1.8,0xff3319);
      }
      for(let h of [24,55,104,119,134,146]){
        b.box(x,h,z,10,5,30,red);
        if(h>=104&&h<140){
          b.beam(x,h,z-11,x,h+14,z+11,2.1,red);
          b.beam(x,h,z+11,x,h+14,z-11,2.1,red);
        }
      }
      for(let r=0;r<3;r++){
        let v=340+r*92;
        b.box(s*v,16,z,9,59,17,0x988679);b.box(s*v,39,z,12,7,21,0xba5a38);
      }
    }
    for(const d of [-1,1]){
      let zz=z+d*11;
      const curve=x=>Math.abs(x)<248?55+90*(x/248)**2:145-94*(Math.abs(x)-248)/337;
      b.box(0,49,zz,1195,2.4,1.2,light);
      for(let x=-580;x<580;x+=10){
        if(x%20===0){
          b.beam(x,41,zz,x+10,48,zz,1.2,red);b.beam(x+10,48,zz,x+20,41,zz,1.2,red);
          lamps.box(x,50,zz,1,1.2,1,0xffdd8c);
        }
        b.beam(x,curve(x),zz,x+10,curve(x+10),zz,1.55,red);
        b.beam(x,47,zz,x,curve(x),zz,.51,red);
      }
    }
  }
  function village(b,lights){
    const rand=rng(15);
    function cabin(x,z,w,l,c){
      const h=ground(x,z);
      if(h<5||slope(x,z).y<.89)return;
      b.box(x,h+2,z,w,9,l,c);
      for(let s of [-1,1])b.box(x+w*.25*s,h+7.6,z,w*.59,1,l+2,0x963f27,[0,0,-s*.36]);
      b.box(x-3,h+8.5,z-2,1.3,5,1.7,0x554a40);
      for(let a of [-1,1])lights.box(x+w*.29*a,h+4,z+l*.503,2.1,2,1,0xffce7c);
      FW.addObstacle(x,z,w*.55,h,h+8,2);
    }
    for(let center of [[217,-1143],[-194,-1013],[725,-597],[-1737,-608],[1006,2264],[390,-110]]){
      for(let i=0;i<14;i++){
        let x=center[0]+(i%4)*32-56,z=center[1]+Math.floor(i/4)*37-46;
        cabin(x,z,13+5*rand(),14+9*rand(),[0xefbc80,0xd17542,0xe0d1aa][i%3]);
      }
    }
    // Red and white fire lookouts.
    for(let [x,z] of [[-493,355],[393,-71],[588,975],[-912,1802],[234,-1250],[-1640,-710]]){
      let y=ground(x,z);
      for(let h=0;h<39;h+=7.5)b.post(x,y+h+3,z,6-h*.06,8,(h%15?0xd9381d:0xf8edcd),.95);
      b.post(x,y+45,z,6,2,0x394657);
      b.post(x,y+48,z,4.2,6,0xb93620);
      lights.post(x,y+49,z,4.25,3,0xffe281);
      b.post(x,y+53,z,6,6,0xbf3824,.03);
      b.post(x,y+59,z,.32,13,0x405664);
      FW.addObstacle(x,z,6,y,y+54,2);
    }
    for(const [x,z] of [[185,636],[-322,1177],[216,1656],[-239,-263],[-1638,860],[1445,285]]){
      b.box(x,1,z,7,3,21,0xe4dec8);b.box(x,3,z-1,5,2,9,0x34495a);
      b.post(x,13,z,.32,24,0xfffaf1);
      b.beam(x,4,z-7,x,24,z,.5,0xf4ede2);
      for(let j=0;j<9;j++)b.box(x,6+j*1.8,z-3.6+j*.4,.4,1.86,(9-j)*.83,j>4?0xf7f2df:0xfa6022);
    }
  }
  function airstrip(b,lights){
    const h=48.19;
    b.box(0,45.1,-2100,66,6,1180,0x3c4850);
    b.box(-62,45,-2100,52,6.12,1100,0x7a7769);
    b.box(-130,45,-2150,112,6.17,645,0x787668);
    for(let s of [-1,1]){
      b.box(s*31,h,-2100,.67,.1,1170,0xfff6dc);
      b.box(s*14,h,-1710,5,.1,45,0xfff6dc);
      for(let j=0;j<7;j++)b.box(s*(4+j*3.85),h,-1544,2.5,.1,33,0xfff6dc);
      for(let z=-1520;z>-2690;z-=24){
        lights.box(s*34,h+.64,z,1.2,1.4,1.2,0xffedaf);
        if(z%48===-32)b.box(s*37,h+.6,z,.7,1.3,.7,0x604b3f);
      }
      for(let z=-1506;z> -1420;z+=15)lights.box(s*18,53,z,2,1.5,2,0xffc755);
      for(let k=0;k<10;k++)lights.box(s*(1.5+3.2*k),h+.44,-1515,2,1,2,0x52ffad);
    }
    for(let z=-1640;z>-2650;z-=40)b.box(0,h,z,1,.12,21,0xfff6dc);
    for(const [i,pattern] of ['111001111001111','111100111101111'].entries()){
      for(let j=0;j<15;j++)if(pattern[j]==='1')b.box(i*16-12+(j%3)*4,h,-1602-Math.floor(4-j/3)*5,4,.1,5,0xfff6dc);
    }
    for(let i=0;i<5;i++){
      let z=-1970-i*98;
      b.box(-144,57,z,72,19,76,0xb6ae96);
      b.box(-144,68,z,75,4,78,0x697b79);
      b.box(-107,55,z,3,14,61,0x343a40);
      b.box(-104,64,z,2,2,63,0xdc622b);
      FW.addObstacle(-144,z,43,48,70,2);
    }
    b.box(-103,70,-1790,12,45,12,0xe6dcc5);
    b.post(-103,94,-1790,14,7,0x345566,1.27);
    b.post(-103,98,-1790,18,2,0xddded0);
    b.post(-103,107,-1790,.7,19,0xdd6131);
    lights.post(-103,117,-1790,1,2,0xff451b);
    FW.addObstacle(-103,-1790,16,48,118,2);
    for(let i=0;i<6;i++){
      b.post(60,55,-1530,1,15,0xe3e4d1);
      b.box(60+i*1.5,62-i*.4,-1530,1.7,2.5-i*.24,2.5-i*.24,i%2?0xf5ecda:0xf84520);
    }
  }
  function createLandscape(scene,quality){
    FW.buildTerrain();FW.obstacles.length=0;
    const b=new SceneryBatch(),lights=new SceneryBatch();
    let forest=plants(scene,b,quality),land=terrainTiles(scene,forest.shadow);
    spanBridge(b,lights);village(b,lights);airstrip(b,lights);
    let mesh=b.finish(scene);lights.finish(scene,false);
    function update(a,fires,level){
      for(const m of forest.clusters){
        let p=m.geometry.boundingSphere.center;
        m.geometry.setDrawRange(0,level?Infinity:Math.floor(m.geometry.index.count/18)*6);
        m.visible=Math.abs(p.x-a.x)<(level?4100:2350)&&Math.abs(p.z-a.z)<(level?4100:2350);
      }
      for(const m of land.tiles){
        const d=m.geometry.boundingSphere.center.distanceToSquared(a);
        let g=m.geometry;
        g.index=level===0&&d>3400000?m.userData.far:d>(level===2?1e8:level?6400000:850000)?m.userData.low:m.userData.hi;
      }
      for(let i=0;i<2;i++){
        let f=fires[i];
        land.mat.uniforms[i?'fireB':'fireA'].value.set(f?.x||0,f?f.r*.76:-160,f?.z||0);
      }
    }
    return {update,dispose:()=>{forest.shadow.dispose();forest.clusters[0]?.material.uniforms.firs.value.dispose()}};
  }
  Object.assign(FW,{createLandscape,SceneryBatch});
})();
