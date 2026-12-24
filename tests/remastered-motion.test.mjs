import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source=await readFile(new URL('../remastered/game.js',import.meta.url),'utf8');
const section=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j)};
const drive=section('function drivetrain(','function drivePlayer(');
const math=section('function tyreHeight(','function drawCar(');
const create=new Function('groundHeight',`
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
 const mixStep=(a,b,t,tau)=>a+(b-a)*(1-Math.exp(-t/tau));
 const roadKind=()=>'road';
 ${drive}
 ${math}
 return {vehicleMotion,chassis,tyreHeight,alignCar}
`);
const stats={acc:12,max:30,grip:.91,brakes:9.6,steerLock:.59,wheelbase:2.86,idleRPM:870,redline:6100};

test('Smooth launch, braking without damage and steering at rest',()=>{
 const {vehicleMotion}=create(()=>0);
 for(const wet of [0,1]){
  const speeds=[];
  for(const fps of [40,60,120]){
   const c={s:0,hp:100,fuel:100};
   const step=cmd=>vehicleMotion(c,stats,1/fps,cmd,wet,true,0);
   step({steer:1});assert.equal(c.yawRate,0);
   for(let i=0;i<fps*3;i++)step({go:true,steer:0});
   assert.ok(c.s>7);speeds.push(c.s);
   for(let i=0;i<fps;i++)step({back:true,steer:.25});
   assert.ok(c.s>=0&&c.s<speeds.at(-1));assert.equal(c.hp,100);
   assert.ok(c.visualPitch<0)
  }
  assert.ok(Math.max(...speeds)-Math.min(...speeds)<.15)
 }
});

test('Tyres stay on a compound slope while the body dives and rolls',()=>{
 const {chassis,tyreHeight,alignCar}=create((x,z)=>.12*x-.17*z);
 for(const a of [0,.5,1.9,3.8]){
  const c={x:0,z:0,a,visualPitch:-.035,visualRoll:.04};
  const pose=chassis(c,.9,1.4),out=[],ranges=[];
  for(const x of [-.9,.9])for(const z of [-1.4,1.4]){
   const start=out.length;
   out.push(x*Math.cos(a)+z*Math.sin(a),0,z*Math.cos(a)-x*Math.sin(a),1,1,1,0,0,1,0,0,0);
   ranges.push([start,out.length])
  }
  alignCar(out,0,c,pose,ranges);
  for(const [i] of ranges)assert.ok(Math.abs(out[i+1]-tyreHeight(out[i],out[i+2]))<1e-6)
 }
});
