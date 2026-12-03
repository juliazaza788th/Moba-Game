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

function draw3DTower(t) {
  const sx = t.x;
  const sy = t.y * 0.65;
  const mainColor = t.team === 'blue' ? '#0284c7' : '#dc2626';
  const topColor = t.team === 'blue' ? '#38bdf8' : '#f87171';

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(sx + 25, sy + 12, 48, 28, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.beginPath(); ctx.ellipse(sx, sy, 42, 24, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = mainColor;
  ctx.fillRect(sx - 22, sy - 95, 44, 95);
  ctx.beginPath(); ctx.ellipse(sx, sy, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.ellipse(sx, sy - 95, 28, 15, 0, 0, Math.PI * 2); ctx.fill();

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

  ctx.fillStyle = '#0f172a'; ctx.fillRect(sx - 42, sy - 165, 84, 10);
  ctx.fillStyle = topColor; ctx.fillRect(sx - 40, sy - 163, 80, 6);
}

function draw3DHero() {
  const sx = player.x;
  const sy = player.y * 0.65;

  ctx.strokeStyle = player.speed > 5 ? '#38bdf8' : '#22c55e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(sx, sy, 34, 20, 0, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(sx + 15, sy + 8, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(sx - 15, sy - 48, 30, 46);
  ctx.beginPath(); ctx.ellipse(sx, sy - 2, 15, 8, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.ellipse(sx, sy - 46, 19, 10, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath(); ctx.arc(sx, sy - 64, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();

  const wx = sx + Math.cos(player.angle) * 28;
  const wy = (sy - 32) + Math.sin(player.angle) * 18;
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx, sy - 32); ctx.lineTo(wx, wy); ctx.stroke();

  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(player.name, sx, sy - 98);
  ctx.fillStyle = '#0f172a'; ctx.fillRect(sx - 38, sy - 90, 76, 10);
  ctx.fillStyle = '#22c55e'; ctx.fillRect(sx - 36, sy - 88, 72, 6);
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(sx - 45, sy - 85, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '11px sans-serif'; ctx.fillText(player.lv, sx - 45, sy - 81);
}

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

  const camX = player.x - canvas.width / 2;
  const camY = (player.y * 0.65) - canvas.height / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-camX, -camY);

  ctx.save();
  ctx.scale(1, 0.65);

  ctx.fillStyle = '#1b382c';
  ctx.fillRect(0, 0, mapSize, mapSize);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
  for (let i = 0; i <= mapSize; i += 120) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, mapSize); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(mapSize, i); ctx.stroke();
  }

  ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 150;
  ctx.beginPath(); ctx.moveTo(150, 150); ctx.lineTo(2250, 2250); ctx.stroke();

  ctx.strokeStyle = '#57534e'; ctx.lineWidth = 170; ctx.lineJoin = 'round';
  ctx.strokeRect(220, 220, mapSize - 440, mapSize - 440);
  ctx.beginPath(); ctx.moveTo(220, 2180); ctx.lineTo(2180, 220); ctx.stroke();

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
    if (obj.type === 'tower') draw3DTower(obj.data);
    else draw3DHero();
  });

  ctx.restore();

  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(canvas.width / 2 - 180, 15, 360, 30);
  ctx.fillStyle = '#fef08a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(statusText, canvas.width / 2, 35);

  drawMinimap();
  requestAnimationFrame(gameLoop);
}

gameLoop();
