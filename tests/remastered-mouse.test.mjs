import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const c=driving;
leaveRubber(c,.07,true);c.z+=.6;elapsed+=.07;leaveRubber(c,.07,true);
check(skidMarks.length===2,'rear pair');
c.z+=.6;elapsed+=.07;leaveRubber(c,.07,true);
check(skidMarks[0].b===skidMarks[2].a,'connected');
leaveRubber(c,.07,false);c.z+=1;leaveRubber(c,.07,true);
check(skidMarks.length===4,'separate slides');
menuAction('graphics');check(panel==='graphics','menu');
let saved;localStorage.setItem=(k,v)=>{saved=JSON.parse(v)};
for(const k of qualityModes){
 menuAction('quality:'+k);check(qualityMode===k&&saved?.qualityMode===k,'save '+k);
 if(k!=='auto')check(graphics().mode===k,'apply '+k)
}
closePanel();driving=null;selectWeapon(1);
canvas.width=1600;canvas.height=900;
canvas.getBoundingClientRect=()=>({left:10,top:25,width:800,height:450});
lastView={eye:[player.x,2,player.z-3],target:[player.x,2,player.z+8],foot:true,aim:true};
followMouse({clientX:610,clientY:137.5});
let ray=sightLine(0),P=perspective(16/9);
check(Math.abs(ray.u/ray.v*P[0]+.5)<.00001&&Math.abs(ray.k/ray.v*P[5]-.5)<.00001,'cursor projection');
const n=ammo;
mouseShot({button:0,clientX:410,clientY:250,preventDefault:noop});
check(ammo===n-1&&firePointer==='mouse','mouse fire');
releaseMouse();check(firePointer===null,'release');
clearKeys();check(!cursorAim,'reset');
return true;
`;
test('Continuous tyre contact, quality persistence and projected mouse aim',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
