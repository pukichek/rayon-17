import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(x,name)=>{if(!x)throw Error(name)};
panel=null;props=[];peds=[];cars=[];driving=null;equipped=false;updateContextHUD();
check(!fireButton.hidden&&fireButton.dataset.mode==='melee','always available when walking');
fireButton.onpointerdown({pointerId:3,preventDefault:()=>{}});check(player.fist,'tap');
fireButton.onpointercancel({pointerId:3});clearKeys();
const r=routes[0],p=getRoute(r,45);
const drive=Object.assign(carAt(p.x,p.z,p.a),{model:'sedan'});
driving=drive;updateContextHUD();check(fireButton.hidden,'hidden while driving');
function crash(speed){
 const q=getRoute(r,49.78);
 const ai=Object.assign(carAt(q.x,q.z,q.a,true),{route:r,progress:49.78,model:'sedan'});
 cars=[drive,ai];peds=[];Object.assign(drive,p,{s:speed,hp:100,cool:0,kx:0,kz:0,yaw:0});
 resolveImpact(drive,{type:'car',target:ai,x:ai.x,z:ai.z},drive.x+.09,drive.z);
 drive.s=drive.kx=drive.kz=0;return ai
}
let c=crash(4);check(c.crash?.mode==='protest'&&c.hazards>0,'light');
c=crash(9);check(c.crash?.mode==='inspect','medium');
for(let i=0;i<110;i++){update(.03)}
check(!c.hasDriver&&peds[0]?.inspect,'driver gets out');
c=crash(17);check(c.crash?.mode==='flee','strong');
for(let i=0;i<130;i++){update(.03)}
check(!c.hasDriver&&peds[0]?.fear>0,'driver flees');
c.a+=1.3;c.laneOffset=2.1;c.laneGoal=0;c.laneReturning=true;
for(const d of [0,.001,.02,.1]){
 const m=trafficStep(c,d,1/30);
 check(Math.hypot(m.x-c.x,m.z-c.z)<=d+1e-6&&Math.abs(turn(c.a,m.nextA))<=d*.4+1e-6,'no pivot')
}
return true
`;
test('Touch attack, impact reactions and steering after displacement',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
