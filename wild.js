import * as THREE from './vendor/three.module.js';

const GOAL = 1000;
const CRUISE = 4.3;
const canvas = document.getElementById('wildc');
const hud = document.getElementById('wildhud');
const distEl = document.getElementById('wilddist');
const subEl = document.getElementById('wildsub');
const hintEl = document.getElementById('wildhint');
const blessEl = document.getElementById('wildbless');

let renderer, scene, camera, sky, fog;
let plane, sling, pillar, fireMat, cloudMats, blob, warmLight, streaks=[], puffs=[], skyDome;
let items = [];
let built = false;
let running = false;
let paused = false;
let phase = 'off';
let pull = 0;
let aimX = 0;
let steer = {x:0, y:0};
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
const camT = new THREE.Vector3();
const look = new THREE.Vector3();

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

function makePlane(){
  const g = new THREE.Group();
  const cream = new THREE.MeshLambertMaterial({color:0xf4e2c0});
  const wingTop = new THREE.MeshLambertMaterial({color:0xfff6dc});
  const wingUnder = new THREE.MeshLambertMaterial({color:0xd7c09a});
  const leaf = new THREE.MeshLambertMaterial({color:0x3aaa4a});
  const vine = new THREE.MeshLambertMaterial({color:0x2f7a3a});
  const gold = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xc4842c, emissiveIntensity:0.3});
  const wood = new THREE.MeshLambertMaterial({color:0x8a5a32});
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.92, 12), cream);
  fuse.rotation.x = Math.PI/2;
  fuse.position.z = 0.02;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({color:0xe7d0a4}));
  belly.scale.set(1, 0.72, 1.8);
  belly.position.set(0, -0.02, -0.02);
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
    const w = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.28), wingTop);
    const under = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.03, 0.22), wingUnder);
    under.position.y = -0.04;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.02, 0.06), leaf);
    edge.position.set(0, 0.02, 0.12);
    w.add(top, under, edge);
    w.position.set(sign * 0.52, 0.03, 0.02);
    w.rotation.y = -sign * 0.22;
    w.rotation.z = sign * 0.12;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), vine);
    tip.scale.set(1.2, 0.45, 0.8);
    tip.position.set(sign * 0.9, 0.05, -0.06);
    g.add(tip);
    return w;
  }
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.2), leaf);
  fin.position.set(0, 0.18, -0.4);
  function stab(sign){
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.14), wingTop);
    s.position.set(sign * 0.18, 0.04, -0.38);
    s.rotation.y = -sign * 0.2;
    return s;
  }
  g.add(fuse, belly, nose, prop, wing(-1), wing(1), fin, stab(-1), stab(1));
  g.userData.nose = prop;
  g.scale.setScalar(1);
  return g;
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

