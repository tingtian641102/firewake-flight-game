// Run with Node.js. No build or installed packages required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({});
for(const part of ['core','terrain','dynamics','dispatch']){
  vm.runInContext(fs.readFileSync(__dirname+'/game/src/'+part+'.js','utf8'),context);
}
const FW=vm.runInContext('FW',context);
FW.buildTerrain();
const quiet=()=>({turn:0,pull:0,thrust:0,yaw:0,action:false});
function flyCourse(index){
  const r=new FW.Sortie(index),a=r.air;
  for(let i=0;i<26000&&r.status==='airborne';i++){
    const p=r.goal,c=quiet(),opt=FW.getAdvice(r,a,p);
    c.action=p.type==='scoop'||a.rolling;
    if(p.type==='gate'||p.type==='fire'){
      let wind=opt.wx*Math.cos(a.hdg)+opt.wz*Math.sin(a.hdg);
      const error=FW.wrap(Math.atan2(p.x-a.x,a.z-p.z)-a.hdg-Math.asin(FW.clamp(wind/a.v,-.7,.7)));
      if(Math.abs(error)>.23)c.turn=FW.clamp((error*2.25-a.rollRate*.36)/.94,-1,1);
      const altitude=p.y+(p.type==='fire'?100:0);
      if(Math.abs(a.y-altitude)>35)c.pull=FW.clamp((altitude-a.y)*.005,-.5,.67);
      c.thrust=Number(a.v<58)-Number(a.v>63);
      if(p.type==='fire'){
        const spot=FW.predictDrop(a);
        c.action=Math.hypot(spot.x-p.x,spot.z-p.z)<p.r*.57;
      }
    }
    r.step(c,1/120);
    assert.ok(Number.isFinite(a.x+a.y+a.z+a.v));
  }
  assert.equal(r.status,'complete',r.cause);
  assert.ok(r.fires.every(f=>f.out));
  if(r.scenario.race){
    assert.equal(r.gates,r.route.length);
    assert.equal(r.splits.length,r.gates);
    assert.ok(r.trace.length>300);
  }
  console.log(r.scenario.name[0],r.time.toFixed(2),r.stars);
}
for(const i of [4,5,6,0,1,2])flyCourse(i);
const test=new FW.Sortie(4);
for(let i=0;i<120;i++)test.step({...quiet(),action:true},1/120);
assert.ok(test.energy<60&&test.air.v>65);
test.air.x=4500;test.step(quiet(),1/120);
assert.equal(test.status,'failed');
test.retry();
assert.equal(test.status,'airborne');
assert.equal(test.energy,70);
assert.equal(test.retries,1);
assert.ok(test.time>=6);
