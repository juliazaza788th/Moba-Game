// 1. ตั้งค่าฉาก 3D และกล้องมุมมอง MOBA (เฉียง 45 องศา)
const container = document.getElementById('canvas3d');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);
scene.fog = new THREE.Fog(0x0f172a, 35, 85);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// แสงสว่างและเงาตกกระทบ
const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.9);
dirLight.position.set(15, 35, 20);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
scene.add(dirLight);

// 2. สร้างพื้นแผนที่ 3D (ขนาด 100x100 หน่วย)
const mapHalf = 50;
const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e3f2b });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// สร้างแม่น้ำ 3D เฉียงกลางแม็ป
const riverGeo = new THREE.PlaneGeometry(130, 8);
const riverMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
const river = new THREE.Mesh(riverGeo, riverMat);
river.rotation.x = -Math.PI / 2;
river.rotation.z = -Math.PI / 4;
river.position.y = 0.03;
scene.add(river);

// สร้างถนนเลนกลาง (ซ้ายล่าง -> ขวาบน)
const midLaneGeo = new THREE.PlaneGeometry(130, 9);
const laneMat = new THREE.MeshStandardMaterial({ color: 0x57534e });
const midLane = new THREE.Mesh(midLaneGeo, laneMat);
midLane.rotation.x = -Math.PI / 2;
midLane.rotation.z = Math.PI / 4;
midLane.position.y = 0.02;
scene.add(midLane);

// สร้างป้อมปราการ 3D
const towerList = [
  { x: -28, z: 28, team: 'blue' },
  { x: -12, z: 12, team: 'blue' },
  { x: 12, z: -12, team: 'red' },
  { x: 28, z: -28, team: 'red' }
];

towerList.forEach(t => {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.3, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  base.position.y = 0.6; base.castShadow = true;

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.4, 4.5, 8),
    new THREE.MeshStandardMaterial({ color: t.team === 'blue' ? 0x0284c7 : 0xdc2626 })
  );
  pillar.position.y = 3.2; pillar.castShadow = true;

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1),
    new THREE.MeshStandardMaterial({
      color: t.team === 'blue' ? 0x38bdf8 : 0xf87171,
      emissive: t.team === 'blue' ? 0x0369a1 : 0x991b1b
    })
  );
  crystal.position.y = 6.5;

  group.add(base, pillar, crystal);
  group.position.set(t.x, 0, t.z);
  scene.add(group);
});

// 3. สร้างโมเดลตัวละคร 3D (Sora)
const heroGroup = new THREE.Group();
const bodyMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.6, 0.8, 1.8, 12),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
);
bodyMesh.position.y = 1.1; bodyMesh.castShadow = true;

const headMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.55, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xfef08a })
);
headMesh.position.y = 2.4; headMesh.castShadow = true;

const weaponMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.25, 0.25, 1.4),
  new THREE.MeshStandardMaterial({ color: 0xf59e0b })
);
weaponMesh.position.set(0.7, 1.3, 0.5);

const ringMesh = new THREE.Mesh(
  new THREE.RingGeometry(1.0, 1.25, 32),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
);
ringMesh.rotation.x = -Math.PI / 2;
ringMesh.position.y = 0.05;

heroGroup.add(bodyMesh, headMesh, weaponMesh, ringMesh);
const spawnPos = { x: -24, z: 24 };
heroGroup.position.set(spawnPos.x, 0, spawnPos.z);
scene.add(heroGroup);

// 4. ระบบจอยสติ๊กควบคุมเดิน 3D
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
let joyActive = false, moveX = 0, moveZ = 0, moveSpeed = 0.24;

function handleJoy(e) {
  e.preventDefault();
  const rect = joyZone.getBoundingClientRect();
  const touch = e.touches ? e.touches[0] : e;
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const maxDist = rect.width / 2;

  let dx = touch.clientX - centerX;
  let dy = touch.clientY - centerY;
  const dist = Math.hypot(dx, dy);

  if (dist > maxDist) {
    dx = (dx / dist) * maxDist;
    dy = (dy / dist) * maxDist;
  }

  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  moveX = dx / maxDist;
  moveZ = dy / maxDist;
}

joyZone.addEventListener('touchstart', (e) => { joyActive = true; handleJoy(e); });
joyZone.addEventListener('touchmove', (e) => { if (joyActive) handleJoy(e); });
joyZone.addEventListener('touchend', () => {
  joyActive = false; moveX = 0; moveZ = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
});

// 5. เอฟเฟกต์สกิล 3D
let skillRings = [];
function triggerSkill(name) {
  const sGeo = new THREE.RingGeometry(0.5, 1.0, 32);
  const sMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const sMesh = new THREE.Mesh(sGeo, sMat);
  sMesh.rotation.x = -Math.PI / 2;
  sMesh.position.set(heroGroup.position.x, 0.1, heroGroup.position.z);
  scene.add(sMesh);
  skillRings.push(sMesh);
}

