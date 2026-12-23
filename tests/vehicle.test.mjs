import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
// Extract the pure motion routines from the browser's single classic script.
const source=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
const start=source.indexOf('const mixStep');
const end=source.indexOf('function drivePlayer',start);
assert.ok(start>=0&&end>start);
const motion=new Function('const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));\n'+source.slice(start,end)+'\nreturn vehicleMotion;')();
const stats={acc:9,max:40,grip:1.04,brakes:9,wheelbase:2.86,steerLock:.57,idleRPM:850,redline:6500};
const fresh=()=>({s:0,hp:100,fuel:100,spin:0});
const step=(c,cmd={},wet=0,road=true)=>motion(c,stats,1/60,{go:false,back:false,hand:false,steer:0,...cmd},wet,road,0);
test('Steering does not turn a stationary car',()=>{const c=fresh();for(let i=0;i<120;i++)step(c,{steer:1});assert.equal(c.s,0);assert.equal(c.yawRate,0)});
test('Reverse input brakes before changing direction; driving preserves integrity',()=>{const c=fresh();for(let i=0;i<240;i++)step(c,{go:true,steer:.6});assert.ok(c.s>4);let zero=-1,reverse=-1;for(let i=0;i<600;i++){step(c,{back:true});if(c.s===0&&zero<0)zero=i;if(c.s<0){reverse=i;break}}assert.ok(zero>=0&&reverse-zero>=9);assert.equal(c.hp,100)});
test('Wet asphalt and dirt limit acceleration',()=>{const dry=fresh(),wet=fresh(),dirt=fresh();for(let i=0;i<300;i++){step(dry,{go:true});step(wet,{go:true},1);step(dirt,{go:true},0,false)}assert.ok(dry.s>wet.s&&wet.s>dirt.s)});
test('Lateral acceleration stays within grip budget',()=>{const c=fresh();c.s=26;for(let i=0;i<90;i++){const m=step(c,{go:true,steer:1});assert.ok(Math.abs(m.yaw)*Math.max(1,m.speed)<=m.lateralLimit+1e-8)}assert.ok(Object.values(c).every(v=>typeof v!=='number'||Number.isFinite(v)))});
test('Both pedals together brake to a halt',()=>{const c=fresh();c.s=14;for(let i=0;i<180;i++)step(c,{go:true,back:true});assert.equal(c.s,0)});

test('Grade changes braking distance',()=>{
 const stop=slope=>{const c=fresh();c.s=18;let travel=0;for(let i=0;i<300&&c.s>0;i++){motion(c,stats,1/60,{go:false,back:true,hand:false,steer:0},0,true,slope);travel+=c.s/60}return travel};
 assert.ok(stop(-.14)>stop(0)&&stop(0)>stop(.14));
});
test('Small steering inputs are progressive',()=>{
 const partial=fresh(),full=fresh();step(partial,{steer:.5});step(full,{steer:1});assert.ok(partial.steer>0&&partial.steer<full.steer*.5);
});

test('Speed limiter keeps forward travel at or below 50 km/h',()=>{
 const c=fresh();for(let i=0;i<900;i++)step(c,{go:true,limit:true});
 assert.ok(c.s*3.6<=50.01&&c.s*3.6>46);assert.equal(c.hp,100);
});
