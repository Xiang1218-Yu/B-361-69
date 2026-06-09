// 角色基础属性
export const characterStats = [
    {
        id: 'player',
        name: '玩家',
        color: 0x00f2ff,
        speed: 0.1,
        damage: 10,
        hp: 100
    },
    {
        id: 'enemy',
        name: '对手',
        color: 0xff007b,
        speed: 0.02,
        damage: 5,
        hp: 100
    }
];

// 全局游戏配置
export const gameConfig = {
    gravity: -0.01,
    arenaSize: 20,
    cameraStartPos: { x: 0, y: 2, z: 6 }
};

// 难度档位配置：分别控制 AI 反应速度、攻击概率、伤害倍率、移动速度、行为模式权重
export const difficultyPresets = {
    easy: {
        id: 'easy',
        label: '简单',
        description: '适合新手：AI 反应慢、伤害低',
        aiReactionMs: 600,
        aiMoveSpeed: 0.022,
        aiAttackChance: 0.025,
        aiBlockChance: 0.02,
        aiDodgeChance: 0.01,
        aiComboChance: 0,
        damageMultiplier: 0.7,
        behaviorWeights: { aggressive: 0.2, balanced: 0.7, defensive: 0.1 }
    },
    normal: {
        id: 'normal',
        label: '普通',
        description: '标准体验：AI 行为均衡',
        aiReactionMs: 350,
        aiMoveSpeed: 0.035,
        aiAttackChance: 0.05,
        aiBlockChance: 0.08,
        aiDodgeChance: 0.04,
        aiComboChance: 0.15,
        damageMultiplier: 1.0,
        behaviorWeights: { aggressive: 0.4, balanced: 0.4, defensive: 0.2 }
    },
    hard: {
        id: 'hard',
        label: '困难',
        description: 'AI 反应快，会格挡和闪避',
        aiReactionMs: 200,
        aiMoveSpeed: 0.05,
        aiAttackChance: 0.08,
        aiBlockChance: 0.18,
        aiDodgeChance: 0.1,
        aiComboChance: 0.35,
        damageMultiplier: 1.2,
        behaviorWeights: { aggressive: 0.5, balanced: 0.3, defensive: 0.2 }
    },
    nightmare: {
        id: 'nightmare',
        label: '噩梦',
        description: '极限挑战：连招频出、几乎没有破绽',
        aiReactionMs: 110,
        aiMoveSpeed: 0.065,
        aiAttackChance: 0.12,
        aiBlockChance: 0.28,
        aiDodgeChance: 0.18,
        aiComboChance: 0.55,
        damageMultiplier: 1.5,
        behaviorWeights: { aggressive: 0.65, balanced: 0.2, defensive: 0.15 }
    }
};

// 连招配方：按时间窗内的按键序列触发
export const comboRecipes = [
    {
        id: 'tripleStrike',
        name: '三连击',
        sequence: ['punch', 'punch', 'kick'],
        damage: 28,
        range: 1.0,
        animation: 'tripleStrike'
    },
    {
        id: 'whirlwind',
        name: '旋风腿',
        sequence: ['kick', 'kick', 'punch'],
        damage: 32,
        range: 1.1,
        animation: 'whirlwind'
    },
    {
        id: 'uppercut',
        name: '升龙拳',
        sequence: ['punch', 'kick', 'punch'],
        damage: 35,
        range: 0.9,
        animation: 'uppercut'
    }
];

// 输入按键映射
export const keyBindings = {
    moveLeft: ['KeyA'],
    moveRight: ['KeyD'],
    jump: ['KeyK', 'Space'],
    punch: ['KeyJ'],
    kick: ['KeyI'],
    block: ['KeyL'],
    dodge: ['KeyU']
};
