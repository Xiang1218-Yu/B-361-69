import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { Stickman } from './Stickman';
import { InputManager } from './InputManager';
import { AIManager } from './AIManager';
import { CombatSystem } from './CombatSystem';
import { characterStats, gameConfig } from './mock';
import './style.css';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.uiLayer = document.getElementById('ui-layer');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });

    this.stats = characterStats;
    this.config = gameConfig;
    this.player = null;
    this.enemy = null;
    this.gameState = 'menu';
    this.difficulty = 'normal';
    this.moveLeft = false;
    this.moveRight = false;

    this.inputManager = new InputManager();
    this.aiManager = new AIManager(this.difficulty);
    this.combatSystem = new CombatSystem();

    this.lastTime = 0;
    this.deltaTime = 0;

    this.init();
  }

  init() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0xf5f5f5);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 5);
    this.scene.add(directionalLight);

    const p1 = new THREE.PointLight(0xffffff, 0.5);
    p1.position.set(-5, 5, 5);
    this.scene.add(p1);

    const textureLoader = new THREE.TextureLoader();
    const floorTexture = textureLoader.load('/assets/floor_gen.svg');
    floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(4, 4);

    const grid = new THREE.GridHelper(30, 30, 0xdddddd, 0xeeeeee);
    grid.position.y = -0.01;
    this.scene.add(grid);

    const floorGeo = new THREE.PlaneGeometry(30, 30);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTexture,
      metalness: 0,
      roughness: 1
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    this.scene.add(floor);

    this.camera.position.set(this.config.cameraStartPos.x, this.config.cameraStartPos.y, this.config.cameraStartPos.z);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI / 2;

    this.player = new Stickman(this.scene, 0x2288ff, true);
    this.enemy = new Stickman(this.scene, 0xff3300, false);

    this.setupUI();
    this.setupInputListeners();
    this.setupEvents();
    this.animate();
  }

  setupUI() {
    this.uiLayer.innerHTML = `
      <div id="main-menu" class="menu-overlay">
        <h1 class="menu-title">3D 火柴人格斗</h1>
        
        <div class="difficulty-selector">
          <div class="difficulty-label">选择难度</div>
          <div class="difficulty-buttons">
            <button class="difficulty-btn" data-difficulty="easy">简单</button>
            <button class="difficulty-btn active" data-difficulty="normal">普通</button>
            <button class="difficulty-btn" data-difficulty="hard">困难</button>
            <button class="difficulty-btn" data-difficulty="nightmare">噩梦</button>
          </div>
        </div>
        
        <button id="start-btn" class="btn">开始游戏</button>
        
        <div class="controls-hint">
          <div class="controls-title">操作说明</div>
          <div class="controls-grid">
            <div class="control-item"><span class="key">A / D</span> 移动</div>
            <div class="control-item"><span class="key">K / Space</span> 跳跃</div>
            <div class="control-item"><span class="key">J</span> 拳</div>
            <div class="control-item"><span class="key">I</span> 踢</div>
            <div class="control-item"><span class="key">L</span> 格挡</div>
            <div class="control-item"><span class="key">Shift</span> 闪避</div>
          </div>
          <div class="combo-hint">
            <div class="combo-title">连招技巧</div>
            <div class="combo-item">J J J : 三连击</div>
            <div class="combo-item">J J I : 升龙拳</div>
            <div class="combo-item">I I J : 飞踢</div>
          </div>
        </div>
      </div>
      
      <div id="hud" class="hud-container hidden">
        <div class="player-hud">
          <div class="character-name">玩家 (PLAYER)</div>
          <div class="health-bar-container">
            <div id="player-hp" class="health-bar player-health"></div>
          </div>
          <div class="stamina-bar-container">
            <div id="player-stamina" class="stamina-bar player-stamina"></div>
          </div>
        </div>
        <div class="enemy-hud">
          <div class="character-name" style="text-align: right;">对手 (ENEMY)</div>
          <div class="health-bar-container">
            <div id="enemy-hp" class="health-bar enemy-health"></div>
          </div>
          <div class="stamina-bar-container">
            <div id="enemy-stamina" class="stamina-bar enemy-stamina"></div>
          </div>
        </div>
        
        <div id="combo-display" class="combo-display hidden">
          <span id="combo-text"></span>
        </div>
      </div>

      <div id="mobile-controls" class="hidden">
        <div class="mobile-left-controls">
          <div class="control-btn" id="btn-left">←</div>
          <div class="control-btn" id="btn-right">→</div>
        </div>
        <div class="mobile-right-controls">
          <div class="control-btn action-btn" id="btn-block">格挡 (L)</div>
          <div class="control-btn action-btn" id="btn-jump">跳 (K)</div>
          <div class="control-btn action-btn" id="btn-dodge">闪避 (Shift)</div>
          <div class="control-btn action-btn" id="btn-kick">踢 (I)</div>
          <div class="control-btn action-btn" id="btn-attack">拳 (J)</div>
        </div>
      </div>

      <div id="gameover-menu" class="menu-overlay hidden">
        <h1 id="result-title" class="menu-title">游戏结束</h1>
        <div id="difficulty-display" class="difficulty-display"></div>
        <button id="restart-btn" class="btn">重新开始</button>
        <button id="back-btn" class="btn">返回菜单</button>
      </div>
    `;

    document.querySelectorAll('.difficulty-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.difficulty = btn.dataset.difficulty;
        this.aiManager.setDifficulty(this.difficulty);
      };
    });

    document.getElementById('start-btn').onclick = () => this.startGame();
    document.getElementById('restart-btn').onclick = () => this.startGame();
    document.getElementById('back-btn').onclick = () => this.backToMenu();

    const setupMobileBtn = (id, startAction, endAction) => {
      const btn = document.getElementById(id);
      btn.onmousedown = btn.ontouchstart = (e) => { e.preventDefault(); startAction(); };
      if (endAction) {
        btn.onmouseup = btn.ontouchend = (e) => { e.preventDefault(); endAction(); };
      }
    };

    setupMobileBtn('btn-left', () => this.moveLeft = true, () => this.moveLeft = false);
    setupMobileBtn('btn-right', () => this.moveRight = true, () => this.moveRight = false);
    setupMobileBtn('btn-jump', () => this.player.jump());
    setupMobileBtn('btn-block', 
      () => this.combatSystem.startBlock(this.player), 
      () => this.combatSystem.stopBlock(this.player)
    );
    setupMobileBtn('btn-dodge', () => {
      const direction = this.player.direction > 0 ? 'right' : 'left';
      if (this.combatSystem.performDodge(this.player, direction)) {
        this.player.showDodgeEffect();
      }
    });
    setupMobileBtn('btn-kick', () => this.performAttack('kick'));
    setupMobileBtn('btn-attack', () => this.performAttack('punch'));
  }

  setupInputListeners() {
    this.inputManager.on('combo', (combo) => {
      if (this.gameState !== 'playing') return;
      this.showCombo(combo.name);
      this.performAttack(combo.type);
    });
  }

  setupEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      if (this.gameState !== 'playing') return;
      
      if (e.code === 'KeyA') this.moveLeft = true;
      if (e.code === 'KeyD') this.moveRight = true;
      if (e.code === 'KeyK' || e.code === 'Space') {
        e.preventDefault();
        this.player.jump();
      }
      if (e.code === 'KeyJ') {
        this.performAttack('punch');
      }
      if (e.code === 'KeyI') {
        this.performAttack('kick');
      }
      if (e.code === 'KeyL') {
        this.combatSystem.startBlock(this.player);
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        const direction = this.player.direction > 0 ? 'right' : 'left';
        if (this.combatSystem.performDodge(this.player, direction)) {
          this.player.showDodgeEffect();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyA') this.moveLeft = false;
      if (e.code === 'KeyD') this.moveRight = false;
      if (e.code === 'KeyL') {
        this.combatSystem.stopBlock(this.player);
      }
    });
  }

  performAttack(attackType) {
    const hitInfo = this.player.attack(attackType);
    if (hitInfo) {
      this.handleAttack(this.player, this.enemy, hitInfo);
    }
  }

  handleAttack(attacker, target, hitInfo) {
    if (this.combatSystem.checkCollision(attacker, target, hitInfo)) {
      const result = this.combatSystem.processHit(attacker, target, hitInfo);
      
      if (result.dodged) {
        target.showDodgeEffect();
      } else if (result.blocked) {
        target.showBlockEffect();
        target.takeDamage(result.damage, attacker.group.position);
      } else {
        target.takeDamage(result.damage, attacker.group.position);
        this.createHitEffect(hitInfo.pos);
        this.screenShake();
      }
      
      this.updateHP();
      
      if (result.isDead) {
        this.endGame(attacker === this.player ? 'VICTORY' : 'DEFEAT');
      }
    }
  }

  startGame() {
    this.gameState = 'playing';
    this.player.reset();
    this.enemy.reset();
    this.aiManager.reset();
    this.inputManager.reset();
    this.updateHP();
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('gameover-menu').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('mobile-controls').classList.remove('hidden');
  }

  backToMenu() {
    this.gameState = 'menu';
    document.getElementById('main-menu').classList.remove('hidden');
    document.getElementById('gameover-menu').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('mobile-controls').classList.add('hidden');
  }

  createHitEffect(pos) {
    const particleCount = 12;
    const geometry = new THREE.SphereGeometry(0.04, 8, 8);
    const material = new THREE.MeshBasicMaterial({ color: 0xfff000 });

    for (let i = 0; i < particleCount; i++) {
      const p = new THREE.Mesh(geometry, material);
      p.position.copy(pos);
      this.scene.add(p);

      const dest = new THREE.Vector3(
        pos.x + (Math.random() - 0.5) * 2,
        pos.y + (Math.random() - 0.5) * 2,
        pos.z + (Math.random() - 0.5) * 2
      );

      gsap.to(p.position, { x: dest.x, y: dest.y, z: dest.z, duration: 0.4, ease: "power2.out" });
      gsap.to(p.scale, { x: 0, y: 0, z: 0, duration: 0.4, onComplete: () => this.scene.remove(p) });
    }
  }

  screenShake() {
    const intensity = 0.2;
    const originalPos = this.camera.position.clone();
    gsap.to(this.camera.position, {
      x: originalPos.x + (Math.random() - 0.5) * intensity,
      y: originalPos.y + (Math.random() - 0.5) * intensity,
      duration: 0.05, repeat: 3, yoyo: true,
      onComplete: () => this.camera.position.copy(originalPos)
    });
  }

  showCombo(comboName) {
    const display = document.getElementById('combo-display');
    const text = document.getElementById('combo-text');
    
    const comboNames = {
      'dragonPunch': '升龙拳!',
      'comboPunch': '三连击!',
      'flyingKick': '飞踢!'
    };
    
    text.textContent = comboNames[comboName] || comboName;
    display.classList.remove('hidden');
    
    gsap.fromTo(display, 
      { scale: 0.5, opacity: 0 },
      { scale: 1.2, opacity: 1, duration: 0.2, ease: "back.out(2)" }
    );
    
    setTimeout(() => {
      gsap.to(display, { 
        opacity: 0, 
        scale: 0.8, 
        duration: 0.3, 
        onComplete: () => display.classList.add('hidden') 
      });
    }, 1000);
  }

  updateHP() {
    document.getElementById('player-hp').style.width = `${this.player.health}%`;
    document.getElementById('enemy-hp').style.width = `${this.enemy.health}%`;
    document.getElementById('player-stamina').style.width = `${this.player.stamina}%`;
    document.getElementById('enemy-stamina').style.width = `${this.enemy.stamina}%`;
  }

  endGame(result) {
    this.gameState = 'gameover';
    const title = document.getElementById('result-title');
    const difficultyDisplay = document.getElementById('difficulty-display');
    
    const difficultyNames = {
      easy: '简单',
      normal: '普通',
      hard: '困难',
      nightmare: '噩梦'
    };
    
    title.innerText = result === 'VICTORY' ? '胜利！' : '失败...';
    title.style.color = result === 'VICTORY' ? '#00f2ff' : '#ff007b';
    difficultyDisplay.textContent = `难度: ${difficultyNames[this.difficulty]}`;
    
    setTimeout(() => {
      document.getElementById('gameover-menu').classList.remove('hidden');
      document.getElementById('mobile-controls').classList.add('hidden');
    }, 1000);
  }

  updateAI() {
    if (this.gameState !== 'playing') return;
    
    const aiAction = this.aiManager.update(this.deltaTime, this.enemy, this.player);
    
    if (!aiAction) return;

    if (aiAction.move) {
      const speed = this.aiManager.config.moveSpeed;
      this.enemy.group.position.x += aiAction.move * speed;
    }

    if (aiAction.jump) {
      this.enemy.jump();
    }

    if (aiAction.block) {
      this.combatSystem.startBlock(this.enemy);
    } else {
      this.combatSystem.stopBlock(this.enemy);
    }

    if (aiAction.dodge) {
      if (this.combatSystem.performDodge(this.enemy, aiAction.dodge)) {
        this.enemy.showDodgeEffect();
      }
    }

    if (aiAction.attack) {
      const hitInfo = this.enemy.attack(aiAction.attack);
      if (hitInfo) {
        this.handleAttack(this.enemy, this.player, hitInfo);
      }
    }
  }

  animate(currentTime = 0) {
    requestAnimationFrame((time) => this.animate(time));
    
    this.deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    
    if (this.deltaTime > 0.1) this.deltaTime = 0.016;
    
    this.controls.update();

    if (this.gameState === 'playing') {
      const speed = 0.08;
      if (this.moveLeft) this.player.group.position.x -= speed;
      if (this.moveRight) this.player.group.position.x += speed;

      this.updateAI();

      this.combatSystem.updateStamina(this.player, this.deltaTime);
      this.combatSystem.updateStamina(this.enemy, this.deltaTime);

      this.updateHP();
    }

    this.player.updateFacing(this.enemy.group.position);
    this.enemy.updateFacing(this.player.group.position);

    this.player.update(this.deltaTime);
    this.enemy.update(this.deltaTime);
    
    this.inputManager.clearPressedKeys();
    
    this.renderer.render(this.scene, this.camera);
  }
}

new Game();
