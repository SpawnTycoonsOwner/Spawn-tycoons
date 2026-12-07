import * as THREE from 'three';
const socket=io();
const $=id=>document.getElementById(id);
let token=localStorage.getItem('st_token')||'',me=null,world=null,players={},loot={},keys={},inventory=[],cash=0,level=1,adminUnlocked=false;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bd4e8);
scene.fog=new THREE.Fog(0x9bd4e8,35,95);
const camera=new THREE.PerspectiveCamera(60,1,.1,200);
camera.position.set(0,13,19);
const renderer=new THREE.WebGLRenderer({canvas:$('scene'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;

scene.add(new THREE.HemisphereLight(0xdff6ff,0x315344,2));
const sun=new THREE.DirectionalLight(0xffffff,2.3);
sun.position.set(-10,20,12);
sun.castShadow=true;
scene.add(sun);

const ground=new THREE.Mesh(new THREE.CylinderGeometry(28,28,1,64),new THREE.MeshStandardMaterial({color:0x2c8c68,roughness:.9}));
ground.position.y=-.55;
ground.receiveShadow=true;
scene.add(ground);

const path=new THREE.Mesh(new THREE.RingGeometry(8,11,64),new THREE.MeshStandardMaterial({color:0xb7a27a,side:THREE.DoubleSide}));
path.rotation.x=-Math.PI/2;
path.position.y=-.02;
scene.add(path);

const water=new THREE.Mesh(new THREE.CircleGeometry(42,64),new THREE.MeshStandardMaterial({color:0x2385b5,roughness:.5}));
water.rotation.x=-Math.PI/2;
water.position.y=-1.15;
scene.add(water);

function box(x,z,w,d,color){
let m=new THREE.Mesh(new THREE.BoxGeometry(w,.25,d),new THREE.MeshStandardMaterial({color}));
m.position.set(x,-.05,z);
m.receiveShadow=true;
scene.add(m);
return m;
}

const bases=[[-15,-15],[15,-15],[-15,15],[15,15]];
bases.forEach((p,i)=>{
box(p[0],p[1],9,8,i===0?0x294d77:0x3b725c);
let house=new THREE.Mesh(new THREE.BoxGeometry(3,2.2,2.5),new THREE.MeshStandardMaterial({color:i===0?0x79b8d9:0xc5d5d1}));
house.position.set(p[0],1.1,p[1]);
house.castShadow=true;
scene.add(house);
let roof=new THREE.Mesh(new THREE.ConeGeometry(2.3,1.5,4),new THREE.MeshStandardMaterial({color:0x263a55}));
roof.position.set(p[0],2.8,p[1]);
roof.rotation.y=Math.PI/4;
scene.add(roof);
});

const mats={UNREAL:0xd45aff,LEGENDARY:0xffc34d,MYTHIC:0xf04d72,NORMAL:0x54bce9,COMMON:0xb7c4d3};

const meMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.9,4,8),new THREE.MeshStandardMaterial({color:0x3ce0ff}));
meMesh.position.y=.65;
meMesh.castShadow=true;
scene.add(meMesh);

function makeLoot(o){
let g=new THREE.Group();
let geo=o.name==='Hypercar'?new THREE.BoxGeometry(1.6,.45,.8):new THREE.OctahedronGeometry(.55);
let m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:mats[o.rarity],emissive:mats[o.rarity],emissiveIntensity:.35,metalness:.45,roughness:.25}));
m.castShadow=true;
g.add(m);
let ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.035,8,24),new THREE.MeshBasicMaterial({color:mats[o.rarity]}));
ring.rotation.x=Math.PI/2;
g.add(ring);
g.position.set(o.x,.8,o.z);
g.userData.id=o.id;
scene.add(g);
return g;
}

function resize(){
const r=$('scene').getBoundingClientRect();
renderer.setSize(r.width,r.height,false);
camera.aspect=r.width/r.height;
camera.updateProjectionMatrix();
}
addEventListener('resize',resize);
resize();

function say(s){
$('feed').innerHTML=s+'<br>'+ $('feed').innerHTML;
}

function updateUI(){
$('cash').textContent=cash.toLocaleString();
$('bagcount').textContent=inventory.length;
$('baselevel').textContent='LEVEL '+level;
$('upgrade').textContent='Upgrade · $'+(250*level).toLocaleString();
$('inventory').innerHTML=inventory.length?inventory.map(x=>`<div class="row"><span>${x.icon} ${x.name} <small class="rarity ${x.rarity}">${x.rarity}</small></span><b>$${x.value}</b></div>`).join(''):'<span class="muted">Empty — explore the island!</span>';
}

