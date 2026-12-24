import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
panel=null;
for(const model of Object.keys(models)){
 peds=[];driving=null;wanted=0;keys.go=false;
 const c=Object.assign(carAt(-48,-65,0),{hasDriver:true,model,cop:model==='police',ambulance:model==='ambulance'});
 if(c.ambulance)rescue={car:c,team:[],phase:'idle'};
 cars=[c];player.x=c.x+2;player.z=c.z;enter();
 if(c.control!=='boarding'||c.ignition)throw Error('early ignition '+model);
 for(let i=0;i<90;i++)update(1/30);
 keys.go=true;for(let i=0;i<60;i++)update(1/30);
 if(driving!==c||c.ai||c.hasDriver||c.control!=='player'||!c.ignition||c.s<1||c.z<-63||c.gear<1||rescue)throw Error('takeover '+model);
}
keys.go=false;wanted=0;nextUnit=0;
const driverCar=carAt(-113,-35,0,true);driverCar.model='sedan';
cars=[driving,driverCar];peds=[];
driverDamage(driverCar,100);
const patient={x:-119,z:-44,hp:100,v:1.55,walk:0,a:0,col:'#124566'};
peds.push(patient);wound(patient,91,player,3);callAid(patient);
if(calls.size!==2||patient.state!=='unconscious'||driverCar.occupant.state!=='dead')throw Error('triage');
const oldRandom=Math.random,phases=new Set();
try{
 Math.random=()=>0;
 for(let i=0;i<1700;i++){
  update(.05);
  if(!i&&rescue.job.p!==patient)throw Error('priority');
  if(rescue){
   phases.add(rescue.phase);
   if(!i||rescue.phase==='extract'||rescue.phase==='load'||rescue.phase==='cpr'){
    const out=[];drawRescue(out);ambulanceBody(out,rescue.car);for(const m of rescue.team)if(m.kneel)drawMedic(out,m);
   }
  }
  if(medicalLog.length===2&&rescue.phase==='idle')break
 }
}finally{Math.random=oldRandom}
for(const phase of ['exit','approach','extract','examine','cpr','lift','carry','load','board','return','idle'])if(!phases.has(phase))throw Error('phase '+phase+' '+[...phases]);
if(calls.size||patient.down||patient.hp<46||medicalLog[0]?.outcome!=='revived'||medicalLog[1]?.state!=='dead'||driverCar.hasDriver)throw Error('hospital');
wound(patient,100,player);updateRescue(.05);
const van=rescue.car;reserveCar(van);
if(rescue||!calls.has(patient)||van.siren||van.ai)throw Error('interruption');
return true;
`;
test('Service takeover, triage, resuscitation, extraction and transport',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
