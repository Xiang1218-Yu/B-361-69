import * as THREE from 'three';
import gsap from 'gsap';

export class EffectManager {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
  }

  createHitEffect(pos) {
    this._createParticles(pos, 0xfff000, 12, 2, 0.4);
  }

  createBlockEffect(pos) {
    this._createShieldFlash(pos);
    this._createParticles(pos, 0x00aaff, 8, 1.5, 0.3);
  }

  createDodgeEffect(pos) {
    this._createAfterimage(pos);
  }

  createComboEffect(pos, comboName) {
    this._createParticles(pos, 0xff00ff, 20, 3, 0.6);
    this._createComboText(pos, comboName);
  }

  screenShake(intensity = 0.2) {
    const originalPos = this.camera.position.clone();
    gsap.to(this.camera.position, {
      x: originalPos.x + (Math.random() - 0.5) * intensity,
      y: originalPos.y + (Math.random() - 0.5) * intensity,
      duration: 0.05,
      repeat: 3,
      yoyo: true,
      onComplete: () => this.camera.position.copy(originalPos),
    });
  }

  heavyScreenShake() {
    this.screenShake(0.5);
  }

  _createParticles(pos, color, count, spread, duration) {
    const geometry = new THREE.SphereGeometry(0.04, 8, 8);
    const material = new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(geometry, material.clone());
      p.position.copy(pos);
      this.scene.add(p);

      const dest = new THREE.Vector3(
        pos.x + (Math.random() - 0.5) * spread,
        pos.y + (Math.random() - 0.5) * spread,
        pos.z + (Math.random() - 0.5) * spread
      );

      gsap.to(p.position, { x: dest.x, y: dest.y, z: dest.z, duration, ease: 'power2.out' });
      gsap.to(p.scale, { x: 0, y: 0, z: 0, duration, onComplete: () => this.scene.remove(p) });
    }
  }

  _createShieldFlash(pos) {
    const geometry = new THREE.RingGeometry(0.3, 0.5, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0x00aaff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(geometry, material);
    ring.position.copy(pos);
    ring.position.y += 0.5;
    ring.lookAt(this.camera.position);
    this.scene.add(ring);

    gsap.to(ring.scale, { x: 2, y: 2, z: 2, duration: 0.3, ease: 'power2.out' });
    gsap.to(material, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => this.scene.remove(ring),
    });
  }

  _createAfterimage(pos) {
    const geometry = new THREE.PlaneGeometry(0.5, 1.5);
    const material = new THREE.MeshBasicMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(geometry, material);
    plane.position.copy(pos);
    plane.position.y += 0.8;
    plane.lookAt(this.camera.position);
    this.scene.add(plane);

    gsap.to(material, { opacity: 0, duration: 0.4, ease: 'power2.out' });
    gsap.to(plane.scale, { x: 0.3, y: 0.3, duration: 0.4, onComplete: () => this.scene.remove(plane) });
  }

  _createComboText(pos, comboName) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 64px sans-serif';
    ctx.fillStyle = '#ff00ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comboName, 256, 64);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 1 });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(pos);
    sprite.position.y += 2.5;
    sprite.scale.set(2, 0.5, 1);
    this.scene.add(sprite);

    gsap.to(sprite.position, { y: sprite.position.y + 1, duration: 1, ease: 'power2.out' });
    gsap.to(material, { opacity: 0, duration: 1, onComplete: () => this.scene.remove(sprite) });
  }
}
