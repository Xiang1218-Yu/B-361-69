import * as THREE from 'three';
import gsap from 'gsap';
import { GAME_CONFIG } from './config/GameConfig.js';

export class Stickman {
    constructor(scene, color = 0xffffff, isPlayer = true) {
        this.scene = scene;
        this.color = color;
        this.isPlayer = isPlayer;
        this.group = new THREE.Group();

        this.health = GAME_CONFIG.character.maxHealth;
        this.maxHealth = GAME_CONFIG.character.maxHealth;
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.direction = isPlayer ? 1 : -1;

        this.isDead = false;
        this.isJumping = false;
        this.isAttacking = false;
        this.isBlocking = false;
        this.isDodging = false;
        this.dodgeCooldown = 0;

        this.combatSystem = null;
        this.init();
    }

    setCombatSystem(combatSystem) {
        this.combatSystem = combatSystem;
    }

    init() {
        const textureLoader = new THREE.TextureLoader();
        const baseTexture = textureLoader.load('/assets/skin_gen.svg',
            undefined,
            undefined,
            () => console.warn('AI generated texture could not be loaded, using fallback.')
        );

        const material = new THREE.MeshStandardMaterial({
            color: this.color,
            map: baseTexture,
            roughness: 0.7,
            metalness: 0.2
        });

        const headGeo = new THREE.SphereGeometry(0.18, 32, 32);
        this.head = new THREE.Mesh(headGeo, material);
        this.head.position.y = 1.65;
        this.group.add(this.head);

        const torsoGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.7);
        this.torso = new THREE.Mesh(torsoGeo, material);
        this.torso.position.y = 1.2;
        this.group.add(this.torso);

        this.leftArm = this.createLimb(0.5, material);
        this.rightArm = this.createLimb(0.5, material);
        this.leftArm.position.set(-0.02, 1.45, 0);
        this.rightArm.position.set(0.02, 1.45, 0);
        this.group.add(this.leftArm, this.rightArm);

        this.leftLeg = this.createLimb(0.65, material);
        this.rightLeg = this.createLimb(0.65, material);
        this.leftLeg.position.set(-0.02, 0.85, 0);
        this.rightLeg.position.set(0.02, 0.85, 0);
        this.group.add(this.leftLeg, this.rightLeg);

        this.scene.add(this.group);
        this.resetPosition();
    }

    createLimb(length, material) {
        const limb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, length),
            material
        );
        limb.geometry.translate(0, -length / 2, 0);
        return limb;
    }

    resetPosition() {
        if (this.isPlayer) {
            this.group.position.x = -2;
            this.group.rotation.y = 0;
            this.direction = 1;
        } else {
            this.group.position.x = 2;
            this.group.rotation.y = Math.PI;
            this.direction = -1;
        }
    }

    update(dt = 0.016) {
        if (this.isDead) return;

        this.velocity.y -= GAME_CONFIG.character.gravity;
        this.group.position.y += this.velocity.y;

        if (this.group.position.y <= 0) {
            this.group.position.y = 0;
            this.velocity.y = 0;
            this.isJumping = false;
        }

        if (!this.isAttacking && !this.isBlocking && !this.isDodging) {
            const time = Date.now() * 0.005;
            this.leftArm.rotation.z = Math.sin(time) * 0.1;
            this.rightArm.rotation.z = -Math.sin(time) * 0.1;

            if (!this.isJumping) {
                this.group.position.y = Math.sin(time * 0.5) * 0.02;
            }
        }
    }

    jump() {
        if (this.isDead || this.isJumping || this.isDodging) return;
        this.isJumping = true;
        this.velocity.y = GAME_CONFIG.character.jumpForce;
    }

    executeAttack(type, isCombo = false, comboData = null) {
        if (!this.combatSystem) return null;
        return this.combatSystem.executeAttack(this, type, isCombo, comboData);
    }

    startBlock() {
        if (!this.combatSystem) return;
        this.combatSystem.startBlock(this);
    }

    endBlock() {
        if (!this.combatSystem) return;
        this.combatSystem.endBlock(this);
    }

    performDodge() {
        if (!this.combatSystem) return false;
        return this.combatSystem.performDodge(this);
    }

    takeDamage(amount, attackerPos) {
        if (!this.combatSystem) return { blocked: false, dodged: false, damage: 0 };
        return this.combatSystem.applyDamage(this, amount, attackerPos);
    }

    updateFacing(targetPos) {
        if (this.isDead) return;

        const newDir = targetPos.x > this.group.position.x ? 1 : -1;

        if (newDir !== this.direction) {
            this.direction = newDir;
            gsap.to(this.group.rotation, {
                y: this.direction === 1 ? 0 : Math.PI,
                duration: 0.2
            });
        }
    }

    flashColor(colorHex) {
        const targetColor = new THREE.Color(this.color);
        this.group.traverse(child => {
            if (child.isMesh && child.material) {
                const m = child.material;
                m.color.setHex(colorHex);
                gsap.to(m.color, {
                    r: targetColor.r,
                    g: targetColor.g,
                    b: targetColor.b,
                    duration: 0.3,
                    ease: "power2.out"
                });
            }
        });
    }

    die() {
        this.isDead = true;
        gsap.to(this.group.rotation, {
            z: Math.PI / 2,
            x: Math.random() * Math.PI,
            duration: 0.6,
            ease: "bounce.out"
        });
        gsap.to(this.group.position, {
            y: 0.1,
            duration: 0.6,
            ease: "bounce.out"
        });
    }

    reset() {
        this.health = this.maxHealth;
        this.isDead = false;
        this.isAttacking = false;
        this.isJumping = false;
        this.isBlocking = false;
        this.isDodging = false;
        this.dodgeCooldown = 0;
        this.velocity.set(0, 0, 0);

        gsap.killTweensOf(this.group.position);
        gsap.killTweensOf(this.group.rotation);

        this.group.position.y = 0;
        this.group.rotation.z = 0;
        this.group.rotation.x = 0;

        this.leftArm.rotation.set(0, 0, 0);
        this.rightArm.rotation.set(0, 0, 0);
        this.leftLeg.rotation.set(0, 0, 0);
        this.rightLeg.rotation.set(0, 0, 0);

        this.resetPosition();

        const targetColor = new THREE.Color(this.color);
        this.group.traverse(child => {
            if (child.isMesh && child.material) {
                child.material.color.copy(targetColor);
                gsap.killTweensOf(child.material.color);
            }
        });
    }

    getStatuses() {
        const statuses = [];
        if (this.isBlocking) statuses.push({ type: 'block', text: '格挡' });
        if (this.isDodging) statuses.push({ type: 'dodge', text: '闪避' });
        if (this.dodgeCooldown > 0) statuses.push({ type: 'cooldown', text: 'CD' });
        return statuses;
    }
}
