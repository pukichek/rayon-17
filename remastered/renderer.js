import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';


const assetRoot='https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/';
const clamp=T.MathUtils.clamp;
const linear=Float32Array.from({length:256},(_,i)=>T.ColorManagement.toWorkingColorSpace(new T.Color(i/255,i/255,i/255),T.SRGBColorSpace).r);
const matIndex=m=>m===19?11:m===18?10:m===17?9:m===16?8:m===1?1:m===11?2:m===3?3:m===4?4:m===8?5:m===12?6:m===9?7:0;

// Convert the original world triangles to one reusable interleaved buffer per batch.
function batch(scene,materials,dynamic=false){
 let mesh,buffer,capacity=0;
 const counts=new Uint32Array(12),next=new Uint32Array(12);
 return function upload(src){
  if(src.length%36)throw Error('Incomplete triangle');
  counts.fill(0);
  for(let i=0;i<src.length;i+=36)if(src[i+6]!==7)counts[matIndex(src[i+6])]+=3;
  let total=0;for(let i=0;i<12;i++){next[i]=total;total+=counts[i]}
  if(!total){if(mesh)mesh.visible=false;return}
  if(capacity<total){
   if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
   capacity=dynamic?Math.ceil(total*1.25):total;
   buffer=new T.InterleavedBuffer(new Float32Array(capacity*11),11);
   if(dynamic)buffer.setUsage(T.DynamicDrawUsage);
   const g=new T.BufferGeometry();
   for(const [name,n,offset] of [['position',3,0],['normal',3,3],['color',3,6],['uv',2,9]])g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,offset));
   mesh=new T.Mesh(g,materials);mesh.receiveShadow=mesh.castShadow=true;mesh.frustumCulled=!dynamic;scene.add(mesh);
  }
  mesh.visible=true;const g=mesh.geometry,dst=buffer.array;g.clearGroups();g.setDrawRange(0,total);
  for(let i=0;i<12;i++)if(counts[i])g.addGroup(next[i],counts[i],i);
  for(let i=0;i<src.length;i+=36){
   const code=src[i+6];if(code===7)continue;
   const slot=matIndex(code),base=next[slot];next[slot]+=3;
   const ax=src[i+12]-src[i],ay=src[i+13]-src[i+1],az=src[i+14]-src[i+2];
   const bx=src[i+24]-src[i],by=src[i+25]-src[i+1],bz=src[i+26]-src[i+2];
   const flip=(ay*bz-az*by)*src[i+7]+(az*bx-ax*bz)*src[i+8]+(ax*by-ay*bx)*src[i+9]<0;
   for(let j=0;j<3;j++){
    const a=i+12*(flip&&j?3-j:j),b=(base+j)*11;
    const x=src[a],y=src[a+1],z=src[a+2];
    for(let k=0;k<3;k++){
     dst[b+k]=src[a+k];dst[b+3+k]=src[a+7+k];
     const tone=linear[clamp(Math.round(src[a+3+k]*255),0,255)];
     dst[b+6+k]=slot===1?.64:slot===2?.42+tone*.68:slot===3?.44+tone*.55:tone;
    }
    if(slot===6||slot===8){dst[b+9]=src[a+10];dst[b+10]=src[a+11];continue}
    const wall=slot===2||slot===11;
    dst[b+9]=wall?(Math.abs(src[a+7])>.5?z:x)/3:x/(slot===3?4:3.2);
    dst[b+10]=wall?y/3:z/(slot===3?4:3.2);
   }
  }
  buffer.clearUpdateRanges();buffer.addUpdateRange(0,total*11);buffer.needsUpdate=true;
  if(!dynamic)g.computeBoundingSphere();
  return mesh;
 }
}

// Group static triangles geographically so the camera and shadow camera can
// discard distant districts. Preserve every triangle, UV and material.
function cityBatches(scene,materials,source){
 const tiles=new Map(),size=96;
 for(let i=0;i<source.length;i+=36){
  const x=(source[i]+source[i+12]+source[i+24])/3,z=(source[i+2]+source[i+14]+source[i+26])/3;
  const key=Math.floor(x/size)+','+Math.floor(z/size);
  let tile=tiles.get(key);if(!tile)tiles.set(key,tile=[]);
  for(let j=0;j<36;j++)tile.push(source[i+j]);
 }
 const meshes=[];for(const tile of tiles.values()){const mesh=batch(scene,materials)(tile);if(mesh)meshes.push(mesh)}return meshes
}
function fit(obj,axis,size){
 const box=new T.Box3().setFromObject(obj),dim=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const group=new T.Group();group.add(obj);obj.position.x-=center.x;obj.position.y-=box.min.y;obj.position.z-=center.z;
 group.scale.setScalar(size/dim[axis]);return group
}

