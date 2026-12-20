"use strict";
(function(){
  const {TAU,vec,canvas,texture,rng,mix,clamp}=FW;
  const red=0xfa480e,white=0xffedc9,navy=0x102736,steel=0x6c8187,black=0x12202a;
  const cream='#fff1d4',ink='#12283a',orange='#ff4c12';
  const profile=[
    [-10,-.2,.08,.08],[-9.85,-.09,.52,.42],[-9.5,-.11,1,.81],[-8.9,-.07,1.32,1.13],
    [-8.1,-.08,1.52,1.37],[-7.34,-.03,1.64,1.49],[-6.05,.24,1.82,1.93],[-5.5,.28,1.84,2.04],
    [-4.1,.23,1.86,2.08],[-2.1,.14,1.86,2.13],[.1,.1,1.82,2.14],[1.7,.12,1.76,2.13],
    [1.78,.28,1.73,1.89],[3.8,.58,1.52,1.54],[6.7,1.13,.99,.96],[8.5,1.4,.64,.63],
    [9.81,1.56,.36,.34],[10.35,1.56,.05,.05]
  ];
  function rivetSheet(w,h,paint=orange,stepX=98,stepY=128){
    const sheet=canvas(w,h),g=sheet.getContext('2d'),rand=rng(270);
    g.fillStyle=paint;g.fillRect(0,0,w,h);
    function seam(x,y,x2,y2,dots=true){
      const len=Math.hypot(x2-x,y2-y),s=(x2-x)/len,t=(y2-y)/len;
      g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.lineWidth=1.4;g.strokeStyle='#230f0c65';g.stroke();
      g.beginPath();g.moveTo(x+t*1.4,y+s*1.4);g.lineTo(x2+t*1.4,y2+s*1.4);g.lineWidth=1;g.strokeStyle='#ffe1a177';g.stroke();
      if(!dots)return;
      for(let j=2;j<len;j+=10){
        const u=Math.floor(x+j*s+4*t),v=Math.floor(y+j*t+4*s);
        g.fillStyle='#15233385';g.fillRect(u,v,1.9,2);
        g.fillStyle='#ffe4a3aa';g.fillRect(u,v+1.6,1.9,1);
      }
    }
    function panels(){
      for(let i=0;i<w;i+=stepX){
        g.fillStyle='rgba(24,45,61,'+rand()*.065+')';g.fillRect(i,0,stepX,h);
        seam(i,0,i,h);
      }
      for(let j=0;j<h;j+=stepY)seam(0,j,w,j);
      for(let i=0;i<9000;i++){
        g.fillStyle=rand()<.5?'#ffc57634':'#221a1721';g.fillRect(rand()*w,rand()*h,rand()*3,1);
      }
    }
    const rectangle=(x,y,width,height,r,fill,stroke='#241f2370',lw=2)=>{
      g.beginPath();g.roundRect(x,y,width,height,r);g.fillStyle=fill;g.fill();
      if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
    };
    return {sheet,g,seam,panels,rectangle};
  }
  function hullLivery(side){
    const {sheet,g,panels,rectangle}=rivetSheet(2048,640,orange,112,149);
    g.fillStyle=cream;g.beginPath();g.moveTo(36,295);g.lineTo(410,274);g.lineTo(2048,272);
    g.lineTo(2048,375);g.lineTo(450,343);g.closePath();g.fill();
    g.fillStyle=ink;g.beginPath();g.moveTo(0,337);g.lineTo(573,406);g.lineTo(1170,426);g.lineTo(2048,486);
    g.lineTo(2048,640);g.lineTo(0,640);g.closePath();g.fill();
    g.fillStyle='#283c48';g.fillRect(0,526,2048,95);
    panels();
    for(let u of [312,688,899,1160,1384]){
      rectangle(u,154,74,112,17,'#e0390c','#543125',4);
      rectangle(u+6,160,62,96,14,'#172e3e','#ff9661',3);
      rectangle(u+9,162,56,87,12,'#185174');
      g.fillStyle='#d7f2ee61';g.fillRect(u+11,168,48,8);
    }
    rectangle(1128,101,139,311,19,'#00000000','#51270d',4);
    rectangle(1144,295,32,8,4,ink);
    rectangle(492,346,62,60,5,'#d23f19',ink);
    rectangle(1269,248,57,17,4,cream,ink,2);
    for(let i=0;i<5;i++)rectangle(1298+10*i,172,5,35,1,ink);
    g.save();g.translate(1558,227);g.scale(-side,1);
    g.font='900 75px Cond,sans-serif';g.fillStyle=cream;g.textAlign='center';g.fillText('FW–07',0,0);
    g.fillStyle=ink;g.font='900 35px Barlow,sans-serif';g.fillText('AIR RESCUE',0,98);g.restore();
    return texture(sheet);
  }
  function wingPaint(side,tail=false){
    let {sheet,g,seam,panels,rectangle}=rivetSheet(1536,512,orange,112,142);
    g.fillStyle=cream;g.fillRect(1094,0,232,512);
    g.fillStyle='#f6944b';g.fillRect(0,8,1536,8);
    g.fillStyle='#5b180e';g.fillRect(0,503,1536,6);
    if(!tail){
      g.fillStyle='#161e26';g.fillRect(19,30,155,370);
      for(let j=0;j<9;j++)rectangle(22,45+j*38,149,14,3,'#374249');
      for(let x of [813,985]){
        g.beginPath();g.arc(x,156,18,0,TAU);g.fillStyle=ink;g.fill();
        g.beginPath();g.arc(x,156,14,0,TAU);g.fillStyle='#9a2919';g.fill();
        g.fillStyle=cream;g.fillRect(x-7,154,16,5);
      }
      for(let j=0;j<4;j++)rectangle(322+j*180,301,76,61,9,'#d74a1b');
      g.save();g.translate(864,312);g.scale(side,1);
      g.font='900 160px Cond,sans-serif';g.textAlign='center';g.fillStyle=cream;
      if(side>0)g.fillText('07',0,0);
      else{
        g.fillStyle=ink;g.beginPath();g.arc(0,-55,91,0,TAU);g.fill();
        g.beginPath();g.arc(0,-55,80,0,TAU);g.strokeStyle=cream;g.lineWidth=6;g.stroke();
        g.fillStyle=cream;g.beginPath();g.moveTo(-62,-23);g.lineTo(-28,-82);g.lineTo(-14,-58);
        g.lineTo(11,-109);g.lineTo(63,-23);g.closePath();g.fill();
        for(let s of [-1,1])for(let i=0;i<3;i++)g.fillRect(90*s,-84+21*i,(84-i*18)*s,13);
      }
      g.restore();
    }
    panels();seam(0,479,1536,479);
    const shade=g.createLinearGradient(0,0,0,512);
    shade.addColorStop(0,'#19000026');shade.addColorStop(.14,'#ffe7b827');shade.addColorStop(.6,'#ff551200');shade.addColorStop(1,'#44130029');
    g.fillStyle=shade;g.fillRect(0,0,1536,512);
    return texture(sheet);
  }
  function rudderPaint(side){
    const {sheet,g,seam,panels}=rivetSheet(512,640,orange,132,116);
    g.fillStyle=cream;g.fillRect(0,56,512,36);g.fillRect(0,105,512,11);
    g.save();g.translate(235,334);g.scale(-side,1);
    g.font='900 256px Cond,sans-serif';g.textAlign='center';g.fillText('07',0,0);
    g.font='bold 35px Barlow,sans-serif';g.fillText('RESCUE',0,48);g.restore();
    panels();seam(385,0,385,640);seam(391,0,391,640);
    return texture(sheet);
  }
  function propellerBlur(){
    const c=canvas(384),g=c.getContext('2d');
    g.translate(192,192);
    const fade=g.createRadialGradient(0,0,21,0,0,189);
    fade.addColorStop(0,'#0b172400');fade.addColorStop(.24,'#0b17242d');fade.addColorStop(.87,'#02192720');fade.addColorStop(.99,'#ffba511e');fade.addColorStop(1,'#ffba5100');
    g.fillStyle=fade;g.beginPath();g.arc(0,0,191,0,TAU);g.fill();
    for(let i=0;i<4;i++){
      g.rotate(Math.PI/2);
      for(let j=0;j<55;j++){
        g.rotate(.017);g.globalAlpha=.56*Math.sin(j/55*Math.PI)**2;
        g.fillStyle='#091726';g.fillRect(0,19,3,152);
        g.fillStyle='#ffcb4b';g.fillRect(0,171,3.4,16);
      }
    }
    return texture(c);
  }
  function gridSurface(nu,nv,sample){
    let p=[],uv=[],ix=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const v=sample(i/nu,j/nv,i,j);
      p.push(...v.slice(0,3));uv.push(v[3]??i/nu,v[4]??1-j/nv);
      let k=i+j*(nu+1);
      if(i<nu&&j<nv)ix.push(k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2);
    }
    let g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
    return g;
  }
  function buildBomber(){
    const root=new THREE.Group(),fixed=new THREE.Group(),blades=[],flaps=[],tips=[],props=[],wheels=[],doors=[];
    root.add(fixed);
    const materials=new Map();
    function material(key,lit=true){
      if(key?.isMaterial)return key;
      let k=(key?.uuid||key)+'/'+lit;
      if(!materials.has(k)){
        let params=key?.isTexture?{map:key}:{color:key};
        params.side=THREE.DoubleSide;
        materials.set(k,lit?new THREE.MeshPhongMaterial({...params,shininess:36,specular:0x55504c}):new THREE.MeshBasicMaterial(params));
      }
      return materials.get(k);
    }
    function add(g,m,x=0,y=0,z=0,parent=fixed){
      let obj=new THREE.Mesh(g,material(m));
      obj.position.set(x,y,z);parent.add(obj);return obj;
    }
    function box(x,y,z,w,h,l,m,parent=fixed){
      return add(new THREE.BoxGeometry(w,h,l),m,x,y,z,parent);
    }
    function pod(x,y,z,w,h,l,m,parent=fixed){
      let o=add(new THREE.SphereGeometry(1,20,14),m,x,y,z,parent);o.scale.set(w,h,l);return o;
    }
    function strut(x,y,z,X,Y,Z,r,m,parent=fixed){
      const d=vec(X-x,Y-y,Z-z);
      let o=add(new THREE.CylinderGeometry(r,r,d.length(),10),m,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,parent);
      o.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());return o;
    }
    function cylinder(x,y,z,r1,r2,h,m,parent=fixed){
      let o=add(new THREE.CylinderGeometry(r1,r2,h,32),m,x,y,z,parent);o.rotation.x=Math.PI*.5;return o;
    }
    const propTex=propellerBlur();
    const glass=new THREE.MeshPhongMaterial({color:0x15384d,emissive:0x031727,shininess:81,specular:0xb5e6f9,side:THREE.DoubleSide});
    function hull(side){
      const g=gridSurface(profile.length-1,32,(u,v,i)=>{
        const [z,y,rx,ry]=profile[i],t=v*Math.PI;
        const x=rx*Math.sin(t)**.77,dy=Math.cos(t);
        return [x*side,y+ry*Math.sign(dy)*Math.abs(dy)**(dy>0?.83:.93),z,(z+10)/20.35,1-v];
      });
      add(g,hullLivery(side));
      const stations=[
        [0,1.27,-7.95,0,2.03,-6.42],[.94,1.19,-7.67,.82,1.96,-6.36],
        [1.53,.99,-6.88,1.39,1.84,-6.1],[1.806,.94,-5.66,1.54,1.77,-5.38],
        [1.85,.92,-4.63,1.62,1.75,-4.67]
      ].map(([x,y,z,X,Y,Z])=>[x*side,y,z,X*side,Y,Z]);
      for(let i=0;i<stations.length-1;i++){
        let p=stations[i],q=stations[i+1];
        const panel=gridSurface(1,1,(u,v)=>[0,1,2].map(k=>mix(mix(p[k],q[k],u),mix(p[k+3],q[k+3],u),v)));
        add(panel,glass);
        for(let offset of [0,3])strut(...p.slice(offset,offset+3),...q.slice(offset,offset+3),.047,red);
        strut(...p,.047,red);
      }
      strut(...stations.at(-1),.06,red);
      for(let j=0;j<3;j++)strut(side*(1.86-j*.14),-.8+j*.16,-5.7,side*(1.7-j*.14),-.7+j*.19,1.64,.051,navy);
      for(let z of [-4.5,1.55,2.9]){
        strut(side*1.923,.26,z,side*1.87,.27,z+.39,.034,steel);
      }
      const door=box(.47*side,-1.945,-.43,.82,.14,3.2,navy,root);doors.push(door);
    }
    // Airfoil camber and thickness vary along the span. The last quarter chord moves independently.
    function wing(side,tail=false){
      const span=tail?5.68:14.62;
      const shape=u=>{
        const tip=clamp((u-.93)/.07);
        const chord=(tail?2.6-u*1.13:4.32-u*1.55)*(1-.35*tip*tip);
        const y=(tail?2.56:2.29)+u*(tail?.07:.51);
        const z=(tail?6.0+u*1.84:-2.66+u*1.31)+.38*tip*tip;
        return [side*span*u,y,z,chord];
      };
      const paint=wingPaint(side,tail);
      // Leading edge follows a rounded NACA section, with a closed tip.
      function vertex(u,t,top){
        const [x,y,z,ch]=shape(u),h=.69*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4);
        return [x,y+ch*(top*h+.035*Math.sin(Math.PI*t)),z+ch*t,u,1-t/.758];
      }
      for(let s of [1,-1])add(gridSurface(36,16,(u,v)=>vertex(u,v*v*.758,s)),s===1?paint:red);
      add(gridSurface(16,1,(u,v)=>vertex(1,u*.758,2*v-1)),red);
      add(gridSurface(36,1,(u,v)=>vertex(u,.758,2*v-1)),navy);
      for(let [low,high,type] of (tail?[[0,1,'elevator']]:[[0,.145,'fixed'],[.146,.65,'flap'],[.651,.994,'aileron']])){
        let hinge=new THREE.Group(),[x,y,z]=vertex(low,.76,0);
        hinge.position.set(x,y,z);root.add(hinge);
        const control=(u,t,s)=>{
          const a=mix(low,high,u),v=vertex(a,.765+t*.235,s);
          return [v[0]-x,v[1]-y,v[2]-z,a,1-t];
        };
        for(let s of [-1,1])add(gridSurface(14,3,(u,t)=>control(u,t,s)),s===1?paint:orange,0,0,0,hinge);
        add(gridSurface(14,1,(u,t)=>control(u,0,t*2-1)),navy,0,0,0,hinge);
        for(let e of [0,1])add(gridSurface(4,1,(u,t)=>control(e,u,t*2-1)),red,0,0,0,hinge);
        for(let j=0;j<3;j++){
          let pt=control(.12+j*.38,0,-1);
          pod(pt[0],pt[1],pt[2],.062,.071,.235,steel,hinge);
        }
        flaps.push({hinge,type,side});
      }
      if(tail)return;
      const lamp=pod(14.47*side,2.845,-.53,.22,.14,.43,material(side>0?0x6effb3:0xff2213,false),root);
      tips.push(lamp);
      for(let i=0;i<5;i++)pod(side*(3+i*1.60),2.27+.05*i,1.38,.106,.107,.56,red);
      strut(1.46*side,-.1,-1.86,6.75*side,2.48,-1.49,.11,steel);
      strut(1.48*side,-.1,-1.86,6.67*side,2.48,.3,.075,steel);
      // Two outriggers brace the boat-shaped wing float.
      let X=12.22*side;
      for(let j of [-1,1]){
        strut(X,2.64,-.13+j*.92,X,-.5,-.12+j*.54,.104,red);
        strut(X-.91*side,2.51,-.07+j*.59,X,-.42,-.15+j*.47,.052,navy);
      }
      pod(X,-.86,-.05,.52,.46,2.06,red);
      pod(X,-.71,-.12,.524,.314,2.046,white);
      pod(X,-1.024,-.05,.478,.37,1.95,navy);
    }
    function powerplant(side){
      let x=4.94*side,y=2.84;
      pod(x,y,-.98,1.06,1.015,3.37,red);
      cylinder(x,y,-2.54,1.034,1.018,2,red);
      cylinder(x,y,-3.51,1.052,1.008,.34,white);
      for(let z of [-3.26,-2.12,-1.76])cylinder(x,y,z,1.054,1.053,.06,0x752c1d);
      cylinder(x,y,-3.765,.93,.91,.26,black);
      const rim=add(new THREE.TorusGeometry(.90,.116,12,36),red,x,y,-3.84);
      for(let j=0;j<14;j++){
        let t=j*TAU/14;
        strut(x,y,-3.87,x+Math.sin(t)*.8,y+Math.cos(t)*.8,-3.9,.088,steel);
        let o=box(x+Math.cos(t)*1.018,y+Math.sin(t)*1.018,-1.65,.07,.3,.53,0x56261c);
        o.rotation.z=t;
      }
      pod(x,y,-4.02,.43,.43,.81,navy);
      cylinder(x,y,-4.2,.36,.392,.14,steel);
      const shaft=new THREE.Group();shaft.position.set(x,y,-4.1);root.add(shaft);
      for(let i=0;i<4;i++){
        const blade=new THREE.Group();blade.rotation.z=i*Math.PI*.5;shaft.add(blade);
        pod(0,1.37,0,.166,1.24,.055,black,blade);
        box(0,2.47,0,.185,.176,.064,0xffbb25,blade);
      }
      blades.push(shaft);
      const p=add(new THREE.PlaneGeometry(5.32,5.32),new THREE.MeshBasicMaterial({map:propTex,transparent:true,depthWrite:false,side:THREE.DoubleSide}),x,y,-4.08,root);
      props.push(p);
      for(let s of [-1,1]){
        const u=x+.72*s;
        strut(u,2.23,-1.7,u+s*.37,2.35,-.3,.202,steel);
        strut(u+s*.37,2.35,-.35,u+s*.393,2.37,-.21,.16,black);
      }
      pod(x,3.64,-2.23,.36,.27,.72,orange);
      pod(x,3.67,-2.54,.32,.215,.48,navy);
    }
    function tail(side){
      const points=[[1.3,4.8,10],[1.9,5.35,10.37],[3.2,6.35,10.48],[6.74,8.29,10.31],[7.02,8.61,10.15],[7.09,8.85,9.96]];
      const sample=(u,v,i,j)=>{
        const [y,z,end]=points[j];
        return [side*(.058+Math.sin(u*Math.PI)*.162),y,mix(z,end,u),u,(y-1.3)/5.79];
      };
      add(gridSurface(16,points.length-1,sample),rudderPaint(side));
      for(let i=0;i<points.length-1;i++){
        let [y,z,e]=points[i],[Y,Z,E]=points[i+1];
        strut(0,y,z,0,Y,Z,.095,red);strut(0,y,e,0,Y,E,.066,0xbc3418);
      }
    }
    function gear(x,y,z,r){
      let leg=new THREE.Group();leg.position.set(x,y,z);root.add(leg);wheels.push(leg);
      strut(0,0,0,0,-1.38,0,.117,steel,leg);
      strut(0,0,.83,0,-1.12,0,.073,navy,leg);
      for(let side of [-1,1]){
        let tyre=add(new THREE.TorusGeometry(r,.155,10,20),black,.17*side,-1.34,0,leg);tyre.rotation.y=Math.PI/2;
        let axle=add(new THREE.CylinderGeometry(r*.66,r*.66,.26,16),steel,.2*side,-1.34,0,leg);axle.rotation.z=Math.PI/2;
      }
    }
    for(let s of [-1,1]){
      hull(s);wing(s);wing(s,true);powerplant(s);tail(s);gear(s*1.54,-.96,1.18,.42);
    }
    gear(0,-1.06,-6.34,.31);
    pod(0,1.91,8.84,.27,.4,1.36,red);
    strut(0,7.08,8.84,0,7.08,10,.076,red);
    const beacon=pod(0,7.17,9.15,.102,.136,.14,material(0xff361c,false),root);
    for(let z of [-4.21,2.34,4.21])strut(0,2.05,z,0,2.91,z+.26,.04,navy);
    strut(0,2.91,2.6,0,6.22,8.14,.013,0x323a3c);
    pod(0,2.29,-3.72,.238,.26,.44,white);
    pod(0,2.22,3.6,.218,.112,.23,material(0xffcf83,false));
    // Consolidate fixed geometry by finish. Animated surfaces keep their own local transforms.
    function weld(group){
      group.updateMatrixWorld(true);
      let batches=new Map(),objects=[];
      group.traverse(m=>{
        if(!m.isMesh)return;
        const id=m.material.uuid;
        if(!batches.has(id))batches.set(id,{material:m.material,position:[],normal:[],uv:[]});
        const batch=batches.get(id),geom=m.geometry,attr=geom.attributes;
        const nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld),p=vec();
        for(let j=0;j<(geom.index?.count||attr.position.count);j++){
          let i=geom.index?geom.index.getX(j):j;
          p.fromBufferAttribute(attr.position,i).applyMatrix4(m.matrixWorld);batch.position.push(p.x,p.y,p.z);
          p.fromBufferAttribute(attr.normal,i).applyMatrix3(nm).normalize();batch.normal.push(p.x,p.y,p.z);
          batch.uv.push(attr.uv?.getX(i)||0,attr.uv?.getY(i)||0);
        }
        objects.push(m);
      });
      for(const m of objects){m.removeFromParent();m.geometry.dispose()}
      for(const b of batches.values()){
        const geo=new THREE.BufferGeometry();
        for(let k of ['position','normal','uv'])geo.setAttribute(k,new THREE.Float32BufferAttribute(b[k],k==='uv'?2:3));
        group.add(new THREE.Mesh(geo,b.material));
      }
    }
    weld(fixed);
    function update(a,t,cockpit){
      root.visible=!cockpit;
      root.position.set(a.x,a.y,a.z);root.rotation.set(a.pitch,-a.hdg,-a.bank,'YXZ');
      for(let i=0;i<2;i++){
        const s=i*2-1;
        blades[i].rotation.z=a.prop*s;blades[i].visible=a.rpm<.03&&a.v<4;
        props[i].visible=!blades[i].visible;
        props[i].rotation.z=(a.prop*.085+t*1.25)*s;
        doors[i].rotation.z=s*clamp(a.release*3)*1.16;
        tips[i].scale.y=.14+.1*Math.pow(Math.max(0,Math.cos(t*5)),16);
      }
      beacon.material.color.set(Math.cos(t*6)>.7?0xffffdd:0xff2204);
      for(const f of flaps){
        f.hinge.rotation.x=f.type==='flap'?a.flaps*.47:f.type==='aileron'?-f.side*(a.right*.23+a.rollRate*.1):f.type==='elevator'?-a.elevator*.29:0;
      }
      for(const w of wheels){w.visible=a.gear>.01;w.rotation.x=(1-a.gear)*1.68;w.scale.y=.32+.68*a.gear}
    }
    return {root,update};
  }
  Object.assign(FW,{buildBomber});
})();