function sprintBoost() {
  moveSpeed = 0.42;
  ringMesh.material.color.setHex(0x38bdf8);
  setTimeout(() => { moveSpeed = 0.24; ringMesh.material.color.setHex(0x22c55e); }, 3000);
}

function recallHome() {
  heroGroup.position.set(spawnPos.x, 0, spawnPos.z);
}

function showMsg(msg) { console.log(msg); }

// 6. อัปเดตมินิแม็ปมุมซ้ายบน
const miniCanvas = document.getElementById('minimapCanvas');
const miniCtx = miniCanvas.getContext('2d');
function drawMinimap() {
  const w = miniCanvas.width, h = miniCanvas.height;
  miniCtx.fillStyle = '#1b382c';
  miniCtx.fillRect(0, 0, w, h);

  miniCtx.strokeStyle = '#0284c7'; miniCtx.lineWidth = 10;
  miniCtx.beginPath(); miniCtx.moveTo(0, 0); miniCtx.lineTo(w, h); miniCtx.stroke();

  miniCtx.strokeStyle = '#57534e'; miniCtx.lineWidth = 10;
  miniCtx.strokeRect(14, 14, w - 28, h - 28);
  miniCtx.beginPath(); miniCtx.moveTo(14, h - 14); miniCtx.lineTo(w - 14, 14); miniCtx.stroke();

  towerList.forEach(t => {
    const mx = ((t.x + mapHalf) / 100) * w;
    const my = ((t.z + mapHalf) / 100) * h;
    miniCtx.fillStyle = t.team === 'blue' ? '#38bdf8' : '#f87171';
    miniCtx.beginPath(); miniCtx.arc(mx, my, 4, 0, Math.PI * 2); miniCtx.fill();
  });

  const px = ((heroGroup.position.x + mapHalf) / 100) * w;
  const pz = ((heroGroup.position.z + mapHalf) / 100) * h;
  miniCtx.fillStyle = '#facc15';
  miniCtx.beginPath(); miniCtx.arc(px, pz, 5.5, 0, Math.PI * 2); miniCtx.fill();
  miniCtx.strokeStyle = '#fff'; miniCtx.lineWidth = 1.5; miniCtx.stroke();
}

