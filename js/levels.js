import {
  SolarBeacon,
  MechanicalRail,
  LightCollector,
  ChargedNode,
  EpicycleArm,
  RetrogradeArm,
} from './entities.js';

export const LEVEL_DEFINITIONS = [
  {
    id: 1,
    roman: 'I',
    name: 'Vernal Alignment',
    timeLimit: 95,
    create() {
      const beacon = new SolarBeacon({ x: 118, y: 250, angle: 0, radius: 22 });

      const railTop = new MechanicalRail({ x1: 485, y1: 112, x2: 710, y2: 112 });
      const railBottom = new MechanicalRail({ x1: 485, y1: 388, x2: 710, y2: 388 });

      const collectors = [
        new LightCollector({
          id: 'c1',
          rail: railTop,
          t: 0.25,
          speed: 0.16,
          dir: 1,
          chargeRate: 0.48,
        }),
        new LightCollector({
          id: 'c2',
          rail: railBottom,
          t: 0.72,
          speed: 0.14,
          dir: -1,
          chargeRate: 0.48,
        }),
      ];

      const nodes = [
        new ChargedNode({ id: 'n1', x: 560, y: 250, radius: 16, chargeRate: 0.75 }),
      ];

      const heliostats = [
        new EpicycleArm({
          id: 'h1',
          cx: 330,
          cy: 250,
          primaryRadius: 28,
          primaryAngle: -Math.PI * 0.5,
          primarySpeed: 0.22,
          secondaryRadius: 14,
          secondaryAngle: Math.PI * 0.25,
          secondarySpeed: -0.45,
          mirrorLength: 92,
          mirrorAngle: -Math.PI * 0.22,
          isPlayerControlled: true,
        }),
      ];

      const retrogradeArms = [
        new RetrogradeArm({
          id: 'r1',
          cx: 560,
          cy: 250,
          armLength: 105,
          angle: Math.PI * 0.65,
          speed: -0.52,
          discRadius: 17,
          wobbleAmp: 0.2,
          wobbleSpeed: 1.2,
        }),
      ];

      return {
        beacon,
        rails: [railTop, railBottom],
        collectors,
        nodes,
        heliostats,
        retrogradeArms,
      };
    },
  },
  {
    id: 2,
    roman: 'II',
    name: 'Retrograde Conjunction',
    timeLimit: 115,
    create() {
      const beacon = new SolarBeacon({ x: 104, y: 250, angle: 0, radius: 22 });

      const railUpper = new MechanicalRail({ x1: 420, y1: 88, x2: 710, y2: 120 });
      const railMid = new MechanicalRail({ x1: 695, y1: 185, x2: 695, y2: 335 });
      const railLower = new MechanicalRail({ x1: 430, y1: 412, x2: 700, y2: 382 });

      const collectors = [
        new LightCollector({
          id: 'c1',
          rail: railUpper,
          t: 0.2,
          speed: 0.19,
          dir: 1,
          chargeRate: 0.44,
        }),
        new LightCollector({
          id: 'c2',
          rail: railMid,
          t: 0.5,
          speed: 0.22,
          dir: -1,
          chargeRate: 0.44,
        }),
        new LightCollector({
          id: 'c3',
          rail: railLower,
          t: 0.8,
          speed: 0.17,
          dir: -1,
          chargeRate: 0.44,
        }),
      ];

      const nodes = [
        new ChargedNode({ id: 'n1', x: 470, y: 188, radius: 15, chargeRate: 0.72 }),
        new ChargedNode({ id: 'n2', x: 495, y: 318, radius: 15, chargeRate: 0.72 }),
      ];

      const heliostats = [
        new EpicycleArm({
          id: 'h1',
          cx: 295,
          cy: 250,
          primaryRadius: 34,
          primaryAngle: -Math.PI * 0.4,
          primarySpeed: 0.3,
          secondaryRadius: 16,
          secondaryAngle: Math.PI * 0.15,
          secondarySpeed: -0.62,
          mirrorLength: 90,
          mirrorAngle: -Math.PI * 0.2,
          isPlayerControlled: true,
        }),
        new EpicycleArm({
          id: 'h2',
          cx: 540,
          cy: 250,
          primaryRadius: 56,
          primaryAngle: Math.PI * 0.35,
          primarySpeed: -0.28,
          secondaryRadius: 20,
          secondaryAngle: -Math.PI * 0.25,
          secondarySpeed: 0.55,
          mirrorLength: 68,
          mirrorAngle: Math.PI * 0.35,
          isPlayerControlled: false,
        }),
      ];

      const retrogradeArms = [
        new RetrogradeArm({
          id: 'r1',
          cx: 485,
          cy: 250,
          armLength: 118,
          angle: 0.4,
          speed: -0.68,
          discRadius: 18,
          wobbleAmp: 0.28,
          wobbleSpeed: 1.6,
        }),
        new RetrogradeArm({
          id: 'r2',
          cx: 590,
          cy: 250,
          armLength: 95,
          angle: Math.PI,
          speed: 0.56,
          discRadius: 16,
          wobbleAmp: 0.22,
          wobbleSpeed: 1.3,
        }),
      ];

      return {
        beacon,
        rails: [railUpper, railMid, railLower],
        collectors,
        nodes,
        heliostats,
        retrogradeArms,
      };
    },
  },
];
