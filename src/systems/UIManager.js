import { GAME_CONFIG } from '../config/GameConfig.js';

export class UIManager {
  constructor(uiLayer) {
    this.uiLayer = uiLayer;
    this.difficulty = 'normal';
    this.comboDisplayTimeout = null;
    this.setupHTML();
  }

  setupHTML() {
    const difficultyButtons = Object.entries(GAME_CONFIG.difficulty)
      .map(([key, config]) => `
        <button class="difficulty-btn ${key === 'normal' ? 'active' : ''}" data-difficulty="${key}">
          ${config.name}
        </button>
      `).join('');

    this.uiLayer.innerHTML = `
      <div id="main-menu" class="menu-overlay">
        <h1 class="menu-title">3D 火柴人格斗</h1>
        <div class="subtitle">巅峰对决</div>
        <div class="difficulty-selector">
          <div class="difficulty-label">选择难度</div>
          <div class="difficulty-buttons">
            ${difficultyButtons}
          </div>
        </div>
        <button id="start-btn" class="btn">开始游戏</button>
        <div class="controls-hint">
          <div class="controls-row">
            <span>A/D: 移动</span>
            <span>K/Space: 跳跃</span>
            <span>J: 拳</span>
            <span>I: 踢</span>
          </div>
          <div class="controls-row">
            <span>L: 格挡</span>
            <span>;: 闪避</span>
            <span>J→J→I: 三连击</span>
            <span>I→J→J: 疾风连打</span>
            <span>J→I→I: 旋风腿</span>
          </div>
        </div>
      </div>

      <div id="hud" class="hud-container hidden">
        <div class="player-hud">
          <div class="character-name">玩家 (PLAYER)</div>
          <div class="health-bar-container">
            <div id="player-hp" class="health-bar player-health"></div>
          </div>
          <div id="player-status" class="status-indicators"></div>
        </div>
        <div class="combo-display" id="combo-display"></div>
        <div class="enemy-hud">
          <div class="character-name" style="text-align: right;">对手 (ENEMY)</div>
          <div class="health-bar-container">
            <div id="enemy-hp" class="health-bar enemy-health"></div>
          </div>
          <div id="enemy-status" class="status-indicators" style="text-align: right;"></div>
        </div>
      </div>

      <div id="mobile-controls" class="hidden">
        <div class="mobile-control-group left-group">
          <div class="control-btn" id="btn-left">←</div>
          <div class="control-btn" id="btn-right">→</div>
        </div>
        <div class="mobile-control-group right-group">
          <div class="control-btn action-btn" id="btn-jump">跳</div>
          <div class="control-btn action-btn" id="btn-block">防</div>
          <div class="control-btn action-btn" id="btn-dodge">闪</div>
          <div class="control-btn action-btn" id="btn-kick">踢</div>
          <div class="control-btn action-btn" id="btn-attack">拳</div>
        </div>
      </div>

      <div id="gameover-menu" class="menu-overlay hidden">
        <h1 id="result-title" class="menu-title">游戏结束</h1>
        <div id="result-subtitle" class="result-subtitle"></div>
        <button id="restart-btn" class="btn">重新开始</button>
        <button id="menu-btn" class="btn btn-secondary">返回菜单</button>
      </div>
    `;
  }

  bindEvents(callbacks) {
    document.getElementById('start-btn').onclick = () => {
      callbacks.onStart?.(this.difficulty);
    };
    document.getElementById('restart-btn').onclick = () => {
      callbacks.onRestart?.(this.difficulty);
    };
    document.getElementById('menu-btn').onclick = () => {
      callbacks.onBackToMenu?.();
    };

    document.querySelectorAll('.difficulty-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.difficulty = btn.dataset.difficulty;
      };
    });
  }

  showMenu() {
    document.getElementById('main-menu').classList.remove('hidden');
    document.getElementById('gameover-menu').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('mobile-controls').classList.add('hidden');
  }

  startGame() {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('gameover-menu').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('mobile-controls').classList.remove('hidden');
  }

  updateHP(playerHP, enemyHP) {
    document.getElementById('player-hp').style.width = `${playerHP}%`;
    document.getElementById('enemy-hp').style.width = `${enemyHP}%`;
  }

  showCombo(comboName) {
    const display = document.getElementById('combo-display');
    display.textContent = comboName + '!';
    display.classList.add('show');

    clearTimeout(this.comboDisplayTimeout);
    this.comboDisplayTimeout = setTimeout(() => {
      display.classList.remove('show');
    }, 1200);
  }

  updateStatus(character, isPlayer, statuses) {
    const elId = isPlayer ? 'player-status' : 'enemy-status';
    const el = document.getElementById(elId);
    const statusHTML = statuses.map(s => `<span class="status-badge ${s.type}">${s.text}</span>`).join('');
    el.innerHTML = statusHTML;
  }

  endGame(result, details = '') {
    const title = document.getElementById('result-title');
    const subtitle = document.getElementById('result-subtitle');

    if (result === 'VICTORY') {
      title.innerText = '胜利！';
      title.style.color = '#00f2ff';
      subtitle.innerText = `难度: ${GAME_CONFIG.difficulty[this.difficulty].name}${details ? ' | ' + details : ''}`;
    } else {
      title.innerText = '失败...';
      title.style.color = '#ff007b';
      subtitle.innerText = `难度: ${GAME_CONFIG.difficulty[this.difficulty].name}${details ? ' | ' + details : ''}`;
    }

    setTimeout(() => {
      document.getElementById('gameover-menu').classList.remove('hidden');
      document.getElementById('mobile-controls').classList.add('hidden');
    }, 1000);
  }

  getMobileButton(id) {
    return document.getElementById(id);
  }
}