function build(){
  scene = new THREE.Scene();
  sky = new THREE.Color(0x9fd4f0);
  scene.background = sky;
  fog = new THREE.Fog(0xe7dcc0, 32, 190);
  scene.fog = fog;
  camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  renderer = new THREE.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'high-performance'});
  if(renderer.outputColorSpace && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xfff1d2, 0x6a9a48, 1.05));
  const sun = new THREE.DirectionalLight(0xffd7a0, 1.05);
  sun.position.set(-46, 24, -12);
  scene.add(sun);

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
      const spark = brook < 1.6 ? 0.15 : 0;
      cols[i*3] = 0.32 + spark; cols[i*3+1] = 0.68; cols[i*3+2] = 0.88;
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
    pg.lineCap = 'round';
    pg.beginPath();
    const x0=(i*19)%256, y0=(i*23)%256;
    pg.moveTo(x0, y0);
    pg.quadraticCurveTo(x0+18, y0-6, x0+34, y0+3);
    pg.stroke();
  }
  const dots = ['#f4a0c0','#f0c14a','#fffaf0','#e24b40'];
  for(let i=0;i<40;i++){
    pg.fillStyle = dots[i % dots.length];
    pg.globalAlpha = 0.55;
    pg.beginPath();
    pg.arc((i*37)%256, (i*29)%256, 2.2, 0, 7);
    pg.fill();
  }
  pg.globalAlpha = 1;
  const sand = new THREE.CanvasTexture(paint);
  sand.wrapS = sand.wrapT = THREE.RepeatWrapping;
  sand.repeat.set(5, 22);
  const dunes = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({map:sand, vertexColors:true}));
  dunes.position.z = 620;
  scene.add(dunes);

  const oasis = new THREE.Mesh(new THREE.CircleGeometry(16, 8), new THREE.MeshLambertMaterial({color:0x8fce6a}));
  oasis.rotation.x = -Math.PI / 2;
  oasis.position.set(0, 0.2, GOAL);
  scene.add(oasis);
  const rand = rnd(21);
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 4.4, 5);
  const canopyGeo = new THREE.SphereGeometry(1.35, 6, 5);
  const fruitBit = new THREE.SphereGeometry(0.16, 5, 4);
  const trunkMat = new THREE.MeshLambertMaterial({color:0x8a5a32});
  const leafMat = new THREE.MeshLambertMaterial({color:0x3f9a4a});
  const fruitMat = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xe09020, emissiveIntensity:0.35});
  const leafShades = [0x2f7a3a, 0x3f9a4a, 0x7dae5a].map(c=>new THREE.MeshLambertMaterial({color:c}));
  function fruitTree(){
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 2.2;
    g.add(trunk);
    leafShades.forEach((mat, n)=>{
      const canopy = new THREE.Mesh(canopyGeo, mat);
      canopy.position.set((n-1)*0.4, 4.15 + n*0.38, (n%2)*0.2);
      canopy.scale.setScalar(1.08 - n*0.12);
      g.add(canopy);
    });
    for(let n=0;n<6;n++){
      const bit = new THREE.Mesh(fruitBit, fruitMat);
      const a = n * Math.PI / 3;
      bit.position.set(Math.cos(a)*0.85, 4.3 + (n%2)*0.35, Math.sin(a)*0.85);
      g.add(bit);
    }
    return g;
  }
  for(let i=0;i<18;i++){
    const tree = fruitTree();
    const side = i % 2 ? 1 : -1;
    const close = i % 4 === 1;
    tree.position.set(side * (close ? 3.6 : 7 + rand() * 3.5), 0, 80 + i * 50);
    scene.add(tree);
    items.push({kind:'tree', mesh:tree, x:tree.position.x, z:tree.position.z, r:close?1.8:1.5, h:6.2});
  }
  const rockGeo = new THREE.BoxGeometry(1, 1, 1);
  const rockMat = new THREE.MeshLambertMaterial({color:0xb7a48a});
  for(let i=0;i<9;i++){
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const side = i % 2 ? 1 : -1;
    const s = 1.6 + rand() * 1.2;
    rock.scale.set(s, 0.7 + rand() * 0.5, s * 0.8);
    rock.position.set(side * (9 + rand() * 2), rock.scale.y * 0.4, 160 + i * 90);
    scene.add(rock);
    items.push({kind:'rock', mesh:rock, x:rock.position.x, z:rock.position.z, r:s * 0.7, h:rock.scale.y + 0.4});
  }
  const wingGeo = new THREE.BoxGeometry(0.42, 0.04, 0.22);
  const bodyGeo = new THREE.SphereGeometry(0.08, 5, 4);
  const wingColors = [0xf4a0c0, 0xf0c14a, 0x7eb6e0, 0xe24b40];
  for(let i=0;i<10;i++){
    const flock = new THREE.Group();
    const wingMat = new THREE.MeshLambertMaterial({color:wingColors[i % wingColors.length]});
    const bodyMat = new THREE.MeshLambertMaterial({color:0x5a3b16});
    for(let n=0;n<3;n++){
      const b = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const L = new THREE.Mesh(wingGeo, wingMat);
      const R = new THREE.Mesh(wingGeo, wingMat);
      L.position.x = -0.22; R.position.x = 0.22;
      b.add(body, L, R);
      b.userData.wings = [L, R];
      b.position.set((n-1)*0.7, n*0.2, 0);
      flock.add(b);
    }
    const side = i % 2 ? -1 : 1;
    flock.position.set(side * 3.2, 5.2, 120 + i * 85);
    scene.add(flock);
    items.push({kind:'flock', mesh:flock, x:flock.position.x, z:flock.position.z, dir:side, r:2.5});
  }
  const goldGeo = new THREE.SphereGeometry(0.26, 6, 5);
  const goldMat = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xe0a030, emissiveIntensity:0.5});
  for(let i=0;i<34;i++){
    const m = new THREE.Mesh(goldGeo, goldMat);
    m.position.set(Math.sin(i * 0.85) * 4.2, 3.6 + Math.sin(i * 1.3) * 0.7, 50 + i * 28);
    scene.add(m);
    items.push({kind:'fruit', mesh:m, x:m.position.x, y:m.position.y, z:m.position.z, got:0});
  }
  const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.45, 4);
  const petalGeo = new THREE.SphereGeometry(0.16, 5, 4);
  const stemMat = new THREE.MeshLambertMaterial({color:0x3f8a3a});
  const petalCols = [0xf4a0c0, 0xf0c14a, 0xfffaf0, 0xe24b40, 0xc4a0e8];
  for(let i=0;i<36;i++){
    const flower = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.22;
    const petalMat = new THREE.MeshLambertMaterial({color:petalCols[i % petalCols.length]});
    const center = new THREE.Mesh(petalGeo, petalMat);
    center.position.y = 0.5;
    flower.add(stem, center);
    for(let n=0;n<4;n++){
      const petal = new THREE.Mesh(petalGeo, petalMat);
      const a = n * Math.PI / 2;
      petal.position.set(Math.cos(a)*0.16, 0.48, Math.sin(a)*0.16);
      petal.scale.setScalar(0.65);
      flower.add(petal);
    }
    const side = i % 2 ? 1 : -1;
    flower.position.set(side * (3.2 + (i % 4) * 0.8), 0, 36 + i * 27);
    scene.add(flower);
  }
  const wool = new THREE.MeshLambertMaterial({color:0xf7f4ee});
  const lambBody = new THREE.SphereGeometry(0.45, 6, 5);
  const lambHead = new THREE.SphereGeometry(0.22, 5, 4);
  for(let i=0;i<8;i++){
    const lamb = new THREE.Group();
    const body = new THREE.Mesh(lambBody, wool);
    body.scale.set(1.15, 0.75, 0.9);
    const head = new THREE.Mesh(lambHead, wool);
    head.position.set(0, 0.28, 0.42);
    lamb.add(body, head);
    const side = i % 2 ? 1 : -1;
    lamb.position.set(side * (3.4 + (i % 3) * 0.7), 0.35, 70 + i * 110);
    scene.add(lamb);
  }
  const fur = new THREE.MeshLambertMaterial({color:0xc4843a});
  const deerBody = new THREE.SphereGeometry(0.42, 6, 5);
  const deerHead = new THREE.SphereGeometry(0.16, 5, 4);
  const deerLeg = new THREE.CylinderGeometry(0.04, 0.04, 0.42, 4);
  for(let i=0;i<6;i++){
    const deer = new THREE.Group();
    const body = new THREE.Mesh(deerBody, fur);
    body.scale.set(1.35, 0.7, 0.85);
    body.position.y = 0.72;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.38, 5), fur);
    neck.position.set(0, 1.05, 0.32);
    neck.rotation.x = 0.45;
    const head = new THREE.Mesh(deerHead, fur);
    head.position.set(0, 1.28, 0.48);
    deer.add(body, neck, head);
    [[-0.18,0.22],[0.18,0.22],[-0.18,-0.18],[0.18,-0.18]].forEach(([x,z])=>{
      const leg = new THREE.Mesh(deerLeg, fur);
      leg.position.set(x, 0.28, z);
      deer.add(leg);
    });
    const side = i===1 ? -1 : 1;
    deer.position.set((i%2?1:-1) * (4.2 + (i%3)*0.6), 0, 140 + i * 140);
    scene.add(deer);
  }
  const cream = new THREE.MeshLambertMaterial({color:0xfffaf2});
  const bunnyBody = new THREE.SphereGeometry(0.22, 6, 5);
  const bunnyEar = new THREE.CylinderGeometry(0.03, 0.045, 0.28, 4);
  for(let i=0;i<8;i++){
    const bun = new THREE.Group();
    const body = new THREE.Mesh(bunnyBody, cream);
    body.scale.set(1.2, 0.8, 1);
    body.position.y = 0.2;
    const earL = new THREE.Mesh(bunnyEar, cream);
    const earR = new THREE.Mesh(bunnyEar, cream);
    earL.position.set(-0.07, 0.48, 0.05);
    earR.position.set(0.07, 0.48, 0.05);
    bun.add(body, earL, earR);
    bun.position.set((i%2?1:-1)*(3.1+(i%3)*0.5), 0, 110 + i * 110);
    scene.add(bun);
  }
  const duckBody = new THREE.SphereGeometry(0.2, 6, 5);
  const duckHead = new THREE.SphereGeometry(0.1, 5, 4);
  const beak = new THREE.MeshLambertMaterial({color:0xf0c14a});
  const white = new THREE.MeshLambertMaterial({color:0xf7f4ee});
  for(let i=0;i<8;i++){
    const z = 90 + i * 110;
    const duck = new THREE.Group();
    const body = new THREE.Mesh(duckBody, white);
    body.scale.set(1.3, 0.7, 1);
    body.position.y = 0.16;
    const head = new THREE.Mesh(duckHead, white);
    head.position.set(0, 0.32, 0.16);
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.1), beak);
    bill.position.set(0, 0.3, 0.26);
    duck.add(body, head, bill);
    duck.position.set(Math.sin(z * 0.018) * 8 + 1.6, 0.05, z);
    scene.add(duck);
  }
  const butWing = new THREE.BoxGeometry(0.22, 0.02, 0.12);
  const butBody = new THREE.SphereGeometry(0.04, 4, 4);
  const butCols = [0xf4a0c0, 0xf0c14a, 0x7eb6e0, 0xe8f0a0];
  for(let i=0;i<8;i++){
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({color:butCols[i%butCols.length]});
    const dark = new THREE.MeshLambertMaterial({color:0x5a3b16});
    for(let n=0;n<2;n++){
      const b = new THREE.Group();
      const body = new THREE.Mesh(butBody, dark);
      const L = new THREE.Mesh(butWing, mat);
      const R = new THREE.Mesh(butWing, mat);
      L.position.x = -0.12; R.position.x = 0.12;
      b.add(body, L, R);
      b.userData.wings = [L, R];
      b.position.x = (n-0.5)*0.45;
      g.add(b);
    }
    g.position.set((i%2?1:-1)*2.8, 3.1, 150 + i * 100);
    scene.add(g);
    items.push({kind:'flutter', mesh:g, z:g.position.z});
  }
  const tawny = new THREE.MeshLambertMaterial({color:0xe0a24a});
  const lion = new THREE.Group();
  const lionBody = new THREE.Mesh(new THREE.SphereGeometry(0.55, 7, 6), tawny);
  lionBody.scale.set(1.5, 0.55, 0.9);
  lionBody.position.y = 0.32;
  const lionHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), tawny);
  lionHead.position.set(0, 0.42, 0.55);
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.36, 6, 5), new THREE.MeshLambertMaterial({color:0xc4843a}));
  mane.scale.y = 0.7;
  mane.position.copy(lionHead.position);
  const restLamb = new THREE.Group();
  const rb = new THREE.Mesh(lambBody, wool);
  rb.scale.set(0.7, 0.45, 0.6);
  rb.position.y = 0.18;
  const rh = new THREE.Mesh(lambHead, wool);
  rh.scale.setScalar(0.7);
  rh.position.set(0.15, 0.32, 0.2);
  restLamb.add(rb, rh);
  restLamb.position.set(0.95, 0, 0.1);
  lion.add(lionBody, mane, lionHead, restLamb);
  lion.position.set(4.4, 0, 430);
  scene.add(lion);
  const gray = new THREE.MeshLambertMaterial({color:0xb7b1a6});
  const elephant = new THREE.Group();
  const eBody = new THREE.Mesh(new THREE.SphereGeometry(0.7, 7, 6), gray);
  eBody.scale.set(1.15, 0.85, 1.3);
  eBody.position.y = 0.85;
  const eHead = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 5), gray);
  eHead.position.set(0, 1.15, 0.7);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.55, 5), gray);
  trunk.position.set(0, 0.85, 1.0);
  trunk.rotation.x = 0.7;
  const ear = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 4), gray);
  ear.scale.set(0.35, 1, 0.7);
  ear.position.set(0.32, 1.2, 0.55);
  const ear2 = ear.clone();
  ear2.position.x = -0.32;
  elephant.add(eBody, eHead, trunk, ear, ear2);
  [[-0.28,0.35],[0.28,0.35],[-0.28,-0.25],[0.28,-0.25]].forEach(([x,z])=>{
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.7, 5), gray);
    leg.position.set(x, 0.35, z);
    elephant.add(leg);
  });
  elephant.position.set(-5.2, 0, 690);
  scene.add(elephant);
  const spot = new THREE.MeshLambertMaterial({color:0xd7b07a});
  const giraffe = new THREE.Group();
  const gBody = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), spot);
  gBody.scale.set(1.2, 0.75, 1.5);
  gBody.position.y = 0.85;
  const gNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.3, 5), spot);
  gNeck.position.set(0, 1.7, 0.35);
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), spot);
  gHead.position.set(0, 2.4, 0.48);
  giraffe.add(gBody, gNeck, gHead);
  [[-0.16,0.2],[0.16,0.2],[-0.16,-0.25],[0.16,-0.25]].forEach(([x,z])=>{
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 4), spot);
    leg.position.set(x, 0.4, z);
    giraffe.add(leg);
  });
  giraffe.position.set(5.4, 0, 260);
  scene.add(giraffe);
  for(let i=0;i<22;i++){
    const z = 30 + i * 46;
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.1, 4, 3), new THREE.MeshBasicMaterial({color:0xfff6c8, transparent:true, opacity:0.9}));
    spark.position.set(Math.sin(z * 0.018) * 8, 0.2, z);
    scene.add(spark);
    items.push({kind:'spark', mesh:spark});
  }
  const hillGeo = new THREE.SphereGeometry(1, 8, 6);
  [[-30, 40, 18, 5, 0x7dae5a],[32, 90, 16, 4.2, 0x8fce78],[-36, 180, 22, 6, 0x6a9a58],[34, 260, 20, 5, 0x9ec8c0],[-28, 420, 24, 6.5, 0x8fb8a0],[30, 560, 18, 4.5, 0xb7d0c8],[-34, 760, 22, 5.5, 0x7dae6a],[32, 960, 20, 5, 0xa8c8b0]].forEach(([x,z,w,h,col])=>{
    const hill = new THREE.Mesh(hillGeo, new THREE.MeshLambertMaterial({color:col}));
    hill.scale.set(w, h, w*0.55);
    hill.position.set(x, h*0.25, z);
    scene.add(hill);
  });
  const skyPaint = document.createElement('canvas');
  skyPaint.width = 32; skyPaint.height = 256;
  const sg = skyPaint.getContext('2d');
  const skyGrad = sg.createLinearGradient(0,0,0,256);
  skyGrad.addColorStop(0, '#8ec8ea');
  skyGrad.addColorStop(0.42, '#f3d7a4');
  skyGrad.addColorStop(1, '#f6e2b8');
  sg.fillStyle = skyGrad;
  sg.fillRect(0,0,32,256);
  sg.fillStyle = 'rgba(255,250,242,0.62)';
  for(let i=0;i<7;i++){
    sg.beginPath();
    sg.ellipse(6+(i%4)*7, 36+i*14, 12, 5, 0, 0, 7);
    sg.fill();
  }
  const skyMap = new THREE.CanvasTexture(skyPaint);
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(160, 14, 10), new THREE.MeshBasicMaterial({map:skyMap, side:THREE.BackSide, depthWrite:false}));
  scene.add(skyDome);

  pillar = new THREE.Group();
  cloudMats = [];
  const lifeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 5.2, 6), trunkMat);
  lifeTrunk.position.y = 2.6;
  pillar.add(lifeTrunk);
  for(let i=0;i<3;i++){
    const mat = new THREE.MeshLambertMaterial({color:0x3aaa4a});
    cloudMats.push(mat);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.3 + i * 0.25, 6, 5), mat);
    puff.position.set((i-1)*0.7, 5.4 + (i%2)*0.3, 0);
    pillar.add(puff);
  }
  fireMat = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xe0a030, emissiveIntensity:0.4});
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), fireMat);
  glow.position.y = 5.6;
  pillar.add(glow);
  warmLight = new THREE.PointLight(0xffe08a, 0.35, 28);
  warmLight.position.y = 5;
  pillar.add(warmLight);
  pillar.position.set(0, 0, 110);
  scene.add(pillar);

  for(let i=0;i<5;i++){
    const c = new THREE.Mesh(new THREE.SphereGeometry(3 + i, 6, 5), new THREE.MeshLambertMaterial({color:0xfffaf4, transparent:true, opacity:0.35, depthWrite:false}));
    c.position.set((i-2) * 14, 14 + (i%2)*3, 80 + i * 120);
    scene.add(c);
    items.push({kind:'cloud', mesh:c});
  }

  plane = makePlane();
  scene.add(plane);
  blob = new THREE.Mesh(new THREE.CircleGeometry(1.15, 8), new THREE.MeshBasicMaterial({color:0x2d6a34, transparent:true, opacity:0.28}));
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);

  sling = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 2.6, 5);
  const postMat = new THREE.MeshLambertMaterial({color:0x8a5a2a});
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
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1240), new THREE.MeshLambertMaterial({color:0x9dce78}));
  lane.rotation.x = -Math.PI/2;
  lane.position.set(0, 0.12, 600);
  scene.add(lane);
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
  const puffMat = new THREE.MeshBasicMaterial({color:0xffe7a8, transparent:true, opacity:0.75});
  for(let i=0;i<12;i++){
    const p = new THREE.Mesh(puffGeo, puffMat.clone());
    p.visible = false;
    p.userData.life = 0;
    scene.add(p);
    puffs.push(p);
  }
  built = true;
  resize();
}

