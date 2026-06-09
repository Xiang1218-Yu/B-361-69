import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Stickman } from './Stickman';
import { GAME_CONFIG } from './config/GameConfig.js';
import { InputManager } from './systems/InputManager.js';
import { CombatSystem } from './systems/CombatSystem.js';
import { AIController } from './systems/AIController.js';
import { UIManager } from './systems/UIManager.js';
import './style.css';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.uiLayer = document.getElementById('ui-layer');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });

    this.gameState = 'menu';
    this.currentDifficulty = 'normal';
    this.lastTime = 0;

    this.initThree();
    this.initSystems();
    this.initCharacters();
    this.initScene();
    this.bindEvents();
    this.animate();
  }

  initThree() {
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

    this.camera.position.set(
      GAME_CONFIG.cameraStartPos.x,
      GAME_CONFIG.cameraStartPos.y,
      GAME_CONFIG.cameraStartPos.z
    );
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI / 2;
  }

  initSystems() {
    this.inputManager = new InputManager();
    this.combatSystem = new CombatSystem(this.scene);
    this.aiController = new AIController(this.currentDifficulty);
    this.uiManager = new UIManager(this.uiLayer);

    this.uiManager.bindEvents({
      onStart: (difficulty) => this.startGame(difficulty),
      onRestart: (difficulty) => this.startGame(difficulty),
      onBackToMenu: () => this.backToMenu()
    });
  }

  initCharacters() {
    this.player = new Stickman(this.scene, 0x2288ff, true);
    this.enemy = new Stickman(this.scene, 0xff3300, false);

    this.player.setCombatSystem(this.combatSystem);
    this.enemy.setCombatSystem(this.combatSystem);

    this.aiController.setCallbacks({
      onAttack: (type) => this.handleEnemyAttack(type),
      onBlockStart: () => this.enemy.startBlock(),
      onBlockEnd: () => this.enemy.endBlock(),
      onDodge: () => this.enemy.performDodge()
    });
  }

  initScene() {
    this.setupMobileControls();
  }

  setupMobileControls() {
    const im = this.inputManager;

    im.addMobileButton('btn-left',
      () => { this.inputManager.moveLeft = true; },
      () => { this.inputManager.moveLeft = false; }
    );
    im.addMobileButton('btn-right',
      () => { this.inputManager.moveRight = true; },
      () => { this.inputManager.moveRight = false; }
    );

    const jumpBtn = document.getElementById('btn-jump');
    if (jumpBtn) {
      jumpBtn.onmousedown = jumpBtn.ontouchstart = (e) => {
        e.preventDefault();
        if (this.gameState === 'playing') this.player.jump();
      };
    }

    const blockBtn = document.getElementById('btn-block');
    if (blockBtn) {
      blockBtn.onmousedown = blockBtn.ontouchstart = (e) => {
        e.preventDefault();
        if (this.gameState === 'playing') this.player.startBlock();
      };
      blockBtn.onmouseup = blockBtn.ontouchend = (e) => {
        e.preventDefault();
        if (this.gameState === 'playing') this.player.endBlock();
      };
    }

    const dodgeBtn = document.getElementById('btn-dodge');
    if (dodgeBtn) {
      dodgeBtn.onmousedown = dodgeBtn.ontouchstart = (e) => {
        e.preventDefault();
        if (this.gameState === 'playing') this.handlePlayerDodge();
      };
    }

    const kickBtn = document.getElementById('btn-kick');
    if (kickBtn) {
      kickBtn.onmousedown = kickBtn.ontouchstart = (e) => {
        e.preventDefault();
        if (this.gameState === 'playing') this.handlePlayerAttack('kick');
      };
    }

    const attackBtn = document.getElementById('btn-attack');
    if (attackBtn) {
      attackBtn.onmousedown = attackBtn.ontouchstart = (e) => {
        e.preventDefault();
        if (this.gameState === 'playing') this.handlePlayerAttack('punch');
      };
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.inputManager.on('jump', () => {
      if (this.gameState === 'playing') this.player.jump();
    });

    this.inputManager.on('blockStart', () => {
      if (this.gameState === 'playing') this.player.startBlock();
    });

    this.inputManager.on('blockEnd', () => {
      if (this.gameState === 'playing') this.player.endBlock();
    });

    this.inputManager.on('dodge', () => {
      if (this.gameState === 'playing') this.handlePlayerDodge();
    });

    this.inputManager.on('attack', (data) => {
      if (this.gameState === 'playing') this.handlePlayerAttack(data.type);
    });

    this.inputManager.on('combo', (data) => {
      if (this.gameState === 'playing') this.handlePlayerCombo(data.combo);
    });
  }

  handlePlayerAttack(type) {
    const hitInfo = this.player.executeAttack(type);
    if (hitInfo) {
      this.checkAttackHit(this.player, this.enemy, hitInfo, false);
    }
  }

  handlePlayerDodge() {
    this.player.performDodge();
  }

  handlePlayerCombo(combo) {
    const hitInfo = this.player.executeAttack('punch', true, combo);
    if (hitInfo) {
      this.uiManager.showCombo(combo.name);
      this.checkAttackHit(this.player, this.enemy, hitInfo, true);
    }
  }

  handleEnemyAttack(type) {
    const hitInfo = this.enemy.executeAttack(type);
    if (hitInfo) {
      this.checkAttackHit(this.enemy, this.player, hitInfo, false);
    }
  }

  checkAttackHit(attacker, target, hitInfo, isCombo) {
    const dist = attacker.group.position.distanceTo(target.group.position);
    const facingAttacker = Math.sign(target.group.position.x - attacker.group.position.x) === attacker.direction;

    if (dist < hitInfo.range + 0.3 && facingAttacker) {
      const result = target.takeDamage(hitInfo.damage, attacker.group.position);

      if (result.dodged) {
        this.combatSystem.createHitEffect(hitInfo.pos, this.scene, false, false);
      } else if (result.blocked) {
        this.combatSystem.createHitEffect(hitInfo.pos, this.scene, false, true);
        this.combatSystem.screenShake(this.camera, 0.1, 0.03, 2);
      } else {
        this.combatSystem.createHitEffect(hitInfo.pos, this.scene, isCombo, false);
        const shakeIntensity = isCombo ? 0.3 : 0.2;
        this.combatSystem.screenShake(this.camera, shakeIntensity);
      }

      this.updateUI();

      if (target.isDead) {
        this.endGame(attacker === this.player ? 'VICTORY' : 'DEFEAT');
      }
    }
  }

  startGame(difficulty) {
    this.currentDifficulty = difficulty;
    this.gameState = 'playing';
    this.aiController.setDifficulty(difficulty);

    this.player.reset();
    this.enemy.reset();
    this.inputManager.reset();

    this.uiManager.startGame();
    this.updateUI();
  }

  backToMenu() {
    this.gameState = 'menu';
    this.player.reset();
    this.enemy.reset();
    this.inputManager.reset();
    this.uiManager.showMenu();
  }

  updateUI() {
    this.uiManager.updateHP(this.player.health, this.enemy.health);
    this.uiManager.updateStatus(this.player, true, this.player.getStatuses());
    this.uiManager.updateStatus(this.enemy, false, this.enemy.getStatuses());
  }

  endGame(result) {
    this.gameState = 'gameover';
    this.uiManager.endGame(result);
  }

  update(deltaTime) {
    if (this.gameState !== 'playing') return;

    if (this.inputManager.moveLeft) {
      this.player.group.position.x -= GAME_CONFIG.character.moveSpeed;
    }
    if (this.inputManager.moveRight) {
      this.player.group.position.x += GAME_CONFIG.character.moveSpeed;
    }

    this.player.group.position.x = Math.max(-12, Math.min(12, this.player.group.position.x));

    this.aiController.update(this.enemy, this.player, deltaTime);
    this.enemy.group.position.x = Math.max(-12, Math.min(12, this.enemy.group.position.x));

    if (this.enemy.executeAttack && this.enemy.isAttacking) {
    }

    if (this.enemy.dodgeCooldown > 0) {
      this.enemy.dodgeCooldown -= deltaTime;
    }

    this.player.updateFacing(this.enemy.group.position);
    this.enemy.updateFacing(this.player.group.position);

    this.player.update();
    this.enemy.update();

    this.updateUI();
  }

  animate(currentTime = 0) {
    requestAnimationFrame((t) => this.animate(t));

    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    this.controls.update();
    this.update(deltaTime);

    this.renderer.render(this.scene, this.camera);
  }
}

new Game();
