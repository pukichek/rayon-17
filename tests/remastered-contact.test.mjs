import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(x,name)=>{if(!x)throw Error(name)};
panel=null;cars=[];props=[];peds=[];driving=null;player.a=0;walkYaw=0;equipped=false;
const npc={x:player.x,z:player.z+1.05,walk:0,a:Math.PI,v:1.55,brave:true,active:false};
peds.push(npc);
const run=(n)=>{for(let i=0;i<n;i++)update(.02)};
fireWeapon();run(6);check(!npc.recoil,'early hit');
npc.z+=2;run(15);check(!npc.recoil&&!npc.balance,'miss');
npc.z=player.z+1; npc.x=player.x;player.comboUntil=0;
fireWeapon();run(19);check(npc.balance===1&&!npc.down,'jab');
updateContextHUD();aimButton.onpointerdown({pointerId:6,preventDefault:()=>{}});
run(34);check(player.guard&&playerHP===100,'guard');
aimButton.onpointerup({pointerId:6});check(!player.guard,'release guard');
npc.z=player.z+.91;npc.x=player.x;npc.balance=0;npc.fear=0;player.comboUntil=0;
for(let i=0;i<3;i++){fireWeapon();run(i===2?31:19)}
check(npc.down>0&&npc.rag,'chain');
peds=[];const crate={x:player.x,z:player.z+1.15,type:'crate',alive:true,r:.51};
props.push(crate);player.comboUntil=0;fireWeapon();run(19);
check(crate.alive&&crate.z>player.z+1.15,'shove');
fireWeapon();run(19);check(!crate.alive&&broken>0,'break');
const p={a:0,velX:0,velZ:5};inertia(p,Math.PI,4,1/60);
check(p.velZ>0&&p.velZ<5,'reverse inertia');
return true
`;
test('Contact timing, guard, combo, destructible objects and inertia',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
