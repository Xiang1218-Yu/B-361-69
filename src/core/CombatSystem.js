export class CombatSystem {
  constructor(difficultyConfig) {
    this.difficulty = difficultyConfig;
  }

  setDifficulty(config) {
    this.difficulty = config;
  }

  resolveAttack(attacker, target, hitInfo) {
    const dist = attacker.group.position.distanceTo(target.group.position);
    if (dist > hitInfo.range + 0.3) {
      return { hit: false, reason: 'out_of_range' };
    }

    if (target.isDodging) {
      return { hit: false, reason: 'dodged', dodgeSuccess: true };
    }

    if (target.isBlocking) {
      const reducedDamage = hitInfo.damage * this.difficulty.playerBlockReduction;
      return {
        hit: true,
        blocked: true,
        damage: reducedDamage,
        originalDamage: hitInfo.damage,
        knockback: hitInfo.knockback * 0.3,
        pos: hitInfo.pos,
      };
    }

    return {
      hit: true,
      blocked: false,
      damage: hitInfo.damage,
      knockback: hitInfo.knockback || 0.3,
      stunDuration: hitInfo.stunDuration || 0,
      pos: hitInfo.pos,
      comboId: hitInfo.comboId || null,
    };
  }

  calculateDamage(baseDamage, isPlayer, isCombo, comboMultiplier) {
    const multiplier = isPlayer
      ? this.difficulty.playerDamageMultiplier
      : this.difficulty.enemyDamageMultiplier;

    let damage = baseDamage * multiplier;
    if (isCombo && comboMultiplier) {
      damage *= comboMultiplier;
    }
    return Math.round(damage);
  }

  canBlock(fighter) {
    if (fighter.isDead || fighter.isAttacking || fighter.isDodging) return false;
    if (fighter.isStunned) return false;
    const now = Date.now();
    return !fighter._lastBlockTime || (now - fighter._lastBlockTime >= this.difficulty.playerBlockCooldown);
  }

  canDodge(fighter) {
    if (fighter.isDead || fighter.isAttacking || fighter.isBlocking || fighter.isJumping) return false;
    if (fighter.isStunned) return false;
    const now = Date.now();
    return !fighter._lastDodgeTime || (now - fighter._lastDodgeTime >= this.difficulty.playerDodgeCooldown);
  }

  shouldEnemyBlock(enemy, difficulty) {
    return Math.random() < difficulty.enemyBlockChance;
  }

  shouldEnemyDodge(enemy, difficulty) {
    return Math.random() < difficulty.enemyDodgeChance;
  }
}
