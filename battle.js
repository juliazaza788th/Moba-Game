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

// มาตราส่วน 200x200 เมตร (1 เมตร = 20 พิกเซล -> 4000x4000 px)
const METER = 20;
const mapSize = 200 * METER; // 4000 px

// จุดเกิดทีมฝั่งเรา (ซ้ายล่าง: x=50m, y=155m)
const spawnPos = { x: 50 * METER, y: 155 * METER };
const player = {
  x: spawnPos.x, y: spawnPos.y,
  radius: 0.9 * METER, // ฮิตบ็อกซ์ตัวละครรัศมี 0.9 เมตร
  speed: 6.5, angle: 0, walkCycle: 0, name: 'Sora', lv: 1
};

// ป้อมปราการทั้ง 2 ฝั่ง (พร้อมฮิตบ็อกซ์รัศมี 2 เมตร)
const towers = [
  { x: 42 * METER, y: 158 * METER, r: 2.1 * METER, team: 'blue' },
  { x: 78 * METER, y: 122 * METER, r: 2.1 * METER, team: 'blue' },
  { x: 24 * METER, y: 95 * METER,  r: 2.1 * METER, team: 'blue' },
  { x: 105 * METER, y: 176 * METER, r: 2.1 * METER, team: 'blue' },
  { x: 122 * METER, y: 78 * METER, r: 2.1 * METER, team: 'red' },
  { x: 158 * METER, y: 42 * METER, r: 2.1 * METER, team: 'red' }
];

// มอนสเตอร์บัฟสีฟ้าฝั่งทีมเรา (ป่าบน 1 ตัว, ป่าล่าง 1 ตัว)
const blueBuffs = [
  { x: 48 * METER, y: 82 * METER, r: 1.6 * METER, hp: 100, maxHp: 100, name: 'บัฟฟ้า (ป่าบน)' },
  { x: 118 * METER, y: 152 * METER, r: 1.6 * METER, hp: 100, maxHp: 100, name: 'บัฟฟ้า (ป่าล่าง)' }
];

// ฮิตบ็อกซ์กำแพงหินกั้นโซนป่า (วงกลมบาเรียป้องกันเดินทะลุกำแพงป่า)
const barriers = [
  // กำแพงป่าบนฝั่งเรา
  { x: 38 * METER, y: 65 * METER, r: 7 * METER },
  { x: 65 * METER, y: 92 * METER, r: 6.5 * METER },
  { x: 36 * METER, y: 105 * METER, r: 5.5 * METER },
  // กำแพงป่าล่างฝั่งเรา
  { x: 95 * METER, y: 135 * METER, r: 6.5 * METER },
  { x: 135 * METER, y: 162 * METER, r: 7 * METER },
  { x: 95 * METER, y: 164 * METER, r: 5.5 * METER },
  // กำแพงป่าฝั่งศัตรู
  { x: 135 * METER, y: 65 * METER, r: 7 * METER },
  { x: 162 * METER, y: 135 * METER, r: 7 * METER }
];

// ต้นไม้และพุ่มหญ้าตกแต่งป่า (สร้างตำแหน่งอัตโนมัติรอบบาเรีย)
const trees = [];
barriers.forEach(b => {
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI * 2 / 6) * i;
    trees.push({
      x: b.x + Math.cos(ang) * (b.r - 1.5 * METER),
      y: b.y + Math.sin(ang) * (b.r - 1.5 * METER),
      size: 2.2 * METER
    });
  }
});

let effects = [];
let statusText = "แม็ป 200x200 ม. | สำรวจบัฟฟ้าป่าบนและป่าล่างได้เลย";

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
  effects.push({ x: player.x, y: player.y, r: 25, alpha: 1 });
  // เช็กโจมตีโดนบัฟฟ้าในระยะ 4 เมตร
  blueBuffs.forEach(b => {
    if (b.hp > 0 && Math.hypot(player.x - b.x, player.y - b.y) < 4.5 * METER) {
      b.hp = Math.max(0, b.hp - 25);
      statusText = b.hp > 0 ? `โจมตี ${b.name}! เลือดเหลือ ${b.hp}%` : `สังหาร ${b.name} สำเร็จ! ได้รับบัฟฟื้นฟูมานา`;
    }
  });
}

function sprintBoost() {
  player.speed = 11;
  statusText = "เปิดใช้งาน: เพิ่มความเร็ว (3 วิ)";
  setTimeout(() => { player.speed = 6.5; }, 3000);
}

function recallHome() {
  player.x = spawnPos.x; player.y = spawnPos.y;
  statusText = "วาร์ปกลับฐาน (50m, 155m) เรียบร้อย!";
}

function showMsg(msg) { statusText = msg; }

