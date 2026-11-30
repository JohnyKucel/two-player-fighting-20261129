// Night Market Duel — match flow: menu, rounds, timer, KO, winner, CPU opponent.
// Also owns projectiles, hit sparks, damage numbers and screen shake.
import { ARENA, ROUND_TIME, ROUNDS_TO_WIN, MOVES, FIGHTERS } from './config.js';
import { makeFighter, resetFighter, updateFighter, resolveAttackHit, isDown } from './fighter.js';
import { playSound } from './audio.js';

export function makeMatch() {
  return {
    phase: 'menu', // menu | intro | fight | roundEnd | matchEnd
    phaseT: 0, round: 1, timeLeft: ROUND_TIME,
    p1: makeFighter(FIGHTERS[0], 420, 1),
    p2: makeFighter(FIGHTERS[1], 860, -1),
    projectiles: [], particles: [], damageNums: [],
    hitstop: 0, shake: 0, banner: '', bannerSub: '',
    cpu: false, winner: null, lastHit: '',
  };
}

export function startMatch(g) {
  g.p1.roundsWon = 0; g.p2.roundsWon = 0;
  g.round = 1; g.winner = null;
  startRound(g);
}

export function startRound(g) {
  resetFighter(g.p1, 420, 1);
  resetFighter(g.p2, 860, -1);
  g.timeLeft = ROUND_TIME;
  g.projectiles = []; g.particles = []; g.damageNums = [];
  g.phase = 'intro'; g.phaseT = 0;
  g.banner = `ROUND ${g.round}`;
  g.bannerSub = `${g.p1.name} vs ${g.p2.name} — first to ${ROUNDS_TO_WIN} rounds`;
  playSound('round');
}

function burst(g, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random() * 0.6) * speed;
    g.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 18 + Math.random() * 10, max: 28, size: 2 + Math.random() * 4, color });
  }
}

function endRound(g, winner) {
  const loser = winner === g.p1 ? g.p2 : g.p1;
  winner.roundsWon++;
  loser.state = 'ko'; loser.stateT = 0; loser.stun = 0;
  winner.state = 'win'; winner.stateT = 0;
  g.projectiles = [];
  playSound('ko');
  g.shake = 14;
  burst(g, loser.x, loser.y - 110, '#ffd166', 26, 7);
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    g.phase = 'matchEnd'; g.phaseT = 0; g.winner = winner;
    g.banner = `${winner.name} WINS!`;
    g.bannerSub = `${winner.name} takes the night — press R or click REMATCH to fight again`;
  } else {
    g.phase = 'roundEnd'; g.phaseT = 0;
    g.banner = 'K.O.!';
    g.bannerSub = `${winner.name} takes round ${g.round} — ${winner.roundsWon} to ${winner === g.p1 ? g.p2.roundsWon : g.p1.roundsWon}`;
  }
}

// Simple CPU brain for P2: approach, attack in range, block sometimes, jump rarely.
function cpuInput(g, now) {
  const me = g.p2, foe = g.p1;
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const held = { left: false, right: false, jump: false, block: false };
  const attacks = { jab: false, kick: false, sweep: false, special: false };
  if (me.state === 'hurt' || me.state === 'blockstun' || me.state === 'attack') return { held, attacks };
  if (foe.state === 'attack' && dist < 170 && Math.random() < 0.35) { held.block = true; return { held, attacks }; }
  if (dist > 120) { held[gap > 0 ? 'right' : 'left'] = true; }
  else if (dist > 95 && Math.random() < 0.06) attacks.kick = true;
  else if (dist <= 95 && Math.random() < 0.12) attacks.jab = true;
  else if (dist <= 105 && Math.random() < 0.03) attacks.sweep = true;
  if (me.meter >= 50 && dist > 200 && Math.random() < 0.08) attacks.special = true;
  if (Math.random() < 0.004) held.jump = true;
  return { held, attacks };
}

