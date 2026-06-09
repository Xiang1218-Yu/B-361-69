export const GAME_CONFIG = {
  cameraStartPos: { x: 0, y: 3, z: 6 },
  character: {
    maxHealth: 100,
    moveSpeed: 0.08,
    jumpForce: 0.2,
    gravity: 0.01
  },
  combat: {
    attackRange: {
      punch: 0.6,
      kick: 0.9,
      combo: 1.0
    },
    attackDamage: {
      punch: 10,
      kick: 15,
      combo: 25
    },
    blockReduction: 0.8,
    dodgeDuration: 300,
    dodgeSpeed: 0.25,
    dodgeCooldown: 600,
    comboWindow: 800
  },
  difficulty: {
    easy: {
      name: '简单',
      aiSpeed: 0.02,
      attackChance: 0.02,
      reactionTime: 500,
      blockChance: 0.1,
      dodgeChance: 0.05,
      aggression: 0.3
    },
    normal: {
      name: '普通',
      aiSpeed: 0.035,
      attackChance: 0.05,
      reactionTime: 250,
      blockChance: 0.25,
      dodgeChance: 0.15,
      aggression: 0.6
    },
    hard: {
      name: '困难',
      aiSpeed: 0.05,
      attackChance: 0.08,
      reactionTime: 100,
      blockChance: 0.4,
      dodgeChance: 0.3,
      aggression: 0.85
    },
    nightmare: {
      name: '噩梦',
      aiSpeed: 0.065,
      attackChance: 0.12,
      reactionTime: 50,
      blockChance: 0.55,
      dodgeChance: 0.45,
      aggression: 1.0
    }
  }
};

export const CONTROLS = {
  moveLeft: ['KeyA', 'ArrowLeft'],
  moveRight: ['KeyD', 'ArrowRight'],
  jump: ['KeyK', 'Space'],
  punch: ['KeyJ'],
  kick: ['KeyI'],
  block: ['KeyL'],
  dodge: ['Semicolon', 'KeySlash']
};

export const COMBOS = [
  { sequence: ['punch', 'punch', 'kick'], name: '三连击', damage: 35, range: 1.0 },
  { sequence: ['kick', 'punch', 'punch'], name: '疾风连打', damage: 30, range: 0.9 },
  { sequence: ['punch', 'kick', 'kick'], name: '旋风腿', damage: 40, range: 1.1 }
];

export const AI_STATES = {
  IDLE: 'idle',
  APPROACH: 'approach',
  RETREAT: 'retreat',
  ATTACK: 'attack',
  BLOCK: 'block',
  DODGE: 'dodge',
  COOLDOWN: 'cooldown'
};
