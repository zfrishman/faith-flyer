import * as THREE from './vendor/three.module.js';

const GOAL = 1000;
const canvas = document.getElementById('wildc');
const hud = document.getElementById('wildhud');
const distEl = document.getElementById('wilddist');
const subEl = document.getElementById('wildsub');
const hintEl = document.getElementById('wildhint');
const blessEl = document.getElementById('wildbless');

const THEMES = {
  eden: {id:'eden', title:'3-D Garden of Eden', sky:0x9fd4f0, fog:0xe7dcc0, ground:0x6aaa4a, lane:0x9dce78, end:0x8fce6a, bless:'Gold fruit adds blessings'},
  noah: {id:'noah', title:"3-D Noah's Ark", sky:0x7eb6d8, fog:0xc5d8e4, ground:0x2f7ea8, lane:0x3a90b8, end:0x8a5a32, bless:'Gold raindrops add blessings'},
  abr: {id:'abr', title:'3-D Abraham', sky:0x3a4e86, fog:0x8a6e78, ground:0xd2b07a, lane:0xe0c090, end:0xc4a574, bless:'Gold stars add blessings'},
  joseph: {id:'joseph', title:'3-D Joseph', sky:0x7ec8ea, fog:0xe8d2a0, ground:0xe0b86a, lane:0xf0d090, end:0xd4a24a, bless:'Gold grain adds blessings'},
  redsea: {id:'redsea', title:'3-D Red Sea', sky:0x4aa0d0, fog:0xd7c4a0, ground:0x1a6a9a, lane:0xe6c98a, end:0xd7b07a, bless:'Gold shells add blessings'}
};

let renderer, scene, camera, sky, fog;
let plane, sling, pillar, fireMat, cloudMats, blob, warmLight, streaks=[], puffs=[], skyDome;
let items = [];
let rainDrops = [];
let built = false;
let builtKey = '';
let running = false;
let paused = false;
let phase = 'off';
let pull = 0;
let aimX = 0;
let pointer = null;
let finger = null;
let aimOrigin = null;
const _ndc = new THREE.Vector3();
const _dir = new THREE.Vector3();
let vx = 0, vy = 0, vz = 0;
let blessings = 0;
let hitCd = 0;
let glideT = 0;
let landT = 0;
let clockT = 0;
let justT = 0;
let puffN = 0;
let theme = THEMES.eden;
let planeSrc = 'art/eden-1.png';
const camT = new THREE.Vector3();
const look = new THREE.Vector3();
const texLoader = new THREE.TextureLoader();

function rnd(seed){
  let a = seed|0;
  return function(){
    a = (a + 0x6D2B79F5)|0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resize(){
  if(!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  const cap = Math.min(w, h) < 700 ? 1.25 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
}

function stripeTex(){
  if(stripeTex.t) return stripeTex.t;
  const c=document.createElement('canvas');
  c.width=4; c.height=32;
  const g=c.getContext('2d');
  g.fillStyle='#f6e7b8'; g.fillRect(0,0,4,32);
  g.fillStyle='#d9892a';
  for(let y=0;y<32;y+=8) g.fillRect(0,y,4,4);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(1, 5);
  stripeTex.t=t;
  return t;
}
function bandMesh(){
  return new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 5), new THREE.MeshLambertMaterial({map:stripeTex()}));
}
function placeBand(mesh, a, b){
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.05, dir.length());
  mesh.scale.y = len;
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

function lambert(color, extra){
  return new THREE.MeshLambertMaterial(Object.assign({color}, extra||{}));
}

function makeFallbackPlane(){
  const g = new THREE.Group();
  const cream = lambert(0xf4e2c0);
  const wingTop = lambert(0xfff6dc);
  const gold = lambert(0xf0c14a, {emissive:0xc4842c, emissiveIntensity:0.3});
  const wood = lambert(0x8a5a32);
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.92, 12), cream);
  fuse.rotation.x = Math.PI/2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 10), gold);
  nose.rotation.x = Math.PI/2;
  nose.position.z = 0.56;
  const prop = new THREE.Group();
  prop.position.z = 0.7;
  prop.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), gold));
  const blade = new THREE.BoxGeometry(0.03, 0.28, 0.015);
  const b1 = new THREE.Mesh(blade, wood);
  const b2 = new THREE.Mesh(blade, wood);
  b2.rotation.z = Math.PI/2;
  prop.add(b1, b2);
  function wing(sign){
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.28), wingTop);
    w.position.set(sign * 0.52, 0.03, 0.02);
    return w;
  }
  g.add(fuse, nose, prop, wing(-1), wing(1));
  g.userData.nose = prop;
  g.userData.fallback = true;
  return g;
}

function makePlane(){
  const g = new THREE.Group();
  const body = makeFallbackPlane();
  g.add(body);
  g.userData.nose = body.userData.nose;
  g.userData.body = body;
  const mat = new THREE.MeshBasicMaterial({transparent:true, side:THREE.DoubleSide, depthWrite:false});
  const sprite = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.35), mat);
  sprite.rotation.y = Math.PI;
  sprite.visible = false;
  g.add(sprite);
  g.userData.sprite = sprite;
  texLoader.load(planeSrc || 'art/eden-1.png', tex=>{
    if(THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    mat.map = tex;
    mat.needsUpdate = true;
    sprite.visible = true;
    body.visible = false;
    const img = tex.image;
    if(img && img.width && img.height){
      const h = 1.35;
      sprite.scale.set((h * img.width / img.height) / 2.7, 1, 1);
    }
  });
  return g;
}

function addGoldTrail(count){
  const goldGeo = new THREE.SphereGeometry(0.28, 6, 5);
  const goldMat = lambert(0xf0c14a, {emissive:0xe0a030, emissiveIntensity:0.5});
  for(let i=0;i<count;i++){
    const m = new THREE.Mesh(goldGeo, goldMat);
    const z = 48 + i * (900 / Math.max(1, count-1));
    const x = Math.sin(i * 0.72) * 3.6;
    const y = 3.5 + Math.sin(i * 1.15) * 0.85;
    m.position.set(x, y, z);
    scene.add(m);
    items.push({kind:'fruit', mesh:m, x, y, z, got:0});
  }
}

function addHills(cols){
  const hillGeo = new THREE.SphereGeometry(1, 8, 6);
  cols.forEach(([x,z,w,h,col])=>{
    const hill = new THREE.Mesh(hillGeo, lambert(col));
    hill.scale.set(w, h, w*0.55);
    hill.position.set(x, h*0.25, z);
    scene.add(hill);
  });
}

function addSky(top, mid, bot){
  const skyPaint = document.createElement('canvas');
  skyPaint.width = 32; skyPaint.height = 256;
  const sg = skyPaint.getContext('2d');
  const skyGrad = sg.createLinearGradient(0,0,0,256);
  skyGrad.addColorStop(0, top);
  skyGrad.addColorStop(0.42, mid);
  skyGrad.addColorStop(1, bot);
  sg.fillStyle = skyGrad;
  sg.fillRect(0,0,32,256);
  sg.fillStyle = 'rgba(255,250,242,0.55)';
  for(let i=0;i<7;i++){
    sg.beginPath();
    sg.ellipse(6+(i%4)*7, 36+i*14, 12, 5, 0, 0, 7);
    sg.fill();
  }
  const skyMap = new THREE.CanvasTexture(skyPaint);
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(160, 14, 10), new THREE.MeshBasicMaterial({map:skyMap, side:THREE.BackSide, depthWrite:false}));
  scene.add(skyDome);
}

function addClouds(){
  for(let i=0;i<5;i++){
    const c = new THREE.Mesh(new THREE.SphereGeometry(3 + i, 6, 5), lambert(0xfffaf4, {transparent:true, opacity:0.35, depthWrite:false}));
    c.position.set((i-2) * 14, 14 + (i%2)*3, 80 + i * 120);
    scene.add(c);
    items.push({kind:'cloud', mesh:c});
  }
}

