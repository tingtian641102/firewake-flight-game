"use strict";
(function(){
  const {TAU,mix,clamp,noise,rng,vec,canvas,texture,smooth,half,N,step,ground,slope}=FW;
  const lightPresets={
    day:{sun:[-.67,.48,-.58],sky:0,fog:0xffe6b4,air:0xb7d7de,fill:0xdeedff,key:0xffdead,ambient:1.65,power:2.35},
    morning:{sun:[.52,.26,-.81],sky:.46,fog:0xffc68e,air:0xc6cdde,fill:0xc6dcff,key:0xffca93,ambient:1.52,power:2.48},
    dusk:{sun:[-.48,.15,.86],sky:1,fog:0xffa376,air:0xb4a1bd,fill:0xb5c4ff,key:0xffab6e,ambient:1.26,power:2.06}
  };
  // The noise channels are independent. All surfaces sample them in world space.
  function weatherMap(){
    const size=256,data=new Uint8Array(size*size*4),rand=rng(129);
    let base=Float32Array.from({length:size*size},rand);
    function band(x,y,n){
      const a=x*n/size,b=y*n/size,u=a|0,v=b|0;
      return mix(mix(base[u+size*v],base[(u+1)%n+size*v],a-u),
        mix(base[u+size*((v+1)%n)],base[(u+1)%n+size*((v+1)%n)],a-u),b-v);
    }
    for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
      data[i++]=255*(.4*band(x,y,8)+.27*band(x,y,16)+.17*band(x,y,32)+.11*band(x,y,64)+.05*band(x,y,128));
      data[i++]=255*(.5*band(x,y,32)+.3*band(x,y,64)+.2*band(x,y,128));
      data[i++]=255*base[y*size+x];data[i++]=255;
    }
    let tex=new THREE.DataTexture(data,size,size);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
  }
  const uniforms={
    sun:{value:vec()}, haze:{value:vec()},air:{value:vec()},dusk:{value:0},clock:{value:0},
    grain:{value:null},clouds:{value:null},painted:{value:0}
  };
  function rgb(hex){return vec((hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255)}
  function configureSky(scene,mode) {
    const L=lightPresets[mode];
    const sun=vec(...L.sun).normalize();
    const key=new THREE.DirectionalLight(L.key,L.power);key.position.copy(sun).multiplyScalar(200);scene.add(key);
    const hemi=new THREE.HemisphereLight(L.fill,0x81919e,L.ambient);scene.add(hemi);
    scene.fog=new THREE.FogExp2(L.air,.00027);
    uniforms.sun.value.copy(sun);uniforms.dusk.value=L.sky;
    uniforms.air.value.copy(rgb(L.air));uniforms.haze.value.copy(rgb(L.fog));
    if(!uniforms.grain.value)uniforms.grain.value=weatherMap();
    if(!uniforms.clouds.value){
      uniforms.clouds.value=uniforms.grain.value;
      if(location.protocol!=='file:'||FW.bakedSky){
        new THREE.TextureLoader().load(FW.bakedSky||'clouds.png',tex=>{
          tex.wrapS=THREE.MirroredRepeatWrapping;
          uniforms.clouds.value=tex;uniforms.painted.value=1;
        });
      }
    }
    const sky=new THREE.Mesh(new THREE.SphereGeometry(14500,42,24),new THREE.ShaderMaterial({
      uniforms,side:THREE.BackSide,depthWrite:false,
      vertexShader:`
        varying vec3 delta;
        void main(){
          delta=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        }`,
      fragmentShader:`
      varying vec3 delta;
      uniform sampler2D clouds,grain;
      uniform vec3 sun,haze;
      uniform float dusk,clock,painted;
      void main(){
        vec3 ray=normalize(delta);
        float angle=atan(ray.x,-ray.z)/6.2831853;
        float h=clamp(asin(ray.y)*1.20+.015,0.,1.);
        vec2 uv=vec2(angle*2.0+.295+clock*.00045,h);
        vec3 sky=texture2D(clouds,uv).rgb;
        if(painted<.5){
          sky=mix(vec3(.99,.91,.66),vec3(.045,.42,.74),pow(h,.47));
          float cloud=texture2D(grain,uv*vec2(3.,.95)).r+texture2D(grain,uv*vec2(10.,3.)).r*.22;
          sky=mix(sky,vec3(1.,.94,.8),smoothstep(.58,.75,cloud)*smoothstep(.86,.25,h));
        }
        vec3 twilight=mix(vec3(.20,.18,.41),vec3(1.,.45,.26),pow(1.-h,2.8));
        twilight+=smoothstep(.56,.99,sky.r)*vec3(.37,.27,.28);
        sky=mix(sky,twilight,dusk*.92);
        sky=mix(haze,sky,smoothstep(-.018,.132,ray.y));
        float d=distance(ray,sun);
        sky+=vec3(1.,.69,.34)*(.16/(d*4.+.1)+.31*exp(-4.*d));
        sky=mix(sky,vec3(1.,1.,.91),1.-smoothstep(.038,.041,d));
        gl_FragColor=vec4(sky,1.);
      }`
    }));
    sky.renderOrder=-40;sky.frustumCulled=false;scene.add(sky);
    return sun;
  }
  const atmosphere=`
    uniform vec3 sun,haze,air;
    uniform float dusk;
    vec3 aerial(vec3 color, vec3 eye,float dist){
      float towards=pow(max(0.,dot(eye,sun)),3.);
      float mist=1.-exp(-dist*(.000214+.00012*towards+.000072*dusk));
      vec3 horizon=mix(air,haze,towards*.83);
      color=mix(color,color*vec3(1.,.68,.73)+vec3(.015,.014,.11),dusk*.82);
      return mix(color,horizon,mist);
    }`;
  function ridgeMaterial(){
    return new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,
      vertexShader:`
        varying vec3 world;
        void main(){
          world=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        ${atmosphere}
        varying vec3 world;
        uniform sampler2D grain;
        void main(){
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          if(n.y<0.)n=-n;
          vec3 eye=world-cameraPosition;
          float d=length(eye);eye/=d;
          vec2 p=(world.xz+world.y*vec2(.71,.23))*.00048;
          float cracks=texture2D(grain,p*vec2(1.9,.7)).r;
          float light=smoothstep(-.25,.68,dot(n,sun)+.25*(cracks-.5));
          float snow=smoothstep(970.,1150.,world.y+440.*(n.y-.4)+525.*(cracks-.55));
          vec3 m=mix(vec3(.12,.21,.34),vec3(.59,.46,.37),light);
          m=mix(m,mix(vec3(.57,.73,.89),vec3(1.12,1.,.86),light),snow);
          m=mix(m,vec3(.095,.215,.285),.7*smoothstep(1000.,50.,world.y));
          m+=.065*(cracks-.5);
          m=aerial(m,eye,max(800.,d*.62-1.12*world.y));
          gl_FragColor=vec4(m,1.);
        }`
    });
  }
  function alpineRange(scene){
    const arr=[],ix=[],steps=430,rows=27;
    for(let i=0;i<=steps;i++){
      let theta=i*TAU/steps,ux=Math.sin(theta),uz=-Math.cos(theta);
      let summit=1630+noise(ux*8,uz*8)*680+noise(ux*25,uz*25)*365+noise(ux*71,uz*71)*133;
      let ridge=6500+650*noise(ux*7+10,uz*7);
      for(let j=0;j<=rows;j++){
        let t=j/rows,r=mix(3350,ridge,t);
        let x=ux*r,z=uz*r;
        let y=mix(-470,summit,t)+270*noise(x*.002,z*.002)+107*noise(x*.007,z*.007)+53*noise(x*.014,z*.014);
        arr.push(x,y*.77,z);
        if(i<steps&&j<rows){
          let k=i*(rows+1)+j;
          ix.push(k,k+1,k+rows+1,k+1,k+rows+2,k+rows+1);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.setIndex(ix);
    const m=new THREE.Mesh(g,ridgeMaterial());scene.add(m);
  }
  function lakeSurface(scene,quality) {
    const rt=new THREE.WebGLRenderTarget(768,384,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    const mirror=new THREE.PerspectiveCamera(),matrix=new THREE.Matrix4();
    const shore=new Uint8Array((N+1)**2);
    for(let i=0;i<shore.length;i++)shore[i]=clamp((FW.grid[i]+64)*2,0,255);
    const depth=new THREE.DataTexture(shore,N+1,N+1,THREE.RedFormat);
    depth.magFilter=depth.minFilter=THREE.LinearFilter;depth.needsUpdate=true;
    const mat=new THREE.ShaderMaterial({
      uniforms:{...uniforms,depth:{value:depth},reflection:{value:rt.texture},mirror:{value:matrix},reflecting:{value:0}},
      vertexShader:`
        varying vec3 world;
        varying vec4 proj;
        uniform mat4 mirror;
        void main(){
          world=(modelMatrix*vec4(position,1.)).xyz;
          proj=mirror*vec4(world,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        ${atmosphere}
        varying vec3 world;
        varying vec4 proj;
        uniform sampler2D grain,reflection,depth;
        uniform float clock,reflecting;
        void main(){
          vec3 view=world-cameraPosition;
          float d=length(view);view/=d;
          vec2 pos=world.xz;
          vec2 p=pos*vec2(.0026,.0087);
          float t=clock*.013;
          vec3 a=texture2D(grain,p+vec2(t,-t)).rgb;
          vec3 b=texture2D(grain,p*.49-vec2(t*.4,t*.7)).rgb;
          vec2 ripples=(a.rg+b.gr-1.);
          vec3 n=normalize(vec3(.135*ripples.x,1.,.22*ripples.y));
          float v=dot(-view,n);
          float fresnel=pow(clamp(1.-v,0.,1.),4.);
          float shallow=texture2D(depth,pos/${((N+1)*step).toFixed(1)}+.5).r;
          vec3 deep=mix(vec3(.012,.27,.37),vec3(.009,.64,.675),clamp(.13+shallow*1.9+b.r*.47,0.,1.));
          deep=mix(deep,vec3(.53,.86,.68),smoothstep(.33,.52,shallow)*.88);
          vec2 uv=proj.xy/proj.w*.5+.5+ripples*vec2(.019,.051);
          vec3 refl=texture2D(reflection,uv).rgb;
          refl=mix(mix(vec3(.08,.41,.51),air,fresnel),refl,reflecting);
          vec3 base=mix(deep,refl,clamp(.18+fresnel*.74,.14,.91));
          float foam=smoothstep(.47,.53,shallow+.035*ripples.x);
          base=mix(base,vec3(.84,.96,.86),foam*.81);
          float gleam=dot(reflect(view,n),sun);
          float sparkle=pow(max(0.,gleam),395.);
          base+=(a.g-.46)*.064+(b.r-.5)*.051;
          base+=vec3(1.,.83,.47)*(.77*sparkle+.35*pow(max(0.,gleam),29.));
          float line=smoothstep(.716,.78,a.g+.33*ripples.y);
          base+=line*vec3(.49,.64,.65)*(.24+.7*pow(max(0.,gleam),12.));
          gl_FragColor=vec4(aerial(base,view,d*.65),1.);
        }`
    });
    const water=new THREE.Mesh(new THREE.PlaneGeometry(9300,9300),mat);
    water.rotation.x=-Math.PI/2;water.renderOrder=-3;scene.add(water);
    let frame=0;
    function reflect(renderer,camera,quality) {
      if(quality===0){mat.uniforms.reflecting.value=0;return}
      if(frame++%(quality===2?2:4))return;
      mirror.copy(camera);
      mirror.position.y=-camera.position.y;
      let f=camera.getWorldDirection(vec());f.y*=-1;
      mirror.up.copy(vec(0,1,0).applyQuaternion(camera.quaternion));mirror.up.y*=-1;
      mirror.lookAt(mirror.position.clone().add(f));
      mirror.updateMatrixWorld();
      matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      water.visible=false;
      renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null);
      mat.uniforms.reflecting.value=1;water.visible=true;
    }
    return {reflect,dispose:()=>{rt.dispose();depth.dispose()}};
  }
  Object.assign(FW,{configureSky,alpineRange,lakeSurface,uniforms,atmosphere});
})();