function auth(action){
let username=$('username').value.trim(),password=$('password').value;
if(!username||password.length<8){
$('autherror').textContent='Enter a username and a password with at least 8 characters.';
return;
}
socket.emit(action,{username,password},r=>{
if(!r.ok){
$('autherror').textContent=r.error;
return;
}
token=r.token;
localStorage.setItem('st_token',token);
$('auth').classList.add('hidden');
boot();
});
}

$('register').onclick=()=>auth('register');
$('login').onclick=()=>auth('login');
$('logout').onclick=()=>{
localStorage.removeItem('st_token');
location.reload();
};

function boot(){
socket.emit('authenticate',{token},r=>{
if(!r.ok){
localStorage.removeItem('st_token');
$('auth').classList.remove('hidden');
return;
}
me=r.user;
cash=r.cash;
level=r.level;
inventory=r.inventory;
$('auth').classList.add('hidden');
if(me.role==='owner'||me.role==='admin')$('adminpanel').classList.remove('hidden');
socket.emit('joinWorld',{code:world||''});
updateUI();
});
}

socket.on('worldState',s=>{
world=s.code;
$('code').textContent=world;
$('servermsg').textContent='Share this code: '+world;
Object.values(loot).forEach(x=>scene.remove(x));
loot={};
s.items.forEach(o=>loot[o.id]=makeLoot(o));
$('players').textContent=s.players+' players';
});

socket.on('lootSpawn',o=>loot[o.id]=makeLoot(o));
socket.on('lootRemove',id=>{
if(loot[id])scene.remove(loot[id]);
delete loot[id];
});
socket.on('profile',p=>{
cash=p.cash;
level=p.level;
inventory=p.inventory;
updateUI();
});
socket.on('notice',say);
socket.on('playerMove',p=>{
if(p.id===socket.id)return;
players[p.id]=p;
});
socket.on('playerLeft',id=>delete players[id]);
socket.on('adminResult',r=>say(r.message));

$('create').onclick=()=>socket.emit('createWorld',{},r=>{
if(r.ok){
world=r.code;
$('code').textContent=world;
$('servermsg').textContent='Your private code: '+world;
say('Private server created: '+world);
}else say(r.error);
});

$('join').onclick=()=>{
let code=$('joincode').value.trim().toUpperCase();
socket.emit('joinWorld',{code},r=>{
if(!r.ok)say(r.error);
else{
world=r.code;
$('code').textContent=world;
say('Joined server '+world);
}
});
};

$('sell').onclick=()=>socket.emit('sell',{},r=>{
if(!r.ok)say(r.error);
else say('Sold items for $'+r.earned);
});

$('upgrade').onclick=()=>socket.emit('upgrade',{},r=>say(r.message));
$('spawn').onclick=()=>socket.emit('requestSpawn',{},r=>say(r.message));

$('unlock').onclick=()=>socket.emit('adminUnlock',{token,pin:$('pin').value},r=>{
if(r.ok){
adminUnlocked=true;
$('admincontrols').classList.remove('hidden');
say('Admin controls unlocked');
}else say(r.error);
});

$('run').onclick=()=>{
if(!adminUnlocked)return;
socket.emit('adminCommand',{token,command:$('command').value},r=>say(r.message));
};

window.addEventListener('keydown',e=>{
keys[e.key.toLowerCase()]=true;
if(e.key.toLowerCase()==='e')socket.emit('collect',{});
});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

let pointer=null;
$('scene').addEventListener('pointerdown',e=>{
pointer={x:e.clientX,y:e.clientY};
$('scene').setPointerCapture(e.pointerId);
});
$('scene').addEventListener('pointermove',e=>{
if(pointer){
let dx=e.clientX-pointer.x,dz=e.clientY-pointer.y;
pointer={x:e.clientX,y:e.clientY};
meMesh.position.x=THREE.MathUtils.clamp(meMesh.position.x+dx*.035,-24,24);
meMesh.position.z=THREE.MathUtils.clamp(meMesh.position.z+dz*.035,-24,24);
socket.emit('move',{x:meMesh.position.x,z:meMesh.position.z});
}
});
$('scene').addEventListener('pointerup',()=>pointer=null);

function loop(){
requestAnimationFrame(loop);
let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
let dz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
if(dx||dz){
meMesh.position.x=THREE.MathUtils.clamp(meMesh.position.x+dx*.12,-24,24);
meMesh.position.z=THREE.MathUtils.clamp(meMesh.position.z+dz*.12,-24,24);
socket.emit('move',{x:meMesh.position.x,z:meMesh.position.z});
}
camera.position.x=meMesh.position.x*.28;
camera.position.z=meMesh.position.z+17;
camera.lookAt(meMesh.position.x,0,meMesh.position.z);
Object.values(loot).forEach((g,i)=>{
g.rotation.y+=.012;
g.position.y=.8+Math.sin(Date.now()/350+i)*.12;
});
renderer.render(scene,camera);
}
loop();

if(token)boot();
