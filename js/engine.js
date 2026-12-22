import { MAX_BOUNCES, MAX_RAY_LENGTH, GAME_CONFIG } from './config.js';
import {
  intersectRaySegment,
  intersectRayCircle,
  reflectVector,
} from './utils.js';
import { LEVEL_DEFINITIONS } from './levels.js';
import { Particle } from './entities.js';
import { OrreryRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';

export class OrreryEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new OrreryRenderer(this.ctx);
    this.sound = new SoundEngine();
    this.callbacks = callbacks;

    this.mode = 'menu'; // menu | playing | paused | level_complete | game_over | victory
    this.levelIndex = 0;
    this.level = null;
    this.levelDef = LEVEL_DEFINITIONS[0];

    this.time = 0;
    this.timeLeft = 90;
    this.score = 0;
    this.totalScore = 0;
    this.nodesChargedLevel = 0;
    this.totalNodesCharged = 0;
    this.lastTimeBonus = 0;

    this.brakeRemaining = 0;
    this.brakeCooldown = 0;

    this.beamSegments = [];
    this.particles = [];
    this.keys = new Set();

    this.rafId = null;
    this.lastFrameTime = 0;
    this.particleTimer = 0;

    this.loadLevel(0, false);
    this.emitHud();
  }

  start() {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0), GAME_CONFIG.fixedDtClamp);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  loadLevel(index, resetCampaign = false) {
    this.levelIndex = Math.max(0, Math.min(LEVEL_DEFINITIONS.length - 1, index));
    this.levelDef = LEVEL_DEFINITIONS[this.levelIndex];
    this.level = this.levelDef.create();
    this.timeLeft = this.levelDef.timeLimit;
    this.nodesChargedLevel = 0;
    this.lastTimeBonus = 0;
    this.brakeRemaining = 0;
    this.brakeCooldown = 0;
    this.particles = [];
    this.beamSegments = [];

    if (resetCampaign) {
      this.totalScore = 0;
      this.totalNodesCharged = 0;
    }
    this.score = this.totalScore;
    this.traceBeam();
    this.emitHud();
  }

  startLevel(index = this.levelIndex, resetCampaign = false) {
    this.sound.unlock();
    this.loadLevel(index, resetCampaign);
    this.setMode('playing');
  }

  nextLevel() {
    if (this.levelIndex + 1 < LEVEL_DEFINITIONS.length) {
      this.startLevel(this.levelIndex + 1, false);
    } else {
      this.setMode('victory');
    }
  }

  restartLevel() {
    this.sound.unlock();
    this.loadLevel(this.levelIndex, false);
    this.setMode('playing');
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.setMode('paused');
    } else if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  returnToMenu() {
    this.loadLevel(0, true);
    this.setMode('menu');
  }

  setMode(mode) {
    this.mode = mode;
    if (this.callbacks.onModeChange) {
      this.callbacks.onModeChange(mode, this.getSnapshot());
    }
  }

  toggleMute() {
    this.sound.setMuted(!this.sound.muted);
    return this.sound.muted;
  }

  triggerBrake() {
    if (this.mode !== 'playing') return;
    if (this.brakeCooldown <= 0 && this.brakeRemaining <= 0) {
      this.brakeRemaining = GAME_CONFIG.brakeDuration;
      this.brakeCooldown = GAME_CONFIG.brakeCooldown;
      this.sound.playBrake();
    }
  }

  handleKeyDown(code) {
    this.keys.add(code);
    if (code === 'Space') {
      this.triggerBrake();
    } else if (code === 'KeyP' || code === 'Escape') {
      this.togglePause();
    } else if (code === 'KeyR' && (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'game_over')) {
      this.restartLevel();
    }
  }

  handleKeyUp(code) {
    this.keys.delete(code);
  }

  handlePointerMove(canvasX, canvasY) {
    if (this.mode !== 'playing' || !this.level) return;
    const playerMirror = this.level.heliostats.find((h) => h.isPlayerControlled);
    if (!playerMirror) return;
    // Aim mirror normal/plate intuitively toward pointer relative to mirror center
    const angle = Math.atan2(canvasY - playerMirror.mirrorY, canvasX - playerMirror.mirrorX);
    playerMirror.mirrorAngle = angle + Math.PI / 2;
  }

  update(dt) {
    this.time += dt;

    if (this.mode === 'menu') {
      // Gentle living preview on title screen
      this.updateMechanical(dt, 0.45, 0);
      this.traceBeam();
      this.updateParticles(dt);
      return;
    }

    if (this.mode !== 'playing') {
      this.updateParticles(dt);
      return;
    }

    // Brake timers
    if (this.brakeRemaining > 0) {
      this.brakeRemaining = Math.max(0, this.brakeRemaining - dt);
    }
    if (this.brakeCooldown > 0) {
      this.brakeCooldown = Math.max(0, this.brakeCooldown - dt);
    }
    const timeScale = this.brakeRemaining > 0 ? 0.25 : 1;

    // Player mirror keyboard controls
    const playerMirror = this.level.heliostats.find((h) => h.isPlayerControlled);
    let phaseNudge = 0;
    if (playerMirror) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
        playerMirror.mirrorAngle -= GAME_CONFIG.mirrorTurnSpeed * dt;
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
        playerMirror.mirrorAngle += GAME_CONFIG.mirrorTurnSpeed * dt;
      }
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        phaseNudge = GAME_CONFIG.phaseNudgeSpeed;
      } else if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        phaseNudge = -GAME_CONFIG.phaseNudgeSpeed;
      }
    }

    // Countdown timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.sound.playGameOver();
      this.setMode('game_over');
      this.emitHud();
      return;
    }

    this.updateMechanical(dt, timeScale, phaseNudge);
    this.traceBeam();

    // Update charged nodes
    for (const node of this.level.nodes) {
      const event = node.update(dt);
      if (event === 'activated') {
        this.nodesChargedLevel += 1;
        this.totalNodesCharged += 1;
        this.score += GAME_CONFIG.nodeScoreBonus;
        this.sound.playNodeCharged();
        this.spawnBurst(node.x, node.y, '#5ce1e6', 18);
      }
    }

    // Update collectors & charging score
    let completedCount = 0;
    for (const collector of this.level.collectors) {
      if (collector.isLit && !collector.completed) {
        this.score += GAME_CONFIG.chargeScorePerSec * dt;
      }
      const event = collector.update(dt, timeScale);
      if (event === 'completed') {
        this.score += GAME_CONFIG.collectorScoreBonus;
        this.sound.playCollectorComplete();
        this.spawnBurst(collector.x, collector.y, '#7be09b', 22);
      }
      if (collector.completed) {
        completedCount += 1;
      }
    }

    this.updateParticles(dt);

    // Check level completion
    if (completedCount === this.level.collectors.length) {
      this.lastTimeBonus = Math.round(this.timeLeft * GAME_CONFIG.timeBonusPerSec);
      this.score = Math.round(this.score) + this.lastTimeBonus;
      this.totalScore = this.score;
      this.sound.playLevelComplete();
      if (this.levelIndex + 1 >= LEVEL_DEFINITIONS.length) {
        this.setMode('victory');
      } else {
        this.setMode('level_complete');
      }
    }

    this.emitHud();
  }

  updateMechanical(dt, timeScale, phaseNudge) {
    for (const heliostat of this.level.heliostats) {
      heliostat.update(dt, timeScale, heliostat.isPlayerControlled ? phaseNudge : 0);
    }
    for (const arm of this.level.retrogradeArms) {
      arm.update(dt, timeScale);
    }
  }

  traceBeam() {
    this.beamSegments = [];
    for (const c of this.level.collectors) c.isLit = false;
    for (const n of this.level.nodes) n.isLit = false;

    const beacon = this.level.beacon;
    let ox = beacon.x + Math.cos(beacon.angle) * beacon.radius;
    let oy = beacon.y + Math.sin(beacon.angle) * beacon.radius;
    let dx = Math.cos(beacon.angle);
    let dy = Math.sin(beacon.angle);

    this.particleTimer += 0.016;

    for (let bounce = 0; bounce < MAX_BOUNCES; bounce++) {
      let bestHit = null;

      // Mirror segments on heliostats
      for (const h of this.level.heliostats) {
        const seg = h.getMirrorSegment();
        const hit = intersectRaySegment(ox, oy, dx, dy, seg.x1, seg.y1, seg.x2, seg.y2);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: 'mirror' };
        }
      }

      // Retrograde eclipse discs (occluders)
      for (const arm of this.level.retrogradeArms) {
        const hit = intersectRayCircle(ox, oy, dx, dy, arm.x, arm.y, arm.discRadius);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: 'occluder' };
        }
      }

      // Collectors (beam terminates when absorbed, unless already completed? keep absorbing for visual clarity)
      for (const col of this.level.collectors) {
        const hit = intersectRayCircle(ox, oy, dx, dy, col.x, col.y, col.radius);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: 'collector', entity: col };
        }
      }

      const endT = bestHit ? bestHit.t : MAX_RAY_LENGTH;
      const ex = ox + dx * endT;
      const ey = oy + dy * endT;

      // Charged nodes are pass-through sensors along the ray segment
      for (const node of this.level.nodes) {
        const nhit = intersectRayCircle(ox, oy, dx, dy, node.x, node.y, node.radius + 3);
        if (nhit && nhit.t <= endT) {
          node.isLit = true;
        }
      }

      this.beamSegments.push({ x1: ox, y1: oy, x2: ex, y2: ey });

      if (!bestHit) break;

      if (bestHit.type === 'collector') {
        bestHit.entity.isLit = true;
        if (Math.random() < 0.35) {
          this.particles.push(new Particle({
            x: ex,
            y: ey,
            vx: (Math.random() - 0.5) * 70,
            vy: (Math.random() - 0.5) * 70,
            life: 0.28,
            size: 2.2,
            color: '#ffcf56',
          }));
        }
        break;
      }

      if (bestHit.type === 'occluder') {
        if (Math.random() < 0.45) {
          this.particles.push(new Particle({
            x: ex,
            y: ey,
            vx: bestHit.nx * 55 + (Math.random() - 0.5) * 60,
            vy: bestHit.ny * 55 + (Math.random() - 0.5) * 60,
            life: 0.32,
            size: 2.2,
            color: '#e06c4d',
          }));
        }
        break;
      }

      if (bestHit.type === 'mirror') {
        const refl = reflectVector(dx, dy, bestHit.nx, bestHit.ny);
        ox = ex + refl.dx * 1.2;
        oy = ey + refl.dy * 1.2;
        dx = refl.dx;
        dy = refl.dy;
      }
    }
  }

  spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 45 + Math.random() * 90;
      this.particles.push(new Particle({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        size: 2 + Math.random() * 2,
        color,
      }));
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);
  }

  render() {
    this.renderer.render({
      time: this.time,
      level: this.level,
      beamSegments: this.beamSegments,
      particles: this.particles,
      brakeActive: this.brakeRemaining > 0,
    });
  }

  getSnapshot() {
    const collectorsTotal = this.level ? this.level.collectors.length : 0;
    const collectorsDone = this.level
      ? this.level.collectors.filter((c) => c.completed).length
      : 0;

    return {
      mode: this.mode,
      levelIndex: this.levelIndex,
      levelRoman: this.levelDef.roman,
      levelName: this.levelDef.name,
      score: Math.round(this.score),
      timeBonus: this.lastTimeBonus,
      timeLeft: this.timeLeft,
      collectorsDone,
      collectorsTotal,
      nodesChargedLevel: this.nodesChargedLevel,
      totalNodesCharged: this.totalNodesCharged,
      brakeActive: this.brakeRemaining > 0,
      brakeCooldown: this.brakeCooldown,
    };
  }

  emitHud() {
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate(this.getSnapshot());
    }
  }
}
