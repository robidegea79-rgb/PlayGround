import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const pitchWidth = 36;
const pitchDepth = 22;

let running = false;
let goalCelebration = 0;
let aiShotCooldown = 0;
let kickCharge = 0;
let remaining = 300;
let homeScore = 0;
let awayScore = 0;
let muted = false;
let simTime = 0;

const keys = new Set();
const touchMove = { x: 0, z: 0 };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd9a36f);
scene.fog = new THREE.FogExp2(0xd9a36f, 0.012);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 260);
camera.position.set(0, 30, 38);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('game-root').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffe1ba, 0x5a6142, 2.2));
const sun = new THREE.DirectionalLight(0xffc184, 3.2);
sun.position.set(-22, 32, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -28;
sun.shadow.camera.right = 28;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -24;
sun.shadow.bias = -0.0002;
scene.add(sun);

const materials = {
  grass: new THREE.MeshStandardMaterial({ color: 0x4f7441, roughness: 0.95 }),
  dirt: new THREE.MeshStandardMaterial({ color: 0x9b7049, roughness: 1 }),
  line: new THREE.MeshStandardMaterial({ color: 0xe9dfc2, roughness: 0.8 }),
  bamboo: new THREE.MeshStandardMaterial({ color: 0xd2b66b, roughness: 0.75 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x70422d, roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x8c5033, roughness: 0.9 }),
};

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Ground and pitch
scene.add(mesh(new THREE.PlaneGeometry(100, 100), materials.dirt, 0, -0.03, 0));
scene.children.at(-1).rotation.x = -Math.PI / 2;
const pitch = mesh(new THREE.BoxGeometry(pitchWidth, 0.08, pitchDepth), materials.grass, 0, 0, 0);
pitch.receiveShadow = true;
pitch.castShadow = false;
scene.add(pitch);

// Field stripes and boundary lines
for (let i = 0; i < 12; i++) {
  const stripe = mesh(new THREE.BoxGeometry(3, 0.025, pitchDepth), i % 2 ? new THREE.MeshStandardMaterial({ color: 0x587d49, roughness: 1 }) : materials.grass, -16.5 + i * 3, 0.055, 0);
  stripe.castShadow = false;
  scene.add(stripe);
}
for (const [x, z, w, d] of [
  [-17.75, 0, 0.08, 22], [17.75, 0, 0.08, 22], [0, -10.75, 36, 0.08], [0, 10.75, 36, 0.08]
]) scene.add(mesh(new THREE.BoxGeometry(w, 0.04, d), materials.line, x, 0.07, z));
const centerLine = mesh(new THREE.BoxGeometry(0.08, 0.04, pitchDepth), materials.line, 0, 0.08, 0);
scene.add(centerLine);
const centerRing = mesh(new THREE.RingGeometry(2.7, 2.78, 48), materials.line, 0, 0.09, 0);
centerRing.rotation.x = -Math.PI / 2;
scene.add(centerRing);

// Goals
function makeGoal(x, direction) {
  const g = new THREE.Group();
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.11, 3.2, 8);
  for (const z of [-2.15, 2.15]) {
    g.add(mesh(poleGeo, materials.bamboo, x, 1.6, z));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.3, 8), materials.bamboo, x, 3.2, 0).rotateZ(Math.PI / 2));
  const net = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2, 6, 8), new THREE.MeshStandardMaterial({ color: 0xdacb98, transparent: true, opacity: 0.28, side: THREE.DoubleSide, wireframe: true }));
  net.position.set(x - direction * 0.9, 1.6, 0);
  net.rotation.y = direction * Math.PI / 2;
  g.add(net);
  scene.add(g);
}
makeGoal(-18.15, -1);
makeGoal(18.15, 1);

