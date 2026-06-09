import { DIFFICULTY_LEVELS, DEFAULT_DIFFICULTY } from '../config/DifficultyConfig.js';
import { COMBO_DEFINITIONS } from '../config/ComboConfig.js';

export class UIManager {
  constructor(uiLayer) {
    this.uiLayer = uiLayer;
    this.selectedDifficulty = DEFAULT_DIFFICULTY;
    this.callbacks = {};
  }

  on(event, callback) {
    if (!this.callbacks[event]) this.callbacks[event] = [];
    this.callbacks[event].push(callback);
  }

  _emit(event, data) {
    if (!this.callbacks[event]) return;
    this.callbacks[event].forEach(cb => cb(data));
  }

  renderMainMenu() {
    this.uiLayer.innerHTML = `
      <div id="main-menu" class="menu-overlay">
        <h1 class="menu-title">3D 火柴人格斗</h1>
        <div class="difficulty-section">
          <div class="difficulty-label">选择难度</div>
          <div class="difficulty-buttons">
            ${Object.values(DIFFICULTY_LEVELS).map(d => `
              <button class="btn difficulty-btn ${d.id === this.selectedDifficulty ? 'active' : ''}" data-difficulty="${d.id}">
                ${d.label}
                <span class="difficulty-desc">${d.description}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <button id="start-btn" class="btn btn-start">开始游戏</button>
        <div class="controls-hint">
          <div class="hint-row">A / D : 移动 | K / Space : 跳跃</div>
          <div class="hint-row">J : 拳 | I : 踢 | L : 格挡 | O : 闪避</div>
          <div class="hint-row combo-hint">
            连招：J→J→J 三连拳 | I→I 双飞踢 | J→I 拳踢连击 | J→J→I 升龙拳 | I→J→I 旋风腿
          </div>
        </div>
      </div>
    `;

    this._bindMainMenuEvents();
  }

  _bindMainMenuEvents() {
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
      btn.onclick = () => {
        this.selectedDifficulty = btn.dataset.difficulty;
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    document.getElementById('start-btn').onclick = () => {
      this._emit('start', { difficulty: this.selectedDifficulty });
    };
  }

  renderHUD() {
    this.uiLayer.innerHTML = `
      <div id="hud" class="hud-container">
        <div class="player-hud">
          <div class="character-name">玩家 (PLAYER)</div>
          <div class="health-bar-container">
            <div id="player-hp" class="health-bar player-health"></div>
          </div>
          <div id="player-status" class="status-indicators"></div>
        </div>
        <div class="enemy-hud">
          <div class="character-name" style="text-align: right;">对手 (ENEMY)</div>
          <div class="health-bar-container">
            <div id="enemy-hp" class="health-bar enemy-health"></div>
          </div>
          <div id="enemy-status" class="status-indicators"></div>
        </div>
      </div>

      <div id="combo-display" class="combo-display hidden"></div>

      <div id="mobile-controls" class="mobile-controls">
        <div class="control-btn" id="btn-left">←</div>
        <div class="control-btn" id="btn-right">→</div>
        <div class="control-btn action-btn" id="btn-jump">跳</div>
        <div class="control-btn action-btn" id="btn-punch">拳</div>
        <div class="control-btn action-btn" id="btn-kick">踢</div>
        <div class="control-btn defense-btn" id="btn-block">挡</div>
        <div class="control-btn defense-btn" id="btn-dodge">闪</div>
      </div>

      <div id="gameover-menu" class="menu-overlay hidden">
        <h1 id="result-title" class="menu-title">游戏结束</h1>
        <div id="result-stats" class="result-stats"></div>
        <button id="restart-btn" class="btn">重新开始</button>
        <button id="menu-btn" class="btn">返回菜单</button>
      </div>
    `;

    this._bindHUDEvents();
  }

  _bindHUDEvents() {
    const setupMobileBtn = (id, startAction, endAction) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.onmousedown = btn.ontouchstart = (e) => { e.preventDefault(); startAction(); };
      if (endAction) {
        btn.onmouseup = btn.ontouchend = (e) => { e.preventDefault(); endAction(); };
      }
    };

    this._emit('mobileButtonsReady', { setupMobileBtn });
  }

  updateHP(playerHealth, enemyHealth) {
    const playerHp = document.getElementById('player-hp');
    const enemyHp = document.getElementById('enemy-hp');
    if (playerHp) playerHp.style.width = `${playerHealth}%`;
    if (enemyHp) enemyHp.style.width = `${enemyHealth}%`;
  }

  showCombo(comboName) {
    const display = document.getElementById('combo-display');
    if (!display) return;
    display.textContent = comboName;
    display.classList.remove('hidden');
    display.classList.add('combo-flash');

    clearTimeout(this._comboTimeout);
    this._comboTimeout = setTimeout(() => {
      display.classList.add('hidden');
      display.classList.remove('combo-flash');
    }, 1200);
  }

  showStatus(fighterId, status) {
    const el = document.getElementById(`${fighterId}-status`);
    if (!el) return;
    const tags = [];
    if (status.blocking) tags.push('<span class="status-tag block-tag">格挡</span>');
    if (status.dodging) tags.push('<span class="status-tag dodge-tag">闪避</span>');
    if (status.stunned) tags.push('<span class="status-tag stun-tag">眩晕</span>');
    el.innerHTML = tags.join('');
  }

  showGameOver(result, stats) {
    const title = document.getElementById('result-title');
    const statsEl = document.getElementById('result-stats');
    const menu = document.getElementById('gameover-menu');

    if (title) {
      title.innerText = result === 'VICTORY' ? '胜利！' : '失败...';
      title.style.color = result === 'VICTORY' ? '#00f2ff' : '#ff007b';
    }

    if (statsEl && stats) {
      statsEl.innerHTML = `
        <div class="stat-item">连招次数: ${stats.comboCount || 0}</div>
        <div class="stat-item">最高连招: ${stats.bestCombo || '-'}</div>
        <div class="stat-item">格挡成功: ${stats.blocks || 0}</div>
        <div class="stat-item">闪避成功: ${stats.dodges || 0}</div>
      `;
    }

    if (menu) menu.classList.remove('hidden');

    const restartBtn = document.getElementById('restart-btn');
    const menuBtn = document.getElementById('menu-btn');
    if (restartBtn) restartBtn.onclick = () => this._emit('restart');
    if (menuBtn) menuBtn.onclick = () => this._emit('backToMenu');
  }

  hideAll() {
    this.uiLayer.innerHTML = '';
  }

  showMobileControls() {
    const mc = document.getElementById('mobile-controls');
    if (mc) mc.classList.remove('hidden');
  }

  hideMobileControls() {
    const mc = document.getElementById('mobile-controls');
    if (mc) mc.classList.add('hidden');
  }
}