// ระบบคำนวณการชนฮิตบ็อกซ์บาเรีย (ดันตัวละครออกและไหลเลียบกำแพงได้)
function resolveCollisions() {
  // 1. ขอบแม็ป 200x200 เมตร (เว้นขอบกำแพง 8 เมตร)
  const margin = 8 * METER;
  player.x = Math.max(margin, Math.min(mapSize - margin, player.x));
  player.y = Math.max(margin, Math.min(mapSize - margin, player.y));

  // 2. รวมสิ่งกีดขวางที่มีฮิตบ็อกซ์ทั้งหมด (กำแพงป่า + ป้อมปราการ + บัฟฟ้า)
  const obstacles = [
    ...barriers,
    ...towers,
    ...blueBuffs.filter(b => b.hp > 0)
  ];

  obstacles.forEach(obs => {
    const dx = player.x - obs.x;
    const dy = player.y - obs.y;
    const dist = Math.hypot(dx, dy);
    const minDist = player.radius + obs.r;

    if (dist < minDist && dist > 0) {
      const overlap = minDist - dist;
      player.x += (dx / dist) * overlap;
      player.y += (dy / dist) * overlap;
    }
  });
}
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

const mapSize = 2400;
const spawnPos = { x: 640, y: 1860 };
const player = { x: spawnPos.x, y: spawnPos.y, speed: 5, angle: 0, walkCycle: 0, name: 'Sora', lv: 1 };

const towers = [
  { x: 480, y: 1880, team: 'blue' },
  { x: 920, y: 1440, team: 'blue' },
  { x: 300, y: 1200, team: 'blue' },
  { x: 1200, y: 2100, team: 'blue' },
  { x: 1550, y: 850, team: 'red' },
  { x: 2000, y: 400, team: 'red' }
];

let effects = [];
let statusText = "ลากจอยสติ๊กซ้ายล่างเพื่อบังคับโมเดล Sora เดินในแม็ป";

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
  effects.push({ x: player.x, y: player.y, r: 25, alpha: 1 });
}

function sprintBoost() {
  player.speed = 9;
  statusText = "เปิดใช้งาน: เพิ่มความเร็ว (3 วิ)";
  setTimeout(() => { player.speed = 5; }, 3000);
}

function recallHome() {
  player.x = spawnPos.x; player.y = spawnPos.y;
  statusText = "วาร์ปกลับข้างป้อมเรียบร้อย!";
}

function showMsg(msg) { statusText = msg; }

