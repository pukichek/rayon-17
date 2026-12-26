import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Twelve fitted outfits, service uniforms, skinned poses and local surface maps',async()=>{
 const source=await readFile(new URL('../remastered/renderer.js',import.meta.url),'utf8');
 const three=await readFile(new URL('../remastered/vendor/three.module.min.js',import.meta.url),'utf8');
 const T=await import('data:text/javascript;base64,'+Buffer.from(three).toString('base64'));
 const rig=source.slice(source.indexOf('const assetRoot'),source.indexOf('function mountSigns'));
 const check=new Function('T',rig+`
const actor=resident(weave(),true),cuts=new Set();
for(const hue of ['#496b92','#b94d32','#347266','#383947','#d88d29','#865168','#754936','#932e43','#30504c','#de7834','#557b9b','#e4dfd1']){
 for(const sit of [0,.5,1]){
  actor.pose({col:hue,walk:1.6},true,sit,.3,sit===1);
  actor.group.updateMatrixWorld(true);
  const g=actor.group.geometry;
  cuts.add(g.index);
  if(!g.index.array.every(i=>i<g.attributes.position.count)||!actor.group.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))throw Error('invalid rig')
 }
}
if(cuts.size!==12)throw Error('styles');
if(outfit({medic:true},'#fff','#eee',false)!==6||outfit({police:true},'#fff','#eee',false)!==7)throw Error('uniform');
const maps=districtMaps();
for(const key of ['asphalt','masonry','turf','plaster','roadWear']){
 const bytes=maps[key].image.data;
 if(bytes.length!==256*256*4||new Set(bytes).size<32)throw Error('material '+key)
}
return true
`);
 assert.equal(check(T),true);
});
