import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const c=driving,seen=[];
engine.seat=(who,car,point,k)=>{seen.push({who,car,point,k});return true};
for(const model of Object.keys(models)){
 c.model=model;
 const buf=[];drawCar(buf,c);
 if(!buf.length||!buf.every(Number.isFinite)||buf.length%36)throw Error('invalid '+model);
 const panes=()=>buf.reduce((n,x,i)=>n+(i%12===6&&x===18?1:0),0);
 if(panes()<36)throw Error('missing glazing '+model);
 drawOccupants([],c,false);
 const last=seen.pop();
 if(last.who!==player||last.k!==1)throw Error('player seat');
 cameraMode=4;
 const {eye,target}=computeView(player);
 if(![...eye,...target].every(Number.isFinite)||Math.hypot(eye[0]-c.x,eye[2]-c.z)>1)throw Error('cockpit');
}
c.model='sedan';enter();
for(let i=0;i<60;i++)updateTransition(.02);
if(driving||transition)throw Error('exit');
drawOccupants([],c,false);if(seen.length)throw Error('empty car');
c.hasDriver=true;drawOccupants([],c,false);
const npc=seen.pop().who;
enter();
if(!transition?.evict||transition.evict.col!==npc.col||transition.evict.skin!==npc.skin)throw Error('appearance');
for(let i=0;i<120;i++){
 updateTransition(.02);
 if(transition){
  drawOccupants([],c,false);if(seen.length)throw Error('duplicate driver');
 }
}
if(!driving||transition||c.hasDriver)throw Error('takeover');
drawOccupants([],c,false);return seen.pop().who===player;
`;
test('Five vehicle bodies, cockpit, parked seat and driver change',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
