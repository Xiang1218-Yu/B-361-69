// 单一职责：根据难度配置和行为模式驱动 AI 决策（移动/攻击/格挡/闪避/连招）
// 不直接渲染，也不直接修改对手状态，只通过传入的 controller 接口下达指令。
export class EnemyAI {
    constructor(controller, difficulty) {
        this.controller = controller; // { moveTowards, attack, block, releaseBlock, dodge, performCombo }
        this.difficulty = difficulty;
        this.lastDecisionAt = 0;
        this.mode = this._pickBehaviorMode();
        this.modeSwitchAt = performance.now() + 3000;
    }

    setDifficulty(diff) {
        this.difficulty = diff;
        this.mode = this._pickBehaviorMode();
        this.modeSwitchAt = performance.now() + 3000;
    }

    _pickBehaviorMode() {
        const w = this.difficulty.behaviorWeights;
        const r = Math.random();
        if (r < w.aggressive) return 'aggressive';
        if (r < w.aggressive + w.balanced) return 'balanced';
        return 'defensive';
    }

    // 根据玩家最近一次出手决定是否触发反应（格挡/闪避）
    reactToPlayerAttack(attackInfo) {
        const d = this.difficulty;
        const r = Math.random();
        if (r < d.aiDodgeChance) {
            this.controller.dodge();
            return 'dodge';
        }
        if (r < d.aiDodgeChance + d.aiBlockChance) {
            this.controller.block(220 + Math.random() * 200);
            return 'block';
        }
        return null;
    }

    update(now, distanceToPlayer, isPlayerAttacking) {
        const d = this.difficulty;
        if (now - this.lastDecisionAt < d.aiReactionMs) return;
        this.lastDecisionAt = now;

        // 周期性切换行为模式，营造更丰富的行为表现
        if (now > this.modeSwitchAt) {
            this.mode = this._pickBehaviorMode();
            this.modeSwitchAt = now + 2500 + Math.random() * 2500;
        }

        const desiredRange = this.mode === 'defensive' ? 1.6 : 0.8;

        if (distanceToPlayer > desiredRange) {
            const speed = d.aiMoveSpeed * (this.mode === 'aggressive' ? 1.2 : 1.0);
            this.controller.moveTowards(speed);
            return;
        }

        // 接近时根据模式做不同的攻击/防御决策
        if (this.mode === 'aggressive') {
            if (Math.random() < d.aiComboChance) {
                this.controller.performCombo();
                return;
            }
            if (Math.random() < d.aiAttackChance * 1.4) {
                this.controller.attack(Math.random() > 0.5 ? 'punch' : 'kick');
            }
            return;
        }

        if (this.mode === 'defensive') {
            if (isPlayerAttacking && Math.random() < d.aiBlockChance * 1.5) {
                this.controller.block(300);
                return;
            }
            if (Math.random() < d.aiAttackChance * 0.6) {
                this.controller.attack('punch');
            }
            return;
        }

        // balanced
        if (isPlayerAttacking && Math.random() < d.aiBlockChance) {
            this.controller.block(260);
            return;
        }
        if (Math.random() < d.aiComboChance * 0.6) {
            this.controller.performCombo();
            return;
        }
        if (Math.random() < d.aiAttackChance) {
            this.controller.attack(Math.random() > 0.5 ? 'punch' : 'kick');
        }
    }
}
