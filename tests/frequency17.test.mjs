import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// State-machine tests. No GPU or network needed.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const tests=[];
function check(v,label){if(!v)throw Error(label);tests.push(label)}
function start(){
 radioScreen('brief');radioAction('start');
 check(job==='air'&&!panel,'accept');
 player.x=driving.x=pickup.x;player.z=driving.z=pickup.z;driving.s=0;
 completeJob(.016);check(screenMode==='fork','pickup');
}
start();
const cash=money;
for(let id=0;id<2;id++){
 if(id===1)radioAction('again');
 radioAction('path'+id);check(wanted===channels[id].stars,'pursuit');
 const left=episode.left;openPanel('jobs');update(.02);check(episode.left===left,'pause');closePanel();
 for(let j=0;j<2;j++){episode.scan=6;completeJob(.02);jamScan();check(!episode.beam&&episode.jams===1-j,'jammer')}
 episode.scan=6;completeJob(.02);jamScan();check(!!episode.beam,'beam');
 if(window.renderNow)window.renderNow();
 episode.beam.age=1.5;
 if(id===1)episode.beam.x+=12;
 completeJob(.02);check(episode.loss===(id?0:5),'avoidance');
 for(const [x,z] of channels[id].points){
  check(isRoad(x,z)&&!blocked(x,z,1.4),'clear gate');
  const path=airGuide(player,{x,z});
  for(let i=1;i<path.length;i++){
   const [u,v]=path[i-1];
   for(let j=0;j<20;j++)if(blocked(u+(path[i][0]-u)*j/20,v+(path[i][1]-v)*j/20,1.15))throw Error('obstructed path')
  }
  driving.x=player.x=x;driving.z=player.z=z;driving.s=13;completeJob(.02)
 }
 check(!panel,'stop required');driving.s=0;completeJob(.02);check(screenMode==='dial','tuner');
 update(.02);check(episode.lock===0,'off frequency');
 const slider=broadcast.querySelector('input');slider.value=channels[id].freq;slider.oninput();
 for(let i=0;i<53;i++)update(.02);
 check(screenMode==='win'&&!episode&&!wanted&&report.id===id,'outcome');
 const total=cash+(id?1600:650);publishTape();check(money===total&&records[id]>0,'single payout')
}
radioAction('back');start();radioAction('path0');episode.left=.001;update(.02);
check(screenMode==='fail'&&!episode,'timeout');
radioAction('again');radioAction('path1');respawnPending=true;processRespawn();
check(screenMode==='fail'&&!episode,'clinic');
radioAction('back');check(!panel&&job==='free','free mode');
return tests
`;
test('Frequency 17: routes, searchlight, tuner, deadlines and one-time rewards',()=>{
 const anchor="bootStage('Создание мира');reset();";
 assert.ok(source.includes(anchor));
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 const result=run();
 assert.equal(result.length,41);
});
