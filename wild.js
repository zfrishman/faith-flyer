import * as THREE from './vendor/three.module.js';

const GOAL = 720;
const CRUISE = 4.3;
const canvas = document.getElementById('wildc');
const hud = document.getElementById('wildhud');
const distEl = document.getElementById('wilddist');
const subEl = document.getElementById('wildsub');
const hintEl = document.getElementById('wildhint');
const blessEl = document.getElementById('wildbless');

let renderer, scene, camera, sky, fog;
let plane, sling, pillar, fireMat, cloudMats, blob, warmLight, streaks=[], puffs=[];
let items = [];
let built = false;
let running = false;
let paused = false;
let phase = 'off';
let pull = 0;
let aimX = 0;
let steer = {x:0, y:0};
let pointer = null;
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
  const linen = new THREE.MeshLambertMaterial({color:0xf4e2c4});
  const cloth = new THREE.MeshLambertMaterial({color:0xf7f7f2});
  const gold = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xc4842c, emissiveIntensity:0.35});
  const blue = new THREE.MeshLambertMaterial({color:0x7eb6e0});
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 1.65), linen);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.85), cloth);
  wing.position.set(0, 0.06, 0.08);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.3), cloth);
  tail.position.set(0, 0.08, -0.68);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.34), linen);
  fin.position.set(0, 0.28, -0.7);
  const nose = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gold);
  nose.position.set(0, 0.04, 0.92);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.38), blue);
  canopy.position.set(0, 0.22, 0.12);
  g.add(body, wing, tail, fin, nose, canopy);
  g.userData.nose = nose;
  g.scale.setScalar(1.9);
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
  fog = new THREE.Fog(0x9fd4f0, 36, 230);
  scene.fog = fog;
  camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  renderer = new THREE.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'high-performance'});
  if(renderer.outputColorSpace && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xfff6e4, 0x6aaa4a, 1));
  const sun = new THREE.DirectionalLight(0xfff8ea, 0.8);
  sun.position.set(-46, 24, -12);
  scene.add(sun);

  const ground = new THREE.PlaneGeometry(78, 980, 16, 46);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i), z = pos.getZ(i);
    const h = Math.sin(x * 0.15) * 0.28 + Math.sin(z * 0.04) * 0.22;
    const river = Math.abs(x - Math.sin(z * 0.018) * 8);
    if(river < 4.2){
      pos.setY(i, -0.45);
      cols[i*3] = 0.35; cols[i*3+1] = 0.72; cols[i*3+2] = 0.9;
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
  pg.fillStyle = '#7dae5a';
  pg.fillRect(0, 0, 256, 256);
  const dots = ['#f4a0c0','#f0c14a','#fffaf0','#e24b40','#9dce78'];
  for(let i=0;i<110;i++){
    pg.fillStyle = dots[i % dots.length];
    pg.globalAlpha = 0.35;
    pg.beginPath();
    pg.ellipse((i*47)%256, (i*29)%256, 4+(i%5)*2, 3+(i%3), i, 0, 7);
    pg.fill();
  }
  pg.globalAlpha = 1;
  const sand = new THREE.CanvasTexture(paint);
  sand.wrapS = sand.wrapT = THREE.RepeatWrapping;
  sand.repeat.set(5, 22);
  const dunes = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({map:sand, vertexColors:true}));
  dunes.position.z = 430;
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
  function fruitTree(){
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 2.2;
    const canopy = new THREE.Mesh(canopyGeo, leafMat);
    canopy.position.y = 4.7;
    g.add(trunk, canopy);
    for(let n=0;n<3;n++){
      const bit = new THREE.Mesh(fruitBit, fruitMat);
      const a = n * 2.1;
      bit.position.set(Math.cos(a)*0.75, 4.4, Math.sin(a)*0.75);
      g.add(bit);
    }
    return g;
  }
  for(let i=0;i<14;i++){
    const tree = fruitTree();
    const side = i % 2 ? 1 : -1;
    const close = i % 4 === 1;
    tree.position.set(side * (close ? 3.3 : 8 + rand() * 5), 0, 70 + i * 44);
    scene.add(tree);
    items.push({kind:'tree', mesh:tree, x:tree.position.x, z:tree.position.z, r:close?1.8:1.5, h:6.2});
  }
  const rockGeo = new THREE.BoxGeometry(1, 1, 1);
  const rockMat = new THREE.MeshLambertMaterial({color:0xb7a48a});
  for(let i=0;i<7;i++){
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const side = i % 2 ? 1 : -1;
    const s = 1.6 + rand() * 1.2;
    rock.scale.set(s, 0.7 + rand() * 0.5, s * 0.8);
    rock.position.set(side * (10 + rand() * 3), rock.scale.y * 0.4, 140 + i * 80);
    scene.add(rock);
    items.push({kind:'rock', mesh:rock, x:rock.position.x, z:rock.position.z, r:s * 0.7, h:rock.scale.y + 0.4});
  }
  const wingGeo = new THREE.BoxGeometry(0.42, 0.04, 0.22);
  const bodyGeo = new THREE.SphereGeometry(0.08, 5, 4);
  const wingColors = [0xf4a0c0, 0xf0c14a, 0x7eb6e0, 0xe24b40];
  for(let i=0;i<6;i++){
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
    flock.position.set(side * 4.2, 4.6, 160 + i * 90);
    scene.add(flock);
    items.push({kind:'flock', mesh:flock, x:flock.position.x, z:flock.position.z, dir:side, r:2.5});
  }
  const goldGeo = new THREE.SphereGeometry(0.26, 6, 5);
  const goldMat = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xe0a030, emissiveIntensity:0.5});
  for(let i=0;i<26;i++){
    const m = new THREE.Mesh(goldGeo, goldMat);
    m.position.set(Math.sin(i * 0.85) * 5.5, 3.6 + Math.sin(i * 1.3) * 0.7, 46 + i * 25);
    scene.add(m);
    items.push({kind:'fruit', mesh:m, x:m.position.x, y:m.position.y, z:m.position.z, got:0});
  }
  const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.45, 4);
  const petalGeo = new THREE.SphereGeometry(0.16, 5, 4);
  const stemMat = new THREE.MeshLambertMaterial({color:0x3f8a3a});
  const petalCols = [0xf4a0c0, 0xf0c14a, 0xfffaf0, 0xe24b40, 0xc4a0e8];
  for(let i=0;i<28;i++){
    const flower = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.22;
    const petal = new THREE.Mesh(petalGeo, new THREE.MeshLambertMaterial({color:petalCols[i % petalCols.length]}));
    petal.position.y = 0.5;
    flower.add(stem, petal);
    const side = i % 2 ? 1 : -1;
    flower.position.set(side * (5 + (i % 5)), 0, 40 + i * 24);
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
    lamb.position.set(side * (9 + (i % 3)), 0.35, 100 + i * 70);
    scene.add(lamb);
  }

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
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 920), new THREE.MeshLambertMaterial({color:0x9dce78}));
  lane.rotation.x = -Math.PI/2;
  lane.position.set(0, 0.12, 450);
  scene.add(lane);
  streaks = [];
  const streakGeo = new THREE.BoxGeometry(0.18, 0.04, 2.4);
  const streakMat = new THREE.MeshBasicMaterial({color:0xfff6d8, transparent:true, opacity:0.55});
  for(let i=0;i<10;i++){
    const s = new THREE.Mesh(streakGeo, streakMat);
    s.position.set((i%2?1:-1)*(1.2+(i%3)*0.7), 0.2, i*8);
    s.visible = false;
    scene.add(s);
    streaks.push(s);
  }
  puffs = [];
  const puffGeo = new THREE.SphereGeometry(0.18, 5, 4);
  const puffMat = new THREE.MeshBasicMaterial({color:0xfffaf0, transparent:true, opacity:0.7});
  for(let i=0;i<14;i++){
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
  const speed = document.getElementById('wildspeed');
  if(speed) speed.textContent = (phase==='glide'||phase==='land') ? Math.max(0, Math.round(vz)) + ' glide' : '';
  const chips = document.getElementById('wildchips');
  if(chips) chips.hidden = phase!=='aim';
  const just = document.getElementById('wildjust');
  if(just) just.hidden = justT<=0;
}

