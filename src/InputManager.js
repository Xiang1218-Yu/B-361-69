export class InputManager {
    constructor() {
        this.keys = new Set();
        this.keyPressed = new Set();
        this.inputHistory = [];
        this.maxHistoryLength = 10;
        this.comboWindow = 1500;
        this.combos = this.defineCombos();
        this.listeners = {};
        this.lastInputTime = 0;
        this.init();
    }

    defineCombos() {
        return [
            {
                name: 'dragonPunch',
                sequence: ['KeyJ', 'KeyJ', 'KeyI'],
                damage: 35,
                type: 'special'
            },
            {
                name: 'comboPunch',
                sequence: ['KeyJ', 'KeyJ', 'KeyJ'],
                damage: 25,
                type: 'combo'
            },
            {
                name: 'flyingKick',
                sequence: ['KeyI', 'KeyI', 'KeyJ'],
                damage: 30,
                type: 'special'
            }
        ];
    }

    init() {
        window.addEventListener('keydown', (e) => {
            if (!this.keys.has(e.code)) {
                this.keyPressed.add(e.code);
                this.recordInput(e.code);
            }
            this.keys.add(e.code);
            this.emit('keydown', e.code);
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
            this.emit('keyup', e.code);
        });
    }

    recordInput(keyCode) {
        const now = Date.now();
        this.inputHistory.push({ key: keyCode, time: now });
        
        if (this.inputHistory.length > this.maxHistoryLength) {
            this.inputHistory.shift();
        }

        this.cleanOldInputs();
        this.checkCombos();
    }

    cleanOldInputs() {
        const now = Date.now();
        this.inputHistory = this.inputHistory.filter(
            input => now - input.time < this.comboWindow
        );
    }

    checkCombos() {
        const recentKeys = this.inputHistory.map(input => input.key);
        
        for (const combo of this.combos) {
            if (this.matchesCombo(recentKeys, combo.sequence)) {
                this.emit('combo', combo);
                this.inputHistory = [];
                return;
            }
        }
    }

    matchesCombo(recentKeys, sequence) {
        if (recentKeys.length < sequence.length) return false;
        
        const tail = recentKeys.slice(-sequence.length);
        return tail.every((key, index) => key === sequence[index]);
    }

    isKeyDown(keyCode) {
        return this.keys.has(keyCode);
    }

    wasKeyPressed(keyCode) {
        const pressed = this.keyPressed.has(keyCode);
        return pressed;
    }

    clearPressedKeys() {
        this.keyPressed.clear();
    }

    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    off(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        }
    }

    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => callback(data));
        }
    }

    reset() {
        this.keys.clear();
        this.keyPressed.clear();
        this.inputHistory = [];
    }
}
