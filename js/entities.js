import { clamp } from './utils.js';

export class SolarBeacon {
  constructor({ x, y, angle = 0, radius = 22 }) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.radius = radius;
  }
}

export class MechanicalRail {
  constructor({ x1, y1, x2, y2, gauge = 10 }) {
    this.x1 = x1;
    this.y1 = y1;
    this.x2 = x2;
    this.y2 = y2;
    this.gauge = gauge;
  }

  sample(t) {
    const u = clamp(t, 0, 1);
    return {
      x: this.x1 + (this.x2 - this.x1) * u,
      y: this.y1 + (this.y2 - this.y1) * u,
    };
  }
}

export class LightCollector {
  constructor({
    id,
    rail,
    t = 0.5,
    speed = 0.18,
    dir = 1,
    radius = 20,
    chargeRate = 0.42,
    decayRate = 0.04,
  }) {
    this.id = id;
    this.rail = rail;
    this.t = t;
    this.speed = speed;
    this.dir = dir;
    this.radius = radius;
    this.chargeRate = chargeRate;
    this.decayRate = decayRate;
    this.charge = 0; // 0..1
    this.completed = false;
    this.isLit = false;
    this.x = 0;
    this.y = 0;
    this.syncPosition();
  }

  syncPosition() {
    const pos = this.rail.sample(this.t);
    this.x = pos.x;
    this.y = pos.y;
  }

  update(dt, timeScale = 1) {
    if (!this.completed) {
      this.t += this.dir * this.speed * dt * timeScale;
      if (this.t >= 1) {
        this.t = 1;
        this.dir = -1;
      } else if (this.t <= 0) {
        this.t = 0;
        this.dir = 1;
      }
      this.syncPosition();
    }

    if (this.isLit && !this.completed) {
      this.charge = clamp(this.charge + this.chargeRate * dt, 0, 1);
      if (this.charge >= 1) {
        this.completed = true;
        return 'completed';
      }
    } else if (!this.completed && this.charge > 0) {
      this.charge = clamp(this.charge - this.decayRate * dt, 0, 1);
    }
    return null;
  }
}

export class ChargedNode {
  constructor({
    id,
    x,
    y,
    radius = 16,
    chargeRate = 0.7,
    polarity = 'positive', // 'positive' | 'negative' | 'neutral'
    stationId = null,
  }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.radius = radius;
    this.chargeRate = chargeRate;
    this.polarity = polarity;
    this.stationId = stationId;
    this.charge = 0; // 0..1
    this.activated = false;
    this.isLit = false;
    this.selected = false;
    this.moving = false;
    this.pulse = 0;
  }

  moveTo(x, y, stationId = null) {
    this.targetX = x;
    this.targetY = y;
    if (stationId !== null) this.stationId = stationId;
    this.moving = true;
  }

  update(dt) {
    this.pulse += dt * (this.activated ? 4.2 : 1.8);

    // Smoothly slide along rail toward target station
    if (this.moving) {
      const lerp = Math.min(1, dt * 10);
      this.x += (this.targetX - this.x) * lerp;
      this.y += (this.targetY - this.y) * lerp;
      if (Math.hypot(this.targetX - this.x, this.targetY - this.y) < 0.8) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.moving = false;
      }
    }

    if (this.isLit && !this.activated) {
      this.charge = clamp(this.charge + this.chargeRate * dt, 0, 1);
      if (this.charge >= 1) {
        this.activated = true;
        return 'activated';
      }
    } else if (!this.activated && this.charge > 0) {
      this.charge = clamp(this.charge - 0.1 * dt, 0, 1);
    }
    return null;
  }
}

export class EpicycleArm {
  constructor({
    id,
    cx,
    cy,
    primaryRadius = 70,
    primaryAngle = 0,
    primarySpeed = 0.35,
    secondaryRadius = 32,
    secondaryAngle = 0,
    secondarySpeed = -0.8,
    mirrorLength = 78,
    mirrorAngle = -Math.PI / 4,
    isPlayerControlled = false,
  }) {
    this.id = id;
    this.cx = cx;
    this.cy = cy;
    this.primaryRadius = primaryRadius;
    this.primaryAngle = primaryAngle;
    this.primarySpeed = primarySpeed;
    this.secondaryRadius = secondaryRadius;
    this.secondaryAngle = secondaryAngle;
    this.secondarySpeed = secondarySpeed;
    this.mirrorLength = mirrorLength;
    this.mirrorAngle = mirrorAngle;
    this.isPlayerControlled = isPlayerControlled;

    this.elbowX = cx;
    this.elbowY = cy;
    this.mirrorX = cx;
    this.mirrorY = cy;
    this.syncKinematics();
  }