// 7. ลูปเรนเดอร์ 3D 60 FPS
const heroTag = document.getElementById('hero-tag');
function animate() {
  requestAnimationFrame(animate);

  if (moveX !== 0 || moveZ !== 0) {
    heroGroup.position.x = Math.max(-46, Math.min(46, heroGroup.position.x + moveX * moveSpeed));
    heroGroup.position.z = Math.max(-46, Math.min(46, heroGroup.position.z + moveZ * moveSpeed));
    heroGroup.rotation.y = Math.atan2(moveX, moveZ);
  }

  camera.position.set(heroGroup.position.x, 22, heroGroup.position.z + 22);
  camera.lookAt(heroGroup.position.x, 0, heroGroup.position.z - 2);

  const headPos = new THREE.Vector3(heroGroup.position.x, 3.3, heroGroup.position.z);
  headPos.project(camera);
  const screenX = (headPos.x * 0.5 + 0.5) * window.innerWidth;
  const screenY = (-(headPos.y * 0.5) + 0.5) * window.innerHeight;
  heroTag.style.left = `${screenX}px`;
  heroTag.style.top = `${screenY}px`;

  skillRings.forEach((s, idx) => {
    s.scale.x += 0.35; s.scale.y += 0.35;
    s.material.opacity -= 0.04;
    if (s.material.opacity <= 0) {
      scene.remove(s);
      skillRings.splice(idx, 1);
    }
  });

  drawMinimap();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const miniCanvas = document.getElementById('minimapCanvas');
const miniCtx = miniCanvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ข้อมูลแผนที่และตัวละคร (มุมมองเฉียง 3D Isometric)
const mapSize = 2400;
const spawnPos = { x: 520, y: 1880 };
const player = { x: spawnPos.x, y: spawnPos.y, speed: 5, angle: -Math.PI / 4, name: 'Sora', lv: 1 };

const towers = [
  { x: 400, y: 2000, team: 'blue' },
  { x: 850, y: 1550, team: 'blue' },
  { x: 300, y: 1200, team: 'blue' },
  { x: 1200, y: 2100, team: 'blue' },
  { x: 1550, y: 850, team: 'red' },
  { x: 2000, y: 400, team: 'red' }
];

let effects = [];
let statusText = "ลากจอยสติ๊กซ้ายล่างเพื่อบังคับโมเดล 3D เดินในแม็ป";

// ระบบจอยสติ๊ก
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
let joyActive = false, moveX = 0, moveY = 0;

function handleJoy(e) {
  e.preventDefault();
  const rect = joyZone.getBoundingClientRect();
  const touch = e.touches ? e.touches[0] : e;
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const maxDist = rect.width / 2;

  let dx = touch.clientX - centerX;
  let dy = touch.clientY - centerY;
  const dist = Math.hypot(dx, dy);

  if (dist > maxDist) {
    dx = (dx / dist) * maxDist;
    dy = (dy / dist) * maxDist;
  }

  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  moveX = dx / maxDist;
  moveY = dy / maxDist;
}

joyZone.addEventListener('touchstart', (e) => { joyActive = true; handleJoy(e); });
joyZone.addEventListener('touchmove', (e) => { if (joyActive) handleJoy(e); });
joyZone.addEventListener('touchend', () => {
  joyActive = false; moveX = 0; moveY = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
});

function triggerSkill(name) {
  statusText = "ใช้: " + name;
  effects.push({ x: player.x, y: player.y, r: 20, alpha: 1 });
}

function sprintBoost() {
  player.speed = 9;
  statusText = "เปิดใช้งาน: เพิ่มความเร็ว (3 วิ)";
  setTimeout(() => { player.speed = 5; }, 3000);
}

function recallHome() {
  player.x = spawnPos.x; player.y = spawnPos.y;
  statusText = "วาร์ปกลับหน้าป้อมเรียบร้อย!";
}

function showMsg(msg) { statusText = msg; }

// วาดโมเดลป้อมปราการแบบ 3D มีความสูง เงา และคริสตัล
function draw3DTower(t) {
  const sx = t.x;
  const sy = t.y * 0.65; // บีบแกน Y เพื่อสร้างมุมมองเฉียง 45 องศาแบบเกม MOBA
  const mainColor = t.team === 'blue' ? '#0284c7' : '#dc2626';
  const topColor = t.team === 'blue' ? '#38bdf8' : '#f87171';

  // เงาป้อมบนพื้น
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(sx + 25, sy + 12, 48, 28, 0, 0, Math.PI * 2); ctx.fill();

  // ฐานป้อม 3D
  ctx.fillStyle = '#334155';
  ctx.beginPath(); ctx.ellipse(sx, sy, 42, 24, 0, 0, Math.PI * 2); ctx.fill();

  // เสาป้อมสูงขึ้นด้านบน
  ctx.fillStyle = mainColor;
  ctx.fillRect(sx - 22, sy - 95, 44, 95);
  ctx.beginPath(); ctx.ellipse(sx, sy, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

  // ยอดป้อม
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.ellipse(sx, sy - 95, 28, 15, 0, 0, Math.PI * 2); ctx.fill();

  // คริสตัลลอยด้านบนยอดป้อม
  const floatY = Math.sin(Date.now() * 0.005) * 5;
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 145 + floatY);
  ctx.lineTo(sx + 16, sy - 122 + floatY);
  ctx.lineTo(sx, sy - 102 + floatY);
  ctx.lineTo(sx - 16, sy - 122 + floatY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

  // หลอดเลือดป้อม
  ctx.fillStyle = '#0f172a'; ctx.fillRect(sx - 42, sy - 165, 84, 10);
  ctx.fillStyle = topColor; ctx.fillRect(sx - 40, sy - 163, 80, 6);
}

// วาดโมเดลตัวละคร 3D (Sora)
function draw3DHero() {
  const sx = player.x;
  const sy = player.y * 0.65;

  // วงแหวนพื้นใต้เท้า (มุมมอง 3D วงรี)
  ctx.strokeStyle = player.speed > 5 ? '#38bdf8' : '#22c55e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(sx, sy, 34, 20, 0, 0, Math.PI * 2); ctx.stroke();

  // เงาตัวละคร
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(sx + 15, sy + 8, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

  // ลำตัวทรงกระบอก 3D
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(sx - 15, sy - 48, 30, 46);
  ctx.beginPath(); ctx.ellipse(sx, sy - 2, 15, 8, 0, 0, Math.PI * 2); ctx.fill();

  // ผ้าคลุม/เกราะไหล่
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.ellipse(sx, sy - 46, 19, 10, 0, 0, Math.PI * 2); ctx.fill();

  // ส่วนหัวทรงกลม 3D
  ctx.fillStyle = '#fef08a';
  ctx.beginPath(); ctx.arc(sx, sy - 64, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();

  // อาวุธชี้ไปตามทิศทางที่เดิน
  const wx = sx + Math.cos(player.angle) * 28;
  const wy = (sy - 32) + Math.sin(player.angle) * 18;
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx, sy - 32); ctx.lineTo(wx, wy); ctx.stroke();

  // ชื่อและหลอดเลือดบนหัว
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(player.name, sx, sy - 98);
  ctx.fillStyle = '#0f172a'; ctx.fillRect(sx - 38, sy - 90, 76, 10);
  ctx.fillStyle = '#22c55e'; ctx.fillRect(sx - 36, sy - 88, 72, 6);
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(sx - 45, sy - 85, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '11px sans-serif'; ctx.fillText(player.lv, sx - 45, sy - 81);
}

// วาดมินิแม็ปมุมซ้ายบน
function drawMinimap() {
  const w = miniCanvas.width, h = miniCanvas.height;
  miniCtx.fillStyle = '#1b382c';
  miniCtx.fillRect(0, 0, w, h);

  miniCtx.strokeStyle = '#0284c7'; miniCtx.lineWidth = 10;
  miniCtx.beginPath(); miniCtx.moveTo(0, 0); miniCtx.lineTo(w, h); miniCtx.stroke();

  miniCtx.strokeStyle = '#57534e'; miniCtx.lineWidth = 10;
  miniCtx.strokeRect(14, 14, w - 28, h - 28);
  miniCtx.beginPath(); miniCtx.moveTo(14, h - 14); miniCtx.lineTo(w - 14, 14); miniCtx.stroke();

  towers.forEach(t => {
    miniCtx.fillStyle = t.team === 'blue' ? '#38bdf8' : '#f87171';
    miniCtx.beginPath(); miniCtx.arc((t.x / mapSize) * w, (t.y / mapSize) * h, 4.5, 0, Math.PI * 2); miniCtx.fill();
  });

  miniCtx.fillStyle = '#facc15';
  miniCtx.beginPath(); miniCtx.arc((player.x / mapSize) * w, (player.y / mapSize) * h, 6, 0, Math.PI * 2); miniCtx.fill();
  miniCtx.strokeStyle = '#fff'; miniCtx.lineWidth = 1.5; miniCtx.stroke();
}

function gameLoop() {
  if (moveX !== 0 || moveY !== 0) {
    player.x = Math.max(120, Math.min(mapSize - 120, player.x + moveX * player.speed));
    player.y = Math.max(120, Math.min(mapSize - 120, player.y + moveY * player.speed));
    player.angle = Math.atan2(moveY, moveX);
  }

  // กล้องติดตามในมุมมองเฉียง 3D
  const camX = player.x - canvas.width / 2;
  const camY = (player.y * 0.65) - canvas.height / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-camX, -camY);

  // พื้นแม็ปมุมมองเฉียง (แกน Y คูณ 0.65)
  ctx.save();
  ctx.scale(1, 0.65);

  ctx.fillStyle = '#1b382c';
  ctx.fillRect(0, 0, mapSize, mapSize);

  // ตารางพื้นหญ้าช่วยให้เห็นความเร็วการเคลื่อนที่ชัดเจน
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
  for (let i = 0; i <= mapSize; i += 120) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, mapSize); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(mapSize, i); ctx.stroke();
  }

  // แม่น้ำ
  ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 150;
  ctx.beginPath(); ctx.moveTo(150, 150); ctx.lineTo(2250, 2250); ctx.stroke();

  // ถนน 3 เลน
  ctx.strokeStyle = '#57534e'; ctx.lineWidth = 170; ctx.lineJoin = 'round';
  ctx.strokeRect(220, 220, mapSize - 440, mapSize - 440);
  ctx.beginPath(); ctx.moveTo(220, 2180); ctx.lineTo(2180, 220); ctx.stroke();

  // เอฟเฟกต์วงสกิลบนพื้น
  effects.forEach((ef, idx) => {
    ctx.strokeStyle = `rgba(56, 189, 248, ${ef.alpha})`; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); ctx.stroke();
    ef.r += 7; ef.alpha -= 0.05;
    if (ef.alpha <= 0) effects.splice(idx, 1);
  });

  ctx.restore();

  // เรียงลำดับการวาดวัตถุ 3D ตามความลึก (ตัวไหนอยู่ด้านล่างจอจะบังตัวด้านบน)
  const renderables = [
    ...towers.map(t => ({ type: 'tower', y: t.y, data: t })),
    { type: 'hero', y: player.y }
  ].sort((a, b) => a.y - b.y);

  renderables.forEach(obj => {
    if (obj.type === 'tower') draw3DTower(obj.data);
    else draw3DHero();
  });

  ctx.restore();

  // แถบข้อความสถานะด้านบนกลางจอ
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(canvas.width / 2 - 180, 15, 360, 30);
  ctx.fillStyle = '#fef08a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(statusText, canvas.width / 2, 35);

  drawMinimap();
  requestAnimationFrame(gameLoop);
}

gameLoop();