function fruitTree(){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 4.4, 5), lambert(0x8a5a32));
  trunk.position.y = 2.2;
  g.add(trunk);
  [0x2f7a3a, 0x3f9a4a, 0x7dae5a].forEach((col, n)=>{
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.35, 6, 5), lambert(col));
    canopy.position.set((n-1)*0.4, 4.15 + n*0.38, (n%2)*0.2);
    canopy.scale.setScalar(1.08 - n*0.12);
    g.add(canopy);
  });
  const fruitMat = lambert(0xf0c14a, {emissive:0xe09020, emissiveIntensity:0.35});
  for(let n=0;n<6;n++){
    const bit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), fruitMat);
    const a = n * Math.PI / 3;
    bit.position.set(Math.cos(a)*0.85, 4.3 + (n%2)*0.35, Math.sin(a)*0.85);
    g.add(bit);
  }
  return g;
}

function lambMesh(scale){
  const wool = lambert(0xf7f4ee);
  const lamb = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), wool);
  body.scale.set(1.15, 0.75, 0.9);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), wool);
  head.position.set(0, 0.28, 0.42);
  lamb.add(body, head);
  if(scale) lamb.scale.setScalar(scale);
  return lamb;
}

function camelMesh(){
  const fur = lambert(0xc4a06a);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 6, 5), fur);
  body.scale.set(1.45, 0.78, 0.85);
  body.position.y = 0.95;
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 5, 4), fur);
  hump.position.set(0, 1.38, -0.05);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.85, 5), fur);
  neck.position.set(0, 1.48, 0.42);
  neck.rotation.x = 0.55;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), fur);
  head.position.set(0, 1.82, 0.72);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), fur);
  snout.position.set(0, 1.74, 0.9);
  g.add(body, hump, neck, head, snout);
  [[-0.22,0.28],[0.22,0.28],[-0.22,-0.28],[0.22,-0.28]].forEach(([x,z])=>{
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.85, 5), fur);
    leg.position.set(x, 0.42, z);
    g.add(leg);
  });
  return g;
}

function legs(g, mat, y, spreadX, spreadZ, h, r){
  [[-spreadX,spreadZ],[spreadX,spreadZ],[-spreadX,-spreadZ],[spreadX,-spreadZ]].forEach(([x,z])=>{
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(r, r*1.1, h, 5), mat);
    leg.position.set(x, y, z);
    g.add(leg);
  });
}

function giraffeMesh(){
  const tan = lambert(0xe0b060);
  const spot = lambert(0xa86a28);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), tan);
  body.scale.set(1.35, 0.85, 0.9);
  body.position.y = 1.35;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.15, 5), tan);
  neck.position.set(0, 2.55, 0.28);
  neck.rotation.x = 0.16;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), tan);
  head.position.set(0, 3.68, 0.5);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), tan);
  snout.position.set(0, 3.58, 0.7);
  const hornL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.28, 4), spot);
  hornL.position.set(-0.08, 3.92, 0.46);
  const hornR = hornL.clone();
  hornR.position.x = 0.08;
  g.add(body, neck, head, snout, hornL, hornR);
  legs(g, tan, 0.55, 0.22, 0.28, 1.1, 0.08);
  for(let i=0;i<5;i++){
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 4, 3), spot);
    s.position.set((i%2?0.18:-0.16), 1.3+(i%3)*0.12, (i-2)*0.12);
    g.add(s);
  }
  return g;
}

function elephantMesh(){
  const hide = lambert(0x9aa3ad);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 6, 5), hide);
  body.scale.set(1.35, 0.95, 1.15);
  body.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 5), hide);
  head.position.set(0, 1.22, 0.72);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 4), hide);
  earL.scale.set(0.35, 1, 0.8);
  earL.position.set(-0.38, 1.28, 0.62);
  const earR = earL.clone();
  earR.position.x = 0.38;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.85, 5), hide);
  trunk.position.set(0, 0.78, 1.02);
  trunk.rotation.x = 0.35;
  g.add(body, head, earL, earR, trunk);
  legs(g, hide, 0.38, 0.32, 0.38, 0.76, 0.12);
  return g;
}

function lionMesh(){
  const fur = lambert(0xe0b060);
  const mane = lambert(0xc4843a);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), fur);
  body.scale.set(1.35, 0.8, 0.95);
  body.position.y = 0.72;
  const maneM = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 5), mane);
  maneM.position.set(0, 1.05, 0.38);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), fur);
  head.position.set(0, 1.05, 0.52);
  g.add(body, maneM, head);
  legs(g, fur, 0.28, 0.2, 0.26, 0.56, 0.07);
  return g;
}

function zebraMesh(){
  const white = lambert(0xf4efe4);
  const stripe = lambert(0x3a3228);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), white);
  body.scale.set(1.4, 0.78, 0.9);
  body.position.y = 0.85;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 5), white);
  neck.position.set(0, 1.2, 0.38);
  neck.rotation.x = 0.4;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), white);
  head.position.set(0, 1.42, 0.58);
  g.add(body, neck, head);
  legs(g, white, 0.32, 0.2, 0.26, 0.64, 0.06);
  for(let i=0;i<4;i++){
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.08), stripe);
    s.position.set(0, 0.78+i*0.12, 0.05);
    g.add(s);
  }
  return g;
}

function doveMesh(){
  const dove = birdMesh(0xfffaf4);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), lambert(0x5aaa4a));
  leaf.scale.set(1.6, 0.35, 0.7);
  leaf.position.set(0.12, -0.04, 0.16);
  dove.add(leaf);
  dove.scale.setScalar(1.6);
  return dove;
}

function palmMesh(){
  const palm = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 5.2, 5), lambert(0x8a5a32));
  trunk.position.y = 2.6;
  palm.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 5), lambert(0x3f9a4a));
  crown.position.y = 5.25;
  palm.add(crown);
  for(let n=0;n<7;n++){
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.48), lambert(n%2?0x3f9a4a:0x2f7a3a));
    const a = n * Math.PI * 2 / 7;
    leaf.position.set(Math.cos(a)*1.2, 5.15, Math.sin(a)*1.2);
    leaf.rotation.y = -a;
    leaf.rotation.z = 0.42;
    palm.add(leaf);
  }
  return palm;
}

function tentMesh(col){
  const tent = new THREE.Group();
  const cloth = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.6, 4), lambert(col || 0xe6d2a8));
  cloth.position.y = 1.8;
  cloth.rotation.y = Math.PI/4;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 4), lambert(0x8a5a32));
  pole.position.y = 1.9;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.08), lambert(0x6b3e1a));
  door.position.set(0, 0.7, 2.15);
  tent.add(cloth, pole, door);
  return tent;
}

function arkMesh(){
  const ark = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.6, 18), lambert(0x8a5a32));
  hull.position.y = 1.2;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.4, 9.2), lambert(0xc4843a));
  cabin.position.y = 3.5;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5, 1.9, 4), lambert(0x6b3e1a));
  roof.position.y = 5.5;
  roof.rotation.y = Math.PI/4;
  ark.add(hull, cabin, roof);
  [[-2.2,4.3,3.4],[2.2,4.3,3.4],[-2.2,4.3,-3.2],[2.2,4.3,-3.2]].forEach(([x,y,z])=>{
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.12), lambert(0x7ec8ea));
    win.position.set(x, y, z > 0 ? 4.65 : -4.65);
    ark.add(win);
  });
  return ark;
}

function sheafMesh(){
  const g = new THREE.Group();
  const stalk = lambert(0xe0b84a);
  const headMat = lambert(0xf0c14a, {emissive:0xc4842c, emissiveIntensity:0.18});
  for(let i=0;i<7;i++){
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 4), stalk);
    const a = (i-3)*0.14;
    s.position.set(a, 1.05, (i%2)*0.1);
    s.rotation.z = a * 0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), headMat);
    head.scale.set(0.7, 1.5, 0.7);
    head.position.set(a, 2.15, (i%2)*0.1);
    g.add(s, head);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 4, 8), lambert(0xc4843a));
  band.rotation.x = Math.PI/2;
  band.position.y = 0.85;
  g.add(band);
  return g;
}

function fishMesh(col){
  const fish = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 5, 4), lambert(col || 0xf0c14a, {emissive:col || 0xf0c14a, emissiveIntensity:0.18}));
  body.scale.set(1.8, 0.75, 0.9);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 4), lambert(col || 0xf0c14a));
  tail.rotation.z = Math.PI/2;
  tail.position.x = -0.55;
  fish.add(body, tail);
  return fish;
}