// Village houses
function house(x, z, scale = 1, rotation = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotation;
  g.scale.setScalar(scale);
  const body = mesh(new THREE.BoxGeometry(5.4, 3.2, 4.2), new THREE.MeshStandardMaterial({ color: 0x8d744f, roughness: 1 }), 0, 1.6, 0);
  g.add(body);
  const roof = mesh(new THREE.ConeGeometry(4.25, 2.1, 4), materials.roof, 0, 4, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  for (const dx of [-1.7, 1.7]) {
    const window = mesh(new THREE.BoxGeometry(0.06, 1.1, 0.9), new THREE.MeshStandardMaterial({ color: 0xf3b75f, emissive: 0x553018, emissiveIntensity: 0.35 }), dx, 1.7, 2.12);
    g.add(window);
  }
  scene.add(g);
}
house(-25, -20, 1.15, 0.15);
house(18, -24, 1.35, -0.12);
house(-29, 18, 1.1, 0.25);
house(26, 19, 1.25, -0.18);

// Palm and bamboo scenery
function palm(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = mesh(new THREE.CylinderGeometry(0.18, 0.28, 5.8, 7), new THREE.MeshStandardMaterial({ color: 0x76543a, roughness: 1 }), 0, 2.9, 0);
  g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new THREE.ConeGeometry(0.55, 3.8, 4), new THREE.MeshStandardMaterial({ color: 0x3e6d3d, roughness: 1 }), Math.cos(i) * 1.6, 6.2, Math.sin(i) * 1.6);
    leaf.rotation.z = Math.PI / 2.8;
    leaf.rotation.y = i * Math.PI * 2 / 7;
    g.add(leaf);
  }
  scene.add(g);
}
palm(-34, -10); palm(32, -15); palm(-31, 25); palm(34, 27);

// Spectators
const crowd = [];
for (let i = 0; i < 42; i++) {
  const side = i % 2 ? 1 : -1;
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: [0xe6aa70, 0x557b84, 0xded0a8, 0x774a3c][i % 4], roughness: 1 });
  g.add(mesh(new THREE.CapsuleGeometry(0.25, 0.7, 3, 5), shirt, 0, 0.75, 0));
  g.add(mesh(new THREE.SphereGeometry(0.22, 7, 5), new THREE.MeshStandardMaterial({ color: 0x70442d }), 0, 1.35, 0));
  g.position.set(side * (20 + Math.random() * 5), 0, -13 + Math.random() * 26);
  g.userData.jump = i % 5 === 0 ? 1 : 0.35;
  g.phase = Math.random() * 6;
  scene.add(g);
  crowd.push({ g, phase: g.phase });
}

// Ball
const ball = { x: 0, z: 0, y: 0.45, vx: 0, vz: 0, vy: 0 };
const ballMesh = mesh(new THREE.SphereGeometry(0.38, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf5eee0, roughness: 0.7 }), 0, 0.45, 0);
scene.add(ballMesh);

// Players
function makePlayer(team, index, x, z) {
  const g = new THREE.Group();
  const jersey = team === 0 ? 0xf08a4b : 0x3e91a6;
  const skin = 0x9a6943;
  const bodyMat = new THREE.MeshStandardMaterial({ color: jersey, roughness: 0.85 });
  g.add(mesh(new THREE.CapsuleGeometry(0.42, 0.8, 4, 7), bodyMat, 0, 1.05, 0));
  g.add(mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ color: skin, roughness: 1 }), 0, 1.78, 0));
  const legs = [];
  const arms = [];
  for (const sx of [-0.22, 0.22]) {
    const leg = mesh(new THREE.CapsuleGeometry(0.11, 0.55, 3, 5), new THREE.MeshStandardMaterial({ color: 0x4b382e }), sx, 0.48, 0);
    g.add(leg); legs.push(leg);
  }
  for (const sx of [-0.58, 0.58]) {
    const arm = mesh(new THREE.CapsuleGeometry(0.09, 0.52, 3, 5), new THREE.MeshStandardMaterial({ color: skin }), sx, 1.14, 0);
    g.add(arm); arms.push(arm);
  }
  const ring = mesh(new THREE.RingGeometry(0.58, 0.68, 24), new THREE.MeshBasicMaterial({ color: team === 0 ? 0xffc35a : 0x87d1d9, transparent: true, opacity: team === 0 ? 0.72 : 0.42, side: THREE.DoubleSide }), 0, 0.04, 0);
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  g.position.set(x, 0, z);
  scene.add(g);
  return { team, index, x, z, vx: 0, vz: 0, stamina: 100, g, legs, arms, ring, phase: index * 0.8 };
}

