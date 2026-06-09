export class AIManager {
    constructor(difficulty = 'normal') {
        this.difficulty = difficulty;
        this.config = this.getDifficultyConfig(difficulty);
        this.state = 'idle';
        this.stateTimer = 0;
        this.decisionCooldown = 0;
        this.lastAttackTime = 0;
        this.comboCount = 0;
        this.behaviorPatterns = this.definePatterns();
    }

    getDifficultyConfig(difficulty) {
        const configs = {
            easy: {
                reactionTime: 0.8,
                attackChance: 0.02,
                blockChance: 0.2,
                dodgeChance: 0.1,
                moveSpeed: 0.02,
                comboChance: 0.1,
                maxCombo: 2,
                aggression: 0.3,
                defenseBias: 0.7
            },
            normal: {
                reactionTime: 0.5,
                attackChance: 0.04,
                blockChance: 0.4,
                dodgeChance: 0.3,
                moveSpeed: 0.035,
                comboChance: 0.3,
                maxCombo: 3,
                aggression: 0.6,
                defenseBias: 0.5
            },
            hard: {
                reactionTime: 0.2,
                attackChance: 0.06,
                blockChance: 0.6,
                dodgeChance: 0.5,
                moveSpeed: 0.05,
                comboChance: 0.5,
                maxCombo: 5,
                aggression: 0.85,
                defenseBias: 0.3
            },
            nightmare: {
                reactionTime: 0.1,
                attackChance: 0.08,
                blockChance: 0.8,
                dodgeChance: 0.7,
                moveSpeed: 0.06,
                comboChance: 0.7,
                maxCombo: 7,
                aggression: 0.95,
                defenseBias: 0.2
            }
        };
        return configs[difficulty] || configs.normal;
    }

    definePatterns() {
        return {
            aggressive: {
                name: 'aggressive',
                description: '主动进攻型',
                behavior: (distance, enemyHealth, selfHealth) => {
                    if (distance > 1.2) return 'approach';
                    if (Math.random() < this.config.attackChance * 1.5) return 'attack';
                    if (distance < 0.6 && Math.random() < 0.3) return 'retreat';
                    return 'idle';
                }
            },
            defensive: {
                name: 'defensive',
                description: '防守反击型',
                behavior: (distance, enemyHealth, selfHealth) => {
                    if (distance < 0.8 && Math.random() < this.config.blockChance * 1.3) return 'block';
                    if (distance > 1.5) return 'approach';
                    if (distance < 1.0 && Math.random() < this.config.attackChance * 0.5) return 'attack';
                    if (distance < 0.7 && Math.random() < 0.4) return 'dodge';
                    return 'idle';
                }
            },
            balanced: {
                name: 'balanced',
                description: '平衡型',
                behavior: (distance, enemyHealth, selfHealth) => {
                    if (distance > 1.2) return 'approach';
                    if (distance < 0.6) return 'retreat';
                    if (Math.random() < this.config.attackChance) return 'attack';
                    if (Math.random() < 0.3) return 'block';
                    return 'idle';
                }
            },
            counter: {
                name: 'counter',
                description: '反击型',
                behavior: (distance, enemyHealth, selfHealth) => {
                    if (distance > 1.0) return 'approach';
                    if (distance < 0.9 && Math.random() < this.config.dodgeChance) return 'dodge';
                    if (distance < 1.0 && Math.random() < this.config.attackChance * 0.8) return 'attack';
                    return 'idle';
                }
            },
            trickster: {
                name: 'trickster',
                description: '游击型',
                behavior: (distance, enemyHealth, selfHealth) => {
                    const rand = Math.random();
                    if (distance > 1.5) return 'approach';
                    if (distance < 0.8 && rand < 0.4) return 'retreat';
                    if (rand < this.config.attackChance * 0.7) return 'attack';
                    if (rand < 0.2) return 'dodge';
                    if (rand < 0.3) return 'jump';
                    return 'idle';
                }
            }
        };
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.config = this.getDifficultyConfig(difficulty);
    }

    selectPattern(selfHealth, enemyHealth) {
        const healthRatio = selfHealth / 100;
        const patterns = Object.keys(this.behaviorPatterns);
        
        let patternName;
        
        if (healthRatio > 0.7) {
            patternName = Math.random() < this.config.aggression ? 'aggressive' : 'balanced';
        } else if (healthRatio > 0.3) {
            patternName = Math.random() < 0.5 ? 'balanced' : 'counter';
        } else {
            patternName = Math.random() < this.config.defenseBias ? 'defensive' : 'trickster';
        }
        
        if (Math.random() < 0.2) {
            patternName = patterns[Math.floor(Math.random() * patterns.length)];
        }
        
        return this.behaviorPatterns[patternName];
    }

    update(dt, self, enemy) {
        this.stateTimer -= dt;
        this.decisionCooldown -= dt;

        const distance = Math.abs(self.group.position.x - enemy.group.position.x);
        const selfHealth = self.health;
        const enemyHealth = enemy.health;

        if (this.decisionCooldown <= 0) {
            const pattern = this.selectPattern(selfHealth, enemyHealth);
            const action = pattern.behavior(distance, enemyHealth, selfHealth);
            this.executeAction(action, self, enemy, distance);
            this.decisionCooldown = this.config.reactionTime * (0.8 + Math.random() * 0.4);
        }

        return this.currentAction;
    }

    executeAction(action, self, enemy, distance) {
        this.currentAction = { type: action };
        
        switch (action) {
            case 'approach':
                this.currentAction.move = (enemy.group.position.x - self.group.position.x) > 0 ? 1 : -1;
                break;
            case 'retreat':
                this.currentAction.move = (enemy.group.position.x - self.group.position.x) > 0 ? -1 : 1;
                break;
            case 'attack':
                const now = Date.now();
                if (now - this.lastAttackTime > 500 && !self.isAttacking) {
                    this.currentAction.attack = this.selectAttackType(distance);
                    this.lastAttackTime = now;
                    
                    if (this.comboCount < this.config.maxCombo && Math.random() < this.config.comboChance) {
                        this.comboCount++;
                    } else {
                        this.comboCount = 0;
                    }
                }
                break;
            case 'block':
                this.currentAction.block = true;
                break;
            case 'dodge':
                this.currentAction.dodge = Math.random() < 0.5 ? 'left' : 'right';
                break;
            case 'jump':
                this.currentAction.jump = true;
                break;
            case 'idle':
            default:
                break;
        }
    }

    selectAttackType(distance) {
        if (distance > 1.0) {
            return Math.random() < 0.7 ? 'kick' : 'punch';
        }
        return Math.random() < 0.6 ? 'punch' : 'kick';
    }

    shouldBlock(attacker) {
        return Math.random() < this.config.blockChance;
    }

    shouldDodge(attacker) {
        return Math.random() < this.config.dodgeChance;
    }

    reset() {
        this.state = 'idle';
        this.stateTimer = 0;
        this.decisionCooldown = 0;
        this.lastAttackTime = 0;
        this.comboCount = 0;
        this.currentAction = null;
    }
}
