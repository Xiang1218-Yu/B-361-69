// 单一职责：仅负责检测连招，按时间窗匹配按键序列；不关心实际伤害与渲染
export class ComboDetector {
    constructor(recipes, windowMs = 700) {
        this.recipes = recipes || [];
        this.windowMs = windowMs;
        this.buffer = []; // [{ action, ts }]
    }

    push(action) {
        if (action !== 'punch' && action !== 'kick') return null;
        const now = performance.now();
        this.buffer.push({ action, ts: now });
        this._prune(now);
        return this._match();
    }

    clear() {
        this.buffer.length = 0;
    }

    _prune(now) {
        while (this.buffer.length && now - this.buffer[0].ts > this.windowMs) {
            this.buffer.shift();
        }
    }

    _match() {
        for (const recipe of this.recipes) {
            const seq = recipe.sequence;
            if (this.buffer.length < seq.length) continue;
            const tail = this.buffer.slice(-seq.length).map(item => item.action);
            if (tail.every((a, i) => a === seq[i])) {
                this.buffer.length = 0; // 触发后清空缓冲，避免连击重叠
                return recipe;
            }
        }
        return null;
    }
}