export function updateMatch(g, p1Held, p1Attacks, p2Held, p2Attacks) {
  g.phaseT++;
  if (g.shake > 0) g.shake *= 0.85;
  if (g.hitstop > 0) { g.hitstop--; return; }

  // Particles + damage numbers always animate.
  for (const p of g.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--; }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const n of g.damageNums) { n.y -= 1.2; n.life--; }
  g.damageNums = g.damageNums.filter((n) => n.life > 0);

  if (g.phase === 'intro') {
    if (g.phaseT > 95) { g.phase = 'fight'; g.phaseT = 0; g.banner = ''; playSound('bell'); }
    return;
  }
  if (g.phase === 'roundEnd') {
    if (g.phaseT > 130) { g.round++; startRound(g); }
    return;
  }
  if (g.phase === 'matchEnd' || g.phase === 'menu') return;
  if (g.phase !== 'fight') return;

  // Timer.
  g.timeLeft -= 1 / 60;
  if (g.timeLeft <= 0) {
    g.timeLeft = 0;
    const winner = g.p1.hp === g.p2.hp ? (g.p1.x < g.p2.x ? g.p1 : g.p2) : (g.p1.hp > g.p2.hp ? g.p1 : g.p2);
    endRound(g, winner);
    return;
  }

  let p2h = p2Held, p2a = p2Attacks;
  if (g.cpu) { const c = cpuInput(g); p2h = c.held; p2a = c.attacks; }

  const pr1 = updateFighter(g.p1, g.p2, p1Held, p1Attacks, 1 / 60);
  const pr2 = updateFighter(g.p2, g.p1, p2h, p2a, 1 / 60);
  if (pr1) { g.projectiles.push(pr1); playSound('special'); }
  if (pr2) { g.projectiles.push(pr2); playSound('special'); }

  // Melee hits.
  for (const [att, foe] of [[g.p1, g.p2], [g.p2, g.p1]]) {
    const r = resolveAttackHit(att, foe);
    if (r === 'hit' || r === 'blocked') {
      const m = MOVES[att.move];
      const hx = foe.x - foe.facing * 30;
      if (r === 'hit') {
        playSound('hit');
        g.hitstop = 5; g.shake = 6;
        burst(g, hx, foe.y - 110, '#ffd166', 12, 5);
        burst(g, hx, foe.y - 110, att.def.accent, 6, 4);
        g.damageNums.push({ x: hx, y: foe.y - 170, value: m.damage, life: 30 });
      } else {
        playSound('block');
        g.hitstop = 2;
        burst(g, hx, foe.y - 110, '#7dd3fc', 7, 3);
        g.damageNums.push({ x: hx, y: foe.y - 170, value: 'BLOCK', life: 24 });
      }
    } else if (r === 'whiff' && att.move) {
      // Whiffed attack still makes its whoosh once.
      if (att.moveT === MOVES[att.move].startup) playSound(MOVES[att.move].sound);
    }
  }

  // Projectiles.
  for (const p of g.projectiles) {
    p.x += p.vx; p.life--;
    const foe = p.owner === g.p1 ? g.p2 : g.p1;
    if (Math.abs(p.x - foe.x) < 52 && p.y > foe.y - 190 && p.y < foe.y + 10) {
      const blocked = foe.blocking && foe.onGround;
      foe.hp = Math.max(0, foe.hp - (blocked ? 1 : p.damage));
      foe.meter = Math.min(100, foe.meter + 6);
      if (blocked) { foe.state = 'blockstun'; foe.stun = 8; playSound('block'); }
      else { foe.state = 'hurt'; foe.stun = 22; foe.hitFlash = 6; playSound('hit'); g.hitstop = 5; g.shake = 6; }
      g.damageNums.push({ x: foe.x, y: foe.y - 170, value: blocked ? 'BLOCK' : p.damage, life: 30 });
      burst(g, p.x, p.y, p.owner.def.accent, 14, 6);
      p.life = 0;
    }
  }
  g.projectiles = g.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < 1260);

  // Push fighters apart so they never overlap.
  const minGap = 92;
  if (Math.abs(g.p1.x - g.p2.x) < minGap) {
    const mid = (g.p1.x + g.p2.x) / 2;
    const dir = g.p1.x <= g.p2.x ? -1 : 1;
    g.p1.x = Math.max(ARENA.leftWall, mid + dir * minGap / 2);
    g.p2.x = Math.min(ARENA.rightWall, mid - dir * minGap / 2);
  }

  if (isDown(g.p1)) endRound(g, g.p2);
  else if (isDown(g.p2)) endRound(g, g.p1);
}

// Deterministic staged states for the screenshots (real game code, real render).
export function applyScene(g, scene) {
  if (scene === 'fight') {
    g.phase = 'fight'; g.phaseT = 30; g.timeLeft = 42;
    g.p1.x = 500; g.p2.x = 760; g.p1.facing = 1; g.p2.facing = -1;
    g.p1.hp = 68; g.p2.hp = 74; g.p1.meter = 62; g.p2.meter = 38;
    g.p1.state = 'attack'; g.p1.move = 'kick'; g.p1.moveT = 9; g.p1.stateT = 9;
    g.p2.state = 'hurt'; g.p2.stun = 12; g.p2.hitFlash = 4;
    burst(g, 640, 500, '#ffd166', 14, 5);
    g.particles.forEach((p) => { p.life = 150; p.max = 150; });
    g.damageNums.push({ x: 640, y: 420, value: 10, life: 200 });
  } else if (scene === 'special') {
    g.phase = 'fight'; g.phaseT = 40; g.timeLeft = 51;
    g.p1.x = 420; g.p2.x = 880; g.p1.facing = 1; g.p2.facing = -1;
    g.p1.hp = 82; g.p2.hp = 90; g.p1.meter = 12; g.p2.meter = 74;
    g.p1.state = 'attack'; g.p1.move = 'special'; g.p1.moveT = 13; g.p1.stateT = 13;
    g.projectiles.push({ x: 560, y: 525, vx: 9, owner: g.p1, damage: 14, life: 80 });
    g.p2.state = 'idle';
  } else if (scene === 'ko') {
    g.phase = 'matchEnd'; g.phaseT = 40; g.round = 3; g.timeLeft = 12;
    g.p1.hp = 41; g.p2.hp = 0; g.p1.meter = 88; g.p2.meter = 20;
    g.p1.roundsWon = 2; g.p2.roundsWon = 1;
    g.p1.x = 600; g.p2.x = 760; g.p1.facing = 1; g.p2.facing = -1;
    g.p1.state = 'win'; g.p2.state = 'ko';
    g.winner = g.p1;
    g.banner = 'SARI WINS!';
    g.bannerSub = 'Sari takes the night — press R or click REMATCH to fight again';
    burst(g, 760, 500, '#ffd166', 20, 6);
    g.particles.forEach((p) => { p.life = 150; p.max = 150; });
  }
}