function personMesh(col){
  const g = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.15, 6), lambert(col || 0xc45a4a));
  robe.position.y = 0.7;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), lambert(0xf0d2b0));
  head.position.y = 1.42;
  g.add(robe, head);
  return g;
}

function paintedGround(color, paintFn, w, len, segs){
  const geo = new THREE.PlaneGeometry(w, len, 8, segs || 24);
  geo.rotateX(-Math.PI / 2);
  const paint = document.createElement('canvas');
  paint.width = paint.height = 256;
  const pg = paint.getContext('2d');
  pg.fillStyle = color;
  pg.fillRect(0, 0, 256, 256);
  if(paintFn) paintFn(pg);
  const tex = new THREE.CanvasTexture(paint);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 22);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map:tex}));
  mesh.position.z = 620;
  return mesh;
}

function addRainbow(z, y, scale){
  const g = new THREE.Group();
  const cols = [0xe24b40, 0xf0a030, 0xf0c14a, 0x5aaa4a, 0x4aa0d0, 0x6a5acd];
  cols.forEach((col, i)=>{
    const ring = new THREE.Mesh(new THREE.TorusGeometry(10 - i*0.55, 0.28, 6, 18, Math.PI), lambert(col));
    ring.rotation.z = Math.PI;
    g.add(ring);
  });
  g.position.set(0, y || 2, z);
  if(scale) g.scale.setScalar(scale);
  scene.add(g);
  return g;
}

function birdMesh(col){
  const flock = new THREE.Group();
  const wingMat = lambert(col || 0xf7f4ee);
  const bodyMat = lambert(0x5a3b16);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), bodyMat);
  const L = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), wingMat);
  const R = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), wingMat);
  L.position.x = -0.22; R.position.x = 0.22;
  flock.add(body, L, R);
  flock.userData.wings = [L, R];
  return flock;
}

function disposeScene(){
  if(!scene) return;
  scene.traverse(o=>{
    if(o.geometry) o.geometry.dispose();
    if(o.material){
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m=>{ if(m.map && m.map !== stripeTex.t) m.map.dispose(); m.dispose(); });
    }
  });
  scene = null;
  items = [];
  rainDrops = [];
  streaks = [];
  puffs = [];
  cloudMats = [];
  pillar = null;
  fireMat = null;
  warmLight = null;
  skyDome = null;
  plane = null;
  sling = null;
  blob = null;
}

function ensureRenderer(){
  if(renderer) return;
  camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  renderer = new THREE.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'high-performance'});
  if(renderer.outputColorSpace && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
}

function addCommonFlightBits(){
  plane = makePlane();
  scene.add(plane);
  blob = new THREE.Mesh(new THREE.CircleGeometry(1.15, 8), new THREE.MeshBasicMaterial({color:0x2d6a34, transparent:true, opacity:0.28}));
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);

  sling = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 2.6, 5);
  const postMat = lambert(0x8a5a2a);
  const left = new THREE.Mesh(postGeo, postMat);
  const right = new THREE.Mesh(postGeo, postMat);
  left.position.set(-2.3, 1.3, 1.2);
  right.position.set(2.3, 1.3, 1.2);
  sling.userData.leftTop = new THREE.Vector3(-2.3, 2.55, 1.2);
  sling.userData.rightTop = new THREE.Vector3(2.3, 2.55, 1.2);
  sling.userData.bandL = bandMesh();
  sling.userData.bandR = bandMesh();
  sling.add(left, right, sling.userData.bandL, sling.userData.bandR);
  scene.add(sling);

  streaks = [];
  const streakGeo = new THREE.BoxGeometry(0.18, 0.04, 2.4);
  const streakMat = new THREE.MeshBasicMaterial({color:0xf3e2a0, transparent:true, opacity:0.4});
  for(let i=0;i<10;i++){
    const s = new THREE.Mesh(streakGeo, streakMat);
    s.position.set((i%2?1:-1)*(1.2+(i%3)*0.7), 0.2, i*8);
    s.visible = false;
    scene.add(s);
    streaks.push(s);
  }
  puffs = [];
  const puffGeo = new THREE.BoxGeometry(0.16, 0.05, 1.5);
  for(let i=0;i<12;i++){
    const p = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({color:0xffe7a8, transparent:true, opacity:0.75}));
    p.visible = false;
    p.userData.life = 0;
    scene.add(p);
    puffs.push(p);
  }
}

function buildEden(){
  const ground = new THREE.PlaneGeometry(86, 1320, 16, 60);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i), z = pos.getZ(i);
    const h = Math.sin(x * 0.15) * 0.28 + Math.sin(z * 0.04) * 0.22;
    const river = Math.abs(x - Math.sin(z * 0.018) * 8);
    const brook = Math.abs((x + 11) - Math.sin(z * 0.027 + 1) * 2.2);
    if(river < 3.4 || brook < 1.6){
      pos.setY(i, -0.35);
      cols[i*3] = 0.32; cols[i*3+1] = 0.68; cols[i*3+2] = 0.88;
    }else{
      pos.setY(i, h);
      const t = Math.max(0, Math.min(1, (h + 0.3) / 0.8));
      cols[i*3] = 0.35 + t * 0.2;
      cols[i*3+1] = 0.62 + t * 0.22;
      cols[i*3+2] = 0.28 + t * 0.08;
    }
  }
  ground.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  ground.computeVertexNormals();
  const paint = document.createElement('canvas');
  paint.width = paint.height = 256;
  const pg = paint.getContext('2d');
  pg.fillStyle = '#6aaa4a';
  pg.fillRect(0, 0, 256, 256);
  for(let i=0;i<90;i++){
    pg.strokeStyle = i%2 ? 'rgba(70,120,42,0.4)' : 'rgba(214,228,130,0.45)';
    pg.lineWidth = 2 + (i%3);
    pg.beginPath();
    const x0=(i*19)%256, y0=(i*23)%256;
    pg.moveTo(x0, y0);
    pg.quadraticCurveTo(x0+18, y0-6, x0+34, y0+3);
    pg.stroke();
  }
  const sand = new THREE.CanvasTexture(paint);
  sand.wrapS = sand.wrapT = THREE.RepeatWrapping;
  sand.repeat.set(5, 22);
  const dunes = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({map:sand, vertexColors:true}));
  dunes.position.z = 620;
  scene.add(dunes);
  const oasis = new THREE.Mesh(new THREE.CircleGeometry(16, 8), lambert(0x8fce6a));
  oasis.rotation.x = -Math.PI / 2;
  oasis.position.set(0, 0.2, GOAL);
  scene.add(oasis);
  const rand = rnd(21);
  for(let i=0;i<18;i++){
    const tree = fruitTree();
    const side = i % 2 ? 1 : -1;
    const close = i % 4 === 1;
    tree.position.set(side * (close ? 3.6 : 7 + rand() * 3.5), 0, 80 + i * 50);
    scene.add(tree);
    items.push({kind:'tree', mesh:tree, x:tree.position.x, z:tree.position.z, r:close?1.8:1.5, h:6.2});
  }
  const rockGeo = new THREE.BoxGeometry(1, 1, 1);
  const rockMat = lambert(0xb7a48a);
  for(let i=0;i<9;i++){
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const side = i % 2 ? 1 : -1;
    const s = 1.6 + rand() * 1.2;
    rock.scale.set(s, 0.7 + rand() * 0.5, s * 0.8);
    rock.position.set(side * (9 + rand() * 2), rock.scale.y * 0.4, 160 + i * 90);
    scene.add(rock);
    items.push({kind:'rock', mesh:rock, x:rock.position.x, z:rock.position.z, r:s * 0.7, h:rock.scale.y + 0.4});
  }
  for(let i=0;i<10;i++){
    const flock = birdMesh([0xf4a0c0, 0xf0c14a, 0x7eb6e0, 0xe24b40][i%4]);
    const side = i % 2 ? -1 : 1;
    flock.position.set(side * 3.2, 5.2, 120 + i * 85);
    scene.add(flock);
    items.push({kind:'flock', mesh:flock, x:flock.position.x, z:flock.position.z, dir:side, r:2.5});
  }
  for(let i=0;i<8;i++){
    const lamb = lambMesh();
    lamb.position.set((i%2?1:-1) * (3.4 + (i%3)*0.7), 0.35, 70 + i * 110);
    scene.add(lamb);
  }
  const fur = lambert(0xc4843a);
  for(let i=0;i<6;i++){
    const deer = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), fur);
    body.scale.set(1.35, 0.7, 0.85);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), fur);
    head.position.set(0, 1.28, 0.48);
    deer.add(body, head);
    deer.position.set((i%2?1:-1) * (4.2 + (i%3)*0.6), 0, 140 + i * 140);
    scene.add(deer);
  }
  addHills([[-30, 40, 18, 5, 0x7dae5a],[32, 90, 16, 4.2, 0x8fce78],[-36, 180, 22, 6, 0x6a9a58],[34, 260, 20, 5, 0x9ec8c0],[-28, 420, 24, 6.5, 0x8fb8a0],[30, 560, 18, 4.5, 0xb7d0c8],[-34, 760, 22, 5.5, 0x7dae6a],[32, 960, 20, 5, 0xa8c8b0]]);
  addSky('#8ec8ea', '#f3d7a4', '#f6e2b8');
  pillar = new THREE.Group();
  cloudMats = [];
  const lifeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 5.2, 6), lambert(0x8a5a32));
  lifeTrunk.position.y = 2.6;
  pillar.add(lifeTrunk);
  for(let i=0;i<3;i++){
    const mat = lambert(0x3aaa4a);
    cloudMats.push(mat);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.3 + i * 0.25, 6, 5), mat);
    puff.position.set((i-1)*0.7, 5.4 + (i%2)*0.3, 0);
    pillar.add(puff);
  }
  fireMat = lambert(0xf0c14a, {emissive:0xe0a030, emissiveIntensity:0.4});
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), fireMat);
  glow.position.y = 5.6;
  pillar.add(glow);
  warmLight = new THREE.PointLight(0xffe08a, 0.35, 28);
  warmLight.position.y = 5;
  pillar.add(warmLight);
  pillar.position.set(0, 0, 110);
  scene.add(pillar);
}