  syncKinematics() {
    this.elbowX = this.cx + Math.cos(this.primaryAngle) * this.primaryRadius;
    this.elbowY = this.cy + Math.sin(this.primaryAngle) * this.primaryRadius;
    this.mirrorX = this.elbowX + Math.cos(this.secondaryAngle) * this.secondaryRadius;
    this.mirrorY = this.elbowY + Math.sin(this.secondaryAngle) * this.secondaryRadius;
  }

  update(dt, timeScale = 1, phaseNudge = 0) {
    const scale = timeScale;
    this.primaryAngle += (this.primarySpeed * scale + phaseNudge * 0.6) * dt;
    this.secondaryAngle += (this.secondarySpeed * scale - phaseNudge * 1.1) * dt;
    this.syncKinematics();
  }

  getMirrorSegment() {
    const half = this.mirrorLength * 0.5;
    const dx = Math.cos(this.mirrorAngle) * half;
    const dy = Math.sin(this.mirrorAngle) * half;
    return {
      x1: this.mirrorX - dx,
      y1: this.mirrorY - dy,
      x2: this.mirrorX + dx,
      y2: this.mirrorY + dy,
    };
  }
}

export class RetrogradeArm {
  constructor({
    id,
    cx,
    cy,
    armLength = 135,
    angle = 0,
    speed = -0.55,
    discRadius = 18,
    wobbleAmp = 0.25,
    wobbleSpeed = 1.4,
    reverseInterval = 7.5,
    warningWindow = 1.4,
    enabled = true,
  }) {
    this.id = id;
    this.cx = cx;
    this.cy = cy;
    this.armLength = armLength;
    this.angle = angle;
    this.speed = speed;
    this.direction = 1;
    this.discRadius = discRadius;
    this.wobbleAmp = wobbleAmp;
    this.wobbleSpeed = wobbleSpeed;
    this.reverseInterval = reverseInterval;
    this.warningWindow = warningWindow;
    this.reverseTimer = reverseInterval;
    this.warningActive = false;
    this.enabled = enabled;
    this.clock = 0;
    this.x = cx;
    this.y = cy;
    this.syncPosition();
  }

  syncPosition() {
    const effectiveAngle = this.angle + Math.sin(this.clock * this.wobbleSpeed) * this.wobbleAmp;
    this.x = this.cx + Math.cos(effectiveAngle) * this.armLength;
    this.y = this.cy + Math.sin(effectiveAngle) * this.armLength;
  }

  intersectsCircle(x, y, r) {
    if (!this.enabled) return false;
    return Math.hypot(x - this.x, y - this.y) <= this.discRadius + r;
  }

  update(dt, timeScale = 1) {
    if (!this.enabled) {
      this.warningActive = false;
      return null;
    }
    const scaledDt = dt * timeScale;
    this.clock += scaledDt;
    this.reverseTimer -= scaledDt;
    this.warningActive = this.reverseInterval > 0 && this.reverseTimer <= this.warningWindow;

    if (this.reverseInterval > 0 && this.reverseTimer <= 0) {
      this.direction *= -1;
      this.reverseTimer = this.reverseInterval;
      this.warningActive = false;
      this.angle += this.speed * this.direction * scaledDt;
      this.syncPosition();
      return 'reversed';
    }

    this.angle += this.speed * this.direction * scaledDt;
    this.syncPosition();
    return null;
  }
}

export class Particle {
  constructor({ x, y, vx, vy, life = 0.45, size = 2.5, color = '#ffcf56' }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
    this.life -= dt;
  }

  get alive() {
    return this.life > 0;
  }
}