function launch(){
  phase = 'glide';
  const sweet = pull>=0.62 && pull<=0.9;
  vz = 24 + pull * 12 + (sweet?10:0);
  vy = 2.2 + pull * 2.4;
  vx = aimX * 7;
  plane.position.y = 2.4 + pull * 0.6;
  sling.visible = false;
  justT = sweet ? 1.35 : 0;
  if(hintEl) hintEl.textContent = 'Slide to steer';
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
  sky.set(0x9fd4f0).lerp(new THREE.Color(0xcfe8a8), u * 0.35);
  scene.background = sky;
  fog.color.copy(sky);
  cloudMats.forEach((m,i)=>{ m.color.set(0x3aaa4a).lerp(new THREE.Color(0xf0c14a), u * (0.15 + i * 0.08)); });
  if(fireMat) fireMat.emissiveIntensity = 0.35 + u * 0.8;
  if(warmLight) warmLight.intensity = 0.3 + u * 0.7;

  if(phase==='aim'){
    plane.position.set(aimX * 1.5, 1.65, -pull * 3.4);
    plane.rotation.set(-pull * 0.25, aimX * 0.2, aimX * -0.15);
    const tail = new THREE.Vector3(plane.position.x, plane.position.y, plane.position.z - 0.7);
    placeBand(sling.userData.bandL, sling.userData.leftTop, tail);
    placeBand(sling.userData.bandR, sling.userData.rightTop, tail);
  } else if(phase==='glide' || phase==='land'){
    glideT += dt;
    if(phase==='glide' && glideT > 2.4 && hintEl) hintEl.hidden = true;
    if(phase==='land'){
      landT += dt;
      steer.x *= 0.9;
      steer.y = -0.35;
      vz = Math.max(8, vz - dt * 10);
      if(landT > 1.7 || plane.position.z >= GOAL + 4) finish(true);
    } else {
      const wantY = CRUISE + steer.y * 2.1;
      vy += (wantY - plane.position.y) * 2.1 * dt;
      vy *= Math.max(0, 1 - dt * 1.4);
      const wantVx = steer.x * 11;
      vx += (wantVx - vx) * Math.min(1, dt * 3.2);
      vz = 30;
    }
    plane.position.x = Math.max(-15, Math.min(15, plane.position.x + vx * dt));
    plane.position.y = Math.max(1.45, Math.min(8.2, plane.position.y + vy * dt));
    plane.position.z += vz * dt;
    const rollT = phase==='land' ? 0 : -steer.x * 0.6;
    const pitchT = phase==='land' ? 0.2 : -steer.y * 0.28;
    plane.rotation.z += (rollT - plane.rotation.z) * Math.min(1, dt * 5);
    plane.rotation.x += (pitchT - plane.rotation.x) * Math.min(1, dt * 5);
    plane.rotation.y += ((phase==='land'?0:-steer.x * 0.35) - plane.rotation.y) * Math.min(1, dt * 4);
    if(plane.userData.nose) plane.userData.nose.rotation.y += dt * 2;
    if(phase==='glide' && glideT > 1.1 && plane.position.y <= 1.5 && plane.position.z < GOAL - 40) finish(false);
    if(phase==='glide' && plane.position.z >= GOAL - 18){ phase='land'; landT=0; if(window.SFX) SFX.win(); }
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
      if(phase==='glide' && Math.abs(it.z - plane.position.z) < it.r && Math.abs(it.x - plane.position.x) < it.r + 0.6 && Math.abs(it.mesh.position.y - plane.position.y) < 2.2) vx += it.dir * 14 * dt;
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
    p.userData.life = 0.55;
    p.position.set(plane.position.x, plane.position.y, plane.position.z - 1.1);
    p.scale.setScalar(1);
  }
  if(puffs) puffs.forEach(p=>{
    if(!p.visible) return;
    p.userData.life -= dt;
    p.position.z -= vz * dt * 0.15;
    p.scale.setScalar(1 + (0.55 - p.userData.life));
    if(p.material) p.material.opacity = Math.max(0, p.userData.life);
    if(p.userData.life<=0) p.visible = false;
  });
  camera.lookAt(look);
  paintHud();
  renderer.render(scene, camera);
}

