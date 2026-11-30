// Night Market Duel — bootstrap: canvas, game loop, menu, controls, scene hooks.
import { ARENA, FIGHTERS } from './config.js';
import { makeMatch, startMatch, startRound, updateMatch, applyScene } from './game.js';
import { initInput, heldKeys, consumePress, pressAttack, clearPresses, takeClicks, isDown, P1_KEYS, P2_KEYS } from './input.js';
import { drawStage, drawFighter, drawProjectile, drawParticles, drawDamageNumbers, drawHUD, drawBanner } from './render.js';
import { ensureAudio, playSound, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const g = makeMatch();
window.__fight = g; // test hook: lets a play-test read live state.

let t = 0;
let last = performance.now();

function attacksFrom(map) {
  return {
    jab: consumePress(map, 'jab'), kick: consumePress(map, 'kick'),
    sweep: consumePress(map, 'sweep'), special: consumePress(map, 'special'),
  };
}

function handleAction(code) {
  ensureAudio();
  if (code === 'KeyM') { toggleMute(); return; }
  pressAttack(code);
  if (code === 'Enter' || code === 'Space') {
    if (g.phase === 'menu') { playSound('select'); startMatch(g); }
    else if (g.phase === 'matchEnd') { playSound('select'); startMatch(g); }
  }
  if (code === 'KeyR' && (g.phase === 'matchEnd' || g.phase === 'roundEnd')) { playSound('select'); startMatch(g); }
  if (code === 'KeyC' && g.phase === 'menu') { g.cpu = !g.cpu; playSound('select'); }
}

initInput(canvas, handleAction);

function drawMenu() {
  drawStage(ctx, t, 0, 0);
  // Title.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.strokeStyle = '#160b2e'; ctx.lineWidth = 10;
  ctx.strokeText('NIGHT MARKET', 640, 190);
  ctx.fillText('NIGHT MARKET', 640, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.strokeText('DUEL', 640, 272);
  ctx.fillText('DUEL', 640, 272);
  ctx.fillStyle = '#f472b6'; ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('SARI  vs  BIMO  —  first to 2 rounds wins the night', 640, 322);
  // Fighter cards.
  for (const [i, f] of FIGHTERS.entries()) {
    const x = 300 + i * 380;
    ctx.fillStyle = 'rgba(10,4,24,0.72)';
    ctx.beginPath(); ctx.roundRect(x, 360, 300, 130, 14); ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, 360, 300, 130, 14); ctx.stroke();
    ctx.fillStyle = f.color; ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText(f.name, 640 - 340 + i * 380 + 150, 400);
    ctx.fillStyle = '#fff'; ctx.font = '20px Arial, sans-serif';
    ctx.fillText(f.title, 640 - 340 + i * 380 + 150, 430);
    ctx.fillStyle = '#d1d5db'; ctx.font = '15px Arial, sans-serif';
    ctx.fillText(f.trait, 640 - 340 + i * 380 + 150, 460);
  }
  // Controls.
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Arial, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H sweep · T special', 640, 540);
  ctx.fillText('P2 — Arrows move/jump/block · K jab · L kick · ; sweep · \' special', 640, 570);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 26px Arial, sans-serif';
  const blink = Math.sin(t * 0.08) > 0 ? 1 : 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText(g.cpu ? 'CLICK or press ENTER — FIGHT!  (P2 = CPU, press C for 2 players)' : 'CLICK or press ENTER — FIGHT!  (press C for CPU vs P2)', 640, 620);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9ca3af'; ctx.font = '15px Arial, sans-serif';
  ctx.fillText('Best of 3 · 60-second rounds · meter builds as you fight · M mutes sound', 640, 652);
  ctx.restore();
  // Idle fighters flanking the title.
  drawFighter(ctx, { ...g.p1, x: 180, y: ARENA.floorY, facing: 1, state: 'idle', stateT: t, hitFlash: 0, walkPhase: 0 }, t);
  drawFighter(ctx, { ...g.p2, x: 1100, y: ARENA.floorY, facing: -1, state: 'idle', stateT: t, hitFlash: 0, walkPhase: 0 }, t);
}

function drawEndScreen() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,4,24,0.6)';
  ctx.fillRect(0, 520, 1280, 90);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('Press R or click REMATCH — or ENTER to fight again', 640, 556);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 22px Arial, sans-serif';
  const blink = Math.sin(t * 0.08) > 0 ? 1 : 0.4;
  ctx.globalAlpha = blink;
  ctx.fillText('[ REMATCH ]', 640, 592);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  t++;
  // Fixed-step updates (60 Hz) for deterministic-feeling play.
  const steps = Math.max(1, Math.round(dt / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    if (!frozenScene && (g.phase === 'fight' || g.phase === 'intro' || g.phase === 'roundEnd' || g.phase === 'matchEnd')) {
      updateMatch(g, heldKeys(P1_KEYS), attacksFrom(P1_KEYS), heldKeys(P2_KEYS), attacksFrom(P2_KEYS));
    }
    clearPresses();
  }
  // Clicks: menu start, rematch, mute button.
  for (const c of takeClicks()) {
    ensureAudio();
    if (c.x > 1180 && c.y < 40) { toggleMute(); continue; }
    if (g.phase === 'menu') { playSound('select'); startMatch(g); }
    else if (g.phase === 'matchEnd' && c.y > 520) { playSound('select'); startMatch(g); }
  }

  const sx = g.shake ? (Math.random() - 0.5) * g.shake : 0;
  const sy = g.shake ? (Math.random() - 0.5) * g.shake : 0;
  ctx.clearRect(0, 0, ARENA.width, ARENA.height);
  if (g.phase === 'menu') { drawMenu(); }
  else {
    drawStage(ctx, t, sx, sy);
    for (const p of g.projectiles) drawProjectile(ctx, p);
    drawFighter(ctx, g.p1, t);
    drawFighter(ctx, g.p2, t);
    drawParticles(ctx, g.particles);
    drawDamageNumbers(ctx, g.damageNums);
    drawHUD(ctx, g);
    if (g.phase === 'intro' || g.phase === 'roundEnd' || g.phase === 'matchEnd') {
      drawBanner(ctx, g.banner, g.bannerSub);
    }
    if (g.phase === 'fight' && g.phaseT < 40) {
      ctx.save(); ctx.textAlign = 'center';
      ctx.fillStyle = '#fff'; ctx.font = 'bold 54px Arial, sans-serif';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 7;
      ctx.strokeText('FIGHT!', 640, 300); ctx.fillText('FIGHT!', 640, 300);
      ctx.restore();
    }
    if (g.phase === 'matchEnd') drawEndScreen();
  }
  // Mute indicator.
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,24,0.7)';
  ctx.beginPath(); ctx.roundRect(1180, 8, 92, 28, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '15px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(isMuted() ? 'MUTED (M)' : 'SOUND (M)', 1226, 27);
  ctx.restore();
  requestAnimationFrame(frame);
}

// Screenshot scenes (?scene=menu|fight|special|ko) stage the real game state.
const scene = params.get('scene');
const frozenScene = scene !== null; // staged shot: pose the frame, do not advance the match.
if (scene && scene !== 'menu') applyScene(g, scene);
requestAnimationFrame(frame);
