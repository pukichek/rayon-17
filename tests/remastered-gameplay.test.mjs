import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const result=[];
const initial=money;
for(let lap=0;lap<2;lap++){
 pickJob('clean');
 for(const gate of lapGates){
  driving.x=player.x=gate.x;driving.z=player.z=gate.z;completeJob(.5);
  if(lap===1&&jobStage===3)damage(driving,5,'side')
 }
 if(job!=='free'||money!==initial+(lap?650:450))throw Error('lap payout');
}
reset();
const ai=cars.find(c=>c.ai&&c.route);
if(!ai)throw Error('no traffic');
const all=cars,oldPeds=peds;
const lane=carAt(ai.x+Math.sin(ai.a)*5.5,ai.z+Math.cos(ai.a)*5.5,ai.a);
cars=[ai,lane];peds=[];const limit=safeCruise(ai);
if(limit>.05)throw Error('driver ignored stopped car: '+limit);
cars=all;peds=oldPeds;
result.push('lap payouts','safe gap');
const c=driving,spot=exitSpot(c,1),o={...spot,a:0,exitAge:1,police:true,walk:0,shoot:3,hp:100,car:c};
wanted=1;
if(!beginArrest(c,o))throw Error('arrest');
for(let i=0;i<55&&arrestScene;i++)advanceArrest(.02);
if(arrestScene||driving||player.pose||arrestLock<2||Math.hypot(player.x-spot.x,player.z-spot.z)>.1)throw Error('extraction');
result.push('released on foot');
arrestLock=0; o.x=player.x+1; if(!beginArrest(c,o))throw Error('on foot');
joy.x=.5;advanceArrest(.02);if(arrestScene||arrestLock<=0)throw Error('joy');
result.push('joystick');
arrestLock=0;beginArrest(c,o);resistNow();if(arrestScene||arrestLock<=0)throw Error('button');result.push('escape tap');
arrestLock=0;beginArrest(c,o);for(let i=0;i<150&&arrestScene;i++)advanceArrest(.02);
if(arrestScene||wanted)throw Error('passive arrest');result.push('full arrest');
let worst=10,stretch=0;
for(const speed of [7,15,28,-7]){
 const car=carAt(-40,-73,0);cars=[car];car.s=speed;
 const p={x:-40,z:-73+Math.sign(speed)*2.65,a:.5,down:4.8};
 knockDown(p,car,Math.abs(speed));
 for(let n=0;n<150;n++){
  car.z+=speed*.022;stepRag(p,.022);
  for(const q of p.rag.points)worst=Math.min(worst,q.y-tyreHeight(q.x,q.z)-q.r);
  for(const [a,b,d,f] of p.rag.links)if(f===1)stretch=Math.max(stretch,Math.abs(d-Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)))
 }
 const dyn=[];drawPerson(dyn,p,false);if(!dyn.length||!dyn.every(Number.isFinite))throw Error('rag');
}
if(worst<-.001||stretch>.25)throw Error('ragdoll contact');
return [...result,worst,stretch]
`;
test('Remastered: clean lap, headway, custody controls and impact contacts',()=>{
 const anchor="bootStage('Создание мира');reset();";
 assert.ok(source.includes(anchor));
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 const result=run();
 assert.equal(result.length,8);
});