export class CentralOrrery {
  constructor({ cx = 420, cy = 250 } = {}) {
    this.cx = cx;
    this.cy = cy;

    this.rings = [
      { radius: 88, width: 3.5, angle: 0, speed: 0.14, dash: [], color: 'rgba(200, 155, 60, 0.24)' },
      { radius: 138, width: 4.5, angle: 1.1, speed: -0.09, dash: [14, 10], color: 'rgba(240, 203, 114, 0.2)' },
      { radius: 192, width: 2.5, angle: 2.4, speed: 0.055, dash: [4, 8], color: 'rgba(200, 155, 60, 0.18)' },
      { radius: 248, width: 2, angle: 0.6, speed: -0.035, dash: [22, 12], color: 'rgba(154, 96, 48, 0.18)' },
    ];

    this.planetaryArms = [
      {
        name: 'Mercury',
        orbitRadius: 88,
        angle: 0.4,
        speed: 0.42,
        epicycleRadius: 16,
        epicycleAngle: 0,
        epicycleSpeed: -1.35,
        bodyRadius: 6,
        color: '#c9a66b',
        x: cx,
        y: cy,
        moonX: cx,
        moonY: cy,
      },
      {
        name: 'Venus',
        orbitRadius: 138,
        angle: 2.2,
        speed: -0.26,
        epicycleRadius: 22,
        epicycleAngle: 1.5,
        epicycleSpeed: 0.85,
        bodyRadius: 8,
        color: '#e5b869',
        x: cx,
        y: cy,
        moonX: cx,
        moonY: cy,
      },
      {
        name: 'Mars',
        orbitRadius: 192,
        angle: 4.1,
        speed: 0.18,
        epicycleRadius: 26,
        epicycleAngle: 0.8,
        epicycleSpeed: -0.72,
        bodyRadius: 7.5,
        color: '#c26b49',
        x: cx,
        y: cy,
        moonX: cx,
        moonY: cy,
      },
      {
        name: 'Saturn',
        orbitRadius: 248,
        angle: 5.5,
        speed: -0.11,
        epicycleRadius: 30,
        epicycleAngle: 2.1,
        epicycleSpeed: 0.52,
        bodyRadius: 9.5,
        color: '#d4b475',
        hasRing: true,
        x: cx,
        y: cy,
        moonX: cx,
        moonY: cy,
      },
    ];

    this.syncPositions();
  }

  syncPositions() {
    for (const arm of this.planetaryArms) {
      arm.x = this.cx + Math.cos(arm.angle) * arm.orbitRadius;
      arm.y = this.cy + Math.sin(arm.angle) * arm.orbitRadius;
      arm.moonX = arm.x + Math.cos(arm.epicycleAngle) * arm.epicycleRadius;
      arm.moonY = arm.y + Math.sin(arm.epicycleAngle) * arm.epicycleRadius;
    }
  }

  update(dt, timeScale = 1) {
    for (const ring of this.rings) {
      ring.angle += ring.speed * dt * timeScale;
    }
    for (const arm of this.planetaryArms) {
      arm.angle += arm.speed * dt * timeScale;
      arm.epicycleAngle += arm.epicycleSpeed * dt * timeScale;
    }
    this.syncPositions();
  }
}

export class RailNetwork {
  constructor({ stations = [], edges = [] } = {}) {
    this.stations = new Map();
    this.edges = [];

    for (const s of stations) {
      this.stations.set(s.id, {
        id: s.id,
        x: s.x,
        y: s.y,
        kind: s.kind || 'junction', // 'junction' | 'endpoint' | 'relay'
        neighbors: new Set(),
      });
    }

    for (const e of edges) {
      const a = this.stations.get(e.from);
      const b = this.stations.get(e.to);
      if (!a || !b || e.from === e.to) continue;
      a.neighbors.add(e.to);
      b.neighbors.add(e.from);
      this.edges.push({
        from: e.from,
        to: e.to,
        type: e.type || 'primary', // 'primary' | 'relay' | 'branch'
      });
    }
  }

  getStation(id) {
    return this.stations.get(id) || null;
  }

  canMove(fromId, toId) {
    const from = this.stations.get(fromId);
    const to = this.stations.get(toId);
    if (!from || !to) return false;
    return from.neighbors.has(toId);
  }

  getNeighbors(stationId) {
    const s = this.stations.get(stationId);
    if (!s) return [];
    return Array.from(s.neighbors).map((id) => this.stations.get(id)).filter(Boolean);
  }

  moveNodeToStation(node, targetStationId) {
    if (!node || !node.stationId) return false;
    if (!this.canMove(node.stationId, targetStationId)) return false;
    const target = this.stations.get(targetStationId);
    node.stationId = target.id;
    node.x = target.x;
    node.y = target.y;
    return true;
  }

  findNearestStation(x, y, maxDist = 28) {
    let best = null;
    let bestD = maxDist;
    for (const s of this.stations.values()) {
      const d = Math.hypot(x - s.x, y - s.y);
      if (d <= bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }
}