function point(e){
  return {x:e.clientX, y:e.clientY};
}
function onDown(e){
  if(!running || paused || phase==='done') return;
  if(e.target && e.target.closest && e.target.closest('button,.ui')) return;
  pointer = point(e);
  if(phase==='glide'){
    steer.x = (pointer.x / window.innerWidth - 0.5) * 2;
    steer.y = (0.5 - pointer.y / window.innerHeight) * 2;
  }
  try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
}
function onMove(e){
  if(!pointer || !running || paused) return;
  const p = point(e);
  if(phase==='aim'){
    const dy = (p.y - pointer.y) / window.innerHeight;
    const dx = (p.x - pointer.x) / window.innerWidth;
    pull = Math.max(0, Math.min(1, dy / 0.42));
    aimX = Math.max(-1, Math.min(1, dx / 0.34));
  } else if(phase==='glide'){
    steer.x = Math.max(-1, Math.min(1, (p.x / window.innerWidth - 0.5) * 2));
    steer.y = Math.max(-1, Math.min(1, (0.5 - p.y / window.innerHeight) * 2));
  }
}
function onUp(){
  if(!pointer) return;
  if(phase==='aim' && pull > 0.18) launch();
  else if(phase==='glide'){ steer.x = 0; steer.y = 0; }
  pointer = null;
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
  if(canvas) canvas.style.display = 'none';
  if(hud) hud.hidden = true;
}
function pause(){
  if(!running || phase==='done') return;
  paused = true;
  pointer = null;
  steer.x = 0; steer.y = 0;
  if(typeof window.show==='function') window.show('wildpause');
}
function resume(){
  paused = false;
  if(typeof window.show==='function') window.show(null);
}

canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onUp);
window.addEventListener('resize', resize);

window.Wild = {
  start, stop, frame: step, pause, resume,
  state(){return {phase, z: plane?plane.position.z:0, blessings, running}}
};
