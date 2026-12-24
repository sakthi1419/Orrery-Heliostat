import {
  SolarBeacon,
  MechanicalRail,
  RailNetwork,
  LightCollector,
  ChargedNode,
  EpicycleArm,
  RetrogradeArm,
} from './entities.js';

export const LEVEL_DEFINITIONS = [
  {
    id: 1,
    roman: 'I',
    name: 'Tutorial Observatory',
    timeLimit: 110,
    create() {
      const beacon = new SolarBeacon({ x: 118, y: 250, angle: 0, radius: 22 });

      const railTop = new MechanicalRail({ x1: 485, y1: 128, x2: 705, y2: 128 });

      const railNetwork = new RailNetwork({
        stations: [
          { id: 's1', x: 520, y: 315, kind: 'endpoint' },
          { id: 's2', x: 595, y: 250, kind: 'relay' },
          { id: 's3', x: 670, y: 315, kind: 'endpoint' },
        ],
        edges: [
          { from: 's1', to: 's2', type: 'primary' },
          { from: 's2', to: 's3', type: 'relay' },
        ],
      });

      const collectors = [
        new LightCollector({
          id: 'c1',
          rail: railTop,
          t: 0.3,
          speed: 0.13,
          dir: 1,
          chargeRate: 0.52,
        }),
      ];

      const nodes = [
        new ChargedNode({
          id: 'n1',
          x: 595,
          y: 250,
          radius: 16,
          chargeRate: 0.78,
          polarity: 'positive',
          stationId: 's2',
        }),
      ];

      const heliostats = [
        new EpicycleArm({
          id: 'h1',
          cx: 350,
          cy: 250,
          primaryRadius: 24,
          primaryAngle: -Math.PI * 0.5,
          primarySpeed: 0.18,
          secondaryRadius: 12,
          secondaryAngle: Math.PI * 0.2,
          secondarySpeed: -0.32,
          mirrorLength: 96,
          mirrorAngle: -Math.PI * 0.22,
          isPlayerControlled: true,
        }),
      ];

      return {
        beacon,
        rails: [railTop],
        railNetwork,
        collectors,
        nodes,
        heliostats,
        retrogradeArms: [],
        retrogradeEnabled: false,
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