// วาดโมเดลป้อมทรงกลีบดอกบัวสีฟ้า-เงิน
function drawLotusTower(t) {
  const sx = t.x;
  const sy = t.y * 0.65;
  const isBlue = t.team === 'blue';
  const mainCol = isBlue ? '#38bdf8' : '#f87171';
  const darkCol = isBlue ? '#0284c7' : '#b91c1c';
  const lightCol = isBlue ? '#e0f2fe' : '#fee2e2';

  ctx.fillStyle = 'rgba(10, 20, 15, 0.45)';
  ctx.beginPath();
  ctx.ellipse(sx + 65, sy + 18, 85, 26, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#475569';
  ctx.beginPath(); ctx.ellipse(sx, sy + 4, 48, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = darkCol;
  ctx.beginPath(); ctx.ellipse(sx, sy - 2, 42, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lightCol; ctx.lineWidth = 2; ctx.stroke();

  const grad = ctx.createLinearGradient(sx, sy - 120, sx, sy);
  grad.addColorStop(0, mainCol);
  grad.addColorStop(1, 'rgba(2, 132, 199, 0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(sx - 12, sy - 115, 24, 110);

  ctx.fillStyle = darkCol;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 10);
  ctx.quadraticCurveTo(sx - 55, sy - 75, sx - 28, sy - 135);
  ctx.quadraticCurveTo(sx - 10, sy - 80, sx, sy - 10);
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = mainCol;
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.moveTo(sx - 8, sy);
  ctx.bezierCurveTo(sx - 68, sy - 45, sx - 58, sy - 120, sx - 18, sy - 148);
  ctx.bezierCurveTo(sx - 35, sy - 95, sx - 25, sy - 45, sx - 8, sy);
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sx + 8, sy);
  ctx.bezierCurveTo(sx + 68, sy - 45, sx + 58, sy - 120, sx + 18, sy - 148);
  ctx.bezierCurveTo(sx + 35, sy - 95, sx + 25, sy - 45, sx + 8, sy);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = lightCol;
  ctx.beginPath();
  ctx.moveTo(sx, sy + 5);
  ctx.quadraticCurveTo(sx - 26, sy - 55, sx, sy - 118);
  ctx.quadraticCurveTo(sx + 26, sy - 55, sx, sy + 5);
  ctx.fill(); ctx.stroke();

  const floatY = Math.sin(Date.now() * 0.005) * 4;
  ctx.fillStyle = mainCol;
  ctx.beginPath(); ctx.arc(sx, sy - 145 + floatY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx - 4, sy - 149 + floatY, 4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(sx - 44, sy - 178, 88, 9);
  ctx.fillStyle = mainCol;
  ctx.fillRect(sx - 42, sy - 176, 84, 5);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(sx, sy - 196, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lightCol; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = mainCol;
  ctx.fillRect(sx - 5, sy - 201, 10, 10);
}
// วาดโมเดลตัวละคร Sora
function drawSoraModel() {
  const sx = player.x;
  const sy = player.y * 0.65;
  const bob = Math.abs(Math.sin(player.walkCycle)) * 4;

  ctx.fillStyle = 'rgba(10, 20, 15, 0.45)';
  ctx.beginPath();
  ctx.ellipse(sx - 28, sy + 8, 34, 13, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = player.speed > 5 ? '#38bdf8' : 'rgba(134, 239, 172, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(sx, sy, 26, 14, 0, 0, Math.PI * 2); ctx.stroke();

  const legSwing = Math.sin(player.walkCycle) * 6;
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 5, sy - 24 - bob); ctx.lineTo(sx - 7 - legSwing, sy - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 5, sy - 24 - bob); ctx.lineTo(sx + 7 + legSwing, sy - 2); ctx.stroke();

  const floatItem = Math.sin(Date.now() * 0.006) * 4;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(sx - 22, sy - 58 + floatItem);
  ctx.lineTo(sx - 14, sy - 44 + floatItem);
  ctx.lineTo(sx - 22, sy - 34 + floatItem);
  ctx.lineTo(sx - 30, sy - 44 + floatItem);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy - 48 - bob);
  ctx.lineTo(sx + 12, sy - 48 - bob);
  ctx.lineTo(sx + 15, sy - 22 - bob);
  ctx.lineTo(sx - 15, sy - 22 - bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#10b981';
  ctx.fillRect(sx - 12, sy - 36 - bob, 24, 6);
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
  ctx.strokeRect(sx - 11, sy - 48 - bob, 22, 24);

  ctx.strokeStyle = '#fed7aa'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx + 11, sy - 45 - bob); ctx.lineTo(sx + 22, sy - 34 - bob); ctx.stroke();
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(sx + 24, sy - 34 - bob, 11, -0.5, 1.8); ctx.stroke();

  ctx.fillStyle = '#ffedd5';
  ctx.beginPath(); ctx.arc(sx, sy - 58 - bob, 10, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(sx, sy - 60 - bob, 11, Math.PI, 0); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy - 62 - bob);
  ctx.quadraticCurveTo(sx - 22, sy - 55 - bob, sx - 16, sy - 38 - bob);
  ctx.quadraticCurveTo(sx - 10, sy - 48 - bob, sx - 4, sy - 56 - bob);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(player.name, sx, sy - 92);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(sx - 36, sy - 84, 76, 9);
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(sx - 34, sy - 82, 72, 5);

  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(sx - 43, sy - 80, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(player.lv, sx - 43, sy - 76);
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

// ลูปหลักของเกม
function gameLoop() {
  if (moveX !== 0 || moveY !== 0) {
    player.x = Math.max(120, Math.min(mapSize - 120, player.x + moveX * player.speed));
    player.y = Math.max(120, Math.min(mapSize - 120, player.y + moveY * player.speed));
    player.angle = Math.atan2(moveY, moveX);
    player.walkCycle += 0.25;
  } else {
    player.walkCycle = 0;
  }

  const camX = player.x - canvas.width / 2 + 60;
  const camY = (player.y * 0.65) - canvas.height / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-camX, -camY);

  ctx.save();
  ctx.scale(1, 0.65);

  ctx.fillStyle = '#2f4836';
  ctx.fillRect(0, 0, mapSize, mapSize);

  ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 160;
  ctx.beginPath(); ctx.moveTo(150, 150); ctx.lineTo(2250, 2250); ctx.stroke();

  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 210; ctx.lineJoin = 'round';
  ctx.strokeRect(220, 220, mapSize - 440, mapSize - 440);
  ctx.beginPath(); ctx.moveTo(220, 2180); ctx.lineTo(2180, 220); ctx.stroke();

  ctx.strokeStyle = '#3f6249'; ctx.lineWidth = 230;
  ctx.globalCompositeOperation = 'destination-over';
  ctx.beginPath(); ctx.moveTo(220, 2180); ctx.lineTo(2180, 220); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';

  effects.forEach((ef, idx) => {
    ctx.strokeStyle = `rgba(56, 189, 248, ${ef.alpha})`; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); ctx.stroke();
    ef.r += 7; ef.alpha -= 0.05;
    if (ef.alpha <= 0) effects.splice(idx, 1);
  });

  ctx.restore();

  const renderables = [
    ...towers.map(t => ({ type: 'tower', y: t.y, data: t })),
    { type: 'hero', y: player.y }
  ].sort((a, b) => a.y - b.y);

  renderables.forEach(obj => {
    if (obj.type === 'tower') drawLotusTower(obj.data);
    else drawSoraModel();
  });

  ctx.restore();

  drawMinimap();
  requestAnimationFrame(gameLoop);
}

gameLoop();
