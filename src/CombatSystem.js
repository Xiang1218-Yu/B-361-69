export class CombatSystem {
    constructor() {
        this.attackTypes = this.defineAttackTypes();
    }

    defineAttackTypes() {
        return {
            punch: {
                damage: 10,
                range: 0.6,
                cooldown: 400,
                knockback: 0.3,
                staminaCost: 5
            },
            kick: {
                damage: 15,
                range: 0.9,
                cooldown: 600,
                knockback: 0.5,
                staminaCost: 10
            },
            special: {
                damage: 30,
                range: 1.2,
                cooldown: 1000,
                knockback: 0.8,
                staminaCost: 25
            },
            combo: {
                damage: 25,
                range: 0.8,
                cooldown: 800,
                knockback: 0.6,
                staminaCost: 15
            }
        };
    }

    canAttack(attacker, attackType) {
        if (attacker.isDead || attacker.isAttacking) return false;
        if (attacker.isBlocking || attacker.isDodging) return false;
        
        const attackConfig = this.attackTypes[attackType];
        if (!attackConfig) return false;
        
        if (attacker.stamina < attackConfig.staminaCost) return false;
        
        const now = Date.now();
        if (attacker.lastAttackTime && now - attacker.lastAttackTime < attackConfig.cooldown) {
            return false;
        }
        
        return true;
    }

    performAttack(attacker, attackType = 'punch') {
        if (!this.canAttack(attacker, attackType)) return null;
        
        const attackConfig = this.attackTypes[attackType];
        attacker.lastAttackTime = Date.now();
        attacker.stamina -= attackConfig.staminaCost;
        
        return {
            type: attackType,
            damage: attackConfig.damage,
            range: attackConfig.range,
            knockback: attackConfig.knockback,
            pos: attacker.group.position.clone()
        };
    }

    checkCollision(attacker, target, hitInfo) {
        const dist = Math.abs(attacker.group.position.x - target.group.position.x);
        return dist < hitInfo.range + 0.3;
    }

    processHit(attacker, target, hitInfo) {
        if (target.isDead) return null;
        
        if (target.isDodging) {
            return { dodged: true, damage: 0 };
        }
        
        let finalDamage = hitInfo.damage;
        let blocked = false;
        
        if (target.isBlocking) {
            const facingAttacker = this.isFacingTarget(target, attacker);
            if (facingAttacker) {
                finalDamage = Math.floor(hitInfo.damage * 0.3);
                blocked = true;
                target.stamina = Math.max(0, target.stamina - 8);
            }
        }
        
        target.health = Math.max(0, target.health - finalDamage);
        
        const result = {
            damage: finalDamage,
            blocked: blocked,
            dodged: false,
            knockback: hitInfo.knockback,
            isDead: target.health <= 0
        };
        
        return result;
    }

    isFacingTarget(entity, target) {
        const targetDir = target.group.position.x - entity.group.position.x;
        const facingDir = entity.direction;
        return (targetDir > 0 && facingDir > 0) || (targetDir < 0 && facingDir < 0);
    }

    startBlock(entity) {
        if (entity.isDead || entity.isAttacking || entity.isDodging) return false;
        if (entity.stamina < 3) return false;
        
        entity.isBlocking = true;
        return true;
    }

    stopBlock(entity) {
        entity.isBlocking = false;
    }

    performDodge(entity, direction) {
        if (entity.isDead || entity.isAttacking || entity.isDodging) return false;
        if (entity.stamina < 15) return false;
        
        entity.isDodging = true;
        entity.dodgeDirection = direction;
        entity.stamina -= 15;
        
        setTimeout(() => {
            entity.isDodging = false;
            entity.dodgeDirection = null;
        }, 300);
        
        return true;
    }

    updateStamina(entity, dt) {
        if (entity.isDead) return;
        
        const regenRate = entity.isBlocking ? 2 : 8;
        entity.stamina = Math.min(entity.maxStamina, entity.stamina + regenRate * dt);
    }
}
