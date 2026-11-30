// Night Market Duel — all canvas drawing: night-market stage, fighters, HUD, effects.
// Every sprite is drawn in code; no image files are used anywhere.
import { ARENA } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#160b2e'); sky.addColorStop(0.55, '#3b1d5a'); sky.addColorStop(1, '#7a2d4d');
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, ARENA.width + 40, ARENA.height + 40);
  // Moon.
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(1080, 110, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5c96b';
  ctx.beginPath(); ctx.arc(1062, 98, 10, 0, Math.PI * 2); ctx.arc(1096, 124, 7, 0, Math.PI * 2); ctx.fill();
  // Rooftop silhouettes.
  ctx.fillStyle = '#241338';
  for (const [x, w, h] of [[0, 260, 300], [210, 300, 360], [900, 380, 330], [1150, 200, 280]]) {
    ctx.fillRect(x, ARENA.floorY - h + 120, w, h);
    ctx.beginPath(); ctx.moveTo(x - 14, ARENA.floorY - h + 120); ctx.lineTo(x + w / 2, ARENA.floorY - h + 52); ctx.lineTo(x + w + 14, ARENA.floorY - h + 120); ctx.closePath(); ctx.fill();
  }
  // Warm windows.
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 26; i++) {
    const wx = 30 + ((i * 137) % 1200), wy = 300 + ((i * 89) % 220);
    if ((i * 7) % 3 === 0) ctx.fillRect(wx, wy, 14, 18);
  }
  // Lantern strings.
  for (let row = 0; row < 2; row++) {
    const y0 = 150 + row * 70;
    ctx.strokeStyle = 'rgba(255,220,150,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(640, y0 + 60, 1280, y0); ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const lx = 40 + i * 90, ly = y0 + 26 + Math.sin(i * 1.3 + row) * 8 + Math.sin(t * 0.02 + i) * 3;
      const cols = ['#ff5d5d', '#ffb020', '#2dd4bf', '#f472b6'];
      ctx.fillStyle = cols[(i + row) % 4];
      ctx.beginPath(); ctx.ellipse(lx, ly, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,130,0.85)';
      ctx.beginPath(); ctx.ellipse(lx, ly, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Market stalls at the back.
  for (const [x, col] of [[120, '#e2543e'], [560, '#2a9d8f'], [1010, '#e9a13b']]) {
    ctx.fillStyle = '#2c1a3d'; ctx.fillRect(x, 470, 150, 150);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - 12, 478); ctx.lineTo(x + 75, 440); ctx.lineTo(x + 162, 478); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,180,0.9)';
    ctx.fillRect(x + 18, 500, 26, 22); ctx.fillRect(x + 62, 500, 26, 22); ctx.fillRect(x + 106, 500, 26, 22);
  }
  // Cobblestone floor.
  const fl = ctx.createLinearGradient(0, ARENA.floorY, 0, ARENA.height);
  fl.addColorStop(0, '#4a2c5e'); fl.addColorStop(1, '#241631');
  ctx.fillStyle = fl; ctx.fillRect(-20, ARENA.floorY, ARENA.width + 40, ARENA.height - ARENA.floorY + 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(0, ARENA.floorY + 12 + i * 11); ctx.lineTo(1280, ARENA.floorY + 12 + i * 11); ctx.stroke(); }
  for (let i = 0; i < 22; i++) { const x = (i * 61) % 1280; ctx.beginPath(); ctx.moveTo(x, ARENA.floorY + 6); ctx.lineTo(x - 14, ARENA.height); ctx.stroke(); }
  // Center lantern glow on the floor.
  const glow = ctx.createRadialGradient(640, ARENA.floorY + 30, 10, 640, ARENA.floorY + 30, 320);
  glow.addColorStop(0, 'rgba(255,190,90,0.22)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(300, ARENA.floorY - 40, 680, 140);
  ctx.restore();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// One fighter, drawn from code. pose: idle | walk | jump | attack | hurt | blockstun | ko | win.
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const x = f.x, ground = f.y;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + f.id) * 3 : 0;
  const flash = f.hitFlash > 0;
  ctx.save();
  ctx.translate(x, ground);
  if (f.state === 'ko') { ctx.rotate(dir * 1.45); ctx.translate(0, -14); }
  const hipY = -72 + bob;
  const shoulderY = -128 + bob;
  const headY = -152 + bob;
  const lean = f.state === 'hurt' ? -dir * 0.22 : f.state === 'walk' ? dir * 0.08 : 0;
  ctx.rotate(lean);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#e8e8e8' : d.dark;
  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const crouch = f.blocking ? 14 : 0;
  limb(ctx, 0, hipY + crouch, -16 + step, -6, 13, dark);
  limb(ctx, 0, hipY + crouch, 18 - step, -6, 13, dark);
  // Torso.
  ctx.fillStyle = body;
  rr(ctx, -24, shoulderY + 8 + crouch, 48, hipY - shoulderY + 6, 12); ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-24, shoulderY + 30 + crouch, 48, 8); // belt
  // Back sash / gong — the silhouette that tells the fighters apart.
  if (d.id === 'sari') {
    ctx.strokeStyle = d.accent; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-dir * 18, shoulderY + 20);
    ctx.quadraticCurveTo(-dir * 62, shoulderY + 34 + Math.sin(t * 0.06) * 10, -dir * 84, shoulderY + 8 + Math.sin(t * 0.05) * 14);
    ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.moveTo(-dir * 84, shoulderY + 8); ctx.lineTo(-dir * 70, shoulderY + 2); ctx.lineTo(-dir * 70, shoulderY + 18); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(-dir * 26, shoulderY + 22, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-dir * 26, shoulderY + 22, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(dir * 22, shoulderY + 6, 12, 0, Math.PI * 2); ctx.fill(); // shoulder pad
  }
  // Head.
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath(); ctx.arc(dir * 4, headY, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(dir * 4 - 4, headY - 6, 19, Math.PI * 0.9, Math.PI * 2.05); ctx.fill(); // hair
  if (d.id === 'sari') {
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.moveTo(dir * 4 - 16, headY - 14); ctx.lineTo(dir * 4 - 40, headY - 34 + Math.sin(t * 0.07) * 5); ctx.lineTo(dir * 4 - 28, headY - 6); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(dir * 4 - 18, headY - 24, 36, 8); // brass headband
  }
  // Eyes.
  ctx.fillStyle = '#1a1025';
  ctx.beginPath(); ctx.arc(dir * 12, headY - 2, 3, 0, Math.PI * 2); ctx.fill();
  // Arms — pose driven.
  const armY = shoulderY + 16 + crouch;
  if (f.state === 'attack' && f.move) {
    if (f.move === 'jab') {
      limb(ctx, 0, armY, dir * 58, armY - 4, 12, body);
      limb(ctx, 0, armY + 6, dir * 12, armY + 22, 11, dark);
    } else if (f.move === 'kick' || f.move === 'sweep') {
      limb(ctx, 0, armY, dir * 20, armY + 14, 11, body);
      limb(ctx, 0, armY + 4, -dir * 14, armY + 18, 11, dark);
      // Extended leg for the kick.
      const legY = f.move === 'sweep' ? -22 : -58;
      limb(ctx, 0, hipY, dir * (f.move === 'sweep' ? 66 : 78), legY, 14, dark);
    } else { // special: both palms forward, glow
      limb(ctx, 0, armY, dir * 34, armY - 8, 11, body);
      limb(ctx, 0, armY + 8, dir * 34, armY + 10, 11, body);
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.arc(dir * 46, armY, 12 + Math.sin(t * 0.3) * 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.blocking) {
    limb(ctx, 0, armY, dir * 22, armY - 16, 12, body);
    limb(ctx, 0, armY + 6, dir * 22, armY + 12, 12, body);
  } else if (f.state === 'hurt' || f.state === 'blockstun') {
    limb(ctx, 0, armY, -dir * 18, armY - 20, 11, body);
    limb(ctx, 0, armY + 6, -dir * 14, armY + 16, 11, dark);
  } else if (f.state === 'win') {
    limb(ctx, 0, armY, -dir * 10, armY - 44, 11, body);
    limb(ctx, 0, armY + 6, dir * 14, armY - 40, 11, body);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : Math.sin(t * 0.09 + f.id) * 3;
    limb(ctx, 0, armY, dir * 14 + swing, armY + 26, 11, body);
    limb(ctx, 0, armY + 6, dir * 10 - swing, armY + 28, 11, dark);
  }
  ctx.restore();
}

export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, p.life / 20 + 0.4);
  const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
  const col = p.owner.def.id === 'sari' ? '#f472b6' : '#38bdf8';
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, col); grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, parts) {
  for (const p of parts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function drawDamageNumbers(ctx, nums) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Arial, sans-serif';
  for (const n of nums) {
    ctx.globalAlpha = Math.max(0, n.life / 30);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.strokeText(String(n.value), n.x, n.y);
    ctx.fillText(String(n.value), n.x, n.y);
  }
  ctx.restore();
}

// HUD: names, health bars, meter bars, timer, round pips.
export function drawHUD(ctx, g) {
  const { p1, p2, timeLeft, round } = g;
  ctx.save();
  ctx.textAlign = 'left';
  // P1 (left).
  ctx.fillStyle = '#0f0a1e'; rr(ctx, 36, 26, 480, 30, 6); ctx.fill();
  ctx.fillStyle = p1.def.color;
  const w1 = 472 * Math.max(0, p1.hp / p1.maxHp);
  rr(ctx, 40, 30, w1, 22, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`${p1.name}  ·  ${p1.def.title}`, 40, 78);
  // P1 meter.
  ctx.fillStyle = '#0f0a1e'; rr(ctx, 40, 86, 240, 12, 6); ctx.fill();
  ctx.fillStyle = p1.meter >= 50 ? '#facc15' : '#7dd3fc';
  rr(ctx, 42, 88, 236 * (p1.meter / 100), 8, 4); ctx.fill();
  ctx.fillStyle = '#e5e7eb'; ctx.font = '13px Arial, sans-serif';
  ctx.fillText(p1.meter >= 50 ? 'SPECIAL READY' : 'METER', 288, 98);
  // P2 (right).
  ctx.fillStyle = '#0f0a1e'; rr(ctx, 764, 26, 480, 30, 6); ctx.fill();
  ctx.fillStyle = p2.def.color;
  const w2 = 472 * Math.max(0, p2.hp / p2.maxHp);
  rr(ctx, 1240 - 40 - w2, 30, w2, 22, 5); ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`${p2.name}  ·  ${p2.def.title}`, 1240, 78);
  ctx.fillStyle = '#0f0a1e'; rr(ctx, 1000, 86, 240, 12, 6); ctx.fill();
  ctx.fillStyle = p2.meter >= 50 ? '#facc15' : '#7dd3fc';
  rr(ctx, 1002, 88, 236 * (p2.meter / 100), 8, 4); ctx.fill();
  ctx.fillStyle = '#e5e7eb'; ctx.font = '13px Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(p2.meter >= 50 ? 'SPECIAL READY' : 'METER', 880, 98);
  // Timer + round.
  ctx.fillStyle = '#0f0a1e';
  ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, 63);
  ctx.font = 'bold 15px Arial, sans-serif'; ctx.fillStyle = '#facc15';
  ctx.fillText(`ROUND ${round}`, 640, 108);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#facc15' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(560 - i * 26, 52, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#facc15' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(720 + i * 26, 52, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawBanner(ctx, lines, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,4,24,0.55)';
  ctx.fillRect(0, 250, 1280, 170);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.strokeStyle = '#000'; ctx.lineWidth = 8;
  ctx.strokeText(lines, 640, 330);
  ctx.fillText(lines, 640, 330);
  if (sub) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(sub, 640, 382);
  }
  ctx.restore();
}