function noahPair(kind){
  const pair = new THREE.Group();
  const make = kind==='giraffe' ? giraffeMesh : kind==='elephant' ? elephantMesh : kind==='lion' ? lionMesh : kind==='zebra' ? zebraMesh : ()=>lambMesh(1.15);
  const a = make();
  const b = make();
  b.position.x = kind==='elephant' ? 1.8 : kind==='giraffe' ? 1.5 : 1.2;
  pair.add(a, b);
  return pair;
}

function buildNoah(){
  const water = paintedGround('#2f7ea8', pg=>{
    for(let i=0;i<70;i++){
      pg.strokeStyle = i%2 ? 'rgba(90,170,200,0.45)' : 'rgba(20,80,120,0.35)';
      pg.lineWidth = 2 + (i%3);
      pg.beginPath();
      const x0=(i*17)%256, y0=(i*29)%256;
      pg.moveTo(x0, y0);
      pg.quadraticCurveTo(x0+22, y0-8, x0+40, y0+2);
      pg.stroke();
    }
  }, 96, 1320, 28);
  water.position.y = -0.18;
  scene.add(water);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(16, 1240), lambert(0x7ec8ea, {transparent:true, opacity:0.32}));
  foam.rotation.x = -Math.PI/2;
  foam.position.set(0, 0.02, 600);
  scene.add(foam);

  const kinds = ['sheep','giraffe','elephant','lion','zebra','sheep'];
  for(let i=0;i<22;i++){
    const island = new THREE.Group();
    const raft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, 0.35, 8), lambert(0x8a5a32));
    raft.position.y = 0.12;
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.12, 8), lambert(0x6aaa4a));
    grass.position.y = 0.32;
    island.add(raft, grass);
    const pair = noahPair(kinds[i % kinds.length]);
    pair.scale.setScalar(1.35);
    pair.position.y = 0.38;
    island.add(pair);
    island.scale.setScalar(1.15);
    const side = i % 2 ? 1 : -1;
    island.position.set(side * (5.6 + (i%3)*0.5), 0, 50 + i * 38);
    scene.add(island);
  }

  for(let i=0;i<12;i++){
    const bird = birdMesh(i%3?0xf7f4ee:0xf0c14a);
    bird.position.set((i%2?1:-1)*3.6, 5.6, 80 + i*75);
    scene.add(bird);
    items.push({kind:'flock', mesh:bird, z:bird.position.z});
  }

  function arkVisit(z, x, animals){
    const ark = arkMesh();
    ark.position.set(x, 0.15, z);
    ark.rotation.y = x > 0 ? -0.35 : 0.35;
    if(animals){
      const g1 = giraffeMesh(); g1.scale.setScalar(0.85); g1.position.set(-3.3, 2.45, 1.4);
      const e1 = elephantMesh(); e1.scale.setScalar(0.8); e1.position.set(3.3, 2.45, -0.6);
      const lion = lionMesh(); lion.scale.setScalar(0.85); lion.position.set(-3.2, 2.45, -3.4);
      const sheep = lambMesh(1.1); sheep.position.set(3.2, 2.7, 3.2);
      const bird = birdMesh(0xf7f4ee); bird.position.set(-0.4, 6.5, 0.4);
      ark.add(sheep);
      ark.add(g1, e1, lion, bird);
      items.push({kind:'flock', mesh:bird, z:z});
    }
    scene.add(ark);
    return ark;
  }
  arkVisit(200, -11.2, true);
  arkVisit(430, 11.4, true);
  arkVisit(620, -11.4, true);
  arkVisit(800, 11.2, true);

  for(let i=0;i<10;i++){
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(4.2 + (i%3), 6, 5), lambert(0x8a9aaa, {transparent:true, opacity:0.5, depthWrite:false}));
    cloud.scale.set(1.6, 0.7, 1.1);
    cloud.position.set((i%2?1:-1)*(8+i%4), 12 + (i%3), 40 + i*38);
    scene.add(cloud);
    items.push({kind:'cloud', mesh:cloud, rain:1});
  }

  const dropGeo = new THREE.BoxGeometry(0.05, 0.55, 0.05);
  const dropMat = new THREE.MeshBasicMaterial({color:0xb9d8ea, transparent:true, opacity:0.55});
  for(let i=0;i<36;i++){
    const d = new THREE.Mesh(dropGeo, dropMat);
    d.position.set(((i*7)%18)-9, 4 + (i%6), 8 + (i%9)*3);
    scene.add(d);
    rainDrops.push(d);
  }

  const dove = doveMesh();
  dove.position.set(2.4, 6.2, 860);
  scene.add(dove);
  items.push({kind:'dove', mesh:dove, z:860});

  addRainbow(900, 3.2, 1.05);
  addRainbow(GOAL + 8, 4.2, 1.35);

  const ararat = new THREE.Mesh(new THREE.ConeGeometry(18, 16, 7), lambert(0x8a9aaa));
  ararat.position.set(0, 6.5, GOAL + 28);
  scene.add(ararat);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(7, 5, 7), lambert(0xf4f0ea));
  snow.position.set(0, 13.2, GOAL + 28);
  scene.add(snow);
  const rest = arkMesh();
  rest.scale.setScalar(1.15);
  rest.position.set(0, 1.4, GOAL);
  const rg = giraffeMesh(); rg.scale.setScalar(1.15); rg.position.set(-3.5, 2.55, 2.2);
  const re = elephantMesh(); re.scale.setScalar(1.05); re.position.set(3.5, 2.55, 1.4);
  const rl = lionMesh(); rl.scale.setScalar(1.05); rl.position.set(-3.4, 2.55, -2.6);
  rest.add(rl);
  rest.add(rg, re);
  scene.add(rest);

  addHills([[-36,90,18,4.2,0x4a7a9a],[36,180,20,4.6,0x3a6a8a],[-34,420,22,5,0x5a88a8],[34,700,18,4.2,0x6a90a0],[-32,920,24,7,0x7a8a78],[30,980,16,5,0x8a9a70]]);
  addSky('#5a7a94', '#8aa8bc', '#d7e0d0');
  pillar = rest;
}

