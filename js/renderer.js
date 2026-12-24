import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './config.js';

export class OrreryRenderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.stars = this.createStarfield(95);
  }

  createStarfield(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: ((i * 197.3) % CANVAS_WIDTH),
        y: ((i * 131.7 + 47) % CANVAS_HEIGHT),
        r: (i % 3 === 0 ? 1.5 : 0.9),
        phase: i * 0.73,
      });
    }
    return stars;
  }

  render(state) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.drawBackdrop(state.time, state.brakeActive);
    this.drawConstellations(state.time);
    this.drawAstronomicalGears(state.time, state.brakeActive);
    this.drawBrassPlatforms(state.level);
    this.drawAstrolabeRings(state.time, state.brakeActive);
    if (state.centralOrrery) {
      this.drawCentralOrrery(state.centralOrrery, state.brakeActive);
    }

    if (state.level) {
      if (state.level.railNetwork) {
        this.drawRailNetwork(state.level.railNetwork);
      }
      for (const rail of state.level.rails) {
        this.drawMechanicalRail(rail);
      }
      if (state.level.retrogradeEnabled !== false) {
        for (const arm of state.level.retrogradeArms) {
          if (arm.enabled) {
            this.drawRetrogradeArm(arm, state.brakeActive);
          }
        }
      }
      for (const node of state.level.nodes) {
        this.drawChargedNode(node);
      }
      for (const collector of state.level.collectors) {
        this.drawLightCollector(collector, state.time);
      }
      this.drawBeamSegments(state.beamSegments);
      for (const heliostat of state.level.heliostats) {
        this.drawEpicycleArm(heliostat, state.time);
      }
      this.drawSolarBeacon(state.level.beacon, state.time);
      this.drawParticles(state.particles);
    }

    this.drawVignette();

    if (state.tutorialHint) {
      this.drawTutorialHint(state.tutorialHint);
    }

    if (state.feedbackMessage) {
      this.drawFeedbackBanner(state.feedbackMessage);
    }
  }

  drawTutorialHint(message) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    const textW = ctx.measureText(message).width;
    const padX = 14;
    const boxW = textW + padX * 2;
    const boxH = 26;
    const x = (CANVAS_WIDTH - boxW) * 0.5;
    const y = 14;

    ctx.fillStyle = 'rgba(10, 18, 34, 0.84)';
    ctx.strokeStyle = 'rgba(240, 203, 114, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.parchment;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, CANVAS_WIDTH * 0.5, y + boxH * 0.5 + 0.5);
    ctx.restore();
  }

  drawFeedbackBanner(message) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    const textW = ctx.measureText(message).width;
    const padX = 16;
    const boxW = textW + padX * 2;
    const boxH = 28;
    const x = (CANVAS_WIDTH - boxW) * 0.5;
    const y = CANVAS_HEIGHT - 44;

    ctx.fillStyle = 'rgba(32, 12, 10, 0.88)';
    ctx.strokeStyle = COLORS.danger;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd5c8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, CANVAS_WIDTH * 0.5, y + boxH * 0.5 + 0.5);
    ctx.restore();
  }

  drawBackdrop(time, brakeActive) {
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.38,
      CANVAS_HEIGHT * 0.5,
      30,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      CANVAS_WIDTH * 0.75
    );
    grad.addColorStop(0, brakeActive ? '#12243a' : COLORS.bgInner);
    grad.addColorStop(1, COLORS.bgOuter);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    for (const s of this.stars) {
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.4 + s.phase));
      ctx.fillStyle = `rgba(243, 230, 200, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawConstellations(time) {
    const ctx = this.ctx;
    const clusters = [
      [[48, 52], [92, 34], [134, 64], [116, 108]],
      [[672, 42], [728, 30], [762, 74], [712, 92]],
      [[44, 428], [88, 392], [126, 446], [164, 418]],
      [[686, 456], [734, 418], [766, 448]],
    ];
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 203, 114, 0.1)';
    ctx.lineWidth = 1;
    for (const pts of clusters) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();

      for (let i = 0; i < pts.length; i++) {
        const twinkle = 0.35 + 0.35 * Math.sin(time * 1.1 + i * 1.7 + pts[i][0] * 0.05);
        ctx.fillStyle = `rgba(243, 230, 200, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawGear(x, y, outerR, innerR, teeth, rotation, fillColor, strokeColor) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.2;

    const step = (Math.PI * 2) / teeth;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;
      const p0x = Math.cos(a0) * innerR;
      const p0y = Math.sin(a0) * innerR;
      if (i === 0) ctx.moveTo(p0x, p0y);
      else ctx.lineTo(p0x, p0y);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cutout ring & spokes
    ctx.fillStyle = 'rgba(7, 11, 20, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(2, innerR * 0.08);
    const spokes = 4;
    for (let s = 0; s < spokes; s++) {
      const a = (s / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * innerR * 0.22, Math.sin(a) * innerR * 0.22);
      ctx.lineTo(Math.cos(a) * innerR * 0.64, Math.sin(a) * innerR * 0.64);
      ctx.stroke();
    }

    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawAstronomicalGears(time, brakeActive) {
    const speedScale = brakeActive ? 0.25 : 1;
    const t = time * speedScale;
    const brassFill = brakeActive ? 'rgba(34, 62, 82, 0.26)' : 'rgba(122, 84, 26, 0.18)';
    const brassStroke = brakeActive ? 'rgba(92, 225, 230, 0.2)' : 'rgba(200, 155, 60, 0.22)';
    const copperFill = brakeActive ? 'rgba(28, 50, 68, 0.22)' : 'rgba(110, 66, 30, 0.16)';
    const copperStroke = brakeActive ? 'rgba(92, 225, 230, 0.16)' : 'rgba(168, 108, 52, 0.2)';

    // Background interlocking gears beneath the orrery
    this.drawGear(420, 250, 138, 128, 28, t * 0.06, brassFill, brassStroke);
    this.drawGear(252, 132, 68, 60, 16, -t * 0.11, copperFill, copperStroke);
    this.drawGear(118, 250, 56, 48, 14, t * 0.14, brassFill, brassStroke);
    this.drawGear(642, 386, 74, 66, 18, -t * 0.09, copperFill, copperStroke);
    this.drawGear(612, 92, 46, 39, 12, t * 0.16, brassFill, brassStroke);
  }

  drawBrassPlatforms(level) {
    const ctx = this.ctx;
    ctx.save();

    // Central orrery deck plate
    const deckX = 420;
    const deckY = 250;
    const deckGrad = ctx.createRadialGradient(deckX, deckY, 20, deckX, deckY, 165);
    deckGrad.addColorStop(0, 'rgba(30, 38, 58, 0.55)');
    deckGrad.addColorStop(0.75, 'rgba(20, 26, 42, 0.35)');
    deckGrad.addColorStop(1, 'rgba(10, 14, 24, 0)');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.arc(deckX, deckY, 165, 0, Math.PI * 2);
    ctx.fill();

    // Subtle meridian crosshairs
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, deckY);
    ctx.lineTo(CANVAS_WIDTH - 40, deckY);
    ctx.moveTo(deckX, 24);
    ctx.lineTo(deckX, CANVAS_HEIGHT - 24);
    ctx.stroke();

    // Corner brass mounting plates
    const corners = [
      [18, 18],
      [CANVAS_WIDTH - 18, 18],
      [18, CANVAS_HEIGHT - 18],
      [CANVAS_WIDTH - 18, CANVAS_HEIGHT - 18],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = 'rgba(200, 155, 60, 0.18)';
      ctx.strokeStyle = 'rgba(240, 203, 114, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Beacon mounting plinth if level is loaded
    if (level && level.beacon) {
      const { x, y, radius } = level.beacon;
      const plinthGrad = ctx.createRadialGradient(x, y, 8, x, y, radius * 2.1);
      plinthGrad.addColorStop(0, 'rgba(200, 155, 60, 0.28)');
      plinthGrad.addColorStop(0.65, 'rgba(122, 84, 26, 0.12)');
      plinthGrad.addColorStop(1, 'rgba(122, 84, 26, 0)');
      ctx.fillStyle = plinthGrad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(240, 203, 114, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, radius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawCentralOrrery(orrery, brakeActive) {
    const ctx = this.ctx;
    const { cx, cy, rings, planetaryArms } = orrery;

    ctx.save();

    // Rotating concentric brass planetary rings
    for (const ring of rings) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ring.angle);
      ctx.strokeStyle = brakeActive ? 'rgba(92, 225, 230, 0.22)' : ring.color;
      ctx.lineWidth = ring.width;
      ctx.setLineDash(ring.dash);
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Brass ring clasp rivets
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.fillStyle = brakeActive ? 'rgba(92, 225, 230, 0.35)' : 'rgba(240, 203, 114, 0.35)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * ring.radius, Math.sin(a) * ring.radius, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Interconnected planetary arms with secondary epicycles
    for (const arm of planetaryArms) {
      // Primary strut from central hub to planet
      ctx.strokeStyle = brakeActive ? 'rgba(92, 225, 230, 0.16)' : 'rgba(200, 155, 60, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(arm.x, arm.y);
      ctx.stroke();

      // Secondary epicycle guide ring
      ctx.strokeStyle = 'rgba(200, 155, 60, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(arm.x, arm.y, arm.epicycleRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary epicycle arm to moon
      ctx.strokeStyle = 'rgba(240, 203, 114, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(arm.x, arm.y);
      ctx.lineTo(arm.moonX, arm.moonY);
      ctx.stroke();

      // Optional Saturn ring
      if (arm.hasRing) {
        ctx.save();
        ctx.translate(arm.x, arm.y);
        ctx.rotate(arm.angle + 0.4);
        ctx.strokeStyle = 'rgba(240, 203, 114, 0.35)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, arm.bodyRadius + 6, arm.bodyRadius * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Planet brass medallion
      ctx.fillStyle = arm.color;
      ctx.strokeStyle = 'rgba(20, 14, 6, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      ctx.arc(arm.x, arm.y, arm.bodyRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Epicycle moon bead
      ctx.fillStyle = '#f3e6c8';
      ctx.beginPath();
      ctx.arc(arm.moonX, arm.moonY, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Central brass hub spindle
    const hubGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 12);
    hubGrad.addColorStop(0, '#f2cf78');
    hubGrad.addColorStop(0.6, '#9c6f22');
    hubGrad.addColorStop(1, '#3d2508');
    ctx.fillStyle = hubGrad;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  drawAstrolabeRings(time, brakeActive) {
    const ctx = this.ctx;
    const cx = 420;
    const cy = 250;

    ctx.save();
    ctx.translate(cx, cy);

    const rings = [
      { r: 108, dash: [4, 10], speed: 0.05, alpha: 0.16 },
      { r: 185, dash: [18, 8], speed: -0.03, alpha: 0.18 },
      { r: 265, dash: [2, 8], speed: 0.02, alpha: 0.14 },
    ];

    for (const ring of rings) {
      ctx.save();
      ctx.rotate(time * ring.speed);
      ctx.strokeStyle = brakeActive
        ? `rgba(92, 225, 230, ${ring.alpha + 0.08})`
        : `rgba(200, 155, 60, ${ring.alpha})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash(ring.dash);
      ctx.beginPath();
      ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle degree ticks on outer ring
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 176 : 181;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * 185, Math.sin(a) * 185);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawRailNetwork(network) {
    const ctx = this.ctx;
    ctx.save();

    // Draw interconnected rail edges with distinct visual styles
    for (const edge of network.edges) {
      const a = network.getStation(edge.from);
      const b = network.getStation(edge.to);
      if (!a || !b) continue;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineCap = 'round';

      if (edge.type === 'relay') {
        ctx.strokeStyle = 'rgba(92, 225, 230, 0.28)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
      } else if (edge.type === 'branch') {
        ctx.strokeStyle = 'rgba(154, 96, 48, 0.55)';
        ctx.lineWidth = 5;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(200, 155, 60, 0.42)';
        ctx.lineWidth = 6;
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw station junctions and endpoints
    for (const station of network.stations.values()) {
      ctx.beginPath();
      if (station.kind === 'junction') {
        ctx.fillStyle = '#18243a';
        ctx.strokeStyle = COLORS.brassLight;
        ctx.lineWidth = 2;
        ctx.arc(station.x, station.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (station.kind === 'relay') {
        ctx.fillStyle = '#0e1d30';
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 2;
        ctx.arc(station.x, station.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = COLORS.copperDark;
        ctx.strokeStyle = COLORS.brassMid;
        ctx.lineWidth = 1.5;
        ctx.arc(station.x, station.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawMechanicalRail(rail) {
    const ctx = this.ctx;
    const angle = Math.atan2(rail.y2 - rail.y1, rail.x2 - rail.x1);
    const len = Math.hypot(rail.x2 - rail.x1, rail.y2 - rail.y1);

    ctx.save();
    ctx.translate(rail.x1, rail.y1);
    ctx.rotate(angle);

    // Rail bed shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = rail.gauge + 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Copper track bars
    ctx.strokeStyle = COLORS.copper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -rail.gauge * 0.45);
    ctx.lineTo(len, -rail.gauge * 0.45);
    ctx.moveTo(0, rail.gauge * 0.45);
    ctx.lineTo(len, rail.gauge * 0.45);
    ctx.stroke();

    // Cross-ties
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 2;
    const steps = Math.max(4, Math.floor(len / 18));
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * len;
      ctx.beginPath();
      ctx.moveTo(x, -rail.gauge * 0.55);
      ctx.lineTo(x, rail.gauge * 0.55);
      ctx.stroke();
    }

    // End caps
    for (const ex of [0, len]) {
      ctx.fillStyle = COLORS.brassMid;
      ctx.beginPath();
      ctx.arc(ex, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.brassDark;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawRetrogradeArm(arm, brakeActive) {
    const ctx = this.ctx;

    // Orbit guide
    ctx.save();
    ctx.strokeStyle = brakeActive ? 'rgba(92, 225, 230, 0.25)' : 'rgba(224, 108, 77, 0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(arm.cx, arm.cy, arm.armLength, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Strut arm
    ctx.strokeStyle = COLORS.copperDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arm.cx, arm.cy);
    ctx.lineTo(arm.x, arm.y);
    ctx.stroke();

    ctx.strokeStyle = COLORS.copper;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(arm.cx, arm.cy);
    ctx.lineTo(arm.x, arm.y);
    ctx.stroke();

    // Center hub
    ctx.fillStyle = COLORS.brassDark;
    ctx.beginPath();
    ctx.arc(arm.cx, arm.cy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Eclipse occluder disc
    const grad = ctx.createRadialGradient(arm.x - 5, arm.y - 5, 2, arm.x, arm.y, arm.discRadius);
    grad.addColorStop(0, '#3e2d25');
    grad.addColorStop(0.7, '#1a1210');
    grad.addColorStop(1, '#0d0908');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(arm.x, arm.y, arm.discRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = brakeActive ? COLORS.cyan : COLORS.danger;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Small brass inner ring
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(arm.x, arm.y, arm.discRadius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawChargedNode(node) {
    const ctx = this.ctx;
    const glowR = node.radius + 14 + Math.sin(node.pulse) * 3;
    const glow = ctx.createRadialGradient(node.x, node.y, 2, node.x, node.y, glowR);

    if (node.activated) {
      glow.addColorStop(0, 'rgba(92, 225, 230, 0.65)');
      glow.addColorStop(1, 'rgba(92, 225, 230, 0)');
    } else if (node.isLit || node.charge > 0) {
      glow.addColorStop(0, 'rgba(255, 207, 86, 0.55)');
      glow.addColorStop(1, 'rgba(255, 207, 86, 0)');
    } else {
      glow.addColorStop(0, 'rgba(92, 225, 230, 0.22)');
      glow.addColorStop(1, 'rgba(92, 225, 230, 0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(node.x, node.y, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Housing ring
    ctx.fillStyle = '#0e1b2d';
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = node.activated ? COLORS.cyan : COLORS.brassMid;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Charge arc
    if (node.charge > 0) {
      ctx.strokeStyle = node.activated ? COLORS.cyan : COLORS.solarMid;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(
        node.x,
        node.y,
        node.radius + 4,
        -Math.PI / 2,
        -Math.PI / 2 + node.charge * Math.PI * 2
      );
      ctx.stroke();
    }

    // Core polarity symbol
    const sym = node.polarity === 'negative' ? '−' : node.polarity === 'neutral' ? '◆' : '+';
    const baseColor =
      node.polarity === 'negative'
        ? COLORS.cyan
        : node.polarity === 'neutral'
          ? COLORS.brassLight
          : COLORS.solarMid;

    ctx.save();
    ctx.translate(node.x, node.y);
    if (node.selected) {
      ctx.strokeStyle = COLORS.solarCore;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = node.activated ? COLORS.solarCore : node.isLit ? COLORS.solarCore : baseColor;
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, 0, 0.5);
    ctx.restore();
  }

  drawLightCollector(collector, time = 0) {
    const ctx = this.ctx;
    const { x, y, radius, charge, completed, isLit } = collector;
    const pulse = isLit && !completed ? Math.sin(time * 8) * 3.5 : 0;

    if (completed || isLit || charge > 0) {
      const r = radius + 16 + pulse + (isLit ? 6 : 0);
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      if (completed) {
        g.addColorStop(0, 'rgba(123, 224, 155, 0.7)');
        g.addColorStop(1, 'rgba(123, 224, 155, 0)');
      } else {
        g.addColorStop(0, isLit ? 'rgba(255, 224, 122, 0.75)' : 'rgba(255, 207, 86, 0.45)');
        g.addColorStop(1, 'rgba(255, 207, 86, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Carriage base
    ctx.fillStyle = '#1b1d26';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Brass rim
    ctx.strokeStyle = completed ? COLORS.chargedGreen : isLit ? COLORS.solarCore : COLORS.brassLight;
    ctx.lineWidth = isLit ? 3.5 : 3;
    ctx.stroke();

    // Rotating aperture ticks when illuminated
    if (isLit && !completed) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 2.2);
      ctx.strokeStyle = 'rgba(255, 246, 207, 0.75)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (radius - 6), Math.sin(a) * (radius - 6));
        ctx.lineTo(Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Inner lens
    ctx.fillStyle = completed
      ? COLORS.chargedGreen
      : isLit
        ? COLORS.solarMid
        : `rgba(255, 207, 86, ${(0.14 + charge * 0.55).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Diegetic charge ring
    if (charge > 0) {
      ctx.strokeStyle = completed ? COLORS.chargedGreen : COLORS.solarCore;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, radius + 5, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
      ctx.stroke();
    }

    // Status indicator (percentage while charging, checkmark when completed)
    if (completed || charge > 0.02) {
      ctx.save();
      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090d18';
      ctx.fillText(completed ? '✓' : `${Math.round(charge * 100)}%`, x, y + 0.5);
      ctx.restore();
    }
  }

  drawEpicycleArm(arm) {
    const ctx = this.ctx;

    // Primary orbit ring
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(arm.cx, arm.cy, arm.primaryRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Primary arm
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arm.cx, arm.cy);
    ctx.lineTo(arm.elbowX, arm.elbowY);
    ctx.stroke();

    ctx.strokeStyle = COLORS.brassMid;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(arm.cx, arm.cy);
    ctx.lineTo(arm.elbowX, arm.elbowY);
    ctx.stroke();

    // Secondary epicycle arm
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(arm.elbowX, arm.elbowY);
    ctx.lineTo(arm.mirrorX, arm.mirrorY);
    ctx.stroke();

    ctx.strokeStyle = COLORS.brassLight;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(arm.elbowX, arm.elbowY);
    ctx.lineTo(arm.mirrorX, arm.mirrorY);
    ctx.stroke();

    // Pivot & elbow gears
    this.drawGearHub(arm.cx, arm.cy, 10, COLORS.brassMid);
    this.drawGearHub(arm.elbowX, arm.elbowY, 7, COLORS.copper);

    // Mirror plate
    const seg = arm.getMirrorSegment();
    ctx.save();
    ctx.lineCap = 'round';

    // Brass backing frame
    ctx.strokeStyle = arm.isPlayerControlled ? COLORS.brassLight : COLORS.brassMid;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Reflective glass face
    ctx.strokeStyle = arm.isPlayerControlled ? '#d8fbff' : '#a8d9e8';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Center mount cap
    ctx.fillStyle = arm.isPlayerControlled ? COLORS.cyan : COLORS.brassLight;
    ctx.beginPath();
    ctx.arc(arm.mirrorX, arm.mirrorY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGearHub(x, y, r, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#1b1307';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSolarBeacon(beacon, time) {
    const ctx = this.ctx;
    const pulse = 1 + 0.08 * Math.sin(time * 4);
    const glowR = beacon.radius * 2.7 * pulse;

    const grad = ctx.createRadialGradient(beacon.x, beacon.y, 4, beacon.x, beacon.y, glowR);
    grad.addColorStop(0, COLORS.solarCore);
    grad.addColorStop(0.32, 'rgba(255, 207, 86, 0.72)');
    grad.addColorStop(1, 'rgba(255, 165, 38, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(beacon.x, beacon.y, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Brass mount ring
    ctx.fillStyle = COLORS.brassDark;
    ctx.beginPath();
    ctx.arc(beacon.x, beacon.y, beacon.radius + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.brassLight;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sun core
    ctx.fillStyle = COLORS.solarMid;
    ctx.beginPath();
    ctx.arc(beacon.x, beacon.y, beacon.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.solarCore;
    ctx.beginPath();
    ctx.arc(beacon.x, beacon.y, beacon.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBeamSegments(segments) {
    if (!segments || segments.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';

    for (const seg of segments) {
      // Outer bloom
      ctx.strokeStyle = 'rgba(255, 207, 86, 0.25)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Inner amber beam
      ctx.strokeStyle = 'rgba(255, 207, 86, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Hot white core
      ctx.strokeStyle = COLORS.solarCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawVignette() {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      CANVAS_HEIGHT * 0.38,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      CANVAS_WIDTH * 0.65
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(3,5,12,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}