// Local human rig in metres. All parts share a single skinned draw call.
// The upper half of the texture is fabric, the lower half is reserved for skin and trim.
function weave(){
 const data=new Uint8Array(128*128*4);
 let seed=73;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  seed=seed*16807%2147483647;
  const grain=seed/2147483647;
  const seam=x%64<2||y===67||y===119;
  const value=y<64?252+grain*3:seam?154+grain*38:201+grain*36+12*Math.sin((x+y)*1.57)+6*Math.cos(y*.63);
  data.set([value,value,value,255],4*(128*y+x));
 }
 const map=new T.DataTexture(data,128,128);
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
 return map
}
// Presets use the same joints for walking, driving and hand-to-hand combat.
// Layer masks change only when the actor assigned to this rig changes.
const wardrobe=[
 ['#283746','#30231d','#b2a288',1.01,'cap'],
 ['#332d2b','#271c17','#d8be88',1.08,'vest'],
 ['#23312e','#584437','#889e79',.95,'hood'],
 ['#20232b','#191918','#969eae',1.04,'knit'],
 ['#354053','#443122','#e3daca',.97,'stripe'],
 ['#403b38','#6b4c36','#bc8951',.94,'long'],
 ['#273e47','#312a26','#d6e8d9',1,'medic'],
 ['#242c37','#372b20','#97a7b3',1.06,'uniform'],
 ['#252c36','#30241f','#e4cba3',1.05,'pilot'],
 ['#23344e','#211d1e','#fff0d4',1.02,'varsity'],
 ['#242c30','#352a23','#a5d1bb',.99,'trail'],
 ['#273444','#29201b','#e6efbd',1.06,'work'],
 ['#342d30','#583c26','#dcd1b9',1.02,'denim'],
 ['#24282c','#241b1b','#ff4936',.98,'race']
];
function outfit(o,hue,tone,hero){
 if(o.medic||hue==='#168787'||hue==='#137a7c')return 6;
 if(o.police||hue==='#344b69')return 7;
 const chosen=['#496b92','#b94d32','#347266','#383947','#d88d29','#865168','#168787','#344b69','#754936','#932e43','#30504c','#de7834','#557b9b','#e4dfd1'].indexOf(hue);
 if(hero&&chosen>=0)return chosen;
 return o.look??((parseInt(hue.slice(1),16)+parseInt(tone.slice(1),16)*7)%6)
}
function resident(map,protagonist=false){
 const bones=[],pos=[],uv=[],normals=[],indices=[],weights=[],tris=[],tints=[],colors=[];
 function bone(parent,x,y,z){
  const b=new T.Bone();b.position.set(x,y,z);if(parent)parent.add(b);bones.push(b);return bones.length-1
 }
 const root=bone(null,0,0,0),spine=bone(bones[root],0,.88,0),head=bone(bones[spine],0,.60,0);
 const parts=[];
 function add(g,joint,color,cloth=false){
  const a=g.attributes,offset=pos.length/3,base=new T.Color(color);
  for(let i=0;i<a.position.count;i++){
   pos.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
   normals.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
   uv.push(a.uv.getX(i),cloth?.51+.46*a.uv.getY(i):.1);
   indices.push(joint,0,0,0);weights.push(1,0,0,0);
   colors.push(base.r,base.g,base.b);
   if(['#496b92','#c7ab90','#332921','#35414b','#dbc793'].includes(color))tints.push([offset+i,color]);
  }
  for(const k of g.index.array)tris.push(offset+k);
  g.dispose()
 }
 function oval(j,c,x,y,z,w,h,d,cloth=false){
  add(new T.SphereGeometry(1,12,9).scale(w,h,d).translate(x,y,z),j,c,cloth)
 }
 function tube(j,c,x,z,depth,profile){
  add(new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),16).scale(1,1,depth).translate(x,0,z),j,c,true)
 }
 const coat='#496b92',skin='#c7ab90',hair='#332921',pants='#35414b',trim='#24282e';
 oval(root,pants,0,.865,0,.182,.145,.131,true);
 tube(spine,coat,0,0,.68,[[.821,0],[.825,.184],[.86,.19],[.94,.184],[1.06,.165],[1.25,.211],[1.345,.225],[1.39,.175],[1.415,.094],[1.42,0]]);
 tube(spine,trim,0,0,.85,[[1.36,.109],[1.434,.111],[1.435,.076]]);
 oval(spine,trim,0,1.119,.129,.009,.265,.017);
 // Ribbing, pockets, shoulder trim and a compact sling bag.
 tube(spine,trim,0,0,.69,[[.824,.189],[.858,.195]]);
 oval(spine,coat,0,1.318,-.117,.181,.113,.09,true);
 for(const side of [-1,1]){
  oval(spine,trim,side*.091,1.003,.104,.057,.011,.014);
  oval(spine,'#c7c0a3',side*.108,1.262,.126,.068,.011,.012)
 }






 oval(spine,skin,0,1.446,0,.071,.105,.069);
 oval(head,skin,0,1.603,.018,.118,.155,.122);
 oval(head,hair,0,1.68,-.009,.127,.1,.132);
 oval(head,hair,0,1.606,-.063,.118,.12,.07);
 oval(head,skin,0,1.579,.139,.021,.033,.019);
 oval(head,'#884e43',0,1.532,.129,.036,.006,.007);
 for(const side of [-1,1]){
  const x=.101*side,arm=.237*side;
  oval(head,skin,.117*side,1.59,0,.018,.033,.023);
  oval(head,trim,.046*side,1.607,.13,.017,.008,.006);
  oval(head,hair,.046*side,1.632,.129,.031,.006,.006);
  const hip=bone(bones[root],x,.87,0),knee=bone(bones[hip],0,-.394,.01);
  const foot=bone(bones[knee],0,-.392,-.01);
  const shoulder=bone(bones[spine],arm,.438,0),elbow=bone(bones[shoulder],.035*side,-.281,0);
  parts.push({side,foot:bones[foot],hip:bones[hip],knee:bones[knee],shoulder:bones[shoulder],elbow:bones[elbow]});
  tube(hip,pants,x,0,1.14,[[.425,0],[.45,.071],[.506,.081],[.757,.094],[.879,.091],[.921,0]]);
  tube(knee,pants,x,0,1.1,[[.09,0],[.106,.066],[.22,.058],[.38,.074],[.48,.073],[.51,0]]);
  oval(foot,trim,x,.084,.055,.079,.077,.148);
  oval(foot,'#8e8879',x,.031,.061,.079,.024,.149);
  oval(shoulder,coat,arm,1.30,0,.085,.097,.097,true);
  tube(shoulder,coat,arm+.016*side,0,1.06,[[1.002,0],[1.018,.064],[1.21,.075],[1.316,.082],[1.37,0]]);
  tube(elbow,coat,arm+.035*side,0,1.07,[[.77,0],[.783,.052],[.925,.063],[1.042,.065],[1.067,0]]);
  tube(elbow,trim,arm+.035*side,0,1.06,[[.774,.053],[.816,.058]]);
  oval(elbow,skin,arm+.035*side,.739,.012,.044,.086,.055)
 }
 const accent='#dbc793',layers=[];
 function detail(kind,build){
  const first=tris.length;build();layers.push({kind,first,end:tris.length})
 }
 function patch(j,c,x,y,z,w,h,d){
  add(new T.BoxGeometry(w,h,d).translate(x,y,z),j,c,true)
 }
 detail(['cap','uniform','varsity'],()=>{
  oval(head,trim,0,1.707,-.002,.137,.094,.146,true);
  oval(head,trim,0,1.697,.143,.124,.013,.087);
  patch(head,accent,0,1.735,.137,.052,.025,.009)
 });
 detail(['knit','work'],()=>{
  oval(head,coat,0,1.727,-.008,.139,.118,.15,true);
  tube(head,trim,0,-.006,1.09,[[1.653,.136],[1.702,.138],[1.713,.128]])
 });
 detail(['long'],()=>{
  oval(head,hair,0,1.577,-.103,.14,.208,.088);
  for(const s of [-1,1])oval(head,hair,s*.113,1.545,-.015,.035,.16,.069)
 });
 detail(['hood','trail'],()=>{
  oval(spine,coat,0,1.311,-.132,.212,.165,.118,true);
  for(const s of [-1,1])patch(spine,accent,s*.052,1.295,.142,.009,.155,.01);
  oval(spine,coat,0,1.003,.104,.147,.079,.031,true)
 });
 detail(['vest'],()=>{
  tube(spine,trim,0,0,.72,[[.85,.196],[.88,.206],[1.05,.195],[1.27,.232],[1.34,.234],[1.39,.14]]);
  for(const s of [-1,1]){
   patch(spine,coat,s*.093,1.162,.138,.119,.146,.039);
   patch(spine,accent,s*.093,1.209,.162,.117,.023,.009)
  }
 });
 detail(['stripe','medic','uniform','work'],()=>{
  tube(spine,accent,0,0,.705,[[1.2,.21],[1.248,.218]]);
  for(const limb of parts){
   const x=limb.side*.255;
   tube(bones.indexOf(limb.shoulder),accent,x,0,1.08,[[1.193,.078],[1.24,.081]])
  }
 });
 detail(['medic'],()=>{
  patch(spine,'#eaf6ea',0,1.31,-.207,.13,.04,.011);
  patch(spine,'#eaf6ea',0,1.31,-.207,.04,.13,.012)
 });
 if(protagonist){
  // Separate index ranges keep the unused outfits out of the active draw.
  detail(['cap','knit','hood','stripe','vest','long'],()=>{
  oval(spine,'#272e33',-.038,1.117,-.14,.161,.163,.077,true);
  oval(spine,'#484c45',-.038,1.098,-.193,.134,.09,.037,true);
  oval(spine,'#c4a46b',-.038,1.135,-.231,.043,.012,.008);
  for(const z of [-.163,.135])add(new T.BoxGeometry(.046,.602,.025).rotateZ(-.51).translate(.005,1.17,z),spine,'#2b2c2d')
  });
  const band=(y,r,h,color)=>tube(spine,color,0,0,.74,[[y,r],[y+h,r]]);
  detail(['pilot','denim'],()=>{
   tube(spine,accent,0,0,.83,[[1.355,.159],[1.405,.15],[1.436,.1]]);
   band(.84,.192,.037,accent);
   for(const s of [-1,1]){
    patch(spine,trim,s*.091,1.22,.138,.13,.106,.019);
    patch(spine,accent,s*.091,1.261,.153,.134,.021,.013)
   }
  });
  detail(['pilot'],()=>{
   for(const s of [-1,1])patch(head,trim,s*.054,1.608,.132,.093,.05,.024);
   patch(head,trim,0,1.613,.14,.05,.01,.01);
   patch(spine,trim,0,1.237,-.151,.25,.082,.021);
   patch(spine,accent,0,1.237,-.166,.2,.022,.009)
  });
  detail(['denim'],()=>{
   for(const s of [-1,1]){
    patch(spine,accent,s*.112,1.165,-.128,.008,.313,.018);
    const leg=bones.indexOf(parts.find(l=>l.side===s).hip);
    patch(leg,pants,s*.183,.65,0,.054,.143,.136);
    patch(leg,trim,s*.21,.695,0,.012,.02,.14)
   }
  });
  detail(['varsity'],()=>{
   for(const limb of parts){
    const s=limb.side;
    tube(bones.indexOf(limb.shoulder),accent,s*.251,0,1.12,[[1.02,.067],[1.31,.089],[1.38,.05]]);
    tube(bones.indexOf(limb.elbow),accent,s*.272,0,1.1,[[.805,.06],[1.04,.07]])
   }
   band(.85,.193,.018,accent);band(.89,.19,.012,accent);
   // Stitched district number on the back.
   patch(spine,accent,.063,1.145,-.143,.031,.18,.017);
   patch(spine,accent,-.042,1.22,-.156,.098,.03,.016);
   add(new T.BoxGeometry(.03,.17,.018).rotateZ(-.32).translate(-.058,1.139,-.147),spine,accent,true)
  });
  detail(['trail'],()=>{
   patch(spine,trim,0,1.117,-.183,.294,.355,.159);
   patch(spine,'#465f55',0,1.057,-.267,.252,.148,.055);
   patch(spine,accent,0,1.108,-.299,.204,.014,.009);
   for(const s of [-1,1])patch(spine,trim,s*.126,1.21,.12,.038,.284,.037)
  });
  detail(['work'],()=>{
   band(.975,.19,.045,accent);
   for(const s of [-1,1])patch(spine,accent,s*.107,1.252,-.149,.035,.23,.02)
  });
  detail(['race'],()=>{
   for(const s of [-1,1]){
    patch(spine,trim,s*.133,1.15,-.127,.055,.34,.026);
    patch(spine,accent,s*.097,1.15,-.146,.017,.34,.019)
   }
   band(1.235,.218,.048,accent);band(.877,.193,.07,trim);
   for(const l of parts)tube(bones.indexOf(l.shoulder),trim,l.side*.252,0,1.11,[[1.12,.08],[1.243,.083]])
  })
 }
 // Defined eyelids, ears, jaw and sneaker details share the same skinned draw.
 oval(head,skin,0,1.537,.036,.092,.084,.093);
 for(const side of [-1,1]){
  oval(head,'#e2c6af',side*.046,1.606,.131,.016,.006,.005);
  oval(head,'#261e19',side*.046,1.606,.136,.006,.006,.003);
  const j=bones.indexOf(parts.find(l=>l.side===side).foot);
  for(let i=0;i<3;i++)patch(j,accent,side*.101,.154-i*.007,.078+i*.024,.087,.007,.012)
 }
 const geometry=new T.BufferGeometry();
 for(const [name,array,size] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',uv,2],['skinWeight',weights,4]])geometry.setAttribute(name,new T.Float32BufferAttribute(array,size));
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geometry.setIndex(tris);
 const group=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.91,side:T.DoubleSide}));
 group.add(bones[root]);group.bind(new T.Skeleton(bones));group.castShadow=group.receiveShadow=true;group.frustumCulled=false;
 const indexByCut=new Map();
 function fitLayers(cut){
  if(!indexByCut.has(cut)){
   const active=tris.slice(0,layers[0].first);
   for(const layer of layers)if(layer.kind.includes(cut)){
    for(let i=layer.first;i<layer.end;i++)active.push(tris[i])
   }
   for(let i=layers[layers.length-1].end;i<tris.length;i++)active.push(tris[i]);
   indexByCut.set(cut,new T.Uint16BufferAttribute(active,1))
  }
  geometry.setIndex(indexByCut.get(cut))
 }
 let last='';
 function pose(o,walking,sit=0,turn=0,cockpit=false){
  const hue=o.col||coat,tone=o.skin||skin,style=outfit(o,hue,tone,protagonist),key=hue+tone+cockpit+style;
  if(last!==key){
   const [denim,hairColor,edge,width,cut]=wardrobe[style],variant=style%4;
   const palette={[coat]:new T.Color(hue),[skin]:new T.Color(tone),[hair]:new T.Color(hairColor),[pants]:new T.Color(denim),[accent]:new T.Color(edge)};
   fitLayers(cut);
   bones[spine].scale.set(width,1,width);
   const attr=geometry.attributes.color;
   for(const [i,id] of tints){const c=palette[id];attr.setXYZ(i,c.r,c.g,c.b)}
   attr.needsUpdate=true;last=key;
   bones[head].scale.set(.96+.035*variant,1,.98+.018*variant);
  }
  if(cockpit)bones[head].scale.setScalar(.001);
  const phase=o.walk||0,swing=walking?Math.sin(phase):0;
  const idle=walking||sit||o.armed||o.fist||o.pose?0:1,t=(o.idleTime||0)+style*1.74;
  bones[spine].rotation.y=swing*.095+idle*.025*Math.sin(t*1.47);
  bones[head].rotation.y=-swing*.07+idle*.18*Math.sin(t*.86);
  bones[spine].position.y=.88+idle*.005*Math.sin(t*2.7);
  const n=o.nerves,slump=o.fallen?1:(o.slump||0);
  const passage=Math.sin(Math.PI*sit),reach=o.pose==='pull'?(o.pull||0):0;
  const duck=n?.duck||0,shock=Math.min(1,(o.flinch||0)*4),hands=n?.started&&n.mode==='yield';
  const shield=o.pose==='cower',rush=(o.fear>0||o.evicted)&&walking;
  const strike=o.fist,phaseHit=strike?clamp(strike.time/strike.duration,0,1):0;
  const punch=strike?Math.sin(phaseHit*Math.PI)**3:0;
  const wind=strike?Math.sin(phaseHit*2*Math.PI):0;
  const hinge=o.entrySide||o.car?.doorSide||0,twist=hinge*passage;
  bones[spine].rotation.y+=twist*.42+(strike?strike.side*(.21*wind-.48*punch):0);
  bones[spine].rotation.z=-.16*twist-.13*slump-(o.lean||0)*(walking?1:0);
  bones[head].rotation.x=.32*duck+.48*slump+.18*passage+(shield?.46:0);
  for(const {side,hip,knee,foot,shoulder,elbow} of parts){
   hip.rotation.z=side*passage*.17;hip.rotation.y=twist*.32;
   shoulder.rotation.z=0;shoulder.rotation.y=0;
   hip.rotation.x=-side*swing*.405-1.54*sit;
   knee.rotation.x=1.19*sit+(walking?.045+.44*Math.max(0,side*Math.cos(phase)):0);
   foot.rotation.x=-hip.rotation.x-knee.rotation.x;
   shoulder.rotation.x=side*swing*.36-sit*(.84+side*turn*.23);
   elbow.rotation.x=-.14-Math.max(0,-side*swing)*.24-.95*sit;
   elbow.rotation.z=-side*.36*sit;
   if(passage>.001){
    hip.rotation.x-=passage*(side===hinge?.35:.65);
    knee.rotation.x+=.39*passage;
    shoulder.rotation.x-=passage*(side===hinge?1.09:.35);
    shoulder.rotation.z=side*passage*.42
   }
   if(o.pose==='approach'&&side===o.entrySide){
    shoulder.rotation.x-=1.29*o.reach;elbow.rotation.x-=.4*o.reach
   }
   if(reach){
    shoulder.rotation.x=-.46-reach*1.12;elbow.rotation.x=-1+reach*.86;elbow.rotation.z=-side*.32
   }
   if(rush){hip.rotation.x*=1.35;knee.rotation.x*=1.19;shoulder.rotation.x*=1.7;elbow.rotation.x-=.81}
   if(shield||hands||duck>.35){
    shoulder.rotation.x=shield?-1.27:-1.45;shoulder.rotation.z=side*(hands?.64:.23);
    elbow.rotation.x=shield?-2.34:-1.73;elbow.rotation.z=-side*(hands?.09:.52)
   }
   if(slump){shoulder.rotation.x+=slump*.62;elbow.rotation.x+=slump*.68}
   if(o.gesture){
    shoulder.rotation.x=-o.gesture*(1.1+.2*Math.sin(phase));
    shoulder.rotation.z=side*.82*o.gesture;elbow.rotation.x=-.25-1.08*o.gesture
   }
   if(o.guard||strike){
    const extension=strike?.side===side?punch:0;
    shoulder.rotation.x=-1.05-extension*.52;
    shoulder.rotation.z=side*(.21-extension*.12);
    elbow.rotation.x=-2.32+extension*2.15;
    elbow.rotation.z=-side*.34;
    if(strike?.chain===3)shoulder.rotation.y=side*.51*punch
   }
   if(o.armed){
    const kick=o.kick||0,load=o.load||0;
    shoulder.rotation.x=-1.18-.17*kick+.64*load;
    shoulder.rotation.z=-side*.22;elbow.rotation.z=-side*.25;
    elbow.rotation.x=-.47-.27*kick-load*(side>0?.67:1.75)
   }
  }
  // Ground the lower shoe even during the single-support phase.
  const drop=Math.max(...parts.map(p=>.394*Math.cos(p.hip.rotation.x)+.392*Math.cos(p.hip.rotation.x+p.knee.rotation.x)+.01*(Math.sin(p.hip.rotation.x)-Math.sin(p.hip.rotation.x+p.knee.rotation.x))));
  bones[root].position.y=(drop-.793)*(1-sit);
  bones[head].rotation.y+=turn*.37*sit+(n?.look||0)+twist*.43;
  if(rush)bones[head].rotation.y+=Math.sin(phase*.24)*.39;
  bones[spine].rotation.x=.045*sit+.48*passage+.53*duck+.77*slump-.18*shock+.4*reach+(shield?.65:rush?.21:0)+(o.armed?.09:0)+punch*.22-(o.recoil||0)*1.15;
 }
 return {group,pose}
}

