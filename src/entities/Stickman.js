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
    this.isAttacking = false;
    this.isDead = false;
    this.isBlocking = false;
    this.isDodging = false;
    this.isStunned = false;
    this.isJumping = false;
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.direction = isPlayer ? 1 : -1;
    this._lastBlockTime = 0;
    this._lastDodgeTime = 0;
    this._stunTimeout = null;

    this.init();
  }

  init() {
    const textureLoader = new THREE.TextureLoader();
    const baseTexture = textureLoader.load('/assets/skin_gen.svg',
      undefined, undefined,
      () => {}
    );

    const material = new THREE.MeshStandardMaterial({
      color: this.color,
      map: baseTexture,
      roughness: 0.7,
      metalness: 0.2,
    });

    const headGeo = new THREE.SphereGeometry(0.18, 32, 32);
    this.head = new THREE.Mesh(headGeo, material);
    this.head.position.y = 1.65;
    this.group.add(this.head);

    const torsoGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.7);
    this.torso = new THREE.Mesh(torsoGeo, material);
    this.torso.position.y = 1.2;
    this.group.add(this.torso);

    this.leftArm = this._createLimb(0.5, material);
    this.rightArm = this._createLimb(0.5, material);
    this.leftArm.position.set(-0.02, 1.45, 0);
    this.rightArm.position.set(0.02, 1.45, 0);
    this.group.add(this.leftArm, this.rightArm);

    this.leftLeg = this._createLimb(0.65, material);
    this.rightLeg = this._createLimb(0.65, material);
    this.leftLeg.position.set(-0.02, 0.85, 0);
    this.rightLeg.position.set(0.02, 0.85, 0);
    this.group.add(this.leftLeg, this.rightLeg);

    this.scene.add(this.group);
    this.group.position.x = this.isPlayer ? -2 : 2;
  }

  _createLimb(length, material) {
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
    if (this.isDead || this.isJumping || this.isDodging || this.isStunned) return;
    this.isJumping = true;
    this.velocity.y = 0.2;
  }

  attack(type = 'punch') {
    if (this.isAttacking || this.isDead || this.isStunned || this.isDodging) return null;

    if (this.isBlocking) {
      this.stopBlock();
    }

    this.isAttacking = true;

    const timeline = gsap.timeline({
      onComplete: () => { this.isAttacking = false; },
    });

    let damage = 10;
    let range = 0.8;
    let knockback = 0.3;

    if (type === 'punch') {
      timeline
        .to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: 'back.out(2)' })
        .to(this.rightArm.rotation, { x: 0, duration: 0.2, ease: 'power2.in' });
      damage = 10;
      range = 0.6;
      knockback = 0.3;
    } else if (type === 'kick') {
      timeline
        .to(this.rightLeg.rotation, { x: -Math.PI / 1.5, z: 0.2, duration: 0.15, ease: 'back.out(2)' })
        .to(this.rightLeg.rotation, { x: 0, z: 0, duration: 0.25, ease: 'power2.in' });
      damage = 15;
      range = 0.9;
      knockback = 0.4;
    }

    return {
      type,
      damage,
      range,
      knockback,
      pos: this.group.position.clone().add(new THREE.Vector3(this.direction * range, 1.2, 0)),
    };
  }

  comboAttack(combo) {
    if (this.isAttacking || this.isDead || this.isStunned || this.isDodging) return null;

    if (this.isBlocking) {
      this.stopBlock();
    }

    this.isAttacking = true;

    const timeline = gsap.timeline({
      onComplete: () => { this.isAttacking = false; },
    });

    const baseDamage = 20;
    const range = combo.range;
    const knockback = combo.knockback;

    switch (combo.animationType) {
      case 'triple_punch':
        timeline
          .to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.08, ease: 'back.out(3)' })
          .to(this.rightArm.rotation, { x: 0, duration: 0.08 })
          .to(this.leftArm.rotation, { x: -Math.PI / 1.2, duration: 0.08, ease: 'back.out(3)' })
          .to(this.leftArm.rotation, { x: 0, duration: 0.08 })
          .to(this.rightArm.rotation, { x: -Math.PI / 1.0, duration: 0.08, ease: 'back.out(4)' })
          .to(this.rightArm.rotation, { x: 0, duration: 0.15, ease: 'power2.in' });
        break;

      case 'double_kick':
        timeline
          .to(this.rightLeg.rotation, { x: -Math.PI / 1.5, duration: 0.1, ease: 'back.out(3)' })
          .to(this.rightLeg.rotation, { x: 0, duration: 0.08 })
          .to(this.leftLeg.rotation, { x: -Math.PI / 1.5, z: -0.2, duration: 0.1, ease: 'back.out(3)' })
          .to(this.leftLeg.rotation, { x: 0, z: 0, duration: 0.15, ease: 'power2.in' });
        break;

      case 'punch_kick':
        timeline
          .to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: 'back.out(3)' })
          .to(this.rightArm.rotation, { x: 0, duration: 0.08 })
          .to(this.rightLeg.rotation, { x: -Math.PI / 1.5, z: 0.2, duration: 0.12, ease: 'back.out(3)' })
          .to(this.rightLeg.rotation, { x: 0, z: 0, duration: 0.15, ease: 'power2.in' });
        break;

      case 'uppercut':
        timeline
          .to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.08, ease: 'back.out(3)' })
          .to(this.rightArm.rotation, { x: 0, duration: 0.06 })
          .to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.06, ease: 'back.out(3)' })
          .to(this.rightArm.rotation, { x: 0, duration: 0.06 })
          .to(this.group.position, { y: this.group.position.y + 0.5, duration: 0.15, ease: 'power2.out' })
          .to(this.rightArm.rotation, { x: -Math.PI / 0.8, z: 0.3, duration: 0.12, ease: 'back.out(5)' })
          .to(this.rightArm.rotation, { x: 0, z: 0, duration: 0.2, ease: 'power2.in' })
          .to(this.group.position, { y: 0, duration: 0.2, ease: 'bounce.out' });
        break;

      case 'whirlwind':
        timeline
          .to(this.rightLeg.rotation, { x: -Math.PI / 1.5, duration: 0.1, ease: 'back.out(3)' })
          .to(this.rightLeg.rotation, { x: 0, duration: 0.06 })
          .to(this.group.rotation, { y: this.group.rotation.y + Math.PI, duration: 0.15, ease: 'power2.in' })
          .to(this.leftLeg.rotation, { x: -Math.PI / 1.5, z: -0.3, duration: 0.12, ease: 'back.out(4)' })
          .to(this.leftLeg.rotation, { x: 0, z: 0, duration: 0.2, ease: 'power2.in' });
        break;

      default:
        timeline
          .to(this.rightArm.rotation, { x: -Math.PI / 1.2, duration: 0.1 })
          .to(this.rightArm.rotation, { x: 0, duration: 0.2 });
    }

    return {
      type: 'combo',
      comboId: combo.id,
      damage: Math.round(baseDamage * combo.damageMultiplier),
      range,
      knockback,
      stunDuration: combo.stunDuration,
      pos: this.group.position.clone().add(new THREE.Vector3(this.direction * range, 1.2, 0)),
    };
  }

  startBlock() {
    if (this.isDead || this.isAttacking || this.isDodging || this.isStunned) return;
    this.isBlocking = true;

    gsap.to(this.leftArm.rotation, { x: -Math.PI / 3, z: 0.5, duration: 0.1, ease: 'power2.out' });
    gsap.to(this.rightArm.rotation, { x: -Math.PI / 3, z: -0.5, duration: 0.1, ease: 'power2.out' });
  }

  stopBlock() {
    this.isBlocking = false;
    this._lastBlockTime = Date.now();

    gsap.to(this.leftArm.rotation, { x: 0, z: 0, duration: 0.15, ease: 'power2.in' });
    gsap.to(this.rightArm.rotation, { x: 0, z: 0, duration: 0.15, ease: 'power2.in' });
  }

  dodge(dir) {
    if (this.isDead || this.isAttacking || this.isDodging || this.isJumping || this.isStunned) return;
    this.isDodging = true;
    this._lastDodgeTime = Date.now();

    const dodgeDir = dir || -this.direction;
    const dodgeDistance = 1.2;

    gsap.to(this.group.position, {
      x: this.group.position.x + dodgeDir * dodgeDistance,
      duration: 0.2,
      ease: 'power2.out',
    });

    gsap.to(this.group.scale, {
      y: 0.5,
      duration: 0.1,
      ease: 'power2.out',
      yoyo: true,
      repeat: 1,
    });

    setTimeout(() => {
      this.isDodging = false;
      gsap.to(this.group.scale, { y: 1, duration: 0.1 });
    }, 400);
  }

  takeDamage(amount, attackerPos, knockback = 0.3, stunDuration = 0) {
    if (this.isDead) return;
    this.health -= amount;

    this._flashColor(0xff0000);

    const kbDir = (this.group.position.x - attackerPos.x) > 0 ? 1 : -1;
    gsap.to(this.group.position, {
      x: this.group.position.x + kbDir * knockback,
      y: this.group.position.y + 0.1,
      duration: 0.2,
      ease: 'power2.out',
    });

    if (stunDuration > 0) {
      this._applyStun(stunDuration);
    }

    if (this.health <= 0) {
      this.health = 0;
      this._die();
    }
  }

  _applyStun(duration) {
    this.isStunned = true;
    if (this._stunTimeout) clearTimeout(this._stunTimeout);

    gsap.to(this.head.rotation, { z: 0.3, duration: 0.1, yoyo: true, repeat: 3 });

    this._stunTimeout = setTimeout(() => {
      this.isStunned = false;
      this._stunTimeout = null;
    }, duration);
  }

  _flashColor(colorHex) {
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
          ease: 'power2.out',
        });
      }
    });
  }

  _die() {
    this.isDead = true;
    gsap.to(this.group.rotation, {
      z: Math.PI / 2,
      x: Math.random() * Math.PI,
      duration: 0.6,
      ease: 'bounce.out',
    });
    gsap.to(this.group.position, {
      y: 0.1,
      duration: 0.6,
      ease: 'bounce.out',
    });
  }

  updateFacing(targetPos) {
    if (this.isDead) return;

    const newDir = targetPos.x > this.group.position.x ? 1 : -1;

    if (newDir !== this.direction) {
      this.direction = newDir;
      gsap.to(this.group.rotation, {
        y: this.direction === 1 ? 0 : Math.PI,
        duration: 0.2,
      });
    }
  }

  reset() {
    this.health = 100;
    this.isDead = false;
    this.isAttacking = false;
    this.isJumping = false;
    this.isBlocking = false;
    this.isDodging = false;
    this.isStunned = false;
    this.velocity.set(0, 0, 0);
    this._lastBlockTime = 0;
    this._lastDodgeTime = 0;

    if (this._stunTimeout) {
      clearTimeout(this._stunTimeout);
      this._stunTimeout = null;
    }

    gsap.killTweensOf(this.group.position);
    gsap.killTweensOf(this.group.rotation);
    gsap.killTweensOf(this.group.scale);
    gsap.killTweensOf(this.leftArm.rotation);
    gsap.killTweensOf(this.rightArm.rotation);
    gsap.killTweensOf(this.leftLeg.rotation);
    gsap.killTweensOf(this.rightLeg.rotation);
    gsap.killTweensOf(this.head.rotation);

    this.group.position.y = 0;
    this.group.rotation.z = 0;
    this.group.rotation.x = 0;
    this.group.scale.set(1, 1, 1);

    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);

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
