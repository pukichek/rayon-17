import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
// Simulated startup only: this does not verify graphics on an actual GPU.
const source=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
const mock="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n";
const shim="const console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
for(const mode of ['webgl','compat','link-failure','draw-failure']){
 test('V14 startup: '+mode,()=>{
  let pre=mock.replace('location={reload:noop}',"location={href:'https://example.com/game?mode="+mode+"',search:'?mode="+mode+"',reload:noop,replace:(url)=>{switched=url}}");
  if(mode==='link-failure')pre=pre.replace("if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true","if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>false");
  if(mode==='draw-failure')pre=pre.replace("if(k==='getError')return ()=>0","if(k==='getError')return ()=>1282");
  const run=new Function(pre+'\n'+shim+'\nlet completed=0,errors=[],switched=null,renderMode="";window.__r17Boot={stage:noop,ready:(m,n)=>{renderMode=m;completed=n},fail:(stage,e)=>errors.push(stage+": "+e.message)};\n'+source+'\nif(raf){for(let i=0;i<5;i++){if(switched||errors.length)break;raf(i*50+16);frames++}}return {completed,frames,errors,switched,renderMode,clock:selector(".clock").textContent,mission:selector(".mission").hidden};');
  const result=run();assert.deepEqual(result.errors,[]);
  if(mode==='draw-failure'){assert.equal(result.completed,0);assert.match(result.switched,/mode=compat/);return}
  assert.equal(result.completed,5);
  assert.equal(result.renderMode,mode==='webgl'?'WebGL':'Совместимый 3D');
  assert.match(result.clock,/^\d{2}:\d{2}/);assert.equal(result.mission,true);
 });
}

test('Map opens, places a waypoint and clears it',()=>{
 const run=new Function(mock+'\n'+shim+'\n'+source+'\n'+`
 raf(16);const map=selector('.map');map.onclick({});raf(66);
 const open=!selector('.nav-tools').hidden;
 map.onclick({clientX:390,clientY:280});raf(116);
 const routed=!selector('.mission').hidden;
 map.onclick({});selector('.nav-clear').onclick();raf(166);
 return [open,routed,selector('.mission').hidden,selector('.nav-tools').hidden];`);
 assert.deepEqual(run(),[true,true,true,true]);
});

test('Shift pays three stops, holds at rest, and removes bonus on damage',()=>{
 const probe=source.replace("bootStage('Создание мира');reset();",`bootStage('Создание мира');reset();
 window.checkShift=function(){
  const initial=money;pickJob('shift');const stops=courier.stops;
  driving.s=4;Object.assign(player,stops[0]);completeJob(2);
  if(jobStage!==0)throw Error('moving handoff');
  driving.s=0;damage(driving,10);
  const bonus=courier.bonus;
  for(const stop of stops){Object.assign(player,stop);for(let n=0;n<13;n++)completeJob(.1)}
  return [money-initial,bonus,job,career.shift,new Set(stops).size]
 };`);
 const run=new Function(mock+'\n'+shim+'\n'+probe+'\nreturn window.checkShift()');
 assert.deepEqual(run(),[600,150,'free',1,3]);
});