// Ground-following light pools, contact shadows and lamp halos in three draws.
function streetLighting(scene,camera){
 const pixels=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const r=Math.hypot((i%64-31.5)/32,((i>>6)-31.5)/32);
  pixels.set([255,255,255,Math.round(255*Math.max(0,1-r*r)**3)],i*4);
 }
 const map=new T.DataTexture(pixels,64,64);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 let terrain;
 function layer(max,n,order){
  const geom=new T.BufferGeometry(),size=max*(n+1)**2,tri=[];
  const attr=(name,k)=>{
   const a=new T.BufferAttribute(new Float32Array(size*k),k);
   geom.setAttribute(name,a);return a
  };
  const pos=attr('position',3),col=attr('color',4),uv=attr('uv',2);
  pos.setUsage(T.DynamicDrawUsage);col.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<size;i++){
   const x=i%(n+1),y=Math.floor(i/(n+1))%(n+1);uv.setXY(i,x/n,y/n);
   if(x<n&&y<n)tri.push(i,i+n+1,i+1,i+1,i+n+1,i+n+2)
  }
  geom.setIndex(tri);
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
   blending:order===2?T.NormalBlending:T.AdditiveBlending,toneMapped:false,fog:false});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geom,mat);mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh);
  let count=0;
  function stamp(x,z,a,w,l,r,g,b,alpha,y=null){
   if(count>=max||alpha<.004)return;
   const cs=Math.cos(a),sn=Math.sin(a),M=camera.matrixWorld.elements;
   let k=count++*(n+1)**2;
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++,k++){
    const u=(i/n-.5)*w,v=(j/n-.5)*l;
    if(y===null){
     const X=x+cs*u+sn*v,Z=z-sn*u+cs*v;
     pos.setXYZ(k,X,terrain(X,Z)+.139,Z)
    }else pos.setXYZ(k,x+u*M[0]+v*M[4],y+u*M[1]+v*M[5],z+u*M[2]+v*M[6]);
    col.setXYZW(k,r,g,b,alpha)
   }
  }
  function finish(){
   mesh.visible=count>0;geom.setDrawRange(0,count*n*n*6);
   if(count)for(const a of [pos,col]){
    a.clearUpdateRanges();a.addUpdateRange(0,count*(n+1)**2*a.itemSize);a.needsUpdate=true
   }
   count=0
  }
  return {stamp,finish}
 }
 const light=layer(144,5,1),shade=layer(192,3,2),halo=layer(224,1,3);
 const history=new WeakMap();
 return function streets({episode,groundHeight,p,cars,peds,props,profile,daylight,wetness,driving,elapsed,qualityMode}){
  terrain=groundHeight;camera.updateMatrixWorld();
  const night=clamp((.81-daylight)*1.9,0,1),range=qualityMode==='eco'?27:qualityMode==='balanced'?43:58;
  const dist=o=>Math.hypot(o.x-p.x,o.z-p.z);
  function feet(o){
   if(dist(o)>26)return;
   shade.stamp(o.x,o.z,o.a,o.down?1.7:1.55,o.down?3.1:1.18,0,0,0,.54);
   if(qualityMode!=='eco'&&!o.down&&dist(o)<12)for(const s of [-1,1]){
    const x=s*.112,z=.06+(o.active||o.walkSpeedActual>.14?s*Math.sin(o.walk||0)*.32:0);
    shade.stamp(o.x+x*Math.cos(o.a)+z*Math.sin(o.a),o.z-x*Math.sin(o.a)+z*Math.cos(o.a),o.a,.42,.71,0,0,0,.52)
   }
  }
  if(!driving)feet(p);
  for(const o of peds)if(!o.loaded&&!o.onCot&&!o.hospital)feet(o);
  for(const c of cars){
   const d=dist(c);if(d>range)continue;
   const {x,z,a}=c,cs=Math.cos(a),sn=Math.sin(a),m=profile(c),l=m.l,w=m.w;
   const fall=clamp((range-d)/12,0,1);
   shade.stamp(x,z,a,4.76*w,8.35*l,0,0,0,.84*fall);
   if(qualityMode!=='eco'&&d<(qualityMode==='balanced'?13:20))for(const side of [-1,1])for(const end of [-1,1]){
    const u=side*1.23*w,v=end*1.57*l;
    shade.stamp(x+cs*u+sn*v,z-sn*u+cs*v,a,.82,1.42,0,0,0,.68)
   }
   if(c.cop&&c.pursuit&&c.hp>0){
    const pulse=Math.sin(elapsed*15)>.12,rx=pulse?1:.04,bz=pulse?.04:1;
    halo.stamp(x,z,0,2.52,1.54,rx,.12,bz,.67*fall,terrain(x,z)+1.98);
    light.stamp(x+cs*(pulse?.94:-.94),z,a,8.5,8,rx,.1,bz,fall*(.11+night*.19+wetness*.09))
   }
   if(c.hp<35&&Math.sin(elapsed*6)>0)for(const side of [-1,1]){
    const X=x+cs*side*.82-sn*2.6*l,Z=z-sn*side*.82-cs*2.6*l;
    halo.stamp(X,Z,0,.92,.62,1,.32,.015,fall*.92,terrain(X,Z)+.76)
   }
   if(c.hp<=0||(!c.hasDriver&&c!==driving&&!c.pursuit))continue;
   const speed=Math.abs(c.s);
   if(wetness>.24&&speed>4&&d<21&&qualityMode!=='eco'){
    const strength=wetness*clamp((speed-4)/13,0,1)*clamp((21-d)/7,0,1);
    for(const side of [-1,1])for(let n=0;n<3;n++){
     const age=(elapsed*2.8+n/3+.13*side)%1+.0;
     const t=age<0?age+1:age,off=side*(1.22*w+.17*t),trail=Math.sign(c.s)*(1.57*l+t*2.7);
     const X=x+cs*off-sn*trail,Z=z-sn*off-cs*trail;
     halo.stamp(X,Z,0,.66+t*1.28,.32+.67*t,.66,.74,.84,.19*strength*(1-t),terrain(X,Z)+.26+.26*t)
    }
   }
   const prior=history.get(c)||{speed,time:elapsed,until:-1};
   if(elapsed>prior.time&&prior.speed-speed>(elapsed-prior.time)*2.1)prior.until=elapsed+.34;
   prior.speed=speed;prior.time=elapsed;history.set(c,prior);
   const braking=c.brake>.03||prior.until>elapsed,red=braking?1:night*.49;
   if(night>.01&&c!==driving&&c.front<60)light.stamp(x+sn*5.7,z+cs*5.7,a,5.4,10,1,.77,.45,night*fall*.27);
   for(const side of [-1,1]){
    const u=side*w*1.04,X=x+cs*u,Z=z-sn*u;
    const tail=2.61*l-Math.min(.45,(c.rear||0)*.007),front=2.62*l-Math.min(.48,(c.front||0)*.007);
    const y=terrain(X+sn*front,Z+cs*front),rearY=terrain(X-sn*tail,Z-cs*tail);
    halo.stamp(X+sn*front,Z+cs*front,0,1.07,.71,1,.84,.59,night*fall*(c.front>55?.09:.74),y+m.h*1.02);
    halo.stamp(X-sn*tail,Z-cs*tail,0,.97,.56,1,.043,.012,red*fall,rearY+m.h*1.07);
    if(wetness>.05||braking)light.stamp(X-sn*(tail+.66),Z-cs*(tail+.66),a,1.28,2.4+wetness*2.7,1,.038,.007,fall*red*(.12+wetness*.33))
   }
  }
  if(night>.01)for(const lamp of props){
   if(!lamp.alive||lamp.type!=='lamp')continue;
   const d=dist(lamp);if(d>range+14)continue;
   const x=lamp.x+.83,z=lamp.z,k=night*clamp((range+14-d)/19,0,1);
   light.stamp(x,z,0,13,13,1,.65,.29,k*.21);
   halo.stamp(x,z,0,2.65,2.65,1,.71,.37,k*.47,terrain(lamp.x,z)+4.82);
   if(wetness>.04&&qualityMode!=='eco'){
    const a=Math.atan2(camera.position.x-x,camera.position.z-z);
    light.stamp(x+Math.sin(a)*1.8,z+Math.cos(a)*1.8,a,2.13,8,1,.69,.34,k*wetness*.26)
   }
  }
  for(const [x,z] of [[-310,15],[319,36]]){
   if(Math.hypot(p.x-x,p.z-z)>140)continue;
   halo.stamp(x,z,0,3.8,3.8,1,.08,.025,.5+.48*Math.sin(elapsed*5),terrain(x,z)+29)
  }
  if(episode?.beam){
   const b=episode.beam;light.stamp(b.x,b.z,0,12,12,1,.68,.33,.62);
   if(episode.air){const a=episode.air;halo.stamp(a.x,a.z,0,4.2,4.2,.92,.89,.75,.9,a.y-1)}
  }
  light.finish();shade.finish();halo.finish()
 }
}

