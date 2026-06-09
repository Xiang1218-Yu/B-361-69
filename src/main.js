import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Stickman } from './entities/Stickman.js';
import { DIFFICULTY_LEVELS, DEFAULT_DIFFICULTY } from './config/DifficultyConfig.js';
import { gameConfig } from './mock.js';
import { InputManager } from './core/InputManager.js';
import { CombatSystem } from './core/CombatSystem.js';
import { AIController } from './core/AIController.js';
import { EffectManager } from './effects/EffectManager.js';
import { UIManager } from './ui/UIManager.js';
import './style.css';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.uiLayer = document.getElementById('ui-layer');
    this.config = gameConfig;
    this.difficulty = DIFFICULTY_LEVELS[DEFAULT_DIFFICULTY];
    this.gameState = 'menu';
    this.player = null;
    this.enemy = null;
    this.stats = { comboCount: 0, bestCombo: '', blocks: 0, dodges: 0 };

    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initCharacters();
    this._initModules();
    this._bindUIEvents();
    this._bindInputEvents();

    this.ui.renderMainMenu();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0xf5f5f5);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initScene() {
    this.scene = new THREE.Scene();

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
      roughness: 1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    this.scene.add(floor);
  }

  _initCamera() {
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(this.config.cameraStartPos.x, this.config.cameraStartPos.y, this.config.cameraStartPos.z);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI / 2;
  }

  _initCharacters() {
    this.player = new Stickman(this.scene, 0x2288ff, true);
    this.enemy = new Stickman(this.scene, 0xff3300, false);
  }

  _initModules() {
    this.input = new InputManager(this.difficulty.comboWindowMs);
    this.combat = new CombatSystem(this.difficulty);
    this.ai = new AIController(this.difficulty);
    this.effects = new EffectManager(this.scene, this.camera);
    this.ui = new UIManager(this.uiLayer);
  }

  _bindUIEvents() {
    this.ui.on('start', ({ difficulty }) => {
      this.difficulty = DIFFICULTY_LEVELS[difficulty];
      this.combat.setDifficulty(this.difficulty);
      this.ai.setDifficulty(this.difficulty);
      this.input.setComboWindow(this.difficulty.comboWindowMs);
      this._startGame();
    });

    this.ui.on('restart', () => this._startGame());
    this.ui.on('backToMenu', () => this._backToMenu());
  }

  _bindInputEvents() {
    this.input.on('moveLeft', () => { this._moveLeft = true; });
    this.input.on('moveRight', () => { this._moveRight = true; });
    this.input.on('moveLeftStop', () => { this._moveLeft = false; });
    this.input.on('moveRightStop', () => { this._moveRight = false; });

    this.input.on('jump', () => {
      if (this.gameState === 'playing') this.player.jump();
    });

    this.input.on('punch', () => {
      if (this.gameState === 'playing') this._handlePlayerAttack('punch');
    });

    this.input.on('kick', () => {
      if (this.gameState === 'playing') this._handlePlayerAttack('kick');
    });

    this.input.on('block', () => {
      if (this.gameState === 'playing' && this.combat.canBlock(this.player)) {
        this.player.startBlock();
      }
    });

    this.input.on('blockStop', () => {
      if (this.gameState === 'playing') this.player.stopBlock();
    });

    this.input.on('dodge', () => {
      if (this.gameState === 'playing' && this.combat.canDodge(this.player)) {
        this.player.dodge(-this.player.direction);
      }
    });

    this.input.on('combo', (combo) => {
      if (this.gameState === 'playing') this._handlePlayerCombo(combo);
    });
  }

  _startGame() {
    this.gameState = 'playing';
    this._moveLeft = false;
    this._moveRight = false;
    this.stats = { comboCount: 0, bestCombo: '', blocks: 0, dodges: 0 };

    this.player.reset();
    this.enemy.reset();
    this.ai.reset();
    this.input.reset();
    this.input.bind();

    this.ui.renderHUD();
    this._bindMobileControls();
    this.ui.updateHP(this.player.health, this.enemy.health);
  }

  _backToMenu() {
    this.gameState = 'menu';
    this.input.unbind();
    this.ui.renderMainMenu();
  }

  _bindMobileControls() {
    this.ui.on('mobileButtonsReady', ({ setupMobileBtn }) => {
      setupMobileBtn('btn-left', () => { this._moveLeft = true; }, () => { this._moveLeft = false; });
      setupMobileBtn('btn-right', () => { this._moveRight = true; }, () => { this._moveRight = false; });
      setupMobileBtn('btn-jump', () => this.player.jump());
      setupMobileBtn('btn-punch', () => this._handlePlayerAttack('punch'));
      setupMobileBtn('btn-kick', () => this._handlePlayerAttack('kick'));
      setupMobileBtn('btn-block', () => {
        if (this.combat.canBlock(this.player)) this.player.startBlock();
      }, () => this.player.stopBlock());
      setupMobileBtn('btn-dodge', () => {
        if (this.combat.canDodge(this.player)) this.player.dodge(-this.player.direction);
      });
    });
  }

  _handlePlayerAttack(type) {
    const hitInfo = this.player.attack(type);
    if (!hitInfo) return;

    const adjustedDamage = this.combat.calculateDamage(hitInfo.damage, true, false, null);
    hitInfo.damage = adjustedDamage;
    this._resolveHit(this.player, this.enemy, hitInfo);
  }

  _handlePlayerCombo(combo) {
    const hitInfo = this.player.comboAttack(combo);
    if (!hitInfo) return;

    this.stats.comboCount++;
    if (!this.stats.bestCombo || combo.sequence.length > (this.stats.bestComboLength || 0)) {
      this.stats.bestCombo = combo.name;
      this.stats.bestComboLength = combo.sequence.length;
    }

    const adjustedDamage = this.combat.calculateDamage(hitInfo.damage, true, true, combo.damageMultiplier);
    hitInfo.damage = adjustedDamage;

    this.ui.showCombo(combo.name);
    this._resolveHit(this.player, this.enemy, hitInfo);
  }

  _resolveHit(attacker, target, hitInfo) {
    const result = this.combat.resolveAttack(attacker, target, hitInfo);

    if (!result.hit) {
      if (result.dodgeSuccess) {
        this.effects.createDodgeEffect(hitInfo.pos);
        if (target === this.player) this.stats.dodges++;
      }
      return;
    }

    if (result.blocked) {
      target.takeDamage(result.damage, attacker.group.position, result.knockback, 0);
      this.effects.createBlockEffect(hitInfo.pos);
      this.effects.screenShake(0.1);
      if (target === this.player) this.stats.blocks++;
    } else {
      target.takeDamage(result.damage, attacker.group.position, result.knockback, hitInfo.stunDuration || 0);

      if (hitInfo.comboId) {
        this.effects.createComboEffect(hitInfo.pos, hitInfo.comboId);
        this.effects.heavyScreenShake();
      } else {
        this.effects.createHitEffect(hitInfo.pos);
        this.effects.screenShake();
      }
    }

    this.ui.updateHP(this.player.health, this.enemy.health);
    this._updateStatusIndicators();

    if (target.isDead) {
      this._endGame(attacker === this.player ? 'VICTORY' : 'DEFEAT');
    }
  }

  _updateStatusIndicators() {
    this.ui.showStatus('player', {
      blocking: this.player.isBlocking,
      dodging: this.player.isDodging,
      stunned: this.player.isStunned,
    });
    this.ui.showStatus('enemy', {
      blocking: this.enemy.isBlocking,
      dodging: this.enemy.isDodging,
      stunned: this.enemy.isStunned,
    });
  }

  _handleAI() {
    const aiResult = this.ai.update(this.enemy, this.player, 16);
    if (!aiResult) return;

    switch (aiResult.action) {
      case 'move':
        this.enemy.group.position.x += aiResult.dir * aiResult.speed;
        break;

      case 'attack': {
        const hitInfo = this.enemy.attack(aiResult.type);
        if (hitInfo) {
          const adjustedDamage = this.combat.calculateDamage(hitInfo.damage, false, false, null);
          hitInfo.damage = adjustedDamage;
          this._resolveHit(this.enemy, this.player, hitInfo);
        }
        break;
      }

      case 'comboAttack': {
        const hitInfo = this.enemy.comboAttack(aiResult.combo);
        if (hitInfo) {
          const adjustedDamage = this.combat.calculateDamage(hitInfo.damage, false, true, aiResult.combo.damageMultiplier);
          hitInfo.damage = adjustedDamage;
          this._resolveHit(this.enemy, this.player, hitInfo);
        }
        break;
      }

      case 'block':
        this.enemy.startBlock();
        break;

      case 'blockStop':
        this.enemy.stopBlock();
        break;

      case 'dodge':
        this.enemy.dodge(aiResult.dir);
        break;
    }
  }

  _endGame(result) {
    this.gameState = 'gameover';
    this.input.unbind();

    setTimeout(() => {
      this.ui.showGameOver(result, this.stats);
    }, 1000);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    this.controls.update();

    if (this.gameState === 'playing') {
      const speed = 0.08;
      if (this._moveLeft) this.player.group.position.x -= speed;
      if (this._moveRight) this.player.group.position.x += speed;

      this._handleAI();
    }

    this.player.updateFacing(this.enemy.group.position);
    this.enemy.updateFacing(this.player.group.position);

    this.player.update();
    this.enemy.update();
    this.renderer.render(this.scene, this.camera);
  }
}

new Game();
