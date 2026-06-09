import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Stickman } from './Stickman';
import { InputManager } from './InputManager';
import { ComboDetector } from './ComboDetector';
import { CombatResolver } from './CombatResolver';
import { EnemyAI } from './EnemyAI';
import {
    characterStats,
    gameConfig,
    difficultyPresets,
    comboRecipes,
    keyBindings
} from './mock';
import './style.css';

// 单一职责：游戏主循环、场景渲染装配。具体的输入/AI/伤害/连招逻辑都委托给独立模块。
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
        this.selectedDifficulty = difficultyPresets.normal;

        this.input = new InputManager(keyBindings);
        this.combo = new ComboDetector(comboRecipes, 700);
        this.resolver = new CombatResolver(this.selectedDifficulty.damageMultiplier);
        this.ai = null;

        this.init();
    }

    init() {
        this._setupRenderer();
        this._setupLights();
        this._setupFloor();
        this._setupCamera();
        this._setupCharacters();
        this._setupAI();
        this._setupUI();
        this._setupResize();
        this._wireInput();
        this.animate();
    }

    _setupRenderer() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0xf5f5f5);
    }

    _setupLights() {
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
        const dir = new THREE.DirectionalLight(0xffffff, 1);
        dir.position.set(5, 10, 5);
        this.scene.add(dir);
        const p1 = new THREE.PointLight(0xffffff, 0.5);
        p1.position.set(-5, 5, 5);
        this.scene.add(p1);
    }

    _setupFloor() {
        const textureLoader = new THREE.TextureLoader();
        const floorTexture = textureLoader.load('/assets/floor_gen.svg');
        floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
        floorTexture.repeat.set(4, 4);

        const grid = new THREE.GridHelper(30, 30, 0xdddddd, 0xeeeeee);
        grid.position.y = -0.01;
        this.scene.add(grid);

        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(30, 30),
            new THREE.MeshStandardMaterial({ color: 0xffffff, map: floorTexture, metalness: 0, roughness: 1 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.02;
        this.scene.add(floor);
    }

    _setupCamera() {
        const p = this.config.cameraStartPos;
        this.camera.position.set(p.x, p.y, p.z);
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.maxPolarAngle = Math.PI / 2;
    }

    _setupCharacters() {
        this.player = new Stickman(this.scene, 0x2288ff, true);
        this.enemy = new Stickman(this.scene, 0xff3300, false);
    }

    _setupAI() {
        const controller = {
            moveTowards: (speed) => {
                const dir = (this.player.group.position.x - this.enemy.group.position.x) > 0 ? 1 : -1;
                this.enemy.group.position.x += dir * speed;
            },
            attack: (type) => {
                const hit = this.enemy.attack(type);
                if (hit) this._resolveHit(this.enemy, this.player, hit);
            },
            block: (durationMs) => this.enemy.block(durationMs),
            releaseBlock: () => this.enemy.releaseBlock(),
            dodge: () => this.enemy.dodge(),
            performCombo: () => {
                const recipe = comboRecipes[Math.floor(Math.random() * comboRecipes.length)];
                const hit = this.enemy.performCombo(recipe);
                if (hit) this._resolveHit(this.enemy, this.player, hit);
            }
        };
        this.ai = new EnemyAI(controller, this.selectedDifficulty);
    }

    _setupUI() {
        const difficultyButtons = Object.values(difficultyPresets).map(p => `
            <button class="diff-btn ${p.id === this.selectedDifficulty.id ? 'active' : ''}" data-id="${p.id}">
                <span class="diff-label">${p.label}</span>
                <span class="diff-desc">${p.description}</span>
            </button>
        `).join('');

        const comboList = comboRecipes.map(c => `
            <li><b>${c.name}</b>：${c.sequence.map(s => s === 'punch' ? 'J' : 'I').join(' → ')}</li>
        `).join('');

        this.uiLayer.innerHTML = `
            <div id="main-menu" class="menu-overlay">
                <h1 class="menu-title">3D 火柴人格斗</h1>

                <div class="diff-panel">
                    <div class="diff-title">选择难度</div>
                    <div class="diff-list">${difficultyButtons}</div>
                </div>

                <button id="start-btn" class="btn">开始游戏</button>

                <div class="controls-hint">
                    <div class="hint-row">A/D 移动 · K/Space 跳跃 · J 拳 · I 踢 · L 格挡 · U 闪避</div>
                    <div class="hint-row hint-secondary">连招（短时间内按出）：</div>
                    <ul class="combo-list">${comboList}</ul>
                </div>
            </div>

            <div id="hud" class="hud-container hidden">
                <div class="player-hud">
                    <div class="character-name">玩家 (PLAYER)</div>
                    <div class="health-bar-container">
                        <div id="player-hp" class="health-bar player-health"></div>
                    </div>
                    <div id="player-status" class="status-line"></div>
                </div>
                <div class="middle-hud">
                    <div id="combo-banner" class="combo-banner"></div>
                    <div id="difficulty-tag" class="difficulty-tag">难度：${this.selectedDifficulty.label}</div>
                </div>
                <div class="enemy-hud">
                    <div class="character-name" style="text-align: right;">对手 (ENEMY)</div>
                    <div class="health-bar-container">
                        <div id="enemy-hp" class="health-bar enemy-health"></div>
                    </div>
                    <div id="enemy-status" class="status-line" style="text-align:right;"></div>
                </div>
            </div>

            <div id="mobile-controls" class="hidden">
                <div class="control-btn" id="btn-left">←</div>
                <div class="control-btn" id="btn-right">→</div>
                <div class="control-btn action-btn" id="btn-jump">跳</div>
                <div class="control-btn action-btn" id="btn-attack">拳</div>
                <div class="control-btn action-btn" id="btn-kick">踢</div>
                <div class="control-btn defense-btn" id="btn-block">挡</div>
                <div class="control-btn defense-btn" id="btn-dodge">闪</div>
            </div>

            <div id="gameover-menu" class="menu-overlay hidden">
                <h1 id="result-title" class="menu-title">游戏结束</h1>
                <button id="restart-btn" class="btn">返回菜单</button>
            </div>
        `;

        document.getElementById('start-btn').onclick = () => this.startGame();
        document.getElementById('restart-btn').onclick = () => this.returnToMenu();

        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.onclick = () => {
                const id = btn.dataset.id;
                this.selectedDifficulty = difficultyPresets[id];
                this.resolver.setDamageMultiplier(this.selectedDifficulty.damageMultiplier);
                this.ai.setDifficulty(this.selectedDifficulty);
                document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const tag = document.getElementById('difficulty-tag');
                if (tag) tag.innerText = `难度：${this.selectedDifficulty.label}`;
            };
        });

        this._setupMobileButtons();
    }

    _setupMobileButtons() {
        const press = (id, down, up) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            btn.onmousedown = btn.ontouchstart = (e) => { e.preventDefault(); down(); };
            if (up) btn.onmouseup = btn.ontouchend = (e) => { e.preventDefault(); up(); };
        };

        press('btn-left', () => this.input.activeMoves.left = true, () => this.input.activeMoves.left = false);
        press('btn-right', () => this.input.activeMoves.right = true, () => this.input.activeMoves.right = false);
        press('btn-jump', () => this.input.emit('jump'));
        press('btn-attack', () => this.input.emit('punch'));
        press('btn-kick', () => this.input.emit('kick'));
        press('btn-block', () => this.input.emit('blockStart'), () => this.input.emit('blockEnd'));
        press('btn-dodge', () => this.input.emit('dodge'));
    }

    _setupResize() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    _wireInput() {
        this.input.onAction((action) => {
            if (this.gameState !== 'playing') return;
            switch (action) {
                case 'jump': return this.player.jump();
                case 'punch': return this._handlePlayerStrike('punch');
                case 'kick': return this._handlePlayerStrike('kick');
                case 'blockStart': return this.player.block();
                case 'blockEnd': return this.player.releaseBlock();
                case 'dodge': return this.player.dodge();
            }
        });
        this.input.enable();
    }

    _handlePlayerStrike(type) {
        // 优先尝试连招识别
        const recipe = this.combo.push(type);
        if (recipe) {
            const hit = this.player.performCombo(recipe);
            this._showComboBanner(recipe.name);
            if (hit) this._resolveHit(this.player, this.enemy, hit);
            return;
        }
        const hit = this.player.attack(type);
        if (hit) this._resolveHit(this.player, this.enemy, hit);
    }

    _resolveHit(attacker, target, hitInfo) {
        // AI 在受击瞬间根据难度概率反应
        if (target === this.enemy && this.ai) {
            const reaction = this.ai.reactToPlayerAttack(hitInfo);
            if (reaction === 'dodge') this._setStatus('enemy-status', '闪避！');
            if (reaction === 'block') this._setStatus('enemy-status', '格挡！');
        }

        const result = this.resolver.resolve(attacker, target, hitInfo);
        if (!result.hit && !result.dodged) return;

        this.updateHP();

        if (result.dodged) {
            this._setStatus(target === this.player ? 'player-status' : 'enemy-status', '闪避成功！');
            return;
        }
        if (result.blocked) {
            this._setStatus(target === this.player ? 'player-status' : 'enemy-status', '格挡！');
        }

        this.createHitEffect(result.pos, result.blocked);
        this.screenShake(result.blocked ? 0.08 : 0.2);

        if (target.isDead) {
            this.endGame(attacker === this.player ? 'VICTORY' : 'DEFEAT');
        }
    }

    _showComboBanner(name) {
        const el = document.getElementById('combo-banner');
        if (!el) return;
        el.innerText = `${name}！`;
        el.classList.remove('show');
        void el.offsetWidth;
        el.classList.add('show');
    }

    _setStatus(elId, text) {
        const el = document.getElementById(elId);
        if (!el) return;
        el.innerText = text;
        clearTimeout(el._timer);
        el._timer = setTimeout(() => { el.innerText = ''; }, 700);
    }

    startGame() {
        this.gameState = 'playing';
        this.player.reset();
        this.enemy.reset();
        this.combo.clear();
        this.resolver.setDamageMultiplier(this.selectedDifficulty.damageMultiplier);
        this.ai.setDifficulty(this.selectedDifficulty);
        this.updateHP();
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('gameover-menu').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        document.getElementById('mobile-controls').classList.remove('hidden');
    }

    returnToMenu() {
        this.gameState = 'menu';
        this.player.reset();
        this.enemy.reset();
        document.getElementById('gameover-menu').classList.add('hidden');
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('mobile-controls').classList.add('hidden');
        document.getElementById('main-menu').classList.remove('hidden');
    }

    createHitEffect(pos, blocked = false) {
        const particleCount = blocked ? 6 : 12;
        const color = blocked ? 0xffffff : 0xfff000;
        const geometry = new THREE.SphereGeometry(0.04, 8, 8);
        const material = new THREE.MeshBasicMaterial({ color });

        for (let i = 0; i < particleCount; i++) {
            const p = new THREE.Mesh(geometry, material);
            p.position.copy(pos);
            this.scene.add(p);
            const dest = new THREE.Vector3(
                pos.x + (Math.random() - 0.5) * 2,
                pos.y + (Math.random() - 0.5) * 2,
                pos.z + (Math.random() - 0.5) * 2
            );
            import('gsap').then(({ default: gsap }) => {
                gsap.to(p.position, { x: dest.x, y: dest.y, z: dest.z, duration: 0.4, ease: 'power2.out' });
                gsap.to(p.scale, { x: 0, y: 0, z: 0, duration: 0.4, onComplete: () => this.scene.remove(p) });
            });
        }
    }

    screenShake(intensity = 0.2) {
        const originalPos = this.camera.position.clone();
        import('gsap').then(({ default: gsap }) => {
            gsap.to(this.camera.position, {
                x: originalPos.x + (Math.random() - 0.5) * intensity,
                y: originalPos.y + (Math.random() - 0.5) * intensity,
                duration: 0.05, repeat: 3, yoyo: true,
                onComplete: () => this.camera.position.copy(originalPos)
            });
        });
    }

    updateHP() {
        document.getElementById('player-hp').style.width = `${this.player.health}%`;
        document.getElementById('enemy-hp').style.width = `${this.enemy.health}%`;
    }

    endGame(result) {
        this.gameState = 'gameover';
        const title = document.getElementById('result-title');
        title.innerText = result === 'VICTORY' ? '胜利！' : '失败...';
        title.style.color = result === 'VICTORY' ? '#00f2ff' : '#ff007b';
        setTimeout(() => {
            document.getElementById('gameover-menu').classList.remove('hidden');
            document.getElementById('mobile-controls').classList.add('hidden');
        }, 1000);
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.controls.update();

        if (this.gameState === 'playing') {
            // 玩家移动
            const speed = 0.08;
            if (!this.player.isDodging && !this.player.isBlocking) {
                if (this.input.activeMoves.left) this.player.group.position.x -= speed;
                if (this.input.activeMoves.right) this.player.group.position.x += speed;
            }

            // AI 决策
            const dist = this.enemy.group.position.distanceTo(this.player.group.position);
            this.ai.update(performance.now(), dist, this.player.isAttacking);
        }

        this.player.updateFacing(this.enemy.group.position);
        this.enemy.updateFacing(this.player.group.position);

        this.player.update();
        this.enemy.update();
        this.renderer.render(this.scene, this.camera);
    }
}

new Game();