function buildAbraham(){
  const ground = paintedGround('#d2b07a', pg=>{
    for(let i=0;i<80;i++){
      pg.fillStyle = i%2 ? 'rgba(196,160,106,0.45)' : 'rgba(232,206,150,0.4)';
      pg.beginPath();
      pg.ellipse((i*19)%256, (i*27)%256, 10+(i%5), 4+(i%3), 0, 0, 7);
      pg.fill();
    }
  }, 96, 1320, 24);
  scene.add(ground);

  for(let i=0;i<18;i++){
    const tent = tentMesh(i%2?0xc4a574:0xe8d4a8);
    tent.scale.setScalar(1.15);
    const side = i % 2 ? 1 : -1;
    tent.position.set(side * (6.8 + (i%3)*0.5), 0, 50 + i * 38);
    scene.add(tent);
    items.push({kind:'rock', mesh:tent, x:tent.position.x, z:tent.position.z, r:2.4, h:3.4});
  }
  for(let i=0;i<16;i++){
    const camel = camelMesh();
    camel.scale.setScalar(1.35);
    camel.position.set((i%2?1:-1)*(4.6 + (i%3)*0.4), 0, 65 + i*52);
    scene.add(camel);
  }
  for(let i=0;i<20;i++){
    const lamb = lambMesh(1.35);
    lamb.position.set((i%2?1:-1)*(3.6 + (i%4)*0.3), 0.45, 48 + i*42);
    scene.add(lamb);
  }

  function addOasis(z, x){
    const oasis = new THREE.Mesh(new THREE.CircleGeometry(8, 10), lambert(0x3a90b8));
    oasis.rotation.x = -Math.PI/2;
    oasis.position.set(x, 0.06, z);
    scene.add(oasis);
    const oasisGrass = new THREE.Mesh(new THREE.CircleGeometry(11, 10), lambert(0x6aaa4a));
    oasisGrass.rotation.x = -Math.PI/2;
    oasisGrass.position.set(x, 0.04, z);
    scene.add(oasisGrass);
    for(let i=0;i<6;i++){
      const palm = palmMesh();
      palm.position.set(x + Math.cos(i)*4.4, 0, z + Math.sin(i)*4.4);
      scene.add(palm);
    }
  }
  addOasis(300, -8.2);
  addOasis(520, 8.4);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.9, 8), lambert(0xb7a48a));
  well.position.set(-6.6, 0.45, 318);
  scene.add(well);

  for(let i=0;i<6;i++){
    const altar = new THREE.Group();
    for(let n=0;n<4;n++){
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.9), lambert(0xb7a48a));
      stone.position.set((n%2)*0.7-0.35, 0.25 + Math.floor(n/2)*0.42, (n%2)*0.15);
      altar.add(stone);
    }
    altar.position.set((i%2?1:-1)*5.8, 0, 540 + i*48);
    scene.add(altar);
  }

  const starMat = new THREE.MeshBasicMaterial({color:0xfff6c8, transparent:true, opacity:0.95});
  for(let i=0;i<110;i++){
    const star = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i%4)*0.05, 6, 5), starMat);
    star.scale.setScalar(1.6 + (i%3)*0.4);
    star.position.set(((i*17)%70)-35, 8 + (i%9)*1.6, 20 + i*11);
    scene.add(star);
    items.push({kind:'spark', mesh:star});
  }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), new THREE.MeshBasicMaterial({color:0xfff4c8}));
  moon.position.set(-14, 16, 220);
  moon.scale.setScalar(1.25);
  scene.add(moon);

  const promised = paintedGround('#6aaa4a', pg=>{
    for(let i=0;i<50;i++){
      pg.strokeStyle = i%2 ? 'rgba(70,120,42,0.4)' : 'rgba(214,228,130,0.45)';
      pg.lineWidth = 2;
      pg.beginPath();
      const x0=(i*19)%256, y0=(i*23)%256;
      pg.moveTo(x0, y0);
      pg.quadraticCurveTo(x0+16, y0-5, x0+30, y0+2);
      pg.stroke();
    }
  }, 96, 280, 10);
  promised.position.set(0, 0.03, 900);
  scene.add(promised);
  for(let i=0;i<8;i++){
    const tree = fruitTree();
    tree.position.set((i%2?1:-1)*(5.2+(i%3)*0.6), 0, 820 + i*22);
    scene.add(tree);
  }
  addHills([[-32,60,20,3.6,0xc4a06a],[34,200,18,4,0xb89058],[-30,520,22,4.4,0xd2b07a],[32,760,18,3.8,0xc4a574],[-34,900,24,6.2,0x7dae5a],[32,980,20,5.4,0x8fce6a]]);
  addSky('#1a2748', '#6a4e86', '#d4894a');
  const finish = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 6, 5), lambert(0xf0c14a, {emissive:0xe0a030, emissiveIntensity:0.6}));
  glow.position.y = 1.3;
  finish.add(glow);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6), lambert(0x7dae5a));
  hill.scale.set(1.4, 0.45, 1);
  hill.position.set(0, 0.4, 18);
  finish.add(hill);
  finish.position.set(0, 0, GOAL);
  scene.add(finish);
  pillar = finish;
  fireMat = glow.material;
}

function buildJoseph(){
  const ground = paintedGround('#e0b86a', pg=>{
    for(let i=0;i<70;i++){
      pg.strokeStyle = i%2 ? 'rgba(196,150,70,0.4)' : 'rgba(240,210,130,0.4)';
      pg.lineWidth = 2;
      pg.beginPath();
      const x0=(i*21)%256, y0=(i*17)%256;
      pg.moveTo(x0, y0);
      pg.lineTo(x0+8, y0+18);
      pg.stroke();
    }
  }, 96, 1320, 24);
  scene.add(ground);

  const field = new THREE.Mesh(new THREE.PlaneGeometry(28, 280), lambert(0xd4b04a));
  field.rotation.x = -Math.PI/2;
  field.position.set(0, 0.04, 160);
  scene.add(field);
  for(let i=0;i<28;i++){
    const sheaf = sheafMesh();
    sheaf.scale.setScalar(1.45);
    const side = i % 2 ? 1 : -1;
    sheaf.position.set(side * (3.8 + (i%4)*0.65), 0, 36 + i * 9);
    scene.add(sheaf);
    items.push({kind:'sheaf', mesh:sheaf, z:sheaf.position.z});
  }

  const pit = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 1.1, 10), lambert(0x6a5340));
  hole.position.y = -0.2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.28, 6, 12), lambert(0xb7a48a));
  rim.rotation.x = Math.PI/2;
  rim.position.y = 0.28;
  pit.add(hole, rim);
  pit.scale.setScalar(1.25);
  pit.position.set(6.2, 0, 175);
  scene.add(pit);

  for(let i=0;i<12;i++){
    const camel = camelMesh();
    camel.scale.setScalar(1.4);
    camel.position.set((i%2?1:-1)*4.8, 0, 350 + i*18);
    camel.rotation.y = i%2 ? -0.4 : 0.4;
    scene.add(camel);
  }
  const lead = personMesh(0x3a6aaa);
  lead.position.set(-3.6, 0, 350);
  scene.add(lead);

  const nile = new THREE.Mesh(new THREE.PlaneGeometry(10, 620), lambert(0x3a90b8));
  nile.rotation.x = -Math.PI/2;
  nile.position.set(-11, 0.05, 760);
  scene.add(nile);
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(4, 620), lambert(0x6aaa4a));
  bank.rotation.x = -Math.PI/2;
  bank.position.set(-5.6, 0.04, 760);
  scene.add(bank);

  for(let i=0;i<8;i++){
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(8.4, 12, 4), lambert(i%2?0xd4b06a:0xc4a05a));
    pyr.position.set((i%2?1:-1)*(11.2 + (i%3)*1.1), 5.8, 540 + i*48);
    pyr.rotation.y = Math.PI/4;
    scene.add(pyr);
  }
  for(let i=0;i<10;i++){
    const palm = palmMesh();
    palm.position.set((i%2?1:-1)*6.2, 0, 540 + i*42);
    scene.add(palm);
  }
  for(let i=0;i<12;i++){
    const store = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 3.2), lambert(0xc4843a));
    box.position.y = 1.3;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.2, 4), lambert(0x8a5a32));
    roof.position.y = 3.1;
    roof.rotation.y = Math.PI/4;
    store.add(box, roof);
    store.position.set((i%2?1:-1)*6.8, 0, 700 + i*22);
    scene.add(store);
  }
  for(let i=0;i<14;i++){
    const pile = new THREE.Mesh(new THREE.SphereGeometry(0.85, 6, 5), lambert(0xf0c14a));
    pile.scale.set(1.4, 0.75, 1.15);
    pile.position.set((i%2?1:-1)*4.2, 0.45, 680 + i*20);
    scene.add(pile);
  }

  addHills([[-34,90,18,3.2,0xd2b07a],[34,240,16,3.6,0xc4a574],[-30,600,20,4,0xe0c090],[32,860,18,3.8,0xd4b06a]]);
  addSky('#49b0ea', '#f0c14a', '#e0a060');

  const palace = new THREE.Group();
  const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 10), lambert(0xe8d2a0));
  hall.position.y = 3.2;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.7, 11), lambert(0xc4843a));
  roof.position.y = 6.6;
  const peak = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.4, 4), lambert(0xf0c14a));
  peak.position.y = 8.1;
  peak.rotation.y = Math.PI/4;
  palace.add(hall, roof, peak);
  for(let i=0;i<5;i++){
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 5.4, 6), lambert(0xf0e2c0));
    col.position.set(-5.6 + i*2.8, 2.7, -5.2);
    palace.add(col);
  }
  const grain = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 5), lambert(0xf0c14a));
  grain.scale.set(1.5, 0.7, 1.2);
  grain.position.set(0, 0.5, -6.4);
  palace.add(grain);
  palace.position.set(0, 0, GOAL);
  scene.add(palace);
  pillar = palace;
}

