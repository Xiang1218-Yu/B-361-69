// 单一职责：处理两个角色之间的伤害结算和防御判定。
// 不知道渲染、UI、AI；只接收攻击信息，根据目标状态结算伤害并返回结果。
export class CombatResolver {
    constructor(damageMultiplier = 1.0) {
        this.damageMultiplier = damageMultiplier;
    }

    setDamageMultiplier(mult) {
        this.damageMultiplier = mult;
    }

    // 返回 { hit, blocked, dodged, damage, pos }
    resolve(attacker, target, hitInfo) {
        const result = { hit: false, blocked: false, dodged: false, damage: 0, pos: hitInfo.pos };

        const dist = attacker.group.position.distanceTo(target.group.position);
        if (dist >= hitInfo.range + 0.3) return result;

        if (target.isDodging) {
            result.dodged = true;
            return result;
        }

        const baseDamage = hitInfo.damage * this.damageMultiplier;

        if (target.isBlocking) {
            // 格挡只承受一小部分伤害并触发格挡反馈
            const reduced = Math.round(baseDamage * 0.15);
            target.takeBlockedHit(reduced, attacker.group.position);
            result.blocked = true;
            result.damage = reduced;
            result.hit = true;
            return result;
        }

        target.takeDamage(baseDamage, attacker.group.position);
        result.hit = true;
        result.damage = baseDamage;
        return result;
    }
}
