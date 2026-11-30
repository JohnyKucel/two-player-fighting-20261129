// Night Market Duel — one fighter: physics, attacks, blocking, meter, stun.
import { ARENA, MOVES } from './config.js';

let nextId = 0;

export function makeFighter(def, x, facing) {
  return {
    id: nextId++, def, name: def.name, x, y: ARENA.floorY,
    vx: 0, vy: 0, facing, // 1 = faces right, -1 = faces left
    hp: def.hp, maxHp: def.hp, meter: 0,
    onGround: true, blocking: false, crouching: false,
    state: 'idle', // idle | walk | jump | attack | hurt | blockstun | ko | win
    stateT: 0, move: null, moveT: 0, moveHit: false,
    stun: 0, hitFlash: 0, roundsWon: 0,
    walkPhase: 0, attackPose: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = ARENA.floorY; f.vx = 0; f.vy = 0; f.facing = facing;
  f.hp = f.maxHp; f.meter = Math.min(f.meter, 100);
  f.onGround = true; f.blocking = false;
  f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0; f.moveHit = false;
  f.stun = 0; f.hitFlash = 0; f.walkPhase = 0;
}

function startMove(f, key) {
  const m = MOVES[key];
  if (!m) return false;
  if (key === 'special' && f.meter < 50) return false;
  f.move = key; f.moveT = 0; f.moveHit = false;
  f.state = 'attack'; f.stateT = 0; f.attackPose = 1;
  if (key === 'special') f.meter -= 50;
  return true;
}

// Returns a projectile to spawn, or null.
export function updateFighter(f, foe, held, attacks, dt) {
  f.stateT++;
  if (f.hitFlash > 0) f.hitFlash--;
  if (f.stun > 0) {
    f.stun--;
    if (f.stun === 0 && f.state === 'hurt') { f.state = 'idle'; f.stateT = 0; }
    if (f.stun === 0 && f.state === 'blockstun') { f.state = 'idle'; f.stateT = 0; }
  }

  let projectile = null;
  const busy = f.state === 'attack' || f.state === 'hurt' || f.state === 'blockstun' || f.state === 'ko' || f.state === 'win';

  if (!busy) {
    f.blocking = held.block && f.onGround;
    if (f.blocking) { f.state = 'idle'; }
    const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    if (dir !== 0 && !f.blocking) {
      f.vx = dir * f.def.speed;
      f.x += f.vx;
      f.state = 'walk'; f.walkPhase += 0.25;
      f.facing = dir;
    } else {
      f.vx = 0;
      if (f.state !== 'idle' || f.stateT > 4) { if (f.state === 'walk') { f.state = 'idle'; f.stateT = 0; } }
    }
    if (held.jump && f.onGround && !f.blocking) {
      f.vy = -f.def.jump; f.onGround = false; f.state = 'jump'; f.stateT = 0;
    }
    // Attack priority: special, then sweep, kick, jab.
    for (const key of ['special', 'sweep', 'kick', 'jab']) {
      if (attacks[key]) {
        if (startMove(f, key)) {
          if (key === 'special') {
            projectile = { x: f.x + f.facing * 55, y: f.y - 95, vx: f.facing * 9, owner: f, damage: MOVES.special.damage, life: 90 };
          }
        }
        break;
      }
    }
  }

  if (f.state === 'attack' && f.move) {
    const m = MOVES[f.move];
    f.moveT++;
    if (f.moveT >= m.startup + m.active + m.recovery) {
      f.move = null; f.state = f.onGround ? 'idle' : 'jump'; f.stateT = 0; f.attackPose = 0;
    }
  }

  // Gravity + floor.
  if (!f.onGround) {
    f.vy += 0.7;
    f.y += f.vy;
    if (f.y >= ARENA.floorY) { f.y = ARENA.floorY; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
  }

  // Face the foe when idle-ish.
  if (!busy && foe) f.facing = foe.x >= f.x ? 1 : -1;

  // Keep inside the arena and stop fighters overlapping.
  f.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, f.x));
  return projectile;
}

// Resolve one attack's hit. Returns 'hit' | 'blocked' | 'whiff' | null (not in active window yet).
export function resolveAttackHit(att, foe) {
  if (!att.move || att.moveHit) return null;
  const m = MOVES[att.move];
  if (att.moveT < m.startup || att.moveT >= m.startup + m.active) return null;
  const reach = m.range;
  const gap = Math.abs(foe.x - att.x) - 46; // body half-widths
  if (gap > reach) return 'whiff';
  att.moveHit = true;
  const blocked = foe.blocking && foe.onGround && foe.state !== 'ko' && foe.state !== 'hurt';
  const dmg = blocked ? 1 : m.damage;
  foe.hp = Math.max(0, foe.hp - dmg);
  foe.meter = Math.min(100, foe.meter + 6);
  att.meter = Math.min(100, att.meter + m.meter);
  foe.hitFlash = 6;
  if (blocked) {
    foe.state = 'blockstun'; foe.stun = 8; foe.stateT = 0;
    foe.x += (foe.x >= att.x ? 1 : -1) * 6;
    return 'blocked';
  }
  foe.state = 'hurt'; foe.stun = m.stun; foe.stateT = 0;
  foe.x += (foe.x >= att.x ? 1 : -1) * m.knock;
  foe.vx = 0;
  return 'hit';
}

export function isDown(f) { return f.hp <= 0; }