function buildRedSea(){
  const seaMat = lambert(0x2a86b4, {transparent:true, opacity:0.48, depthWrite:false});
  const seaL = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 1240), seaMat);
  seaL.position.set(-15, 5.2, 620);
  const seaR = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 1240), seaMat);
  seaR.position.set(15, 5.2, 620);
  scene.add(seaL, seaR);
  const crestL = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.7, 1240), lambert(0x9fd4ea, {transparent:true, opacity:0.55}));
  crestL.position.set(-15, 10.6, 620);
  const crestR = crestL.clone();
  crestR.position.x = 15;
  scene.add(crestL, crestR);

  const path = paintedGround('#e6c98a', pg=>{
    for(let i=0;i<60;i++){
      pg.fillStyle = i%2 ? 'rgba(196,160,110,0.4)' : 'rgba(240,220,170,0.4)';
      pg.beginPath();
      pg.ellipse((i*23)%256, (i*19)%256, 8, 3, 0, 0, 7);
      pg.fill();
    }
  }, 14, 1240, 20);
  path.position.y = 0.04;
  scene.add(path);

  const fishCols = [0xf0c14a, 0x7ec8ea, 0xf4a0c0, 0x5aaa8a, 0xf08a4a];
  for(let i=0;i<28;i++){
    const fish = fishMesh(fishCols[i%fishCols.length]);
    fish.scale.setScalar(2.1);
    const side = i % 2 ? 1 : -1;
    fish.position.set(side * (6.55 + (i%3)*0.15), 3.1 + (i%4)*1.6, 48 + i*32);
    fish.rotation.y = side > 0 ? -0.6 : 0.6;
    scene.add(fish);
    items.push({kind:'flutter', mesh:fish, z:fish.position.z, baseY:fish.position.y, baseX:fish.position.x});
  }
  for(let i=0;i<12;i++){
    const turtle = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), lambert(0x3f7a4a));
    shell.scale.set(1.2, 0.55, 1);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 5, 4), lambert(0x6aaa5a));
    head.position.set(0, 0, 0.48);
    turtle.add(shell, head);
    const side = i % 2 ? 1 : -1;
    turtle.scale.setScalar(1.6);
    turtle.position.set(side * 6.9, 3.4 + (i%3)*1.2, 90 + i*70);
    scene.add(turtle);
    items.push({kind:'flutter', mesh:turtle, z:turtle.position.z, baseY:turtle.position.y, baseX:turtle.position.x});
  }

  const shellCols = [0xf4d2c0, 0xf0c14a, 0xe8b0c8, 0xf7f4ee];
  for(let i=0;i<36;i++){
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 4), lambert(shellCols[i%shellCols.length]));
    shell.scale.set(1.8, 0.55, 1.3);
    shell.position.set((i%2?1:-1)*(3.2 + (i%4)*0.4), 0.18, 40 + i*26);
    scene.add(shell);
  }
  for(let i=0;i<16;i++){
    const coral = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.9, 5), lambert(i%2?0xe07a6a:0xd4a0c8));
    stem.position.y = 0.45;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), lambert(i%2?0xf0a090:0xe8b8d8));
    tip.position.y = 0.95;
    coral.add(stem, tip);
    coral.position.set((i%2?1:-1)*(4.6 + (i%3)*0.3), 0, 70 + i*55);
    scene.add(coral);
  }

  const robeCols = [0xc45a4a, 0x3a6aaa, 0xd4a24a, 0x6a4e86, 0x3f7a4a];
  for(let i=0;i<14;i++){
    const person = personMesh(robeCols[i%robeCols.length]);
    person.scale.setScalar(1.15);
    person.position.set((i%2?1:-1)*(2.2 + (i%3)*0.35), 0, 60 + i*62);
    scene.add(person);
  }

  addSky('#2f7ec4', '#7ec8ea', '#d7b07a');

  pillar = new THREE.Group();
  cloudMats = [];
  for(let i=0;i<6;i++){
    const mat = lambert(0xf4efe4, {transparent:true, opacity:0.72, depthWrite:false});
    cloudMats.push(mat);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(2.1 + (i%3)*0.3, 6, 5), mat);
    puff.position.set((i%2?0.5:-0.5), 2.4 + i*1.9, 0);
    pillar.add(puff);
  }
  warmLight = new THREE.PointLight(0xfff1d2, 0.45, 26);
  warmLight.position.y = 6;
  pillar.add(warmLight);
  pillar.position.set(0, 0, 110);
  scene.add(pillar);

  const shore = new THREE.Mesh(new THREE.CircleGeometry(16, 10), lambert(0xd7b07a));
  shore.rotation.x = -Math.PI/2;
  shore.position.set(0, 0.08, GOAL);
  scene.add(shore);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(12, 10), lambert(0x7dae5a));
  grass.rotation.x = -Math.PI/2;
  grass.position.set(0, 0.1, GOAL + 6);
  scene.add(grass);
  for(let i=0;i<6;i++){
    const palm = palmMesh();
    palm.position.set(-8 + i*3.2, 0, GOAL + 4 + (i%2)*3);
    scene.add(palm);
  }
}

function build(){
  ensureRenderer();
  disposeScene();
  scene = new THREE.Scene();
  sky = new THREE.Color(theme.sky);
  scene.background = sky;
  fog = new THREE.Fog(theme.fog, 36, theme.id==='eden' ? 190 : 230);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight(0xfff1d2, 0x6a9a48, 1.05));
  const sun = new THREE.DirectionalLight(0xffd7a0, 1.05);
  sun.position.set(-46, 24, -12);
  scene.add(sun);
  if(theme.id==='eden') buildEden();
  else if(theme.id==='noah') buildNoah();
  else if(theme.id==='abr') buildAbraham();
  else if(theme.id==='joseph') buildJoseph();
  else buildRedSea();
  addClouds();
  addGoldTrail(42);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(theme.id==='redsea'?8:5.2, 1240), lambert(theme.lane, {transparent:true, opacity:0.55}));
  lane.rotation.x = -Math.PI/2;
  lane.position.set(0, 0.12, 600);
  scene.add(lane);
  addCommonFlightBits();
  built = true;
  builtKey = theme.id + '|' + planeSrc;
  resize();
}

