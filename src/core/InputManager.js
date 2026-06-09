import { COMBO_DEFINITIONS, MAX_COMBO_HISTORY } from '../config/ComboConfig.js';

export class InputManager {
  constructor(comboWindowMs = 500) {
    this.keyStates = {};
    this.actionCallbacks = {};
    this.comboWindowMs = comboWindowMs;
    this.keyHistory = [];
    this.comboDetected = null;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
  }

  bind() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  unbind() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }

  on(action, callback) {
    if (!this.actionCallbacks[action]) {
      this.actionCallbacks[action] = [];
    }
    this.actionCallbacks[action].push(callback);
  }

  off(action, callback) {
    if (!this.actionCallbacks[action]) return;
    this.actionCallbacks[action] = this.actionCallbacks[action].filter(cb => cb !== callback);
  }

  _emit(action, data) {
    const callbacks = this.actionCallbacks[action];
    if (!callbacks) return;
    callbacks.forEach(cb => cb(data));
  }

  _onKeyDown(e) {
    if (this.keyStates[e.code]) return;
    this.keyStates[e.code] = true;

    this._recordKey(e.code);
    this._checkCombo();

    const actionMap = {
      KeyA: 'moveLeft',
      KeyD: 'moveRight',
      KeyK: 'jump',
      Space: 'jump',
      KeyJ: 'punch',
      KeyI: 'kick',
      KeyL: 'block',
      KeyO: 'dodge',
    };

    const action = actionMap[e.code];
    if (action) {
      this._emit(action, { code: e.code, combo: this.comboDetected });
    }
  }

  _onKeyUp(e) {
    this.keyStates[e.code] = false;

    if (e.code === 'KeyA') this._emit('moveLeftStop');
    if (e.code === 'KeyD') this._emit('moveRightStop');
    if (e.code === 'KeyL') this._emit('blockStop');
  }

  _recordKey(code) {
    const attackKeys = ['KeyJ', 'KeyI'];
    if (!attackKeys.includes(code)) return;

    this.keyHistory.push({ code, time: Date.now() });
    if (this.keyHistory.length > MAX_COMBO_HISTORY) {
      this.keyHistory.shift();
    }
  }

  _checkCombo() {
    const now = Date.now();
    this.keyHistory = this.keyHistory.filter(k => now - k.time < this.comboWindowMs);

    let bestCombo = null;
    let bestLength = 0;

    for (const combo of COMBO_DEFINITIONS) {
      const seq = combo.sequence;
      if (this.keyHistory.length < seq.length) continue;

      const recent = this.keyHistory.slice(-seq.length);
      const firstTime = recent[0].time;
      if (now - firstTime > this.comboWindowMs) continue;

      let match = true;
      for (let i = 0; i < seq.length; i++) {
        if (recent[i].code !== seq[i]) {
          match = false;
          break;
        }
      }

      if (match && seq.length > bestLength) {
        bestCombo = combo;
        bestLength = seq.length;
      }
    }

    if (bestCombo) {
      this.comboDetected = bestCombo;
      this.keyHistory = [];
      this._emit('combo', bestCombo);
    } else {
      this.comboDetected = null;
    }
  }

  isDown(code) {
    return !!this.keyStates[code];
  }

  setComboWindow(ms) {
    this.comboWindowMs = ms;
  }

  reset() {
    this.keyStates = {};
    this.keyHistory = [];
    this.comboDetected = null;
  }
}