const players = [];
const homePositions = [[-10, 0], [-7, -6], [-6, 6], [-12, 2.5], [-16, 0]];
const awayPositions = [[10, 0], [7, -5], [7, 5], [12, -2.5], [16, 0]];
for (let i = 0; i < 5; i++) players.push(makePlayer(0, i, homePositions[i][0], homePositions[i][1]));
for (let i = 0; i < 5; i++) players.push(makePlayer(1, i, awayPositions[i][0], awayPositions[i][1]));
const user = players[0];

function nearestPlayerToBall(team) {
  let result = players.find(p => p.team === team);
  let best = Infinity;
  for (const p of players) if (p.team === team) {
    const d = Math.hypot(p.x - ball.x, p.z - ball.z);
    if (d < best) { best = d; result = p; }
  }
  return { p: result, d: best };
}

function getMove() {
  let x = 0, z = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) z -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) z += 1;
  x += touchMove.x; z += touchMove.z;
  const length = Math.hypot(x, z);
  if (length > 1) { x /= length; z /= length; }
  return { x, z };
}

function updatePlayers(dt) {
  const move = getMove();
  const isMoving = Math.hypot(move.x, move.z) > 0.08;
  const dashing = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = dashing && user.stamina > 5 ? 6.4 : 5;
  if (dashing && isMoving) user.stamina = Math.max(0, user.stamina - 19 * dt);
  else user.stamina = Math.min(100, user.stamina + 10 * dt);
  user.vx += (move.x * speed - user.vx) * Math.min(1, dt * 9);
  user.vz += (move.z * speed - user.vz) * Math.min(1, dt * 9);
  user.x = THREE.MathUtils.clamp(user.x + user.vx * dt, -17, 17);
  user.z = THREE.MathUtils.clamp(user.z + user.vz * dt, -10.1, 10.1);

  const chasers = [0, 1].map(team => nearestPlayerToBall(team).p);
  for (const p of players) {
    if (p === user) continue;
    let tx = p.x, tz = p.z;
    const teamForward = p.team === 0 ? 1 : -1;
    if (p.index === 4) {
      tx = p.team === 0 ? -16.25 : 16.25;
      tz = THREE.MathUtils.clamp(ball.z * 0.58, -2.5, 2.5);
    } else if (chasers[p.team] === p) {
      tx = ball.x + (p.team === 0 ? -0.45 : 0.45); tz = ball.z;
    } else if (p.team === 0) {
      const lane = p.index === 1 ? -6 : p.index === 2 ? 6 : 2;
      tx = THREE.MathUtils.clamp(ball.x - 3 + teamForward * (p.index === 3 ? 1 : 2), -13, 13);
      tz = lane + ball.z * 0.14;
    } else {
      const lane = p.index === 0 ? -5 : p.index === 1 ? 5 : 0;
      tx = THREE.MathUtils.clamp(ball.x + 2, -13, 13);
      tz = lane + ball.z * 0.16;
    }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), max = p.index === 4 ? 3.1 : 4.1;
    p.vx += ((d > 0.22 ? dx / d * max : 0) - p.vx) * Math.min(1, dt * 3.4);
    p.vz += ((d > 0.22 ? dz / d * max : 0) - p.vz) * Math.min(1, dt * 3.4);
    p.x = THREE.MathUtils.clamp(p.x + p.vx * dt, -17, 17);
    p.z = THREE.MathUtils.clamp(p.z + p.vz * dt, -10.1, 10.1);
  }

  for (const p of players) {
    p.g.position.set(p.x, 0, p.z);
    const speed = Math.hypot(p.vx, p.vz);
    if (speed > 0.15) {
      p.g.rotation.y = Math.atan2(p.vx, p.vz);
      const stride = Math.sin(simTime * 10 + p.phase) * Math.min(0.48, speed * 0.12);
      p.legs[0].rotation.x = stride; p.legs[1].rotation.x = -stride;
      p.arms[0].rotation.x = -stride * 0.6; p.arms[1].rotation.x = stride * 0.6;
    } else {
      p.legs.forEach(l => l.rotation.x *= 0.7);
      p.arms.forEach(a => a.rotation.x *= 0.8);
    }
    p.ring.material.opacity = p === user ? 0.82 : p.team === 0 ? 0.4 : 0.3;
  }
}

