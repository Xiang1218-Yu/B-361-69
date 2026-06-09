import { COMBO_DEFINITIONS } from '../config/ComboConfig.js';

const AI_STATE = {
  IDLE: 'idle',
  APPROACH: 'approach',
  ATTACK: 'attack',
  RETREAT: 'retreat',
  BLOCK: 'block',
  DODGE: 'dodge',
  COMBO: 'combo',
  STUNNED: 'stunned',
};

export class AIController {
  constructor(difficultyConfig) {
    this.difficulty = difficultyConfig;
    this.state = AI_STATE.IDLE;
    this.stateTimer = 0;
    this.comboIndex = 0;
    this.comboStep = 0;
    this.decisionCooldown = 0;
    this._lastAttackTime = 0;
  }

  setDifficulty(config) {
    this.difficulty = config;
  }

  reset() {
    this.state = AI_STATE.IDLE;
    this.stateTimer = 0;
    this.comboIndex = 0;
    this.comboStep = 0;
    this.decisionCooldown = 0;
    this._lastAttackTime = 0;
  }

  update(enemy, player, dt) {
    if (enemy.isDead || enemy.isStunned) {
      this.state = AI_STATE.STUNNED;
      return null;
    }

    this.stateTimer -= dt;
    this.decisionCooldown -= dt;

    const dist = enemy.group.position.distanceTo(player.group.position);
    const dir = (player.group.position.x - enemy.group.position.x) > 0 ? 1 : -1;

    switch (this.state) {
      case AI_STATE.IDLE:
        return this._handleIdle(enemy, player, dist, dir);
      case AI_STATE.APPROACH:
        return this._handleApproach(enemy, player, dist, dir);
      case AI_STATE.ATTACK:
        return this._handleAttack(enemy, player, dist, dir);
      case AI_STATE.RETREAT:
        return this._handleRetreat(enemy, player, dist, dir);
      case AI_STATE.BLOCK:
        return this._handleBlock(enemy, player, dist, dir);
      case AI_STATE.DODGE:
        return this._handleDodge(enemy, player, dist, dir);
      case AI_STATE.COMBO:
        return this._handleCombo(enemy, player, dist, dir);
      case AI_STATE.STUNNED:
        return this._handleStunned(enemy, player, dist, dir);
      default:
        this.state = AI_STATE.IDLE;
        return null;
    }
  }

  _handleIdle(enemy, player, dist, dir) {
    if (this.stateTimer > 0) return null;

    if (player.isAttacking) {
      if (this._shouldBlock()) {
        this.state = AI_STATE.BLOCK;
        this.stateTimer = 300 + Math.random() * 200;
        return { action: 'block' };
      }
      if (this._shouldDodge()) {
        this.state = AI_STATE.DODGE;
        this.stateTimer = 400;
        return { action: 'dodge', dir: -dir };
      }
    }

    if (dist > this.difficulty.enemyAggressionRange) {
      this.state = AI_STATE.APPROACH;
      return null;
    }

    if (this._shouldCombo()) {
      this.state = AI_STATE.COMBO;
      this.comboIndex = Math.floor(Math.random() * COMBO_DEFINITIONS.length);
      this.comboStep = 0;
      return null;
    }

    if (Math.random() < this.difficulty.enemyAttackFrequency) {
      this.state = AI_STATE.ATTACK;
      this.stateTimer = 200;
      return null;
    }

    if (dist < 0.6 && Math.random() < 0.3) {
      this.state = AI_STATE.RETREAT;
      this.stateTimer = 300 + Math.random() * 300;
      return null;
    }

    this.stateTimer = 100 + Math.random() * 200;
    return null;
  }

  _handleApproach(enemy, player, dist, dir) {
    if (dist <= this.difficulty.enemyAggressionRange) {
      this.state = AI_STATE.IDLE;
      this.stateTimer = 100;
      return null;
    }

    return { action: 'move', dir, speed: this.difficulty.enemySpeed };
  }

  _handleAttack(enemy, player, dist, dir) {
    if (this.stateTimer > 0) return null;

    const type = Math.random() > 0.5 ? 'punch' : 'kick';
    this.state = AI_STATE.IDLE;
    this.stateTimer = 300 + Math.random() * 400;
    this._lastAttackTime = Date.now();

    return { action: 'attack', type };
  }

  _handleRetreat(enemy, player, dist, dir) {
    if (this.stateTimer <= 0) {
      this.state = AI_STATE.IDLE;
      this.stateTimer = 200;
      return null;
    }
    return { action: 'move', dir: -dir, speed: this.difficulty.enemySpeed * 0.8 };
  }

  _handleBlock(enemy, player, dist, dir) {
    if (this.stateTimer <= 0) {
      this.state = AI_STATE.IDLE;
      this.stateTimer = 100;
      return { action: 'blockStop' };
    }
    return { action: 'block' };
  }

  _handleDodge(enemy, player, dist, dir) {
    if (this.stateTimer <= 0) {
      this.state = AI_STATE.IDLE;
      this.stateTimer = 200;
      return null;
    }
    return { action: 'dodge', dir: -dir };
  }

  _handleCombo(enemy, player, dist, dir) {
    if (dist > this.difficulty.enemyAggressionRange + 0.2) {
      this.state = AI_STATE.APPROACH;
      return null;
    }

    const combo = COMBO_DEFINITIONS[this.comboIndex];
    if (!combo || this.comboStep >= combo.sequence.length) {
      this.state = AI_STATE.IDLE;
      this.stateTimer = 500;
      return null;
    }

    const now = Date.now();
    if (now - this._lastAttackTime < 350) return null;

    const key = combo.sequence[this.comboStep];
    const type = key === 'KeyJ' ? 'punch' : 'kick';
    this.comboStep++;
    this._lastAttackTime = now;

    if (this.comboStep >= combo.sequence.length) {
      return { action: 'comboAttack', type, combo };
    }

    return { action: 'attack', type };
  }

  _handleStunned(enemy, player, dist, dir) {
    if (!enemy.isStunned) {
      this.state = AI_STATE.IDLE;
      this.stateTimer = 200;
    }
    return null;
  }

  _shouldBlock() {
    return Math.random() < this.difficulty.enemyBlockChance;
  }

  _shouldDodge() {
    return Math.random() < this.difficulty.enemyDodgeChance;
  }

  _shouldCombo() {
    return Math.random() < this.difficulty.enemyComboChance;
  }
}
