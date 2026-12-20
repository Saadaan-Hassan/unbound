import * as T from 'three'
import {architecture} from './structures'
import {landscape} from './landscape'
import {fixtures} from './terrain'
import {controls,type Valley} from './valley'
import type {XYZ} from './types'

export function buildValley(scene:T.Scene,v:Valley){
 const river=landscape(scene)
 architecture(scene)
 const cube=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1)
 const timber=0x694032, copper=0xba6839, gold=0xf8bd59,slate=0x314243
 const materials=new Map<number,T.MeshStandardMaterial>()
 function mesh(parent:T.Object3D,color:number,size:XYZ,at:XYZ,shape:T.BufferGeometry=cube){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
 const m=new T.Mesh(shape,materials.get(color)!)
 m.position.set(...at);m.scale.set(...size);m.castShadow=m.receiveShadow=true
 parent.add(m);return m
 }
 function group(p:XYZ){
 const g=new T.Group();g.position.set(...p);scene.add(g);return g
 }
 const batches=new Map<T.BufferGeometry,ReturnType<typeof mesh>[]>()
 function fixed(color:number,size:XYZ,at:XYZ,shape=cube as T.BufferGeometry,tilt=0){
 const m=mesh(scene,color,size,at,shape)
 m.rotation.x=tilt
 if(!batches.has(shape))batches.set(shape,[])
 batches.get(shape)!.push(m)
 return m
 }
 for(const {id,center:[x,y,z],size,tilt} of fixtures){
 if(id.startsWith('span')||id==='machine')continue
 if(id.startsWith('rock')){
 const high=size[1]*.76
 const rock=fixed(0x677467,[size[0]*.94,high,size[2]*.94],[x,y,z],stone)
 rock.rotation.y=x*z
 fixed(0x647646,[size[0]*.9,high*.33,size[2]*.86],[x,y+high*.67,z],stone)
 }else if(id.startsWith('pear')){
 fixed(timber,size,[x,y,z])
 for(let j=0;j<3;j++)fixed([0x648437,0x93a34d,0x527543][j],[1.5,1.3,1.5],[x+Math.sin(j*4)*.67,2.7+j*.42,z+Math.cos(j*4)*.53],stone)
 for(let j=0;j<9;j++)fixed(0xe54d31,[.15,.19,.15],[x+Math.cos(j*7)*1.4,2.42+Math.sin(j*39)*.49,z+Math.sin(j*7)*1.45],stone)
 }else if(id==='cage'){
 for(const s of [-1,1]){
 fixed(slate,[1.65,.16,1.65],[x,y+s*1.11,z])
 for(let j=-2;j<=2;j++)fixed(copper,[.068,2.25,.07],[x+j*.36,y,z+s*.75])
 }
 fixed(0x666156,[.75,.95,.75],[x,y,z],stone)
 }else if(id==='tools'||id==='bench'){
 const c=id==='bench'?0x927b63:timber
 fixed(c,[size[0],.2,1],[x,y*2-(id==='bench'?6:0)-.1,z])
 for(const s of [-1,1])fixed(c,[.28,size[1],.85],[x+s*.8,y,z])
 }else fixed(id.startsWith('rail')||id.startsWith('fence')?timber:0x837b68,size,[x,y,z],cube,tilt)
 }
 // One instanced batch per shape for cliffs, orchard, guardrails and furniture.
 for(const [geo,pieces] of batches){
 const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),pieces.length)
 pieces.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);batch.setColorAt(i,m.material.color);scene.remove(m)})
 batch.castShadow=batch.receiveShadow=true;scene.add(batch)
 }
 const panels=v.doors.map(d=>{
 const g=group([0,0,0])
 for(let i=-3;i<=3;i++)mesh(g,i%2?0x815334:0x975f39,[.327,2.52,.16],[i*.34,0,0])
 for(const s of [-1,1]){
 mesh(g,slate,[2.38,.16,.21],[0,s*.91,0])
 mesh(g,gold,[.14,.35,.32],[.82,-.16,s*.13])
 }
 mesh(g,copper,[.18,2.8,.19],[0,0,0]).rotation.z=-.84
 return g
 })
 const knobs=Object.entries(controls).map(([k,at])=>{
 const g=group(at)
 if(k==='journal'){
 mesh(g,0x833a2c,[.65,.16,.45],[0,0,0])
 mesh(g,gold,[.12,.18,.46],[.14,0,0])
 }else{
 mesh(g,slate,[.48,.44,.26],[0,-.14,0])
 if(k==='clutch'||k==='sluice'||k==='lab')mesh(g,timber,[.21,.86,.21],[0,-.57,0])
 const handle=mesh(g,copper,[.1,.75,.1],[0,.14,.2])
 const cap=mesh(handle,gold,[2.35,.3,2.35],[0,.5,0])
 cap.material.emissive.setHex(0x713a11)
 }
 return {k,g}
 })
 const wheel=group([-31,2.12,-15]),gear=group([-28.18,2.12,-15.15])
 for(const [obj,r,n] of [[wheel,2.45,16],[gear,.6,12]] as const){
 for(let i=0;i<n;i++){
 const a=2*Math.PI*i/n
 mesh(obj,copper,[.19,r*.17,.85],[Math.cos(a)*r,Math.sin(a)*r,0]).rotation.z=a
 if(i%2===0)mesh(obj,timber,[r*2,.12,.33],[0,0,0]).rotation.z=a
 }
 for(const s of [-1,1])mesh(obj,timber,[1,1,1],[0,0,s*.31],new T.TorusGeometry(r*.9,.1,6,36))
 mesh(obj,gold,[.28,.28,.58],[0,0,0],stone)
 }
 const gate=mesh(scene,timber,[1.9,1.2,.15],[-31,.55,-13.7])
 const ripples=Array.from({length:16},(_,i)=>mesh(scene,0xc6ece5,[.45,.035,.08],[-31+Math.sin(i*83)*.6,.09,-13]))
 const light=new T.PointLight(0xffb652,0,12)
 light.position.set(32,2.25,21)
 scene.add(light)
 const bulbs=[-1,1].map(s=>mesh(scene,0xffcd72,[.28,.42,.28],[32+s*2,2.5,22.4],stone))
 const stones=v.rocks.map(({radius})=>mesh(scene,0x847ea6,[radius,radius,radius],[0,0,0],stone))
 let stream=0
 return (t:number)=>{
 river(t)
 panels.forEach((g,i)=>g.position.copy(v.doors[i].body.translation()))
 knobs.forEach(({k,g})=>{
 if(k==='journal')g.visible=!v.journal
 else g.children.at(-1)!.rotation.z=v[k as 'sluice'|'clutch'|'lab'|'lights']?-.72:.72
 })
 light.intensity=v.lights?75:0
 bulbs[0].material.emissive.setHex(v.lights?0xffab31:0)
 stones.forEach((m,i)=>{m.position.copy(v.rocks[i].body.translation());m.quaternion.copy(v.rocks[i].body.rotation());m.material.emissive.setHex(v.lab?0x564078:0)})
 wheel.rotation.z=v.wheel;gear.rotation.z=-4*v.wheel
 gate.position.y=.55+v.flow*1.45
 stream=v.flow>.03?t*2:0
 ripples.forEach((m,i)=>{m.visible=v.flow>.03;m.position.z=-13.6+((i*.61+stream)%9.5)})
 }
}
