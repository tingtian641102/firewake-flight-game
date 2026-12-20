const keys=new Set();
let drag=null,stickX=0,stickY=0;
function input(){
 const k=(...names)=>+names.some(s=>keys.has(s));
 return {turn:stickX||k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),pull:(stickY||k('ArrowUp','KeyW')-k('ArrowDown','KeyS'))*(FW.cfg.invert?-1:1),thrust:k('KeyE','more')-k('KeyQ','less'),action:!!k('Space','action'),yaw:k('KeyX')-k('KeyZ')};
}
function resetKeys(){keys.clear();drag=null;stickX=stickY=0}
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('keydown',e=>{
 if(e.target.matches('input,select')&&e.code!=='Escape')return;
 if(e.code==='Enter'&&e.target.matches('button'))return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys.add(e.code);
 if(!e.repeat)shortcut(e.code);
});
addEventListener('pointerdown',e=>{
 const h=e.target.dataset.hold;
 if(h){keys.add(h);e.target.setPointerCapture(e.pointerId);return}
 if(mode==='fly'&&!e.target.closest('button'))drag=[e.clientX,e.clientY,e.pointerId];
});
addEventListener('pointermove',e=>{
 if(drag?.[2]!==e.pointerId)return;
 const r=Math.min(innerHeight*.14,95);
 stickX=FW.clamp((e.clientX-drag[0])/r,-1,1);stickY=FW.clamp((drag[1]-e.clientY)/r,-1,1);
 document.querySelector('.stick i').style.transform='translate('+stickX*80+'%,'+(-stickY*80)+'%)';
});
for(let evt of ['pointerup','pointercancel'])addEventListener(evt,e=>{
 keys.delete(e.target.dataset.hold);
 if(drag?.[2]===e.pointerId){drag=null;stickX=stickY=0;document.querySelector('.stick i').style.transform=''}
});
addEventListener('blur',()=>{resetKeys();if(mode==='fly')pauseGame()});
