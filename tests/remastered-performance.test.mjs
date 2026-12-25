import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
panel=null;
const oldNear=(x,z,c,r)=>{
 const dx=x-c.x,dz=z-c.z,cs=Math.cos(c.a),sn=Math.sin(c.a),e=carExt(c);
 return Math.hypot(Math.max(0,Math.abs(dx*cs-dz*sn)-e.w-.05),Math.max(0,Math.abs(dx*sn+dz*cs)-e.l-.05))<r
};
for(const c of cars)for(let i=0;i<80;i++){
 const x=c.x+(rnd()-.5)*18,z=c.z+(rnd()-.5)*18,r=.3+rnd()*3;
 if(nearCar(x,z,c,r)!==oldNear(x,z,c,r))throw Error('collision broad phase')
}
const oldRoute=(r,s)=>{
 s=(s%r.len+r.len)%r.len;
 for(let i=0;i<r.pts.length;i++){
  const p=r.pts[i],q=r.pts[(i+1)%r.pts.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
  if(s<=l)return {x:p[0]+(q[0]-p[0])*s/l,z:p[1]+(q[1]-p[1])*s/l,a:Math.atan2(q[0]-p[0],q[1]-p[1])};s-=l
 }
 return {x:r.pts[0][0],z:r.pts[0][1],a:0}
};
for(const c of cars)if(c.route)for(let i=0;i<80;i++){
 const s=(rnd()*4-2)*c.route.len,p=getRoute(c.route,s),q=oldRoute(c.route,s);
 if(Math.hypot(p.x-q.x,p.z-q.z)>1e-7||Math.abs(turn(p.a,q.a))>1e-7)throw Error('route cache')
}
const measurements={};
engine.draw=d=>measurements[qualityMode].triangles=d.length/36;
engine.begin=s=>{measurements[qualityMode].pixels=s.w*s.h;measurements[qualityMode].mode=s.qualityMode};
const carsBefore=cars.length,pedsBefore=peds.length;
for(const mode of ['eco','balanced','high']){
 qualityMode=mode;measurements[mode]={};render();
 if(measurements[mode].mode!==mode)throw Error('renderer mode')
}
if(measurements.eco.pixels>=measurements.high.pixels||measurements.eco.triangles>=measurements.high.triangles*.6||measurements.balanced.triangles>=measurements.high.triangles)throw Error('LOD budgets');
if(cars.length!==carsBefore||peds.length!==pedsBefore)throw Error('deleted world actors');
qualityMode='auto';autoTier=1;qualityScale=1;resetGraphics();
for(let i=0;i<100;i++)sampleGraphics(52,30);
if(autoTier!==0||qualityScale>=1)throw Error('slow device adaptation');
const low=frameSize(1600,900,3,qualityProfiles[0],1),high=frameSize(1600,900,3,qualityProfiles[2],1);
if(low[0]*low[1]>205000||high[0]*high[1]<low[0]*low[1]*3)throw Error('pixel limit');
return true;
`;
test('Quality presets, adaptive performance and collision and route equivalence',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop,begin:noop,draw:noop,seat:()=>false,vehicle:()=>false,walker:()=>false});window.__r17Boot={stage:noop,ready:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});

test('Low quality caps draws while the world keeps a 60 Hz simulation',()=>{
 const game=source
  .replace("bootStage('Создание мира');reset();","bootStage('Создание мира');reset();qualityMode='eco';window.steps=0;window.draws=0;")
  .replace('function update(dt){','function update(dt){window.steps++;return;')
  .replace('function render(){','function render(){window.draws++;return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,ready:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nfor(let i=0;i<121;i++)raf(1+i*1000/120);return {steps:window.steps,draws:window.draws}');
 const result=run();
 assert.ok(result.steps>=59&&result.steps<=62);
 assert.ok(result.draws>=29&&result.draws<=32);
});
