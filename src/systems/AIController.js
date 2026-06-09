import { GAME_CONFIG, AI_STATES } from '../config/GameConfig.js';

export class AIController {
  constructor(difficulty = 'normal') {
    this.setDifficulty(difficulty);
    this.state = AI_STATES.IDLE;
    this.stateTimer = 0;
    this.lastDecisionTime = 0;
    this.playerAttackThreat = null;
    this.onAttack = null;
    this.onBlock = null;
    this.onDodge = null;
  }

  setCallbacks(callbacks) {
    this.onAttack = callbacks.onAttack;
    this.onBlock = callbacks.onBlockStart;
    this.onBlockEnd = callbacks.onBlockEnd;
    this.onDodge = callbacks.onDodge;
  }

  setDifficulty(difficulty) {
    this.difficulty = difficulty;
    this.config = GAME_CONFIG.difficulty[difficulty] || GAME_CONFIG.difficulty.normal;
  }

  update(ai, player, deltaTime = 16) {
    if (ai.isDead || player.isDead) return;

    this.stateTimer += deltaTime;

    if (this.stateTimer > this.config.reactionTime) {
      this.makeDecision(ai, player);
      this.stateTimer = 0;
    }

    this.executeState(ai, player);
    this.updateCooldowns(ai, deltaTime);
  }

  updateCooldowns(ai, deltaTime) {
    if (ai.dodgeCooldown > 0) {
      ai.dodgeCooldown -= deltaTime;
    }
  }

  makeDecision(ai, player) {
    const dist = ai.group.position.distanceTo(player.group.position);
    const random = Math.random();

    if (player.isAttacking && !player.isDead) {
      this.reactToAttack(ai, player, dist, random);
      return;
    }

    if (ai.isAttacking || ai.isBlocking || ai.isDodging) {
      this.state = AI_STATES.COOLDOWN;
      return;
    }

    if (dist > 1.2) {
      if (random < this.config.aggression * 0.8) {
        this.state = AI_STATES.APPROACH;
      } else if (random < 0.2) {
        this.state = AI_STATES.IDLE;
      } else {
        this.state = AI_STATES.APPROACH;
      }
    } else if (dist > 0.8) {
      if (random < this.config.attackChance * 2) {
        this.state = AI_STATES.ATTACK;
      } else if (random < this.config.aggression) {
        this.state = AI_STATES.APPROACH;
      } else if (random < 0.3) {
        this.state = AI_STATES.RETREAT;
      } else {
        this.state = AI_STATES.IDLE;
      }
    } else {
      if (random < this.config.attackChance * 3) {
        this.state = AI_STATES.ATTACK;
      } else if (random < this.config.blockChance * 2) {
        this.state = AI_STATES.BLOCK;
      } else if (random < this.config.dodgeChance * 2) {
        this.state = AI_STATES.DODGE;
      } else if (random < 0.2) {
        this.state = AI_STATES.RETREAT;
      } else {
        this.state = AI_STATES.IDLE;
      }
    }
  }

  reactToAttack(ai, player, dist, random) {
    if (dist > 1.5) return;

    if (random < this.config.blockChance * 2) {
      this.state = AI_STATES.BLOCK;
    } else if (random < this.config.blockChance + this.config.dodgeChance) {
      this.state = AI_STATES.DODGE;
    } else if (random < this.config.aggression * 0.5 && dist < 0.9) {
      this.state = AI_STATES.ATTACK;
    }
  }

  executeState(ai, player) {
    const dist = ai.group.position.distanceTo(player.group.position);
    const dir = player.group.position.x > ai.group.position.x ? 1 : -1;

    switch (this.state) {
      case AI_STATES.APPROACH:
        if (!ai.isAttacking && !ai.isDodging) {
          ai.group.position.x += dir * this.config.aiSpeed;
        }
        break;

      case AI_STATES.RETREAT:
        if (!ai.isAttacking && !ai.isDodging) {
          ai.group.position.x -= dir * this.config.aiSpeed * 0.8;
          if (ai.isBlocking) {
            ai.endBlock?.();
            this.state = AI_STATES.IDLE;
          }
        }
        break;

      case AI_STATES.IDLE:
        if (ai.isBlocking) {
          this.onBlockEnd?.();
        }
        break;

      case AI_STATES.ATTACK:
        if (!ai.isAttacking && !ai.isDodging) {
          const attackType = Math.random() > 0.4 ? 'punch' : 'kick';
          this.onAttack?.(attackType);
        }
        this.state = AI_STATES.COOLDOWN;
        break;

      case AI_STATES.BLOCK:
        if (!ai.isBlocking && !ai.isAttacking && !ai.isDodging) {
          this.onBlock?.();
          setTimeout(() => {
            this.onBlockEnd?.();
            this.state = AI_STATES.IDLE;
          }, 500 + Math.random() * 500);
        }
        break;

      case AI_STATES.DODGE:
        if (!ai.isDodging && ai.dodgeCooldown <= 0 && !ai.isAttacking) {
          this.onDodge?.();
          this.state = AI_STATES.COOLDOWN;
        } else {
          this.state = AI_STATES.IDLE;
        }
        break;

      case AI_STATES.COOLDOWN:
        if (!ai.isAttacking && !ai.isDodging && !ai.isBlocking) {
          this.state = AI_STATES.IDLE;
        }
        break;
    }
  }
}
