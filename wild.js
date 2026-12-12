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
let plane, sling, pillar, fireMat, cloudMats, blob, warmLight;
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
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.07, 0.7), cloth);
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
  g.scale.setScalar(1.35);
  return g;
}

function makePalm(trunkGeo, leafGeo, trunkMat, leafMat){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.15;
  g.add(trunk);
  for(let i=0;i<5;i++){
    const f = new THREE.Mesh(leafGeo, leafMat);
    const a = i * Math.PI * 2 / 5;
    f.position.set(Math.cos(a)*0.55, 2.35, Math.sin(a)*0.55);
    f.rotation.y = -a;
    f.rotation.z = 0.55;
    g.add(f);
  }
  return g;
}

function makeQuail(bodyGeo, wingGeo, beakGeo, bodyMat, wingMat, beakMat){
  const g = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.28, 0.05, 0);
  wingR.position.set(0.28, 0.05, 0);
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.position.set(0, 0.02, 0.38);
  g.add(body, wingL, wingR, beak);
  g.userData.wings = [wingL, wingR];
  return g;
}

function bandMesh(color){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 5), new THREE.MeshBasicMaterial({color}));
  return m;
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
  sky = new THREE.Color(0x8ec8ea);
  scene.background = sky;
  fog = new THREE.Fog(0x8ec8ea, 36, 230);
  scene.fog = fog;
  camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  renderer = new THREE.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'high-performance'});
  if(renderer.outputColorSpace && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0xc6a36a, 1));
  const sun = new THREE.DirectionalLight(0xfff8ea, 0.8);
  sun.position.set(-30, 48, -20);
  scene.add(sun);

  const ground = new THREE.PlaneGeometry(78, 980, 16, 46);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i), z = pos.getZ(i);
    const h = Math.sin(x * 0.16) * 0.55 + Math.sin(z * 0.05) * 0.7 + Math.sin(x * 0.05 + z * 0.09) * 0.35;
    pos.setY(i, h);
    const t = Math.max(0, Math.min(1, (h + 0.4) / 1.6));
    cols[i*3] = 0.72 + t * 0.24;
    cols[i*3+1] = 0.55 + t * 0.28;
    cols[i*3+2] = 0.32 + t * 0.18;
  }
  ground.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  ground.computeVertexNormals();
  const paint = document.createElement('canvas');
  paint.width = paint.height = 256;
  const pg = paint.getContext('2d');
  pg.fillStyle = '#e7c48a';
  pg.fillRect(0, 0, 256, 256);
  for(let i=0;i<90;i++){
    pg.fillStyle = 'rgba('+(210+((i*17)%40))+','+(150+((i*13)%50))+','+(80+((i*9)%40))+','+(0.16+((i%5)*0.06))+')';
    pg.beginPath();
    pg.ellipse((i*47)%256, (i*29)%256, 18+(i%7)*6, 8+(i%4)*5, i, 0, 7);
    pg.fill();
  }
  const sand = new THREE.CanvasTexture(paint);
  sand.wrapS = sand.wrapT = THREE.RepeatWrapping;
  sand.repeat.set(5, 22);
  const dunes = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({map:sand, vertexColors:true}));
  dunes.position.z = 430;
  scene.add(dunes);

  const oasis = new THREE.Mesh(new THREE.CircleGeometry(16, 8), new THREE.MeshLambertMaterial({color:0x7dae5a}));
  oasis.rotation.x = -Math.PI / 2;
  oasis.position.set(0, 0.2, GOAL);
  scene.add(oasis);
  const tentMat = new THREE.MeshLambertMaterial({color:0xf3e2b0});
  const tentGeo = new THREE.ConeGeometry(1.7, 2.3, 6);
  [-6, 6, -2].forEach((x, i)=>{
    const tent = new THREE.Mesh(tentGeo, tentMat);
    tent.position.set(x, 1.15, GOAL + (i===2?6:-4));
    scene.add(tent);
  });

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 2.3, 5);
  const leafGeo = new THREE.BoxGeometry(1.25, 0.06, 0.26);
  const trunkMat = new THREE.MeshLambertMaterial({color:0xc49460});
  const leafMat = new THREE.MeshLambertMaterial({color:0x3f9a4a});
  const rand = rnd(21);
  for(let i=0;i<16;i++){
    const palm = makePalm(trunkGeo, leafGeo, trunkMat, leafMat);
    const side = i % 2 ? 1 : -1;
    const close = i % 5 === 2;
    palm.position.set(side * (close ? 3.4 : 8 + rand() * 6), 0, 80 + i * 38);
    scene.add(palm);
    items.push({kind:'palm', mesh:palm, x:palm.position.x, z:palm.position.z, r:close?1.7:1.5, h:2.6});
  }
  const mesaGeo = new THREE.BoxGeometry(1, 1, 1);
  const mesaMat = new THREE.MeshLambertMaterial({color:0xc4843a});
  for(let i=0;i<8;i++){
    const mesa = new THREE.Mesh(mesaGeo, mesaMat);
    const side = i % 2 ? 1 : -1;
    const s = 2.2 + rand() * 1.6;
    mesa.scale.set(s, 1.4 + rand(), s * 0.8);
    mesa.position.set(side * (11 + rand() * 4), mesa.scale.y * 0.45, 120 + i * 70);
    scene.add(mesa);
    items.push({kind:'mesa', mesh:mesa, x:mesa.position.x, z:mesa.position.z, r:s * 0.7, h:mesa.scale.y});
  }
  const gustGeo = new THREE.ConeGeometry(1.3, 3.6, 6);
  const gustMat = new THREE.MeshLambertMaterial({color:0xe7c48a, transparent:true, opacity:0.38, depthWrite:false});
  for(let i=0;i<7;i++){
    const gust = new THREE.Mesh(gustGeo, gustMat);
    const side = i % 2 ? -1 : 1;
    gust.position.set(side * 4.2, 2.2, 150 + i * 80);
    scene.add(gust);
    items.push({kind:'gust', mesh:gust, x:gust.position.x, z:gust.position.z, dir:side, r:2.4});
  }
  const mannaGeo = new THREE.OctahedronGeometry(0.28, 0);
  const mannaMat = new THREE.MeshLambertMaterial({color:0xf0c14a, emissive:0xe0a030, emissiveIntensity:0.45});
  for(let i=0;i<26;i++){
    const m = new THREE.Mesh(mannaGeo, mannaMat);
    m.position.set(Math.sin(i * 0.85) * 5.5, 3.5 + Math.sin(i * 1.3) * 0.7, 46 + i * 25);
    scene.add(m);
    items.push({kind:'manna', mesh:m, x:m.position.x, y:m.position.y, z:m.position.z, got:0});
  }
  const qBody = new THREE.SphereGeometry(0.32, 6, 5);
  const qWing = new THREE.BoxGeometry(0.45, 0.05, 0.22);
  const qBeak = new THREE.ConeGeometry(0.06, 0.16, 4);
  const qBodyMat = new THREE.MeshLambertMaterial({color:0xc4a06a});
  const qWingMat = new THREE.MeshLambertMaterial({color:0xf6edd4});
  const qBeakMat = new THREE.MeshLambertMaterial({color:0xe09020});
  for(let i=0;i<12;i++){
    const q = makeQuail(qBody, qWing, qBeak, qBodyMat, qWingMat, qBeakMat);
    q.position.set(Math.sin(i * 1.1 + 1) * 7, 5.4, 90 + i * 50);
    scene.add(q);
    items.push({kind:'quail', mesh:q, x:q.position.x, y:q.position.y, z:q.position.z, got:0});
  }

  pillar = new THREE.Group();
  cloudMats = [];
  for(let i=0;i<4;i++){
    const mat = new THREE.MeshLambertMaterial({color:0xfffaf2, transparent:true, opacity:0.72, depthWrite:false});
    cloudMats.push(mat);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.5 + (i%2)*0.4, 7, 6), mat);
    puff.position.y = 6 + i * 2.1;
    pillar.add(puff);
  }
  fireMat = new THREE.MeshLambertMaterial({color:0xffb45a, emissive:0xe07020, emissiveIntensity:0.2, transparent:true, opacity:0.85});
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 6), fireMat);
  fire.position.y = 1.2;
  pillar.add(fire);
  warmLight = new THREE.PointLight(0xffb060, 0.15, 36);
  warmLight.position.y = 3;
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
  blob = new THREE.Mesh(new THREE.CircleGeometry(1.15, 8), new THREE.MeshBasicMaterial({color:0x6a5030, transparent:true, opacity:0.28}));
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
  sling.userData.bandL = bandMesh(0xc4842c);
  sling.userData.bandR = bandMesh(0xf0c14a);
  sling.add(left, right, sling.userData.bandL, sling.userData.bandR);
  scene.add(sling);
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
    if(it.kind==='manna'||it.kind==='quail'){it.got=0; it.mesh.visible=true}
  });
  if(hintEl) hintEl.textContent = 'Pull back and let go';
  if(hintEl) hintEl.hidden = false;
  paintHud();
}

