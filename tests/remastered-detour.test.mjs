import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(x,name)=>{if(!x)throw Error(name)};
panel=null;peds=[];cars=[];props=[];const r=routes[0];let c,ob;
for(let i=10;i<r.len-30;i+=2){
 const a=getRoute(r,i),b=getRoute(r,i+7);
 c=Object.assign(carAt(a.x,a.z,a.a,true),{route:r,progress:i,patient:false,stall:0});ob=carAt(b.x,b.z,b.a);cars=[c,ob];
 if(!carHit(c.x,c.z,c.a,c)&&!carHit(ob.x,ob.z,ob.a,ob)&&canChangeLane(c,i,r.laneShift)&&!signalApproach(c)&&!signalApproach(ob)&&Math.abs(turn(c.a,getRoute(r,i+35).a))<.1)break
}

const start=c.progress;
const behind=lanePoint(r,c.progress-10,r.laneShift),fast=carAt(behind.x,behind.z,behind.a,true);
fast.s=13;cars.push(fast);check(!canChangeLane(c,start,r.laneShift),'rear gap');cars.pop();
let reverse=false,pass=false,left=0,right=0;const initial=c.a;
for(let i=0;i<360;i++){
 const x=c.x,z=c.z;
 update(1/30);
 check(!carHit(c.x,c.z,c.a,c),'collision');
 if(c.s>1&&c.laneOffset){
  const yaw=turn(initial,c.a);left=Math.min(left,yaw);right=Math.max(right,yaw);
  check(Math.abs(turn(c.a,Math.atan2(c.x-x,c.z-z)))<.06,'body tangent');
 }
 check(Math.hypot(c.x-x,c.z-z)<.31,'jump');
 reverse||=c.s<-.1;pass||=Math.abs(c.laneOffset)>3
}
check(left<-.4&&right>.4,"two turns");check(reverse&&pass&&c.progress-start>25&&!c.laneOffset,'pass and return');
driving=c;cameraMode=4;rearHeld=true;const back=computeView(player);
check(!inCockpit()&&(back.target[0]-back.eye[0])*Math.sin(c.a)+(back.target[2]-back.eye[2])*Math.cos(c.a)<0,'rear view');
clearKeys();check(inCockpit(),'view reset');
c.s=0;const p={...personAt(c,1,5,.3),a:0,walk:0};peds=[p];horn();check(p.listen&&hearHorn(p,.016),'horn response');
driving=null;aiming=true;walkYaw=0;aimPitch=0;
firePointer=3;fireDrag={x:22,y:15,walkYaw:0,pitch:0};
fireButton.onpointermove({pointerId:5,clientX:40,clientY:0,preventDefault:()=>{}});
check(!walkYaw,'unrelated finger');
fireButton.onpointermove({pointerId:3,clientX:40,clientY:0,preventDefault:()=>{}});
check(walkYaw<0&&aimPitch>0,'drag aim');
fireButton.onpointercancel({pointerId:3});
check(firePointer===null&&!fireDrag,'cancel');
return true
`;
test('Traffic passes a wreck safely, horn, rear camera and independent fire drag',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