function resetBall() {
  ball.x = 0; ball.z = 0; ball.y = 0.45; ball.vx = 0; ball.vz = 0; ball.vy = 0;
  ballMesh.position.set(0, 0.45, 0);
}

function updateBall(dt) {
  const dx = ball.x - user.x, dz = ball.z - user.z;
  if (Math.hypot(dx, dz) < 1.35) {
    const d = Math.hypot(dx, dz) || 1;
    ball.vx += dx / d * 0.8 * dt;
    ball.vz += dz / d * 0.8 * dt;
  }
  for (const p of players) {
    if (p === user) continue;
    const px = ball.x - p.x, pz = ball.z - p.z;
    if (Math.hypot(px, pz) < 1.05) {
      const d = Math.hypot(px, pz) || 1;
      ball.vx += px / d * 2.4 * dt;
      ball.vz += pz / d * 2.4 * dt;
    }
  }
  ball.x += ball.vx * dt;
  ball.z += ball.vz * dt;
  ball.vx *= Math.pow(0.985, dt * 60);
  ball.vz *= Math.pow(0.985, dt * 60);
  ball.x = THREE.MathUtils.clamp(ball.x, -17.9, 17.9);
  ball.z = THREE.MathUtils.clamp(ball.z, -10.7, 10.7);
  ballMesh.position.set(ball.x, ball.y, ball.z);
  ballMesh.rotation.x += ball.vz * dt;
  ballMesh.rotation.z -= ball.vx * dt;

  if (ball.x < -17.75 && ball.z > -2.3 && ball.z < 2.3) scoreGoal(1);
  if (ball.x > 17.75 && ball.z > -2.3 && ball.z < 2.3) scoreGoal(0);
}

function scoreGoal(team) {
  if (!running || goalCelebration > 0) return;
  if (team === 0) homeScore++; else awayScore++;
  $('home-score').textContent = homeScore;
  $('away-score').textContent = awayScore;
  goalCelebration = 3;
  running = false;
  $('announcement').classList.add('show');
  $('goal-caption').textContent = team === 0 ? 'SORAKAN SATU KAMPUNG!' : 'TETANGGA MENJAWAB!';
  setTimeout(() => {
    $('announcement').classList.remove('show');
    resetBall();
    running = true;
    goalCelebration = 0;
  }, 3000);
}

