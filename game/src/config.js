// Night Market Duel — fighter and move data.
// Two original fighters. No commercial characters, names, art or music.
export const ARENA = { width: 1280, height: 720, floorY: 620, leftWall: 70, rightWall: 1210 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const MOVES = {
  jab:     { name: 'Jab',     range: 82,  damage: 6,  startup: 4,  active: 3, recovery: 9,  stun: 14, knock: 2.5, meter: 8,  sound: 'jab' },
  kick:    { name: 'Kick',    range: 118, damage: 10, startup: 8,  active: 4, recovery: 15, stun: 20, knock: 5,   meter: 12, sound: 'kick' },
  sweep:   { name: 'Sweep',   range: 100, damage: 8,  startup: 11, active: 4, recovery: 19, stun: 26, knock: 7,   meter: 12, sound: 'sweep' },
  special: { name: 'Special', range: 900, damage: 14, startup: 12, active: 1, recovery: 24, stun: 24, knock: 8,   meter: -50, sound: 'special', projectile: true },
};

export const FIGHTERS = [
  {
    id: 'sari', name: 'SARI', title: 'the Kite Dancer',
    color: '#2dd4bf', dark: '#0f766e', accent: '#f472b6', skin: '#f2c89b',
    speed: 4.6, jump: 13.5, hp: 100,
    desc: 'Fast hands, quick feet. Her jab comes out in a blink and her kite-sash special cuts across the whole market.',
    trait: 'Fastest jab in the market',
  },
  {
    id: 'bimo', name: 'BIMO', title: 'the Brass Gong',
    color: '#f59e0b', dark: '#92400e', accent: '#38bdf8', skin: '#d9a066',
    speed: 3.6, jump: 12.5, hp: 100,
    desc: 'Slow, heavy, and impossible to ignore. His kick reaches further than it should and his gong blast hits like a bell.',
    trait: 'Longest kick, hardest hits',
  },
];
