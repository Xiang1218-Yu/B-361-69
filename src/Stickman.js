import * as THREE from 'three';
import gsap from 'gsap';

// 单一职责：表现一个火柴人——构建模型、播放动作、记录自身状态（血量/格挡/闪避）
// 不负责输入、AI、伤害计算。对外只暴露动作 API 和必要的状态字段。
export class Stickman {
    constructor(scene, color = 0xffffff, isPlayer = true) {
        this.scene = scene;
        this.color = color;
        this.isPlayer = isPlayer;
        this.group = new THREE.Group();
        this.health = 100;
        this.maxHealth = 100;
        this.isAttacking = false;
        this.isDead = false;
        this.isBlocking = false;
        this.isDodging = false;
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.direction = isPlayer ? 1 : -1;
        this._blockTimer = null;

        this.init();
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
        this.group.position.x = this.isPlayer ? -2 : 2;
    }

    createLimb(length, material) {
        const limb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, length),
            material
        );
        limb.geometry.translate(0, -length / 2, 0);
        return limb;
    }

    update() {
        if (this.isDead) return;

        this.velocity.y -= 0.01;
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
        if (this.isDead || this.isJumping || this.isBlocking || this.isDodging) return;
        this.isJumping = true;
        this.velocity.y = 0.2;
    }

    // 普通攻击：punch / kick
    attack(type = 'punch') {
        if (this.isAttacking || this.isDead || this.isBlocking || this.isDodging) return null;
        this.isAttacking = true;

        const tl = gsap.timeline({ onComplete: () => { this.isAttacking = false; } });
        let damage = 10;
        let range = 0.8;

        if (type === 'punch') {
            const arm = this.rightArm;
            tl.to(arm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: 'back.out(2)' })
                .to(arm.rotation, { x: 0, duration: 0.2, ease: 'power2.in' });
            damage = 10;
            range = 0.6;
        } else if (type === 'kick') {
            const leg = this.rightLeg;
            tl.to(leg.rotation, { x: -Math.PI / 1.5, z: 0.2, duration: 0.15, ease: 'back.out(2)' })
                .to(leg.rotation, { x: 0, z: 0, duration: 0.25, ease: 'power2.in' });
            damage = 15;
            range = 0.9;
        }

        return {
            type,
            damage,
            range,
            pos: this.group.position.clone().add(new THREE.Vector3(this.direction * range, 1.2, 0))
        };
    }

    // 连招攻击：根据 recipe 播放更夸张的动画并产生更高伤害
    performCombo(recipe) {
        if (this.isAttacking || this.isDead || this.isBlocking || this.isDodging || !recipe) return null;
        this.isAttacking = true;

        const tl = gsap.timeline({ onComplete: () => { this.isAttacking = false; } });

        if (recipe.animation === 'tripleStrike') {
            tl.to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.08 })
                .to(this.rightArm.rotation, { x: 0, duration: 0.08 })
                .to(this.leftArm.rotation, { x: -Math.PI / 1.2, duration: 0.08 })
                .to(this.leftArm.rotation, { x: 0, duration: 0.08 })
                .to(this.rightLeg.rotation, { x: -Math.PI / 1.5, duration: 0.1 })
                .to(this.rightLeg.rotation, { x: 0, duration: 0.15 });
        } else if (recipe.animation === 'whirlwind') {
            tl.to(this.group.rotation, { y: this.group.rotation.y + Math.PI * 2, duration: 0.45, ease: 'power2.inOut' });
            tl.to(this.rightLeg.rotation, { x: -Math.PI / 1.4, duration: 0.2 }, 0)
                .to(this.rightLeg.rotation, { x: 0, duration: 0.25 });
        } else if (recipe.animation === 'uppercut') {
            tl.to(this.group.position, { y: this.group.position.y + 0.6, duration: 0.18, ease: 'power2.out' })
                .to(this.rightArm.rotation, { x: -Math.PI, duration: 0.12, ease: 'back.out(2)' }, '<')
                .to(this.group.position, { y: 0, duration: 0.25, ease: 'bounce.out' })
                .to(this.rightArm.rotation, { x: 0, duration: 0.2 }, '<');
        }

        return {
            type: 'combo',
            comboId: recipe.id,
            damage: recipe.damage,
            range: recipe.range,
            pos: this.group.position.clone().add(new THREE.Vector3(this.direction * recipe.range, 1.2, 0))
        };
    }

    // 主动格挡：双臂交叉抬起；durationMs 为 null 表示按住式格挡
    block(durationMs = null) {
        if (this.isDead || this.isAttacking || this.isDodging || this.isBlocking) return;
        this.isBlocking = true;

        gsap.killTweensOf(this.leftArm.rotation);
        gsap.killTweensOf(this.rightArm.rotation);
        gsap.to(this.leftArm.rotation, { x: -Math.PI / 2.5, z: 0.5, duration: 0.15 });
        gsap.to(this.rightArm.rotation, { x: -Math.PI / 2.5, z: -0.5, duration: 0.15 });

        if (durationMs) {
            clearTimeout(this._blockTimer);
            this._blockTimer = setTimeout(() => this.releaseBlock(), durationMs);
        }
    }

    releaseBlock() {
        if (!this.isBlocking) return;
        this.isBlocking = false;
        clearTimeout(this._blockTimer);
        gsap.to(this.leftArm.rotation, { x: 0, z: 0, duration: 0.2 });
        gsap.to(this.rightArm.rotation, { x: 0, z: 0, duration: 0.2 });
    }

    // 闪避：短距离横向位移并赋予无敌帧
    dodge() {
        if (this.isDead || this.isDodging || this.isAttacking) return;
        this.isDodging = true;
        if (this.isBlocking) this.releaseBlock();

        const offset = -this.direction * 0.9; // 向背向目标方向闪避
        gsap.to(this.group.position, {
            x: this.group.position.x + offset,
            duration: 0.22,
            ease: 'power2.out'
        });
        gsap.to(this.group.rotation, {
            z: this.direction * 0.4,
            duration: 0.12,
            yoyo: true,
            repeat: 1,
            onComplete: () => { this.group.rotation.z = 0; this.isDodging = false; }
        });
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

    takeDamage(amount, attackerPos) {
        if (this.isDead) return;
        this.health -= amount;
        this.flashColor(0xff0000);

        const knockback = (this.group.position.x - attackerPos.x) > 0 ? 0.3 : -0.3;
        gsap.to(this.group.position, {
            x: this.group.position.x + knockback,
            y: this.group.position.y + 0.1,
            duration: 0.2,
            ease: 'power2.out'
        });

        if (this.health <= 0) {
            this.health = 0;
            this.die();
        }
    }

    // 格挡命中只受少量伤害并产生防御特效色
    takeBlockedHit(amount, attackerPos) {
        if (this.isDead) return;
        this.health = Math.max(0, this.health - amount);
        this.flashColor(0xffffff);
        const knockback = (this.group.position.x - attackerPos.x) > 0 ? 0.1 : -0.1;
        gsap.to(this.group.position, {
            x: this.group.position.x + knockback,
            duration: 0.15,
            ease: 'power2.out'
        });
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
                    ease: 'power2.out'
                });
            }
        });
    }

    die() {
        this.isDead = true;
        this.releaseBlock();
        gsap.to(this.group.rotation, {
            z: Math.PI / 2,
            x: Math.random() * Math.PI,
            duration: 0.6,
            ease: 'bounce.out'
        });
        gsap.to(this.group.position, {
            y: 0.1,
            duration: 0.6,
            ease: 'bounce.out'
        });
    }

    reset() {
        this.health = 100;
        this.isDead = false;
        this.isAttacking = false;
        this.isJumping = false;
        this.isBlocking = false;
        this.isDodging = false;
        clearTimeout(this._blockTimer);
        this.velocity.set(0, 0, 0);

        gsap.killTweensOf(this.group.position);
        gsap.killTweensOf(this.group.rotation);
        gsap.killTweensOf(this.leftArm.rotation);
        gsap.killTweensOf(this.rightArm.rotation);
        gsap.killTweensOf(this.leftLeg.rotation);
        gsap.killTweensOf(this.rightLeg.rotation);

        this.leftArm.rotation.set(0, 0, 0);
        this.rightArm.rotation.set(0, 0, 0);
        this.leftLeg.rotation.set(0, 0, 0);
        this.rightLeg.rotation.set(0, 0, 0);

        this.group.position.y = 0;
        this.group.rotation.z = 0;
        this.group.rotation.x = 0;

        if (this.isPlayer) {
            this.group.position.x = -2;
            this.group.rotation.y = 0;
            this.direction = 1;
        } else {
            this.group.position.x = 2;
            this.group.rotation.y = Math.PI;
            this.direction = -1;
        }

        const targetColor = new THREE.Color(this.color);
        this.group.traverse(child => {
            if (child.isMesh && child.material) {
                child.material.color.copy(targetColor);
                gsap.killTweensOf(child.material.color);
            }
        });
    }
}
