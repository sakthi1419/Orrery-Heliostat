import { MAX_BOUNCES, MAX_RAY_LENGTH, GAME_CONFIG } from './config.js';
import {
  intersectRaySegment,
  intersectRayCircle,
  reflectVector,
} from './utils.js';
import { LEVEL_DEFINITIONS } from './levels.js';
import { Particle, CentralOrrery } from './entities.js';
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
    this.centralOrrery = new CentralOrrery({ cx: 420, cy: 250 });

    // Player interaction & selection state
    this.pointer = { x: 400, y: 250, active: false };
    this.hoveredTarget = null; // { type: 'heliostat' | 'node', id, x, y, radius }
    this.selectedHeliostatIndex = 0;
    this.selectedNode = null;
    this.feedbackMessage = '';
    this.feedbackTimer = 0;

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
    this.selectedHeliostatIndex = 0;
    this.hoveredTarget = null;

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
    if (typeof code !== 'string') return;
    this.keys.add(code);
    if (code === 'Space') {
      this.triggerBrake();
    } else if (code === 'Tab' && this.mode === 'playing' && this.level && this.level.heliostats.length > 1) {
      this.cycleHeliostat();
    } else if (code === 'KeyP' || code === 'Escape') {
      this.togglePause();
    } else if (code === 'KeyR' && (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'game_over')) {
      this.restartLevel();
    }
  }

  handleKeyUp(code) {
    this.keys.delete(code);
  }

  clampCanvasPoint(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return {
      x: Math.max(0, Math.min(800, x)),
      y: Math.max(0, Math.min(500, y)),
    };
  }

  getSelectedHeliostat() {
    if (!this.level || !this.level.heliostats.length) return null;
    const safeIdx = this.selectedHeliostatIndex % this.level.heliostats.length;
    return this.level.heliostats[safeIdx] || this.level.heliostats.find((h) => h.isPlayerControlled) || null;
  }

  cycleHeliostat() {
    if (!this.level || !this.level.heliostats.length) return;
    this.selectedHeliostatIndex = (this.selectedHeliostatIndex + 1) % this.level.heliostats.length;
    const h = this.getSelectedHeliostat();
    if (h) {
      this.spawnBurst(h.mirrorX, h.mirrorY, '#5ce1e6', 8);
      this.sound.playTone(580, 0.08, 'sine', 0.05);
    }
  }

  hitTestInteractive(x, y) {
    if (!this.level) return null;

    // Heliostat mirrors
    for (let i = 0; i < this.level.heliostats.length; i++) {
      const h = this.level.heliostats[i];
      if (Math.hypot(x - h.mirrorX, y - h.mirrorY) <= h.mirrorLength * 0.55) {
        return { type: 'heliostat', id: h.id, index: i, x: h.mirrorX, y: h.mirrorY, radius: h.mirrorLength * 0.52 };
      }
    }

    // Charged relay nodes
    for (const node of this.level.nodes) {
      if (Math.hypot(x - node.x, y - node.y) <= node.radius + 10) {
        return { type: 'node', id: node.id, entity: node, x: node.x, y: node.y, radius: node.radius + 8 };
      }
    }

    return null;
  }

  setFeedback(msg, duration = 1.6) {
    this.feedbackMessage = msg;
    this.feedbackTimer = duration;
  }

  validateNodeMove(node, targetStation) {
    if (!node || !targetStation || !this.level || !this.level.railNetwork) {
      return { ok: false, reason: 'Invalid rail target' };
    }
    const net = this.level.railNetwork;
    if (!node.stationId || !net.canMove(node.stationId, targetStation.id)) {
      return { ok: false, reason: 'Not connected by a rail' };
    }
    for (const other of this.level.nodes) {
      if (other === node) continue;
      if (other.stationId === targetStation.id) {
        return { ok: false, reason: 'Station already occupied' };
      }
      if (Math.hypot(targetStation.x - other.x, targetStation.y - other.y) < node.radius + other.radius) {
        return { ok: false, reason: 'Nodes cannot overlap' };
      }
      if (other.stationId && other.polarity === node.polarity && net.canMove(targetStation.id, other.stationId)) {
        return { ok: false, reason: `Same-charge (${node.polarity}) rail conflict` };
      }
    }
    return { ok: true, reason: '' };
  }

  handlePointerDown(canvasX, canvasY) {
    if (this.mode !== 'playing' || !this.level) return;
    const pt = this.clampCanvasPoint(canvasX, canvasY);
    if (!pt) return;

    this.pointer = { x: pt.x, y: pt.y, active: true };
    const hit = this.hitTestInteractive(pt.x, pt.y);

    // If a charged node is selected and the player clicks a rail station, validate & move
    if (this.selectedNode && this.level.railNetwork && !hit) {
      const station = this.level.railNetwork.findNearestStation(pt.x, pt.y, 28);
      if (station) {
        const check = this.validateNodeMove(this.selectedNode, station);
        if (check.ok) {
          this.selectedNode.moveTo(station.x, station.y, station.id);
          this.spawnBurst(station.x, station.y, '#5ce1e6', 10);
          this.sound.playTone(510, 0.09, 'triangle', 0.05);
          this.selectedNode.selected = false;
          this.selectedNode = null;
          return;
        }
        // Invalid movement feedback
        this.spawnBurst(station.x, station.y, '#e06c4d', 12);
        this.sound.playTone(180, 0.14, 'sawtooth', 0.06, 120);
        this.setFeedback(check.reason, 1.8);
        return;
      }
    }

    if (!hit) {
      if (this.selectedNode) {
        this.selectedNode.selected = false;
        this.selectedNode = null;
      }
      return;
    }

    if (hit.type === 'heliostat') {
      if (this.selectedNode) {
        this.selectedNode.selected = false;
        this.selectedNode = null;
      }
      this.selectedHeliostatIndex = hit.index;
      this.spawnBurst(hit.x, hit.y, '#5ce1e6', 10);
      this.sound.playTone(620, 0.08, 'triangle', 0.05);
    } else if (hit.type === 'node') {
      if (this.selectedNode && this.selectedNode !== hit.entity) {
        this.selectedNode.selected = false;
      }
      this.selectedNode = hit.entity;
      hit.entity.selected = !hit.entity.selected;
      if (!hit.entity.selected) this.selectedNode = null;

      const color = hit.entity.activated ? '#5ce1e6' : '#ffcf56';
      this.spawnBurst(hit.x, hit.y, color, 8);
      this.sound.playTone(hit.entity.activated ? 740 : 420, 0.09, 'sine', 0.04);
    }
  }

  handlePointerMove(canvasX, canvasY) {
    if (this.mode !== 'playing' || !this.level) return;
    const pt = this.clampCanvasPoint(canvasX, canvasY);
    if (!pt) return;

    this.pointer = { x: pt.x, y: pt.y, active: true };
    this.hoveredTarget = this.hitTestInteractive(pt.x, pt.y);

    const activeMirror = this.getSelectedHeliostat();
    if (!activeMirror) return;
    const dx = pt.x - activeMirror.mirrorX;
    const dy = pt.y - activeMirror.mirrorY;
    if (Math.hypot(dx, dy) < 8) return; // Prevent jitter near mirror center

    // Smooth angular interpolation toward pointer
    const targetAngle = Math.atan2(dy, dx) + Math.PI / 2;
    let diff = (targetAngle - activeMirror.mirrorAngle) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    activeMirror.mirrorAngle += diff * 0.35;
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
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }
    const timeScale = this.brakeRemaining > 0 ? 0.25 : 1;

    // Player mirror keyboard controls
    const playerMirror = this.getSelectedHeliostat();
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
    if (this.centralOrrery) {
      this.centralOrrery.update(dt, timeScale);
    }
    for (const heliostat of this.level.heliostats) {
      heliostat.update(dt, timeScale, heliostat.isPlayerControlled ? phaseNudge : 0);
    }
    if (this.level.retrogradeEnabled !== false) {
      for (const arm of this.level.retrogradeArms) {
        if (!arm.enabled) continue;
        const event = arm.update(dt, timeScale);
        if (event === 'reversed' && this.mode === 'playing') {
          this.spawnBurst(arm.x, arm.y, '#e06c4d', 10);
          this.sound.playTone(210, 0.12, 'sawtooth', 0.04, 150);
        }
      }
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
      if (this.level.retrogradeEnabled !== false) {
        for (const arm of this.level.retrogradeArms) {
          if (!arm.enabled) continue;
          const hit = intersectRayCircle(ox, oy, dx, dy, arm.x, arm.y, arm.discRadius);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = { ...hit, type: 'occluder' };
          }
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

  getTutorialHint() {
    if (this.mode !== 'playing' || this.levelIndex !== 0 || !this.level) return '';
    const collector = this.level.collectors[0];
    if (!collector || collector.completed) return '';
    if (!collector.isLit && collector.charge < 0.1) {
      return 'Step 1: Move mouse or press A / D to aim the mirror at the collector';
    }
    if (collector.isLit && collector.charge < 0.65) {
      return 'Step 2: Hold the golden beam on the moving collector to charge it';
    }
    if (collector.charge >= 0.65) {
      return 'Step 3: Almost aligned! Reach 100% to complete Tutorial Observatory';
    }
    return 'Re-align the heliostat mirror to keep the collector illuminated';
  }

  render() {
    this.renderer.render({
      time: this.time,
      level: this.level,
      centralOrrery: this.centralOrrery,
      beamSegments: this.beamSegments,
      particles: this.particles,
      brakeActive: this.brakeRemaining > 0,
      feedbackMessage: this.feedbackTimer > 0 ? this.feedbackMessage : '',
      tutorialHint: this.getTutorialHint(),
    });
  }

  getSnapshot() {
    const collectorsTotal = this.level ? this.level.collectors.length : 0;
    const collectorsDone = this.level
      ? this.level.collectors.filter((c) => c.completed).length
      : 0;
    const illuminationPct = collectorsTotal > 0
      ? Math.round((this.level.collectors.reduce((sum, c) => sum + c.charge, 0) / collectorsTotal) * 100)
      : 0;
    const nodesTotal = this.level ? this.level.nodes.length : 0;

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
      illuminationPct,
      nodesChargedLevel: this.nodesChargedLevel,
      nodesTotal,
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
