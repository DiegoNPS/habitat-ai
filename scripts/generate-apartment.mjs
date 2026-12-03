import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
// GLTFExporter uses the browser FileReader API; no external textures or assets.
globalThis.FileReader=class {
 readAsArrayBuffer(blob){blob.arrayBuffer().then(value=>{this.result=value;this.onloadend?.();});}
 readAsDataURL(blob){blob.arrayBuffer().then(value=>{this.result=`data:${blob.type};base64,${Buffer.from(value).toString('base64')}`;this.onloadend?.();});}
};
const root=new URL('../',import.meta.url);
const rooms=JSON.parse(await readFile(new URL('src/components/tour/rooms.json',root),'utf8'));
const walls=JSON.parse(await readFile(new URL('src/components/tour/walls.json',root),'utf8'));
const scene=new THREE.Scene();scene.name='Habitat_original_apartment_70m2_plus_9m2_terrace';
const palette={plaster:'#e7e2d8',wood:'#a78259',dark:'#304b40',fabric:'#c3b7a3',white:'#f5f3ed',metal:'#393c39',leaf:'#567852',tile:'#b3b9b1',glass:'#b3d1d4',clay:'#a8684d'};
const materials=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,roughness:k==='metal'?.35:.85})]));
function box(name,x,y,z,w,h,d,mat='wood',rotation=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),materials[mat]);m.name=name;m.position.set(x,y,z);m.rotation.y=rotation;scene.add(m);return m;}
function sphere(name,x,y,z,r,mat='leaf',scale=[1,1,1]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,7),materials[mat]);m.name=name;m.position.set(x,y,z);m.scale.set(...scale);scene.add(m);}
function cylinder(name,x,y,z,r,h,mat='wood'){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.9,h,12),materials[mat]);m.name=name;m.position.set(x,y,z);scene.add(m);}
function plant(x,z){cylinder('Terracotta planter',x,.23,z,.23,.46,'clay');cylinder('Plant stem',x,.85,z,.025,1.1,'wood');for(let i=0;i<7;i++){let a=i*2.4;sphere('Sculpted foliage',x+Math.sin(a)*.22,1+i*.08,z+Math.cos(a)*.22,.22,'leaf',[1,.5,1]);}}
for(const r of rooms){const [a,b,c,d]=r.bounds;box(`${r.name} floor`,(a+b)/2,-.06,(c+d)/2,b-a,.12,d-c,r.id==='bathroom'?'tile':'wood');}
box('Interior ceiling',5,2.76,3.5,10,.12,7,'white');
// Northern windows: full-height end walls plus low sills/glazing above them.
for(const [ax,az,bx,bz] of walls){const north=az===7&&bz===7;box('Architectural wall',(ax+bx)/2,north?.42:1.35,(az+bz)/2,Math.abs(bx-ax)+.12,north?.84:2.7,Math.abs(bz-az)+.12,'plaster');if(north){box('North window glazing',5,1.65,7,9.7,1.5,.035,'glass');for(let x=0;x<=10;x+=2)box('Window mullion',x,1.65,6.96,.045,1.6,.08,'white');box('Window lintel',5,2.6,7,10,.2,.15,'plaster');}}
// Door lintels match real wall openings, while keeping passage clear.
for(const [a,b] of [[1.4,2.5],[4.6,5.6],[7.5,8.5]])box('Door lintel',(a+b)/2,2.45,4,b-a,.5,.12,'plaster');
box('Kitchen doorway lintel',6,2.45,1.7,.12,.5,1.2,'plaster');
// Living room: rounded cushions and individually modelled legs.
box('Woven rug',2.7,.015,1.7,3,.025,2,'fabric');box('Sofa base',1.1,.38,1.9,1.05,.4,2.5,'dark');box('Sofa back',.68,.8,1.9,.22,.75,2.6,'dark');
for(let z=.95;z<3;z+=.8){box('Seat cushion',1.18,.64,z,.8,.22,.73,'fabric');sphere('Soft back cushion',.9,.97,z,.37,'fabric',[.48,1,1]);}box('Sofa arm',1.1,.73,.6,1.1,.35,.18,'dark');box('Sofa arm',1.1,.73,3.2,1.1,.35,.18,'dark');
cylinder('Coffee table top',2.65,.54,1.6,.63,.1);cylinder('Coffee table pedestal',2.65,.27,1.6,.17,.5,'dark');sphere('Ceramic bowl',2.65,.64,1.6,.16,'clay',[1,.35,1]);
box('Dining table',4.5,.77,2.7,1.3,.1,1.1);for(const x of [4,5])for(const z of [2.3,3.1])box('Table leg',x,.38,z,.06,.76,.06,'metal');
for(const z of [1.9,3.5]){box('Dining chair seat',4.5,.46,z,.55,.09,.5,'dark');box('Dining chair back',4.5,.78,z+(z<2?-.2:.2),.55,.6,.07,'dark');for(const x of [4.3,4.7])box('Chair legs',x,.23,z,.045,.45,.3,'wood');}
plant(5.3,.55);box('Artwork frame',.1,1.7,2.4,.04,.8,1,'metal');box('Artwork original abstract',.13,1.7,2.4,.025,.7,.9,'clay');
// Kitchen worktop and cabinet doors.
box('Kitchen cabinets',9.55,.46,2,.75,.9,3.5,'dark');box('Stone worktop',9.53,.95,2,.85,.08,3.55,'white');for(let z=.6;z<3.8;z+=.6){box('Cabinet handle',9.12,.72,z,.04,.025,.22,'metal');}box('Sink',9.5,1,.9,.5,.04,.55,'metal');box('Induction hob',9.5,1,2.5,.6,.035,.65,'metal');
box('Kitchen island',7.8,.48,2.7,1.1,.96,1.2,'wood');box('Island counter',7.8,1,2.7,1.2,.08,1.3,'white');box('Fridge',6.65,1.05,.5,.8,2.1,.75,'white');
function bed(x,z,width){box('Bed frame',x,.24,z,width,.4,2,'wood');box('Mattress',x,.52,z,width,.25,1.95,'white');box('Bed cover',x,.68,z-.2,width+.03,.08,1.35,'fabric');for(const dx of width>1.2?[-.4,.4]:[0])sphere('Bed pillow',x+dx,.75,z+.68,.36,'white',[1,.25,.6]);box('Headboard',x,.73,z+1.03,width+.1,1.15,.12,'dark');}
bed(1.4,5.8,1.7);box('Bedside table',2.65,.35,6.3,.45,.7,.45);cylinder('Bedside lamp base',2.65,.75,6.3,.1,.12,'metal');sphere('Lamp shade',2.65,.94,6.3,.2,'white',[1,.8,1]);
bed(4.7,5.8,.95);box('Study desk',6.4,.77,6.3,.8,.08,1);box('Desk support',6.7,.38,6.3,.06,.76,.9,'dark');box('Desk laptop',6.35,.84,6.3,.4,.035,.3,'metal');
box('Shower tray',9.2,.08,6.2,1.3,.16,1.3,'white');box('Shower glass',8.55,1.1,6.2,.035,2,1.3,'glass');box('Vanity',7.5,.5,6.35,.65,1,1,'wood');box('Basin',7.5,1.04,6.35,.7,.1,1,'white');box('Mirror',7.12,1.7,6.35,.03,.8,.75,'glass');sphere('Toilet base',9.4,.3,4.6,.3,'white',[.8,1,1.2]);box('Toilet cistern',9.73,.65,4.6,.2,.5,.55,'white');
plant(.5,-.8);plant(5.4,-.8);box('Terrace bench',1.7,.45,-.85,1.7,.1,.5,'dark');for(const x of [1.1,2.3])box('Bench support',x,.22,-.85,.1,.44,.4,'metal');
// Railings allow a view while collision still protects the terrace edge.
box('Terrace railing top',3,1.05,-1.5,6,.06,.06,'metal');for(let x=.15;x<6;x+=.3)box('Railing vertical',x,.53,-1.5,.025,1.05,.025,'metal');
const light=new THREE.DirectionalLight('#fff5df',1);light.position.set(3,8,-4);light.target.position.set(0,0,-1);light.add(light.target);light.lookAt(4,0,3);scene.add(light);
const pendant=new THREE.PointLight('#fff1ce',6,8,2);pendant.position.set(4.5,2.5,2.7);scene.add(pendant);
sphere('Dining pendant shade',4.5,2.48,2.7,.2,'white',[1,.55,1]);cylinder('Pendant cable',4.5,2.63,2.7,.012,.25,'metal');
scene.updateMatrixWorld(true);
const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true});
await mkdir(new URL('public/models/',root),{recursive:true});await writeFile(new URL('public/models/habitat-apartment.glb',root),Buffer.from(glb));
console.log(`Original apartment exported: ${Math.round(glb.byteLength/1024)} KiB; 70 m² interior + 9 m² terrace.`);
