// 单一职责：仅负责键盘输入采集，把按键映射成抽象动作并对外广播
export class InputManager {
    constructor(keyBindings) {
        this.keyBindings = keyBindings;
        this.activeMoves = { left: false, right: false };
        this.actionListeners = new Set();
        this._handlerKeyDown = (e) => this._onKeyDown(e);
        this._handlerKeyUp = (e) => this._onKeyUp(e);
        this.enabled = false;
    }

    enable() {
        if (this.enabled) return;
        window.addEventListener('keydown', this._handlerKeyDown);
        window.addEventListener('keyup', this._handlerKeyUp);
        this.enabled = true;
    }

    disable() {
        window.removeEventListener('keydown', this._handlerKeyDown);
        window.removeEventListener('keyup', this._handlerKeyUp);
        this.enabled = false;
        this.activeMoves.left = false;
        this.activeMoves.right = false;
    }

    onAction(callback) {
        this.actionListeners.add(callback);
    }

    emit(action) {
        for (const cb of this.actionListeners) cb(action);
    }

    _matches(code, list) {
        return list && list.includes(code);
    }

    _onKeyDown(e) {
        const k = this.keyBindings;
        if (this._matches(e.code, k.moveLeft)) { this.activeMoves.left = true; return; }
        if (this._matches(e.code, k.moveRight)) { this.activeMoves.right = true; return; }
        if (this._matches(e.code, k.jump)) { this.emit('jump'); return; }
        if (this._matches(e.code, k.punch)) { this.emit('punch'); return; }
        if (this._matches(e.code, k.kick)) { this.emit('kick'); return; }
        if (this._matches(e.code, k.block)) { this.emit('blockStart'); return; }
        if (this._matches(e.code, k.dodge)) { this.emit('dodge'); return; }
    }

    _onKeyUp(e) {
        const k = this.keyBindings;
        if (this._matches(e.code, k.moveLeft)) this.activeMoves.left = false;
        if (this._matches(e.code, k.moveRight)) this.activeMoves.right = false;
        if (this._matches(e.code, k.block)) this.emit('blockEnd');
    }
}