function paintHud(){
  const meters = Math.max(0, Math.floor(plane ? plane.position.z : 0));
  if(distEl) distEl.textContent = meters.toLocaleString('en-US') + ' m';
  if(blessEl) blessEl.textContent = blessings + ' ✨';
  if(subEl) subEl.textContent = 'Wilderness Journey';
}

function launch(){
  phase = 'glide';
  vz = 24 + pull * 12;
  vy = 2.2 + pull * 2.4;
  vx = aimX * 7;
  plane.position.y = 2.4 + pull * 0.6;
  sling.visible = false;
  if(hintEl) hintEl.textContent = 'Slide to steer';
  if(window.SFX) SFX.launch();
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
  const u = Math.max(0, Math.min(1, plane.position.z / GOAL));
  sky.set(0x8ec8ea).lerp(new THREE.Color(0xf0b48a), u * 0.62);
  scene.background = sky;
  fog.color.copy(sky);
  cloudMats.forEach((m,i)=>{ m.color.set(0xfffaf2).lerp(new THREE.Color(0xffd0a0), u * (0.25 + i * 0.1)); });
  if(fireMat) fireMat.emissiveIntensity = 0.15 + u * 1.1;
  if(warmLight) warmLight.intensity = 0.1 + u * 1.3;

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
  pillar.position.y = Math.sin(clockT * 0.8) * 0.15;
  blob.position.set(plane.position.x, 0.25, plane.position.z);

  items.forEach(it=>{
    if(it.kind==='gust'){
      it.mesh.rotation.y += dt * 1.4;
      it.mesh.position.y = 2.1 + Math.sin(clockT * 2 + it.z) * 0.3;
      if(phase==='glide' && Math.abs(it.z - plane.position.z) < it.r && Math.abs(it.x - plane.position.x) < it.r + 0.6) vx += it.dir * 14 * dt;
    } else if(it.kind==='cloud'){
      it.mesh.position.x += Math.sin(clockT * 0.2 + it.mesh.position.z) * dt * 0.4;
    } else if((it.kind==='manna' || it.kind==='quail') && !it.got){
      it.mesh.rotation.y += dt * (it.kind==='manna' ? 1.6 : 0.8);
      it.mesh.position.y = it.y + Math.sin(clockT * 2 + it.z) * 0.25;
      if(it.kind==='quail' && it.mesh.userData.wings){
        const flap = Math.sin(clockT * 10 + it.z) * 0.5;
        it.mesh.userData.wings[0].rotation.z = flap;
        it.mesh.userData.wings[1].rotation.z = -flap;
      }
      if(phase==='glide' || phase==='land'){
        const near = Math.abs(it.z - plane.position.z) < 2.1 && Math.abs(it.x - plane.position.x) < 2.3 && Math.abs(it.mesh.position.y - plane.position.y) < 2.0;
        if(near){
          it.got = 1;
          it.mesh.visible = false;
          blessings += it.kind==='quail' ? 2 : 1;
          if(window.SFX) SFX.coin();
        }
      }
    } else if((it.kind==='palm' || it.kind==='mesa') && phase==='glide' && hitCd<=0){
      if(Math.abs(it.z - plane.position.z) < it.r && Math.abs(it.x - plane.position.x) < it.r && plane.position.y < it.h + 0.4){
        const side = Math.sign(plane.position.x - it.x) || 1;
        bump(side);
      }
    }
  });

  const behind = phase==='aim' ? 8.2 : 9.4;
  const above = phase==='aim' ? 2.8 : 3.3;
  camT.set(plane.position.x * 0.62, plane.position.y + above, plane.position.z - behind);
  const k = 1 - Math.exp(-3.5 * dt);
  camera.position.lerp(camT, phase==='aim' ? 1 : k);
  look.set(plane.position.x, plane.position.y + 0.4, plane.position.z + 16);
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
