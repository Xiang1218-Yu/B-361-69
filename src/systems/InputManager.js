import { CONTROLS, COMBOS, GAME_CONFIG } from '../config/GameConfig.js';

export class InputManager {
  constructor() {
    this.keys = {};
    this.moveLeft = false;
    this.moveRight = false;
    this.actionQueue = [];
    this.lastActionTime = 0;
    this.comboTimeout = null;
    this.listeners = {};

    this.setupEventListeners();
  }

  setupEventListeners() {
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
  }

  handleKeyDown(e) {
    if (this.keys[e.code]) return;
    this.keys[e.code] = true;

    if (this.isControl(e.code, 'moveLeft')) this.moveLeft = true;
    if (this.isControl(e.code, 'moveRight')) this.moveRight = true;
    if (this.isControl(e.code, 'jump')) this.emit('jump');
    if (this.isControl(e.code, 'block')) this.emit('blockStart');
    if (this.isControl(e.code, 'dodge')) this.emit('dodge');

    if (this.isControl(e.code, 'punch')) this.queueAttack('punch');
    if (this.isControl(e.code, 'kick')) this.queueAttack('kick');
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;

    if (this.isControl(e.code, 'moveLeft')) this.moveLeft = false;
    if (this.isControl(e.code, 'moveRight')) this.moveRight = false;
    if (this.isControl(e.code, 'block')) this.emit('blockEnd');
  }

  isControl(code, action) {
    return CONTROLS[action]?.includes(code);
  }

  queueAttack(type) {
    const now = Date.now();

    if (now - this.lastActionTime > GAME_CONFIG.combat.comboWindow) {
      this.actionQueue = [];
    }

    this.actionQueue.push(type);
    this.lastActionTime = now;

    clearTimeout(this.comboTimeout);
    this.comboTimeout = setTimeout(() => this.checkCombo(), 100);

    this.emit('attack', { type });
  }

  checkCombo() {
    for (const combo of COMBOS) {
      if (this.matchesSequence(combo.sequence, this.actionQueue)) {
        this.emit('combo', { combo, actions: [...this.actionQueue] });
        this.actionQueue = [];
        return;
      }
    }
  }

  matchesSequence(target, current) {
    if (current.length < target.length) return false;
    const start = current.length - target.length;
    for (let i = 0; i < target.length; i++) {
      if (current[start + i] !== target[i]) return false;
    }
    return true;
  }

  on(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    this.listeners[event]?.forEach(cb => cb(data));
  }

  reset() {
    this.moveLeft = false;
    this.moveRight = false;
    this.actionQueue = [];
    clearTimeout(this.comboTimeout);
  }

  addMobileButton(id, startAction, endAction) {
    const btn = document.getElementById(id);
    if (!btn) return;

    btn.onmousedown = btn.ontouchstart = (e) => {
      e.preventDefault();
      startAction();
    };

    if (endAction) {
      btn.onmouseup = btn.ontouchend = (e) => {
        e.preventDefault();
        endAction();
      };
    }
  }
}