// A single instanced canopy layer. Each leaf spray is generated once at startup.
function plant(scene,crowns,breeze){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');let seed=173;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<34;i++){
  const t=i*2.39996,r=40+rand()*74,x=128+Math.cos(t)*r,y=128+Math.sin(t)*r;
  ctx.strokeStyle='#595547';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(128,128);ctx.lineTo(x,y);ctx.stroke();
  for(let n=0;n<17;n++){
   const k=.48+rand()*.53;
   ctx.fillStyle=['#899277','#e4e6b6','#b7c497','#99ae78','#ced895'][Math.floor(rand()*5)];
   ctx.beginPath();ctx.ellipse(128+(x-128)*k+rand()*24-12,128+(y-128)*k+rand()*24-12,4+rand()*6,2+rand()*3,t+rand()*2-1,0,Math.PI*2);ctx.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.39,side:T.DoubleSide});
 // Each crown responds to the same gust at a different phase.
 mat.onBeforeCompile=shader=>{
  shader.uniforms.streetBreeze=breeze;
  shader.vertexShader='uniform vec2 streetBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 anchor=instanceMatrix[3].xz;
   float phase=dot(anchor,vec2(.31,.17))+streetBreeze.x;
   float flex=(position.y+.54)*streetBreeze.y;
   transformed.x+=flex*(sin(phase)+.35*sin(2.7*phase));
   transformed.z+=flex*.44*cos(phase*1.41);
  `)
 };
 const leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,crowns.length*9);
 const o=new T.Object3D(),color=new T.Color();let idx=0;
 for(const {x,y,z,wx,hy,dz,col} of crowns){
  for(let i=0;i<9;i++){
   const a=i*2.4+rand()*.62,h=i===8?.98:rand()*1.34-.6,r=Math.sqrt(1-h*h);
   o.position.set(x+Math.sin(a)*wx*.364*r,y+hy*.37*h,z+Math.cos(a)*dz*.364*r);
   o.rotation.set(-h*.91,a,rand()*.94-.47,'YXZ');
   o.scale.set(wx*.78,hy*.78,1);o.updateMatrix();leaves.setMatrixAt(idx,o.matrix);
   leaves.setColorAt(idx++,color.set(col).multiplyScalar(1.05+rand()*.68+h*.41))
  }
 }
 leaves.receiveShadow=true;scene.add(leaves);return leaves;
}

function paintMap(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;return texture
}
function apartmentWindows(){
 // Eight room variants in the same 196608 texels as the old four.
 return paintMap(768,256,c=>{
  c.scale(.75,2/3);
  for(let n=0;n<4;n++){
   c.save();c.translate(n*256,0);
   const light=c.createRadialGradient(85+n*26,47,10,123,74,169);
   light.addColorStop(0,['#ffe3a2','#ffffe9','#ffca87','#ffdfb6'][n]);light.addColorStop(1,['#824832','#726d68','#a66c3f','#845339'][n]);
   c.fillStyle=light;c.fillRect(0,0,256,192);
   c.fillStyle='#372a256e';c.fillRect(0,148,256,44);
   if(n===0||n===3){
    c.fillStyle='#533d32';c.fillRect(62,142,24,28);
    for(let i=0;i<8;i++){c.beginPath();c.ellipse(74+Math.cos(i)*20,129+Math.sin(i)*13,19,6,i,0,Math.PI*2);c.fill()}
   }
   if(n===1){c.fillStyle='#48393277';for(let j=0;j<110;j+=9)c.fillRect(0,j,256,4)}
   if(n===2){c.fillStyle='#392d2ad9';c.fillRect(91,0,3,44);c.beginPath();c.ellipse(93,49,32,12,0,0,Math.PI*2);c.fill()}
   for(let j=0;j<256;j++)if(j<27+8*n||j>222-6*n){
    c.fillStyle='rgba(53,34,32,'+(.43+.25*Math.sin(j*.47))+')';c.fillRect(j,0,1,192)
   }
   // A narrow inner reveal catches the light along the left edge.
   c.fillStyle='#ffedbd40';c.fillRect(8,10,3,169);
   c.fillStyle='#302c28';c.fillRect(0,0,256,10);c.fillRect(0,181,256,11);c.restore();
   c.save();c.translate(n*256,192);
   const sky=c.createLinearGradient(0,0,0,192);
   sky.addColorStop(0,'#475866');sky.addColorStop(.58,'#273545');sky.addColorStop(1,'#141921');
   c.fillStyle=sky;c.fillRect(0,0,256,192);
   c.fillStyle='#111b28';
   for(let j=0;j<7;j++){
    const roof=76+((n*17+j*41)%54);
    c.fillRect(j*42,roof,43,192-roof);
    c.fillRect(j*42+7,roof-7,18,8);
    c.fillStyle='#384352';
    for(let k=0;k<3;k++)c.fillRect(j*42+6+k*11,roof+8,6,9);
    c.fillStyle='#111b28'
   }
   c.fillStyle='#b8c5c827';
   if(n===0||n===2)for(let y=7;y<(n===0?94:153);y+=9)c.fillRect(0,y,256,4);
   else for(let j=0;j<7;j++)c.fillRect(11+j*7,0,4,192);
   c.fillStyle='#09121b70';c.fillRect(0,0,256,11);c.fillRect(0,0,10,192);
   c.restore()
  }
 })
}
function plateMap(){
 return paintMap(1024,512,c=>{
  for(let n=0;n<32;n++){
   const x=n%4*256,y=Math.floor(n/4)*64;
   c.fillStyle='#171d21';c.fillRect(x,y,256,64);c.fillStyle='#eeeadd';c.fillRect(x+5,y+5,246,54);
   c.fillStyle='#171d21';c.font='bold 41px sans-serif';c.fillText('А'+(107+n*23)+' РТ',x+11,y+47,177);
   c.fillRect(x+195,y+4,3,55);c.font='bold 31px sans-serif';c.fillText('17',x+205,y+36);
   c.fillStyle='#3465ab';c.fillRect(x+207,y+41,33,5);c.fillStyle='#c13d2a';c.fillRect(x+207,y+46,33,5)
  }
 })
}
function shopInterior(scene,fabric){
 const group=new T.Group();scene.add(group);
 function board(x,y,z,w,h,label){
  const map=paintMap(1024,128,c=>{
   c.fillStyle='#073934';c.fillRect(0,0,1024,128);
   c.fillStyle='#f8b96c';c.fillRect(10,9,10,110);c.fillRect(1004,9,10,110);
   c.font='900 92px sans-serif';c.textAlign='center';c.fillStyle='#fff2ca';c.fillText(label,512,97,940)
  });
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.position.set(x,y,z);sign.rotation.y=Math.PI;group.add(sign)
 }
 board(18,2.88,15.28,7.88,.70,'ПРОДУКТЫ   •   24 ЧАСА');
 board(18,2.49,20.10,2.34,.53,'КАССА');
 board(15.26,2.49,20.10,2.34,.53,'СЭНДВИЧ   30 ₽');
 board(20.74,2.49,20.10,2.34,.53,'НАПИТКИ');
 const cashier=resident(fabric);cashier.group.position.set(18,.12,19.5);cashier.group.rotation.y=Math.PI;
 cashier.pose({col:'#32766a',skin:'#e0b088'},false);group.add(cashier.group);
 const lamp=new T.PointLight(0xffe6bc,0,5.6,1.65);lamp.position.set(18,2.92,17.92);group.add(lamp);
 return ({groundHeight,p,inside})=>{
  const d=Math.hypot(p.x-18,p.z-18);
  group.position.y=groundHeight(18,18);group.visible=d<85;
  lamp.intensity=inside?15:10*clamp((18-d)/9,0,1)
 }
}

// Tileable strata for the sky, concrete paving and a low-cost city reflection probe.
// Asphalt UVs are world XZ / 3.2. A moving, white-bordered occlusion
// mask darkens only the road surface and cannot float or z-fight.
function roadRubber(material){
 const size=512,span=64,scale=size/span;
 const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
 const ctx=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);
 map.flipY=false;map.repeat.set(3.2/span,3.2/span);
 ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
 material.aoMap=map;material.aoMapIntensity=1;
 let last=-1,dirty=false;
 return ({p,elapsed,skidMarks=[]})=>{
  if(!skidMarks.length&&!dirty)return;
  if(elapsed>=last&&elapsed-last<.065&&dirty&&skidMarks.length)return;
  last=elapsed;dirty=!!skidMarks.length;
  const x=Math.round(p.x)-span/2,z=Math.round(p.z)-span/2;
  map.offset.set(-x/span,-z/span);
  ctx.globalAlpha=1;ctx.fillRect(0,0,size,size);
  ctx.lineCap='round';ctx.strokeStyle='#121212';
  for(const {a,b,life,strength} of skidMarks){
   if(Math.abs(b.x-x-32)>36||Math.abs(b.z-z-32)>36)continue;
   ctx.beginPath();ctx.moveTo((a.x-x)*scale,(a.z-z)*scale);ctx.lineTo((b.x-x)*scale,(b.z-z)*scale);
   const alpha=strength*Math.min(1,life/6);
   ctx.lineWidth=.29*scale;ctx.globalAlpha=alpha*.28;ctx.stroke();
   ctx.lineWidth=.18*scale;ctx.globalAlpha=alpha*.87;ctx.stroke()
  }
  ctx.globalAlpha=1;ctx.fillRect(0,0,size,2);ctx.fillRect(0,size-2,size,2);
  ctx.fillRect(0,0,2,size);ctx.fillRect(size-2,0,2,size);
  map.needsUpdate=true
 }
}
function districtMaps(){
 let seed=217;
 const noise=()=>((seed=seed*16807%2147483647)/2147483647);
 function pixels(w,h,paint){
  const bytes=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4;
   paint(x,y,k,bytes);bytes[k+3]=255
  }
  const map=new T.DataTexture(bytes,w,h);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map
 }
 const layers=[4,8,16,32,64,128].map(n=>({n,a:Float32Array.from({length:n*n},noise)}));
 function cloudsAt(x,y){
  let sum=0,w=.48;
  for(const {a,n} of layers){
   const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v),p=u-i,q=v-j;
   const s=p*p*(3-2*p),t=q*q*(3-2*q),r=(i+1)%n,b=(j+1)%n;
   sum+=w*((1-t)*((1-s)*a[j*n+i]+s*a[j*n+r])+t*((1-s)*a[b*n+i]+s*a[b*n+r]));w*=.54
  }
  return sum
 }
 const clouds=pixels(256,256,(x,y,k,d)=>{d[k]=d[k+1]=d[k+2]=clamp(cloudsAt(x/256,y/256)*255,0,255)});
 const tile=Array.from({length:16},()=>noise()*23);
 const paving=pixels(256,256,(x,y,k,d)=>{
  const u=x%64,v=y%64,edge=Math.min(u,v,63-u,63-v);
  const c=clamp(185+tile[(x>>6)+4*(y>>6)]+(noise()-.5)*35+19*Math.sin(y*.34+x*.12)*Math.sin(x*.09)-(edge===0?94:edge===1?32:0)-(noise()<.014?64:0),0,248);
  d[k]=c+3;d[k+1]=c;d[k+2]=c-5
 });
 paving.colorSpace=T.SRGBColorSpace;paving.anisotropy=4;
 const towers=Array.from({length:32},()=>Math.floor(10+noise()*48));
 const panorama=pixels(512,256,(x,y,k,d)=>{
  const h=y-126,height=towers[x>>4];
  if(h<0){d[k]=24;d[k+1]=27;d[k+2]=32}
  else if(h<height){
   const light=x%4<2&&h%5<3&&((x>>2)*7+Math.floor(h/5)*17)%11<3;
   d[k]=light?251:43;d[k+1]=light?195:51;d[k+2]=light?118:65
  }else{
   const v=clamp(245-h*.96+cloudsAt(x/512,y/256)*50,0,255);
   d[k]=v*.89;d[k+1]=v*.96;d[k+2]=v
  }
 });
 panorama.mapping=T.EquirectangularReflectionMapping;panorama.colorSpace=T.SRGBColorSpace;
 // Local, seamless albedo maps keep the scene textured while PBR maps load.
 const mottling=Float32Array.from({length:256*256},(_,i)=>cloudsAt((i%256)/256,(i>>8)/256)-.48);
 const asphalt=pixels(256,256,(x,y,k,d)=>{
  const v=clamp(84+52*mottling[k>>2]+(noise()-.5)*36+(noise()<.031?26:0),26,158);
  d[k]=v;d[k+1]=v+2;d[k+2]=v+4
 });
 const bricks=Array.from({length:512},()=>noise()*33);
 const masonry=pixels(256,256,(x,y,k,d)=>{
  const row=y>>3,u=(x+(row%2)*8)&255;
  const joint=(u%16)<1||y%8===0;
  const v=(noise()-.5)*21+mottling[k>>2]*52;
  const b=bricks[row*16+(u>>4)],lip=y%8===1?10:y%8===7?-13:0;
  const worn=v+lip+(noise()<.035?-22:0);
  d[k]=(joint?118:151+b)+worn;d[k+1]=(joint?112:109+b)+worn;d[k+2]=(joint?104:88+b)+worn
 });
 const turf=pixels(256,256,(x,y,k,d)=>{
  const v=clamp(87+(noise()-.5)*54+mottling[k>>2]*84,42,172);
  d[k]=v+8;d[k+1]=v+21;d[k+2]=v*.72
 });
 const roadWear=pixels(256,256,(x,y,k,d)=>{
  const v=clamp(207+96*mottling[k>>2]+(noise()-.5)*28,132,255);
  d[k]=d[k+1]=d[k+2]=v
 });
 // Tileable lime render with mineral grains and vertical rain stains.
 const streak=Float32Array.from({length:256},(_,x)=>Math.max(0,mottling[x]*.7+mottling[256*48+x]*.65+(noise()-.5)*.24));
 const plaster=pixels(256,256,(x,y,k,d)=>{
  const patch=mottling[k>>2],rain=streak[x]*(.55+.45*Math.cos(y*Math.PI/128));
  const stain=Math.max(0,-patch-.12)*75,pores=noise()<.023?40:0;
  const val=clamp(230+patch*62+(noise()-.5)*27-rain*67-stain-pores,115,251);
  d[k]=val+3;d[k+1]=val;d[k+2]=val-4-stain*.25
 });
 for(const t of [asphalt,masonry,turf,plaster]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=2}
 return {paving,clouds,panorama,asphalt,masonry,turf,roadWear,plaster}
}

// Bake lettering once into a shared atlas. All signs face their own facade normal.
function mountSigns(scene,signs,height){
 const labels=[...new Set(signs.map(s=>s.label))],rows=Math.max(1,Math.ceil(labels.length/2));
 const tex=paintMap(1024,rows*72,c=>{
  labels.forEach((name,i)=>{
   const x=i%2*512,y=Math.floor(i/2)*72;
   c.font='900 51px sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle='#ffffff';c.fillText(name,x+256,y+37,472)
  })
 });
 const points=[],uv=[],colors=[],index=[];
 for(const s of signs){
  const n=labels.indexOf(s.label),row=Math.floor(n/2),col=n%2;
  const entry=s.label.startsWith('ПОДЪЕЗД'),w=entry?.85:Math.min(s.w*.96,s.label.length*(s.font||.39)*.84);
  const h=entry?.20:s.font||.40,base=points.length/3;
  const color=new T.Color(s.neon?0xffdea0:0x172933);
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const dx=(u-.5)*w;
   points.push(s.x+s.nx*.024+dx*s.nz,height(s.x,s.z)+s.y+(v-.5)*h,s.z+s.nz*.024-dx*s.nx);
   uv.push((col+.008+u*.984)/2,1-(row+.96-.92*v)/rows);colors.push(color.r,color.g,color.b)
  }
  index.push(base,base+1,base+2,base,base+2,base+3)
 }
 const geo=new T.BufferGeometry();geo.setIndex(index);
 for(const [key,data,size] of [['position',points,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,alphaTest:.04,toneMapped:false}));
 scene.add(mesh)
}

// Store rest positions only on first impact. Shared instances and wheel nodes stay intact.
function dentBody(car,c){
 const d=[c.front||0,c.rear||0,c.doors?.[1]||0,c.doors?.[-1]||0,c.side||0];
 const key=d.join(',');
 if(car.damageKey===key)return;
 car.damageKey=key;
 if(!car.panels&&!d.some(Boolean))return;
 if(!car.panels){
  car.panels=[];
  const root=car.group;
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(o=>{
   if(!o.isMesh||o===car.sign||!o.geometry.attributes.position)return;
   for(let p=o;p;p=p.parent)if(car.wheels.some(w=>w[0]===p))return;
   const tr=new T.Matrix4().makeScale(root.scale.x,root.scale.y,root.scale.z).multiply(inverse).multiply(o.matrixWorld);
   o.geometry=o.geometry.clone();
   const pos=o.geometry.attributes.position;
   car.panels.push({pos,rest:pos.clone(),tr,inv:tr.clone().invert()})
  })
 }
 const pt=new T.Vector3(),length=car.concept?2.36:c.model==='compact'?2.12:2.61;
 for(const {pos,rest,tr,inv} of car.panels){
  for(let i=0;i<pos.count;i++){
   pt.fromBufferAttribute(rest,i).applyMatrix4(tr);
   const end=clamp((Math.abs(pt.z)/length-.62)/.38,0,1);
   const crush=clamp((pt.z>0?d[0]:d[1])/75,0,1)*end*end;
   const side=clamp((pt.x>0?d[2]:d[3])/65+(d[2]+d[3]===0?d[4]/180:0),0,1);
   const fold=Math.sin(pt.x*14+pt.y*21+pt.z*7);
   pt.z-=Math.sign(pt.z)*crush*(.38+.043*fold);
   pt.y+=crush*(.054+.037*fold);
   pt.x-=Math.sign(pt.x)*side*clamp((Math.abs(pt.x)-.54)*3,0,1)*Math.max(0,1-Math.abs(pt.z)*.74)*(.16+.03*fold);
   pt.applyMatrix4(inv);pos.setXYZ(i,pt.x,pt.y,pt.z)
  }
  pos.needsUpdate=true
 }
}

export function createDistrict(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.17,350);
 const hemi=new T.HemisphereLight(0xdce9ff,0x927c69),sun=new T.DirectionalLight();
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:155});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00032;sun.shadow.normalBias=.045;
 scene.add(hemi,sun,sun.target);
 const breeze={value:new T.Vector2()};let canopy;
 const blueHour=new T.Color(0x9ab4e9),warmBounce=new T.Color(0xc49370),skyFill=new T.Color(0xdce9ff),groundFill=new T.Color(0x75695c);
 const sunset=new T.Color(0xff9f63),hazeColor=new T.Color(0xe59a78),clearSky=new T.Color(0xb6cbd9),storm=new T.Color(0x788897),noon=new T.Color(0x396b9a);
 const pmrem=new T.PMREMGenerator(renderer),{clouds,paving,panorama,asphalt,masonry,turf,roadWear,plaster}=districtMaps();
 scene.environment=pmrem.fromEquirectangular(panorama).texture;panorama.dispose();pmrem.dispose();
 scene.fog=new T.FogExp2(0xaabdc9,.007);
 const standard=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide,...o});
 const mats=[standard(),standard({map:asphalt,roughnessMap:roadWear}),standard({map:masonry}),standard({map:turf}),standard({metalness:.26,roughness:.31}),standard({metalness:.38,roughness:.34}),standard({emissive:0xffecc9,emissiveMap:apartmentWindows()}),standard({roughness:1}),standard({map:plateMap(),roughness:.48}),standard({map:paving,roughness:.94}),new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,opacity:.22,depthWrite:false,forceSinglePass:true})];
 mats.push(standard({map:plaster,roughness:.97}));
 // Fine relief for local finishes, independent of streamed material downloads.
 mats[11].bumpMap=plaster;mats[11].bumpScale=.018;
 mats[9].bumpMap=paving;mats[9].bumpScale=.025;
 mats[4].roughness=.22;mats[4].metalness=.35;
 const rubber=roadRubber(mats[1]);
 let cityTiles=[];const fixed=src=>{cityTiles=cityBatches(scene,mats,src)},moving=batch(scene,mats,true),streets=streetLighting(scene,camera);
 const sky=new T.Mesh(new T.SphereGeometry(290,32,20),new T.ShaderMaterial({
  uniforms:{cloudMap:{value:clouds},drift:{value:0},wet:{value:0},horizon:{value:scene.fog.color},zenith:{value:new T.Color()},sunVec:{value:new T.Vector3()},light:{value:1}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith,sunVec;uniform float light,drift,wet;uniform sampler2D cloudMap;
  void main(){vec3 d=normalize(dir);float s=max(dot(d,sunVec),0.);
  vec3 col=mix(horizon,zenith,pow(max(d.y,0.),.55))+light*vec3(1.,.72,.4)*(.32*pow(s,10.)+.63*pow(s,150.)+4.*smoothstep(.99972,.99994,s));
  float haze=pow(1.-clamp(d.y,0.,1.),5.);
  col+=vec3(.30,.135,.054)*haze*pow(s,5.)*light*(1.-wet);
  vec2 uv=d.xz/(max(d.y,.0)+.16)*.19+vec2(drift,.03);
  float a=texture2D(cloudMap,uv).r*.69+texture2D(cloudMap,uv*2.83-vec2(drift*.4,.09)).r*.31;
  float cover=smoothstep(.39-wet*.13,.68-wet*.11,a)*smoothstep(.0,.13,d.y);
  vec3 lit=mix(horizon*.63,vec3(.85,.89,.94),light*.83);
  vec3 vapor=mix(lit,zenith*.72,smoothstep(.53,.87,a))*(1.-wet*.34);
  vapor+=vec3(1.,.55,.29)*light*pow(s,9.)*max(.0,.72-a);
  float rim=max(0.,a-texture2D(cloudMap,uv+sunVec.xz*.014).r);
  vapor+=vec3(1.,.79,.52)*rim*light*pow(s,4.)*1.6;
  col=mix(col,vapor,cover*.88);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 }));sky.renderOrder=-10;scene.add(sky);
 const beam=new T.ConeGeometry(3.2,15,24,1,true).translate(0,-7.5,0).rotateX(-Math.PI/2);
 const lamps=[-1,1].map(side=>{
  const lamp=new T.SpotLight(0xffe6bf,0,35,.29,.6,1.7);
  const volume=new T.Mesh(beam,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,uniforms:{strength:{value:0}},
   vertexShader:'varying float dist; void main(){dist=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float dist;uniform float strength;void main(){float t=clamp(dist/15.,0.,1.);float scatter=(1.-exp(-t*3.))*exp(-t*3.8)*(1.-smoothstep(.68,1.,t));gl_FragColor=vec4(1.,.84,.58,scatter*strength);}'
  }));scene.add(lamp,lamp.target,volume);return {side,lamp,volume}
 });
 const radioFX=new T.Group();scene.add(radioFX);
 const portal=new T.MeshBasicMaterial({color:0x55ffdc,toneMapped:false,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});
 const gate=new T.Mesh(new T.RingGeometry(.925,1,64),portal);gate.rotation.x=-Math.PI/2;radioFX.add(gate);
 const pointer=new T.Mesh(new T.OctahedronGeometry(.66),portal);radioFX.add(pointer);
 const marker=new T.Mesh(new T.CylinderGeometry(1,1,1,48,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float v;void main(){gl_FragColor=vec4(.15,1.,.79,.37*(1.-v)*(1.-v));}'
 }));radioFX.add(marker);
 const warning=new T.Mesh(new T.RingGeometry(4.12,4.4,64),new T.MeshBasicMaterial({color:0xff8353,side:T.DoubleSide,toneMapped:false}));scene.add(warning);
 const searchCone=new T.Mesh(beam,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
  vertexShader:'varying float v;void main(){v=position.z/15.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.,.89,.63,.055+.09*pow(max(0.,1.-v),2.));}'
 }));scene.add(searchCone);
 function updateRadio(){
  const {episode:e,groundHeight:H,elapsed}=world;
  radioFX.visible=!!e;searchCone.visible=warning.visible=!!(e?.beam&&e.air);
  if(!e)return;
  const [x,z]=e.route?e.route.points[e.gate]:[-45,-53];
  const r=e.route?5:3.3;
  radioFX.position.set(x,H(x,z)+.18,z);
  const sx=(H(x+2,z)-H(x-2,z))*.25,sz=(H(x,z+2)-H(x,z-2))*.25;
  radioFX.rotation.set(-Math.atan(sz),0,Math.atan(sx),'YXZ');
  gate.scale.setScalar(r);
  marker.position.y=1.48;marker.scale.set(r,3,r);
  pointer.rotation.y=elapsed*1.6;pointer.position.y=3.45+.22*Math.sin(3*elapsed);pointer.scale.y=1.72;
  if(!searchCone.visible)return;
  const b=e.beam,a=e.air;
  warning.position.set(b.x,H(b.x,b.z)+.23,b.z);
  warning.rotation.set(-Math.PI/2-Math.atan((H(b.x,b.z+2)-H(b.x,b.z-2))*.25),0,Math.atan((H(b.x+2,b.z)-H(b.x-2,b.z))*.25),'ZXY');
  warning.material.color.set(b.age>1.08?0xff3820:0xffbd63);
  searchCone.position.set(a.x,a.y-.68,a.z);
  searchCone.lookAt(warning.position);searchCone.scale.set(1.37,1.37,searchCone.position.distanceTo(warning.position)/15)
 }
 const loader=new GLTFLoader(),textures=new T.TextureLoader(),fleet=new Map(),people=[];
 const fabric=weave(),storefront=shopInterior(scene,fabric);
 let world,count=0,loaded=false,maps=0,width=0,height=0;
 // Put every imported wheel into a common vehicle-space frame. Preserve
 // nested import rotations, mirrored meshes and off-centre origins exactly.
 function mountWheel(group,node){
  const bounds=new T.Box3().setFromObject(node,true);
  const hub=bounds.getCenter(new T.Vector3()),radius=(bounds.max.y-bounds.min.y)*.5;
  // A protruding rim must not move the steering centre outboard.
  const axle=node.getWorldPosition(new T.Vector3());
  if(Math.abs(axle.x-hub.x)<radius*.24)hub.x=axle.x;
  const pivot=new T.Group();
  pivot.position.copy(hub);group.worldToLocal(pivot.position);
  group.add(pivot);pivot.updateWorldMatrix(true,false);
  const rest=new T.Matrix4().copy(pivot.matrixWorld).invert().multiply(node.matrixWorld);
  pivot.add(node);node.matrixAutoUpdate=false;node.matrix.copy(rest);node.matrixWorldNeedsUpdate=true;
  return [pivot,pivot.position.clone(),hub,radius,new T.Vector3()]
 }
 function install(name,gltf){
  const concept=name==='CarConcept',model=gltf.scene,group=concept?fit(model,'z',4.72):model;
  const wheels=[],doors=[],panes=[],paint=new Set();
  model.traverse(o=>{
   if(/^Wheel(Front|Rear)[LR]$/.test(o.name))wheels.push([o,null,o.name.includes('Front')]);
   if(/^BodyDoor[LR]Color1$/.test(o.name))doors.push([o,o.quaternion.clone(),o.name.includes('DoorL')?1:-1]);
   if(!o.isMesh)return;
   o.castShadow=o.receiveShadow=true;
   const m=o.material;
   if(m.transmission>0||/glass|windshield|window/i.test(m.name)){
    if(m.transmission>0)m.transmission=0;
    m.transparent=true;m.opacity=.19;m.depthWrite=false;m.roughness=.39;m.metalness=0;m.forceSinglePass=true;
    m.color.set(0xa6c8d6);o.castShadow=false;panes.push(o)
   }
   if(m.name==='Paint'||m.name.startsWith('Paint 1'))paint.add(m);
  });
  group.updateMatrixWorld(true);
  const roof=new T.Box3().setFromObject(group).max.y;
  // Measure the loaded model, including its import scale and axis conversion.
  let track=0,baseLength=0,center=0,rest=0;
  for(const entry of wheels){
   const [node,,front]=entry,[pivot,origin,hub,radius,point]=mountWheel(group,node);
   entry[0]=pivot;entry.push(origin,hub,radius,point);


   track+=Math.abs(hub.x)/4;baseLength+=hub.z*(front?1:-1)/4;center+=hub.z/4;rest+=(hub.y-radius)/4;
  }
  const layout=wheels.length===4&&track>.2&&baseLength>.3?{track,baseLength,center,rest}:null;
  const sign=new T.Mesh(new T.BoxGeometry(.8,.21,.33),new T.MeshStandardMaterial({color:0xe9a343}));
  sign.position.set(0,(roof+.095)/group.scale.y,-.2/group.scale.z);
  group.add(sign);
  const glazing=panes.map(o=>{
   const mid=new T.Box3().setFromObject(o).getCenter(new T.Vector3());
   return [o,Math.abs(mid.x)>.38?(mid.x>0?'left':'right'):mid.z>0?'front':'rear']
  });
  group.visible=false;scene.add(group);fleet.set(name,{layout,group,wheels,doors,paint,concept,sign,glazing});
 }
 async function remote(name){
  const path=name+'/glTF-Binary/'+name+'.glb';
  try{return await loader.loadAsync(assetRoot+path)}
  catch{return loader.loadAsync('https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@6927e3f720516e33929f0361d564a2c075f4b3d2/Models/'+path)}
 }
 async function materials(){
  for(const [kind,field] of [['diff','map'],['nor_gl','normalMap'],['rough','roughnessMap']]){
   for(const [slot,id] of [[1,'asphalt_02'],[2,'brick_wall_001'],[3,'grass_path_2']]){
    if(slot===3&&kind==='rough')continue;
    try{
     const t=await textures.loadAsync('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+id+'/'+id+'_'+kind+'_1k.jpg');
     t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;
     if(field==='map'){t.colorSpace=T.SRGBColorSpace;mats[slot].color.set(0xffffff)}
     if(field==='normalMap')mats[slot].normalScale.setScalar(.52);
     const prior=mats[slot][field];mats[slot][field]=t;
     if(prior)prior.dispose();else mats[slot].needsUpdate=true;
     maps++;
    }catch(error){console.warn(id,kind,error)}
   }
  }
 }
 function load(){
  for(const name of ['compact','wagon'])loader.loadAsync('./remastered/'+name+'.glb').then(g=>install(name,g)).catch(console.warn);
  remote('CarConcept').then(g=>install('CarConcept',g)).catch(console.warn);
  materials().catch(console.warn);
 }
 function statusLine(el){
  if(el)el.textContent='Three.js · GLB '+fleet.size+'/3 · текстуры '+maps+'/8 · жители ✓'
 }
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1),q=new T.Quaternion();
 const roadFrame=new T.Quaternion(),roadEuler=new T.Euler(),relativeRoad=new T.Quaternion();
 const cabinFrames=new WeakMap();
 function vehicle(c){
  cabinFrames.delete(c);
  if(c.model==="sedan"||c.cop||!c.owned)return false;
  const car=fleet.get(['compact','wagon'].includes(c.model)?c.model:'CarConcept');
  if(!car||Math.hypot(c.x-world.p.x,c.z-world.p.z)>65)return false;
  const {group,wheels,doors,paint,concept}=car;
  for(const [mesh,key] of car.glazing)mesh.visible=!c.glass?.[key];
  car.sign.visible=c===world.driving&&world.job==='shift';
  group.visible=true;
  const detailedShadows=world.qualityMode==='high';
  if(car.detailedShadows!==detailedShadows){
   car.detailedShadows=detailedShadows;
   group.traverse(o=>{if(o.isMesh)o.castShadow=detailedShadows&&!o.material.transparent})
  }
  const layout=car.layout;
  const pose=layout?world.chassis(c,layout.track,layout.baseLength,layout.center):world.chassis(c);
  group.position.set(c.x,pose.y-(layout?.rest||0),c.z);
  group.rotation.set(pose.pitch,c.a,pose.roll,'YXZ');
  group.updateMatrix();
  roadFrame.setFromEuler(roadEuler.set(pose.roadPitch,c.a,pose.roadRoll,'YXZ'));
  relativeRoad.copy(group.quaternion).invert().multiply(roadFrame);
  // Damage affects finish, never the choice of body or texture.
  dentBody(car,c);
  const wear=clamp(1-c.hp/100,0,1);
  for(const m of paint){
   m.userData.originalRoughness??=m.roughness;
   m.roughness=T.MathUtils.lerp(m.userData.originalRoughness,.86,wear);
   m.color.set(c.col).multiplyScalar(1-.38*wear);
  }
  for(const [o,,front,origin,hub,radius,point] of wheels){
   o.position.copy(origin);
   if(layout){
    point.copy(hub);point.y=0;point.applyQuaternion(roadFrame);
    point.x+=c.x;point.z+=c.z;
    point.y=world.tyreHeight(point.x,point.z)+radius*Math.hypot(1,pose.along,pose.across);
    point.sub(group.position).applyQuaternion(q.copy(group.quaternion).invert());
    o.position.copy(point).divide(group.scale);
   }
   o.quaternion.copy(relativeRoad);
   if(front)o.quaternion.multiply(q.setFromAxisAngle(yAxis,c.steer||0));
   o.quaternion.multiply(q.setFromAxisAngle(xAxis,c.spin||0))

  }
  for(const [o,base,side] of doors){o.visible=!c.missingDoors?.[side];o.quaternion.copy(base).premultiply(q.setFromAxisAngle(zAxis,-side*(side===1&&c.driverDoor?c.driverDoor:c.doorSide===side?c.door||0:0)));}
  cabinFrames.set(c,pose);
  return {concept,pose}
 }
 const centralSeat=c=>!!(c.model!=="sedan"&&c.owned&&!c.cop&&!['compact','wagon'].includes(c.model)&&fleet.has('CarConcept'));
 let seated=0;
 function seat(actor,c,point,amount){
  const hero=actor===world.p,active=hero||actor.pose;
  if(!active&&!actor.nerves&&!actor.slump&&(seated>=(world.qualityMode==='eco'?2:world.qualityMode==='balanced'?4:6)||Math.hypot(c.x-world.p.x,c.z-world.p.z)>(world.qualityMode==='eco'?15:25)))return false;
  const index=hero?0:9+seated++;
  if(!people[index]){
   people[index]=resident(fabric,hero);scene.add(people[index].group)
  }
  const {group,pose}=people[index],m=world.profile(c),k=clamp(amount,0,1);
  const central=centralSeat(c),frame=cabinFrames.get(c)||world.chassis(c);
  const height=central?1.40:.18+((['compact','wagon'].includes(c.model)?2.10:1.99)-.18)*m.h;
  const scale=1+(Math.min(.91,height/1.84)-1)*k;
  // Anchor the pelvis in car space. The outside endpoint is the walking rig's ground contact.
  const hip=height-.205-.96*scale,turn=clamp(c.steer||0,-1,1);
  pose(actor,false,k,turn,hero&&world.cockpit);
  const cs=Math.cos(c.a),sn=Math.sin(c.a),dx=point.x-c.x,dz=point.z-c.z;
  group.rotation.set(frame.pitch*k,c.a+(actor.doorTurn||0)*Math.PI/2+(actor.entrySide||actor.car?.doorSide||0)*Math.sin(Math.PI*k)*.47,frame.roll*k,'YXZ');
  group.position.set(dx*cs-dz*sn,(hip-.87*scale)*k,dx*sn+dz*cs).applyEuler(new T.Euler(frame.pitch*k,c.a,frame.roll*k,'YXZ'));
  group.position.x+=c.x;group.position.z+=c.z;
  group.position.y+=T.MathUtils.lerp(world.groundHeight(point.x,point.z)+.08,frame.y,k);
  group.scale.setScalar(scale);group.visible=true;
  return true
 }
 function walker(o,walking){
  const player=o===world.p;
  if(o.down||o.eviction||o.police||(o.pose&&o.pose!=='cower'&&!(player&&world.transition&&['approach','pull'].includes(o.pose)))||o.cop||(!player&&count>=(world.qualityMode==='eco'?3:world.qualityMode==='balanced'?5:8))||Math.hypot(o.x-world.p.x,o.z-world.p.z)>(world.qualityMode==='eco'?17:world.qualityMode==='balanced'?26:34))return false;
  const index=player?0:++count;
  if(!people[index]){
   people[index]=resident(fabric,player);scene.add(people[index].group);
  }
  const {group,pose}=people[index];o.idleTime=world.elapsed;pose(o,walking);
  group.scale.setScalar(1);group.rotation.set(0,o.a,0);
  group.position.set(o.x,world.groundHeight(o.x,o.z)+.08,o.z);group.rotation.y=o.a;group.visible=true;
  return true
 }
 let shadowMode='',shadowAt=-Infinity,shadowX=0,shadowZ=0,lastFov=0;
 function begin(state){
  world=state;
  const {w,h,eye,target,fov,sunDir,daylight,dusk,wetness,elapsed,p,driving,groundHeight,qualityMode}=state;
  count=0;seated=0;
  for(const entry of fleet.values())entry.group.visible=false;
  people.forEach(a=>a.group.visible=false);
  if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false)}
  if(camera.aspect!==w/h||lastFov!==fov){camera.aspect=w/h;camera.fov=lastFov=fov;camera.updateProjectionMatrix()}
  camera.position.fromArray(eye);camera.lookAt(...target);
  sky.position.copy(camera.position);
  const u=sky.material.uniforms;
  scene.fog.color.set(0x152039).lerp(clearSky,daylight**2).lerp(hazeColor,dusk*.59).lerp(storm,wetness*daylight*.43);
  breeze.value.set(elapsed*(1.16+.5*wetness),qualityMode==='eco'?0:.017+.018*wetness);
  if(canopy)canopy.castShadow=qualityMode==='high'&&daylight>.12;
  const viewRange=qualityMode==='eco'?155:qualityMode==='balanced'?220:Infinity;
  scene.fog.density=(qualityMode==='eco'?.014:qualityMode==='balanced'?.0098:.0075)+.0045*wetness;
  for(const tile of cityTiles){const b=tile.geometry.boundingSphere;tile.visible=Math.hypot(b.center.x-p.x,b.center.z-p.z)-b.radius<=viewRange}
  u.zenith.value.set(0x0b1224).lerp(noon,Math.pow(daylight,1.7)).lerp(scene.fog.color,wetness*.68);
  u.drift.value=elapsed*.0018;u.wet.value=wetness;
  u.sunVec.value.fromArray(sunDir);u.light.value=daylight*(1-wetness);
  scene.environmentIntensity=.24+.57*daylight+.1*wetness;
  hemi.color.copy(blueHour).lerp(skyFill,daylight);
  hemi.groundColor.copy(groundFill).lerp(warmBounce,dusk*.65);
  hemi.intensity=.41+daylight*(.74+.28*wetness);
  sun.color.set(0xfff3e3).lerp(sunset,dusk*(1-.64*wetness));
  sun.intensity=3.45*daylight*(1-.73*wetness);
  sun.target.position.set(p.x,groundHeight(p.x,p.z),p.z);
  sun.position.copy(sun.target.position).addScaledVector(u.sunVec.value,78);
  renderer.shadowMap.enabled=qualityMode!=='eco';
  const shadowSize=qualityMode==='high'?1024:512,changed=shadowMode!==qualityMode;
  if(changed){
   shadowMode=qualityMode;
   if(sun.shadow.mapSize.x!==shadowSize){
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
   }
  }
  if(renderer.shadowMap.enabled&&(changed||qualityMode==='high'||elapsed-shadowAt>.16||Math.hypot(p.x-shadowX,p.z-shadowZ)>2)){
   shadowAt=elapsed;shadowX=p.x;shadowZ=p.z;renderer.shadowMap.needsUpdate=true
  }
  mats[1].roughness=.93-.54*wetness;mats[9].roughness=.92-.39*wetness;
  mats[1].normalScale.setScalar(.52-.23*wetness);
  mats[11].color.setScalar(1-.12*wetness);
  mats[1].color.setScalar(1-.24*wetness);
  mats[2].color.setScalar(1-.10*wetness);
  mats[3].color.setScalar(1-.18*wetness);
  mats[9].color.setScalar(1-.17*wetness);
  renderer.toneMappingExposure=1.02+.12*(1-daylight);
  mats[6].emissiveIntensity=.08+1.53*(1-daylight)**1.5;
  storefront(state);streets(state);rubber(state);
  for(const {lamp,volume,side} of lamps){
   const amount=driving&&driving.hp>0?clamp((.76-daylight)*2,0,1)*(driving.front>55?(side>0?0:.46):1):0;
   lamp.intensity=(qualityMode==='eco'?72:120)*amount;volume.visible=amount>0&&qualityMode!=='eco';
   if(!amount)continue;
   const {x,z,a}=driving,s=Math.sin(a),c=Math.cos(a),y=groundHeight(x+s*2.15,z+c*2.15);
   lamp.position.set(x+s*2.15+c*side*.68,y+.8,z+c*2.15-s*side*.68);
   lamp.target.position.set(x+s*17+c*side*1.1,groundHeight(x+s*17,z+c*17)-.28,z+c*17-s*side*1.1);
   volume.position.copy(lamp.position);volume.lookAt(lamp.target.position);volume.material.uniforms.strength.value=amount*(.22+.24*wetness);
  }
 }
 function draw(data){
  // A stale shadow from a moving vehicle crosses its own windows on the next frame.
  // Lower tiers already draw live contact shadows for the body, tyres and feet.
  const actors=moving(data),live=world.qualityMode==='high';
  if(actors)actors.castShadow=live;
  for(const person of people)if(person)person.group.castShadow=live;
  updateRadio();renderer.render(scene,camera);
  if(!loaded){loaded=true;load()}
 }
 return {city:fixed,signs:(list,h)=>mountSigns(scene,list,h),plant:crowns=>{canopy=plant(scene,crowns,breeze)},begin,walker,vehicle,seat,centralSeat,draw,statusLine}
}