function reset(){
  phase = 'aim';
  paused = false;
  pull = 0;
  aimX = 0;
  pointer = null;
  finger = null;
  aimOrigin = null;
  vx = 0; vy = 0; vz = 0;
  blessings = 0;
  hitCd = 0;
  glideT = 0;
  landT = 0;
  plane.position.set(0, 1.7, 0);
  plane.rotation.set(0, 0, 0);
  sling.visible = true;
  items.forEach(it=>{
    if(it.kind==='fruit'){it.got=0; it.mesh.visible=true}
  });
  if(hintEl) hintEl.textContent = 'Pull back and let go';
  if(hintEl) hintEl.hidden = false;
  paintHud();
}

function paintHud(){
  const meters = Math.max(0, Math.floor(plane ? plane.position.z : 0));
  if(distEl) distEl.textContent = meters.toLocaleString('en-US') + ' m';
  if(blessEl) blessEl.textContent = blessings + ' ✨';
  if(subEl) subEl.textContent = theme.title;
  const chips = document.getElementById('wildchips');
  if(chips) chips.hidden = phase!=='aim';
  const just = document.getElementById('wildjust');
  if(just) just.hidden = justT<=0;
}

function launch(){
  phase = 'glide';
  const sweet = pull>=0.62 && pull<=0.9;
  const up = (window.gardenUps && window.gardenUps()) || {wings:0,engine:0,fuel:0,launch:0};
  plane.userData.up = up;
  vz = 20 + pull * 7 + (sweet?4:0) + up.launch * 1.3 + up.engine * 1.8;
  vy = 2.2 + pull * 2.4;
  vx = aimX * 7;
  plane.position.y = 2.4 + pull * 0.6;
  sling.visible = false;
  justT = sweet ? 1.35 : 0;
  if(hintEl) hintEl.textContent = 'Drag — the plane follows your finger';
  if(window.SFX) SFX.launch();
  if(sweet && window.SFX) SFX.chime();
}

function bump(side){
  if(hitCd>0) return;
  hitCd = 0.7;
  vx += (side || 1) * 9;
  vy = Math.max(vy, 1.2);
  if(window.SFX) SFX.bump();
}

function finish(won){
  if(phase==='done') return;
  phase = 'done';
  const meters = Math.max(0, Math.floor(plane.position.z));
  if(typeof window.wildFinish==='function') window.wildFinish(!!won, meters, blessings, theme.id);
}

function step(dt){
  if(!running || !built) return;
  clockT += dt;
  if(paused || phase==='done' || phase==='off'){
    renderer.render(scene, camera);
    return;
  }
  hitCd = Math.max(0, hitCd - dt);
  if(justT>0) justT -= dt;
  const u = Math.max(0, Math.min(1, plane.position.z / GOAL));
  if(theme.id==='eden'){
    sky.set(0xf0d7a8);
    scene.background = sky;
    fog.color.set(0xe8d7b4);
    if(cloudMats) cloudMats.forEach((m,i)=>{ m.color.set(0x3aaa4a).lerp(new THREE.Color(0xf0c14a), u * (0.15 + i * 0.08)); });
    if(fireMat) fireMat.emissiveIntensity = 0.35 + u * 0.8;
    if(warmLight) warmLight.intensity = 0.3 + u * 0.7;
  } else if(theme.id==='noah'){
    const storm = Math.max(0, 1 - u * 2.4);
    sky.set(0x6aa8cc).lerp(new THREE.Color(0x4a6278), storm);
    scene.background = sky;
    fog.color.set(0xc5d8e4).lerp(new THREE.Color(0x8aa0b0), storm);
    rainDrops.forEach((d,i)=>{
      d.visible = storm > 0.08;
      if(!d.visible) return;
      d.position.z = plane.position.z + 6 + (i%9)*3.2;
      d.position.x = plane.position.x + ((i*7)%18) - 9;
      d.position.y -= dt * (10 + (i%4));
      if(d.position.y < 0.4) d.position.y = 8 + (i%5);
    });
  } else if(theme.id==='abr'){
    const dawn = Math.max(0, (u - 0.72) / 0.28);
    sky.set(0x3a4e86).lerp(new THREE.Color(0x8ec8ea), dawn);
    scene.background = sky;
    fog.color.set(0x8a6e78).lerp(new THREE.Color(0xd8e8c0), dawn);
  } else if(theme.id==='joseph'){
    sky.set(0x7ec8ea).lerp(new THREE.Color(0xf0c14a), u * 0.25);
    scene.background = sky;
  } else if(theme.id==='redsea'){
    const shore = Math.max(0, (u - 0.78) / 0.22);
    fog.color.set(0xd7c4a0).lerp(new THREE.Color(0xe8d8b0), shore);
    if(warmLight) warmLight.intensity = 0.4 + Math.sin(clockT * 1.4) * 0.08;
  }

  if(phase==='aim'){
    plane.position.set(aimX * 1.5, 1.65, -pull * 3.4);
    plane.rotation.set(-pull * 0.25, aimX * 0.2, aimX * -0.15);
    const tail = new THREE.Vector3(plane.position.x, plane.position.y + 0.04, plane.position.z - 0.42);
    placeBand(sling.userData.bandL, sling.userData.leftTop, tail);
    placeBand(sling.userData.bandR, sling.userData.rightTop, tail);
  } else if(phase==='glide' || phase==='land'){
    glideT += dt;
    if(phase==='glide' && glideT > 2.4 && hintEl) hintEl.hidden = true;
    let slideX = 0, slideY = 0;
    if(phase==='land'){
      landT += dt;
      vz = Math.max(8, vz - dt * 10);
      const sink = 1.7;
      slideY = sink - plane.position.y;
      plane.position.y += slideY * Math.min(1, dt * 1.5);
      if(landT > 1.7 || plane.position.z >= GOAL + 4) finish(true);
    } else {
      const follow = fingerWorld();
      if(follow){
        const tx = Math.max(-12, Math.min(12, follow.x));
        const ty = Math.max(1.7, Math.min(7.6, follow.y));
        const ease = 1 - Math.exp(-4.2 * dt);
        slideX = tx - plane.position.x;
        slideY = ty - plane.position.y;
        plane.position.x += slideX * ease;
        plane.position.y += slideY * ease;
      } else {
        const up = plane.userData.up || {wings:0,fuel:0};
        const sink = Math.max(0.08, 0.2 - (up.wings||0)*0.025 - (up.fuel||0)*0.01);
        const drop = Math.min(sink * dt, Math.max(0, plane.position.y - 1.5));
        plane.position.y -= drop;
        slideY = -drop;
      }
      if(plane.position.y > 6.2){
        const up = plane.userData.up || {engine:0};
        vz = Math.max(16 + (up.engine||0)*1.2, vz - dt * 1.6);
      }
    }
    plane.position.x = Math.max(-12, Math.min(12, plane.position.x + vx * dt));
    plane.position.y = Math.max(1.5, Math.min(7.8, plane.position.y));
    vx *= Math.max(0, 1 - dt * 2.2);
    plane.position.z += vz * dt;
    const rollT = phase==='land' ? 0 : Math.max(-0.6, Math.min(0.6, -slideX * 0.42));
    const pitchT = phase==='land' ? 0.18 : Math.max(-0.32, Math.min(0.32, -slideY * 0.18));
    plane.rotation.z += (rollT - plane.rotation.z) * Math.min(1, dt * 5);
    plane.rotation.x += (pitchT - plane.rotation.x) * Math.min(1, dt * 5);
    plane.rotation.y += ((phase==='land'?0:Math.max(-0.35, Math.min(0.35, -slideX * 0.12))) - plane.rotation.y) * Math.min(1, dt * 4);
    if(plane.userData.nose && plane.userData.body && plane.userData.body.visible) plane.userData.nose.rotation.y += dt * 2;
    if(phase==='glide' && glideT > 1.1 && plane.position.y <= 1.5 && plane.position.z < GOAL - 40) finish(false);
    if(phase==='glide' && plane.position.z >= GOAL){ phase='land'; landT=0; if(window.SFX) SFX.win(); }
  }

  if(pillar && (theme.id==='eden' || theme.id==='redsea')){
    pillar.position.z = Math.min(GOAL, plane.position.z + (theme.id==='redsea' ? 78 : 120));
    pillar.position.y = 0;
  }

  items.forEach(it=>{
    if(it.kind==='flock'){
      it.mesh.position.y = 4.6 + Math.sin(clockT * 2 + (it.z||0)) * 0.45;
      if(it.mesh.userData && it.mesh.userData.wings){
        const flap = Math.sin(clockT * 12 + (it.z||0)) * 0.6;
        it.mesh.userData.wings[0].rotation.z = flap;
        it.mesh.userData.wings[1].rotation.z = -flap;
      }
    } else if(it.kind==='flutter'){
      it.mesh.position.y = (it.baseY || 2.4) + Math.sin(clockT * 2.4 + (it.z||0)) * 0.35;
      if(it.baseX != null) it.mesh.position.x = it.baseX + Math.sin(clockT * 1.3 + (it.z||0)) * 0.35;
    } else if(it.kind==='dove'){
      it.mesh.position.y = 6.1 + Math.sin(clockT * 2.2) * 0.4;
      it.mesh.position.x = 2.2 + Math.sin(clockT * 0.8) * 1.4;
      if(it.mesh.userData && it.mesh.userData.wings){
        const flap = Math.sin(clockT * 10) * 0.55;
        it.mesh.userData.wings[0].rotation.z = flap;
        it.mesh.userData.wings[1].rotation.z = -flap;
      }
    } else if(it.kind==='sheaf'){
      it.mesh.rotation.x = 0.18 + Math.sin(clockT * 1.4 + (it.z||0) * 0.08) * 0.28;
    } else if(it.kind==='spark'){
      if(it.mesh.material) it.mesh.material.opacity = 0.45 + Math.abs(Math.sin(clockT * 3 + it.mesh.position.z)) * 0.5;
    } else if(it.kind==='cloud'){
      it.mesh.position.x += Math.sin(clockT * 0.2 + it.mesh.position.z) * dt * 0.4;
    } else if(it.kind==='fruit' && !it.got){
      it.mesh.rotation.y += dt * 1.4;
      it.mesh.position.y = it.y + Math.sin(clockT * 2 + it.z) * 0.25;
      if(phase==='glide' || phase==='land'){
        const near = Math.abs(it.z - plane.position.z) < 2.1 && Math.abs(it.x - plane.position.x) < 2.3 && Math.abs(it.mesh.position.y - plane.position.y) < 2.0;
        if(near){
          it.got = 1;
          it.mesh.visible = false;
          blessings += 1;
          if(window.SFX) SFX.coin();
        }
      }
    } else if((it.kind==='tree' || it.kind==='rock') && phase==='glide' && hitCd<=0){
      if(Math.abs(it.z - plane.position.z) < it.r && Math.abs(it.x - plane.position.x) < it.r && plane.position.y < it.h + 0.4){
        const side = Math.sign(plane.position.x - it.x) || 1;
        bump(side);
      }
    }
  });

  const behind = phase==='aim' ? 5.4 : 6.2;
  const above = phase==='aim' ? 1.85 : 2.15;
  camT.set(plane.position.x * 0.62, plane.position.y + above, plane.position.z - behind);
  const k = 1 - Math.exp(-3.5 * dt);
  camera.position.lerp(camT, phase==='aim' ? 1 : k);
  look.set(plane.position.x, plane.position.y + 0.2, plane.position.z + 8);
  if(blob){
    blob.scale.set(1.5, 1, 2.5);
    blob.position.set(plane.position.x - 0.35, 0.2, plane.position.z - 0.7);
  }
  const flying = phase==='glide' || phase==='land';
  if(streaks) streaks.forEach((s,i)=>{
    s.visible = flying;
    if(!flying) return;
    s.position.z -= vz * dt;
    if(s.position.z < plane.position.z - 6) s.position.z = plane.position.z + 10 + (i%4)*3;
    s.position.x = (i%2?1:-1) * (1.1 + (i%3)*0.55);
  });
  if(flying && puffs && puffs.length && clockT % 0.09 < dt){
    const p = puffs[puffN % puffs.length];
    puffN++;
    p.visible = true;
    p.userData.life = 0.7;
    p.position.set(plane.position.x + ((puffN%3)-1)*0.15, plane.position.y + 0.05, plane.position.z - 1.3);
    p.scale.set(1, 1, 1);
    if(p.material) p.material.opacity = 0.7;
  }
  if(puffs) puffs.forEach(p=>{
    if(!p.visible) return;
    p.userData.life -= dt;
    p.position.z -= dt * 2;
    const stretch = 1 + (0.7 - Math.max(0, p.userData.life)) * 2.2;
    p.scale.set(1, 1, stretch);
    if(p.material) p.material.opacity = Math.max(0, p.userData.life);
    if(p.userData.life<=0) p.visible = false;
  });
  camera.lookAt(look);
  if(skyDome) skyDome.position.copy(camera.position);
  paintHud();
  renderer.render(scene, camera);
}

