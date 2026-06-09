import * as THREE from 'three';
import gsap from 'gsap';
import { GAME_CONFIG } from '../config/GameConfig.js';

export class CombatSystem {
  constructor(scene) {
    this.scene = scene;
  }

  executeAttack(character, type, isCombo = false, comboData = null) {
    if (character.isAttacking || character.isDead || character.isDodging) return null;

    character.isAttacking = true;

    const timeline = gsap.timeline({
      onComplete: () => {
        character.isAttacking = false;
      }
    });

    let damage = GAME_CONFIG.combat.attackDamage[type];
    let range = GAME_CONFIG.combat.attackRange[type];

    if (isCombo && comboData) {
      damage = comboData.damage;
      range = comboData.range;
      character.flashColor(0xffaa00);
    }

    if (type === 'punch' || (isCombo && comboData?.name === '疾风连打')) {
      this.animatePunch(character, timeline);
    } else if (type === 'kick' || (isCombo && comboData?.name === '旋风腿')) {
      this.animateKick(character, timeline);
    } else if (isCombo) {
      this.animateCombo(character, timeline, comboData);
    }

    return {
      type: isCombo ? 'combo' : type,
      damage,
      range,
      name: comboData?.name || type,
      pos: character.group.position.clone().add(
        new THREE.Vector3(character.direction * range, 1.2, 0)
      )
    };
  }

  animatePunch(character, timeline) {
    const arm = character.rightArm;
    timeline.to(arm.rotation, { x: -Math.PI / 1.2, duration: 0.1, ease: "back.out(2)" })
      .to(arm.rotation, { x: 0, duration: 0.2, ease: "power2.in" });
  }

  animateKick(character, timeline) {
    const leg = character.rightLeg;
    timeline.to(leg.rotation, { x: -Math.PI / 1.5, z: 0.2, duration: 0.15, ease: "back.out(2)" })
      .to(leg.rotation, { x: 0, z: 0, duration: 0.25, ease: "power2.in" });
  }

  animateCombo(character, timeline, comboData) {
    timeline.to(character.leftArm.rotation, { x: -Math.PI / 1.5, duration: 0.15, ease: "back.out(2)" })
      .to(character.leftArm.rotation, { x: 0, duration: 0.15, ease: "power2.in" })
      .to(character.rightLeg.rotation, { x: -Math.PI / 1.3, z: -0.3, duration: 0.2, ease: "back.out(2)" })
      .to(character.rightLeg.rotation, { x: 0, z: 0, duration: 0.2, ease: "power2.in" })
      .to(character.rightArm.rotation, { x: -Math.PI / 1.1, duration: 0.1, ease: "back.out(3)" })
      .to(character.rightArm.rotation, { x: 0, duration: 0.2, ease: "power2.in" });
  }

  startBlock(character) {
    if (character.isDead || character.isAttacking || character.isDodging) return;
    character.isBlocking = true;
    gsap.to(character.leftArm.rotation, { x: -Math.PI / 2, z: Math.PI / 4, duration: 0.15 });
    character.flashColor(0x00ff88);
  }

  endBlock(character) {
    if (!character.isBlocking) return;
    character.isBlocking = false;
    gsap.to(character.leftArm.rotation, { x: 0, z: 0, duration: 0.15 });
  }

  performDodge(character) {
    if (character.isDead || character.isAttacking || character.isDodging) return false;
    if (character.dodgeCooldown > 0) return false;

    character.isDodging = true;
    character.dodgeCooldown = GAME_CONFIG.combat.dodgeCooldown;

    const dodgeDir = -character.direction;
    const dodgeDistance = GAME_CONFIG.combat.dodgeSpeed * 2;

    gsap.to(character.group.position, {
      x: character.group.position.x + dodgeDir * dodgeDistance,
      duration: GAME_CONFIG.combat.dodgeDuration / 1000,
      ease: "power2.out"
    });

    gsap.to(character.group.rotation, {
      y: character.group.rotation.y + Math.PI * 0.5 * dodgeDir,
      duration: GAME_CONFIG.combat.dodgeDuration / 2000,
      yoyo: true,
      repeat: 1
    });

    character.flashColor(0x00ffff);

    setTimeout(() => {
      character.isDodging = false;
    }, GAME_CONFIG.combat.dodgeDuration);

    return true;
  }

  applyDamage(target, damage, attackerPos) {
    if (target.isDead) return { blocked: false, dodged: false, damage: 0 };

    if (target.isDodging) {
      return { blocked: false, dodged: true, damage: 0 };
    }

    let finalDamage = damage;
    let blocked = false;

    if (target.isBlocking) {
      finalDamage = damage * (1 - GAME_CONFIG.combat.blockReduction);
      blocked = true;
      target.flashColor(0x00ff88);
    } else {
      target.flashColor(0xff0000);
    }

    target.health -= finalDamage;

    const knockbackForce = blocked ? 0.15 : 0.3;
    const knockback = (target.group.position.x - attackerPos.x) > 0 ? knockbackForce : -knockbackForce;
    gsap.to(target.group.position, {
      x: target.group.position.x + knockback,
      y: target.group.position.y + (blocked ? 0.05 : 0.1),
      duration: 0.2,
      ease: "power2.out"
    });

    if (target.health <= 0) {
      target.health = 0;
      target.die();
    }

    return { blocked, dodged: false, damage: finalDamage };
  }

  createHitEffect(pos, scene, isCombo = false, isBlocked = false) {
    const particleCount = isCombo ? 20 : 12;
    const geometry = new THREE.SphereGeometry(isCombo ? 0.06 : 0.04, 8, 8);
    let color = 0xfff000;
    if (isBlocked) color = 0x00ff88;
    else if (isCombo) color = 0xffaa00;
    const material = new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i < particleCount; i++) {
      const p = new THREE.Mesh(geometry, material);
      p.position.copy(pos);
      scene.add(p);

      const dest = new THREE.Vector3(
        pos.x + (Math.random() - 0.5) * (isCombo ? 3 : 2),
        pos.y + (Math.random() - 0.5) * (isCombo ? 3 : 2),
        pos.z + (Math.random() - 0.5) * (isCombo ? 3 : 2)
      );

      gsap.to(p.position, { x: dest.x, y: dest.y, z: dest.z, duration: isCombo ? 0.6 : 0.4, ease: "power2.out" });
      gsap.to(p.scale, { x: 0, y: 0, z: 0, duration: isCombo ? 0.6 : 0.4, onComplete: () => scene.remove(p) });
    }
  }

  screenShake(camera, intensity = 0.2, duration = 0.05, repeats = 3) {
    const originalPos = camera.position.clone();
    gsap.to(camera.position, {
      x: originalPos.x + (Math.random() - 0.5) * intensity,
      y: originalPos.y + (Math.random() - 0.5) * intensity,
      duration, repeat: repeats, yoyo: true,
      onComplete: () => camera.position.copy(originalPos)
    });
  }
}