function shoot(power = 0.7, pass = false) {
  if (!running) return;
  const nearest = nearestPlayerToBall(0);
  if (nearest.d > 2.2) {
    kickCharge = 0;
    return;
  }
  const targetX = pass ? 15 : 18;
  const dx = targetX - ball.x;
  const dz = (pass ? nearestPlayerToBall(1).p.z : 0) - ball.z;
  const d = Math.hypot(dx, dz) || 1;
  ball.vx = dx / d * (pass ? 8 : 11) * power;
  ball.vz = dz / d * (pass ? 8 : 11) * power;
  kickCharge = 0;
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function setStatus(text) {
  $('status-copy').textContent = text;
}

function endMatch() {
  running = false;
  $('final-home').textContent = homeScore;
  $('final-away').textContent = awayScore;
  $('result-title').textContent = homeScore === awayScore ? 'Seri di Bawah Senja!' : homeScore > awayScore ? 'Kampung Jadi Juara!' : 'Tetangga Menang!';
  $('end-screen').classList.remove('hidden');
  setStatus('PERTANDINGAN SELESAI');
}

function startMatch() {
  homeScore = 0; awayScore = 0; remaining = 300;
  $('home-score').textContent = '0'; $('away-score').textContent = '0';
  $('start-screen').classList.add('hidden'); $('end-screen').classList.add('hidden');
  running = true; resetBall(); setStatus('PERTANDINGAN BERLANGSUNG');
}

let lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.04, (now - lastFrame) / 1000 || 0);
  lastFrame = now; simTime += dt;
  if (running) {
    remaining -= dt;
    if (remaining <= 0) { remaining = 0; endMatch(); }
    aiShotCooldown -= dt;
    updatePlayers(dt); updateBall(dt);
    if (kickCharge > 0) kickCharge += dt;
    $('match-clock').textContent = formatTime(remaining);
  } else if (goalCelebration > 0) {
    goalCelebration -= dt;
    for (const s of crowd) {
      s.g.position.y = Math.max(0, Math.sin(simTime * 9 + s.phase) * 0.48 * s.g.userData.jump);
      s.g.rotation.z = Math.sin(simTime * 6 + s.phase) * 0.05;
    }
  }
  const power = Math.min(1, kickCharge / 0.95);
  $('power-fill').style.width = `${power * 100}%`; $('power-num').textContent = `${Math.round(power * 100)}%`;
  $('stamina-fill').style.width = `${user.stamina}%`; $('stamina-num').textContent = `${Math.round(user.stamina)}`;
  const lookX = THREE.MathUtils.clamp(user.x * 0.32 + ball.x * 0.68, -8, 8);
  const lookZ = THREE.MathUtils.clamp(user.z * 0.25 + ball.z * 0.75, -3, 3);
  const mobile = innerWidth < 700;
  camera.position.lerp(new THREE.Vector3(lookX, mobile ? 34 : 30, mobile ? 44 : 38), 1 - Math.pow(0.001, dt));
  camera.lookAt(lookX, 0, lookZ);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.setSize(innerWidth, innerHeight);
});
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'Space') kickCharge = 0.001;
  if (e.code === 'KeyE') shoot(0.75, true);
});
window.addEventListener('keyup', e => {
  keys.delete(e.code);
  if (e.code === 'Space') shoot(0.6 + Math.min(0.4, kickCharge / 1.1), false);
});

$('play-button').addEventListener('click', startMatch);
$('replay-button').addEventListener('click', startMatch);
$('sound-toggle').addEventListener('click', () => {
  muted = !muted;
  $('sound-toggle').textContent = muted ? '×' : '♫';
  $('sound-toggle').setAttribute('aria-label', muted ? 'Nyalakan suara' : 'Matikan suara');
});

const joystick = $('joystick');
const knob = $('joy-knob');
let joyPointer = null;
function updateJoystick(e) {
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const d = Math.hypot(dx, dy), limit = rect.width * 0.32;
  if (d > limit) { dx = dx / d * limit; dy = dy / d * limit; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove.x = dx / limit; touchMove.z = dy / limit;
}
joystick.addEventListener('pointerdown', e => { joyPointer = e.pointerId; joystick.setPointerCapture(e.pointerId); updateJoystick(e); });
joystick.addEventListener('pointermove', e => { if (e.pointerId === joyPointer) updateJoystick(e); });
joystick.addEventListener('pointerup', () => { joyPointer = null; touchMove.x = 0; touchMove.z = 0; knob.style.transform = 'translate(0,0)'; });
$('kick-touch').addEventListener('pointerdown', () => { shoot(1, false); });
$('pass-touch').addEventListener('pointerdown', () => { shoot(0.75, true); });
