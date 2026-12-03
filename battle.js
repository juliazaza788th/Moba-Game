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