function point(e){
  return {x:e.clientX, y:e.clientY};
}
function fingerWorld(){
  if(!finger || !camera || !plane) return null;
  const w = window.innerWidth || 1, h = window.innerHeight || 1;
  _ndc.set((finger.x / w) * 2 - 1, -(finger.y / h) * 2 + 1, 0.5);
  _ndc.unproject(camera);
  _dir.copy(_ndc).sub(camera.position);
  if(Math.abs(_dir.z) < 1e-4) return null;
  const t = (plane.position.z - camera.position.z) / _dir.z;
  if(t <= 0) return null;
  return {x:camera.position.x + _dir.x * t, y:camera.position.y + _dir.y * t};
}
function onDown(e){
  if(!running || paused || phase==='done') return;
  if(e.cancelable) e.preventDefault();
  if(e.target && e.target.closest && e.target.closest('button,.ui')) return;
  finger = point(e);
  pointer = finger;
  if(phase==='aim') aimOrigin = {x:finger.x, y:finger.y};
  try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
}
function onMove(e){
  if(!finger || !running || paused) return;
  if(e.cancelable) e.preventDefault();
  finger = point(e);
  pointer = finger;
  if(phase==='aim' && aimOrigin){
    const dy = (finger.y - aimOrigin.y) / window.innerHeight;
    const dx = (finger.x - aimOrigin.x) / window.innerWidth;
    pull = Math.max(0, Math.min(1, dy / 0.42));
    aimX = Math.max(-1, Math.min(1, dx / 0.34));
  }
}
function onUp(){
  if(!finger && !aimOrigin) return;
  if(phase==='aim' && pull > 0.18) launch();
  finger = null;
  pointer = null;
  aimOrigin = null;
}

function start(opts){
  opts = opts || {};
  theme = THEMES[opts.theme] || THEMES.eden;
  if(opts.planeSrc) planeSrc = opts.planeSrc;
  const key = theme.id + '|' + planeSrc;
  if(!built || builtKey !== key) build();
  reset();
  running = true;
  canvas.style.display = 'block';
  if(hud) hud.hidden = false;
  resize();
}
function stop(){
  running = false;
  paused = false;
  phase = 'off';
  pointer = null;
  finger = null;
  aimOrigin = null;
  if(canvas) canvas.style.display = 'none';
  if(hud) hud.hidden = true;
}
function pause(){
  if(!running || phase==='done') return;
  paused = true;
  pointer = null;
  finger = null;
  aimOrigin = null;
  if(typeof window.show==='function') window.show('wildpause');
}
function resume(){
  paused = false;
  if(typeof window.show==='function') window.show(null);
}

canvas.addEventListener('pointerdown', onDown, {passive:false});
canvas.addEventListener('pointermove', onMove, {passive:false});
canvas.addEventListener('pointerup', onUp, {passive:false});
canvas.addEventListener('pointercancel', onUp, {passive:false});
canvas.style.touchAction = 'none';
window.addEventListener('resize', resize);

window.Wild = {
  start, stop, frame: step, pause, resume,
  themes: THEMES,
  state(){return {phase, theme:theme.id, z: plane?Math.round(plane.position.z):0, x: plane?Math.round(plane.position.x*10)/10:0, y: plane?Math.round(plane.position.y*10)/10:0, blessings, running}}
};
