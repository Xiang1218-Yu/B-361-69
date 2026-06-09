import * as THREE from 'three';
import gsap from 'gsap';

export class Stickman {
    constructor(scene, color = 0xffffff, isPlayer = true) {
        this.scene = scene;
        this.color = color;
        this.isPlayer = isPlayer;
        this.group = new THREE.Group();
        
        this.health = 100;
        this.maxHealth = 100;
        this.stamina = 100;
        this.maxStamina = 100;
        
        this.isAttacking = false;
        this.isBlocking = false;
        this.isDodging = false;
        this.isDead = false;
        this.isJumping = false;
        
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.direction = isPlayer ? 1 : -1;
        this.dodgeDirection = null;
        
        this.lastAttackTime = 0;
        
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
        if (!this.isPlayer) {
            this.group.position.x = 2;
        } else {
            this.group.position.x = -2;
        }
    }

    createLimb(length, material) {
        const limb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, length),
            material
        );
        limb.geometry.translate(0, -length / 2, 0);
        return limb;
    }

    update(dt = 0.016) {
        if (this.isDead) return;

        this.velocity.y -= 0.01;
        this.group.position.y += this.velocity.y;

        if (this.group.position.y <= 0) {
            this.group.position.y = 0;
            this.velocity.y = 0;
            this.isJumping = false;
        }

        if (this.isDodging && this.dodgeDirection) {
            const dodgeSpeed = 0.15;
            this.group.position.x += this.dodgeDirection === 'left' ? -dodgeSpeed : dodgeSpeed;
        }

        if (!this.isAttacking && !this.isBlocking && !this.isDodging) {
            const time = Date.now() * 0.005;
            this.leftArm.rotation.z = Math.sin(time) * 0.1;
            this.rightArm.rotation.z = -Math.sin(time) * 0.1;

            if (!this.isJumping) {
                this.group.position.y = Math.sin(time * 0.5) * 0.02;
            }
        }

        if (this.isBlocking) {
            this.playBlockAnimation();
        }
    }

    jump() {
        if (this.isDead || this.isJumping || this.isBlocking) return;
        this.isJumping = true;
        this.velocity.y = 0.2;
    }

    attack(type = 'punch') {
        if (this.isAttacking || this.isDead || this.isBlocking || this.isDodging) return null;
        this.isAttacking = true;

        const timeline = gsap.timeline({
            onComplete: () => {
                this.isAttacking = false;
                this.resetLimbs();
            }
        });

        let damage = 10;
        let range = 0.8;

        if (type === 'punch') {
            const arm = this.rightArm;
            timeline.to(arm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: "back.out(2)" })
                .to(arm.rotation, { x: 0, duration: 0.2, ease: "power2.in" });
            damage = 10;
            range = 0.6;
        } else if (type === 'kick') {
            const leg = this.rightLeg;
            timeline.to(leg.rotation, { x: -Math.PI / 1.5, z: 0.2, duration: 0.15, ease: "back.out(2)" })
                .to(leg.rotation, { x: 0, z: 0, duration: 0.25, ease: "power2.in" });
            damage = 15;
            range = 0.9;
        } else if (type === 'special') {
            timeline.to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: "back.out(2)" })
                .to(this.leftArm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: "back.out(2)" }, 0)
                .to(this.rightLeg.rotation, { x: -Math.PI / 3, duration: 0.15, ease: "back.out(2)" }, 0)
                .to(this.group.scale, { x: 1.1, y: 1.1, z: 1.1, duration: 0.1, ease: "back.out(2)" }, 0)
                .to(this.group.scale, { x: 1, y: 1, z: 1, duration: 0.2, ease: "power2.in" }, 0.1)
                .to([this.rightArm.rotation, this.leftArm.rotation, this.rightLeg.rotation], { 
                    x: 0, duration: 0.25, ease: "power2.in" 
                }, 0.1);
            damage = 30;
            range = 1.2;
            this.flashColor(0xffff00);
        } else if (type === 'combo') {
            timeline.to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.08, ease: "back.out(2)" })
                .to(this.rightArm.rotation, { x: 0, duration: 0.1, ease: "power2.in" })
                .to(this.leftArm.rotation, { x: -Math.PI / 1.2, duration: 0.08, ease: "back.out(2)" }, 0.12)
                .to(this.leftArm.rotation, { x: 0, duration: 0.1, ease: "power2.in" })
                .to(this.rightLeg.rotation, { x: -Math.PI / 1.5, duration: 0.12, ease: "back.out(2)" }, 0.25)
                .to(this.rightLeg.rotation, { x: 0, duration: 0.15, ease: "power2.in" });
            damage = 25;
            range = 0.8;
        }

        return {
            type,
            damage,
            range,
            knockback: type === 'special' ? 0.8 : type === 'combo' ? 0.6 : type === 'kick' ? 0.5 : 0.3,
            pos: this.group.position.clone().add(new THREE.Vector3(this.direction * range, 1.2, 0))
        };
    }

    playBlockAnimation() {
        this.rightArm.rotation.x = -Math.PI / 3;
        this.rightArm.rotation.z = Math.PI / 4;
        this.leftArm.rotation.x = -Math.PI / 3;
        this.leftArm.rotation.z = -Math.PI / 4;
    }

    resetLimbs() {
        gsap.to([this.leftArm.rotation, this.rightArm.rotation], {
            x: 0, z: 0, duration: 0.15
        });
        gsap.to([this.leftLeg.rotation, this.rightLeg.rotation], {
            x: 0, z: 0, duration: 0.15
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
            ease: "power2.out"
        });

        if (this.health <= 0) {
            this.health = 0;
            this.die();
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

    showBlockEffect() {
        this.flashColor(0x00ffff);
    }

    showDodgeEffect() {
        const originalOpacity = [];
        this.group.traverse(child => {
            if (child.isMesh && child.material) {
                originalOpacity.push(child.material.opacity);
                child.material.transparent = true;
                gsap.to(child.material, {
                    opacity: 0.5,
                    duration: 0.1,
                    yoyo: true,
                    repeat: 2
                });
            }
        });
    }

    die() {
        this.isDead = true;
        this.isBlocking = false;
        this.isDodging = false;
        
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
        this.stamina = this.maxStamina;
        this.isDead = false;
        this.isAttacking = false;
        this.isBlocking = false;
        this.isDodging = false;
        this.isJumping = false;
        this.velocity.set(0, 0, 0);
        this.dodgeDirection = null;
        this.lastAttackTime = 0;

        gsap.killTweensOf(this.group.position);
        gsap.killTweensOf(this.group.rotation);
        gsap.killTweensOf(this.group.scale);

        this.group.position.y = 0;
        this.group.rotation.z = 0;
        this.group.rotation.x = 0;
        this.group.scale.set(1, 1, 1);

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
                child.material.opacity = 1;
                child.material.transparent = false;
                gsap.killTweensOf(child.material.color);
                gsap.killTweensOf(child.material);
            }
        });

        this.resetLimbs();
    }
}
