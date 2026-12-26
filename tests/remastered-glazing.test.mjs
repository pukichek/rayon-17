import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Game-state regression checks using the existing simulated browser. No GPU required.
const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const browser="const noop=()=>{}; \nlet raf,frames=0;\nconst ctx=new Proxy({}, {get(t,k){if(k==='measureText')return ()=>({width:30});if(k==='createImageData'||k==='getImageData')return ()=>({data:new Uint8ClampedArray(96*96*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});if(k==='canvas')return {width:700,height:400};return t[k]??noop},set(t,k,v){t[k]=v;return true}});\nconst gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getError')return ()=>0;if(k==='createBuffer'||k==='createShader'||k==='createProgram')return ()=>({});if(k==='getAttribLocation')return ()=>1;if(k==='getUniformLocation')return ()=>({});return t[k]??noop}});\nconst elements=new Map();\nfunction makeEl(sel=''){const e={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',width:720,height:560,clientWidth:720,clientHeight:560,hidden:false,addEventListener:noop,setAttribute:noop,removeAttribute:noop,querySelector:selector,querySelectorAll:()=>[],getContext:type=>type==='webgl'?gl:ctx,cloneNode:()=>makeEl(sel),replaceWith:noop,getBoundingClientRect:()=>({left:0,top:0,width:720,height:560})};return e}\nfunction selector(k){if(!elements.has(k))elements.set(k,makeEl(k));return elements.get(k)}\nconst document={getElementById:selector,createElement:makeEl,addEventListener:noop,hidden:false},window={addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},devicePixelRatio=1,requestAnimationFrame=fn=>{raf=fn},performance={now:()=>1},location={reload:noop};\n\nconst console={warn:noop,error:noop};\nclass URLSearchParams{constructor(q=''){this.entries=new Map(q.replace(/^\\?/,'').split('&').filter(Boolean).map(x=>x.split('=')))}get(k){return this.entries.get(k)??null}set(k,v){this.entries.set(k,v)}toString(){return [...this.entries].map(x=>x.join('=')).join('&')}}\nclass URL{constructor(href){let [base,query]=href.split('?');this.base=base;this.searchParams=new URLSearchParams(query)}get href(){return this.base+'?'+this.searchParams.toString()}}\n";
const scenario=`
const check=(v,name)=>{if(!v)throw Error(name)};
const c=driving;foundationHeight=0;const start=c.x;
function panes(out){
 const result=[];
 for(let i=0;i<out.length;i+=72)if(out[i+6]===18)result.push(i);
 return result
}
for(const model of Object.keys(models)){
 c.model=model;
 for(let j=0;j<12;j++){
  c.x=start+j*.12;c.a=j*.51;c.z+=.34;
  const out=[];emitShell(out,c,c.col,0,0);
  const faces=panes(out);
  check(faces.length===6,'intact glass');
  for(const [i,index] of faces.entries()){
   const x=out[index+7],y=out[index+8],z=out[index+9];
   const front=x*Math.sin(c.a)+z*Math.cos(c.a),side=x*Math.cos(c.a)-z*Math.sin(c.a);
   check(i<2?y>0&&(i?front>0:front<0):i<4?side<0:side>0,'outward pane '+i+' '+model)
  }
 }
 c.glass={front:true,rear:true};const out=[];emitShell(out,c,c.col,0,0);
 check(panes(out).length===4,'shattered glass');clearCabinDamage(c)
}
c.s=10;c.yawRate=.1;snapshotMotion();c.s=14;c.yawRate=.5;
blendMotion(c,.5,false);check(c.s===12&&Math.abs(c.yawRate-.3)<1e-6,'camera inputs');
blendMotion(c,1,true);check(c.s===14&&c.yawRate===.5,'restore simulation');
return true;
`;
test('Stable moving glass, cache invalidation and camera input interpolation',()=>{
 const anchor="bootStage('Создание мира');reset();";
 const game=source.replace(anchor,anchor+'window.results=(()=>{'+scenario+'})();return;');
 const run=new Function(browser+'\nwindow.createDistrict=()=>({city:noop,signs:noop,plant:noop});window.__r17Boot={stage:noop,fail:(stage,e)=>{throw e}};\n'+game+'\nreturn window.results');
 assert.equal(run(),true);
});