function reset(){
  phase = 'aim';
  paused = false;
  pull = 0;
  aimX = 0;
  steer.x = 0;
  steer.y = 0;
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
  if(subEl) subEl.textContent = '3-D Garden of Eden';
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
  if(typeof window.wildFinish==='function') window.wildFinish(!!won, meters, blessings);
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
  sky.set(0xf0d7a8);
  scene.background = sky;
  fog.color.set(0xe8d7b4);
  cloudMats.forEach((m,i)=>{ m.color.set(0x3aaa4a).lerp(new THREE.Color(0xf0c14a), u * (0.15 + i * 0.08)); });
  if(fireMat) fireMat.emissiveIntensity = 0.35 + u * 0.8;
  if(warmLight) warmLight.intensity = 0.3 + u * 0.7;

  if(phase==='aim'){
    plane.position.set(aimX * 1.5, 1.65, -pull * 3.4);
    plane.rotation.set(-pull * 0.25, aimX * 0.2, aimX * -0.15);
    const sc = plane.scale.x || 1;
    const tail = new THREE.Vector3(plane.position.x, plane.position.y + 0.04*sc, plane.position.z - 0.42*sc);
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
        slideX = 0;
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
    if(plane.userData.nose) plane.userData.nose.rotation.y += dt * 2;
    if(phase==='glide' && glideT > 1.1 && plane.position.y <= 1.5 && plane.position.z < GOAL - 40) finish(false);
    if(phase==='glide' && plane.position.z >= GOAL){ phase='land'; landT=0; if(window.SFX) SFX.win(); }
  }

  pillar.position.z = Math.min(GOAL, plane.position.z + 120);
  pillar.position.y = 0;

  items.forEach(it=>{
    if(it.kind==='flock'){
      it.mesh.position.y = 4.6 + Math.sin(clockT * 2 + it.z) * 0.45;
      it.mesh.traverse(o=>{
        if(o.userData && o.userData.wings){
          const flap = Math.sin(clockT * 12 + it.z) * 0.6;
          o.userData.wings[0].rotation.z = flap;
          o.userData.wings[1].rotation.z = -flap;
        }
      });
      } else if(it.kind==='flutter'){
      it.mesh.position.y = 3.1 + Math.sin(clockT * 2.4 + it.z) * 0.35;
      it.mesh.traverse(o=>{
        if(o.userData && o.userData.wings){
          const flap = Math.sin(clockT * 14 + it.z) * 0.7;
          o.userData.wings[0].rotation.z = flap;
          o.userData.wings[1].rotation.z = -flap;
        }
      });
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

function start(){
  if(!built) build();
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
  steer.x = 0; steer.y = 0;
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
  state(){return {phase, z: plane?Math.round(plane.position.z):0, x: plane?Math.round(plane.position.x*10)/10:0, y: plane?Math.round(plane.position.y*10)/10:0, blessings, running}}
};
