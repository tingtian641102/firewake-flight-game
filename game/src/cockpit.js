function cockpit(g,w,h,a){
 g.save();g.lineJoin='round';
 function path(pts,c,width){
  g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.strokeStyle=c;g.lineWidth=width;g.stroke();
 }
 for(let s of [-1,1]){
  const pts=[[w/2+s*w*.46,h],[w/2+s*w*.38,h*.4],[w/2+s*w*.32,0]];
  path(pts,'#141f28',27);path(pts,'#43555e',15);path(pts,'#182d36',8)
 }
 const p=[[0,h*.86],[w*.25,h*.83],[w*.34,h*.75],[w*.66,h*.75],[w*.75,h*.83],[w,h*.86]];
 path(p,'#ff6122',19);path(p,'#32404a',12);
 g.lineTo(w,h);g.lineTo(0,h);g.fillStyle='#111e28';g.fill();
 for(let i=-1;i<=1;i++){
  g.save();g.translate(w/2+i*135,h-69);g.beginPath();g.arc(0,0,55,0,Math.PI*2);g.fillStyle='#081119';g.fill();g.strokeStyle='#586b71';g.lineWidth=4;g.stroke();
  g.save();g.clip();
  if(i===0){
   g.rotate(a.bank);g.translate(0,a.pitch*88);g.fillStyle='#3986ad';g.fillRect(-70,-90,140,90);
   g.fillStyle='#995a35';g.fillRect(-70,0,140,95);path([[-60,0],[60,0]],'white',2);
   for(let j=-3;j<=3;j++)if(j)path([[-12,j*12],[12,j*12]],'#fff',1);
  }else{
   for(let j=0;j<=30;j++){g.save();g.rotate((j-15)*.154);path([[0,-50],[0,j%5?-45:-39]],'#e7e9c2',2);g.restore()}
   g.rotate(-2.31+4.62*(i<0?a.v/115:a.y/550));path([[0,1],[0,-43]],'#ff5b28',3);
  }
  g.restore();
  if(!i)path([[-28,0],[-9,0],[0,6],[9,0],[28,0]],'#ffc558',3);
  else{g.fillStyle='#98ffdc';g.textAlign='center';g.font='16px Mono';g.fillText(Math.round(i<0?a.v*3.6:a.y),0,20)}
  g.restore()
 }
 g.restore()
}
