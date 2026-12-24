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
    name: 'Advanced Celestial Chamber',
    timeLimit: 120,
    create() {
      const beacon = new SolarBeacon({ x: 104, y: 250, angle: 0, radius: 22 });

      const railUpper = new MechanicalRail({ x1: 430, y1: 98, x2: 710, y2: 126 });
      const railLower = new MechanicalRail({ x1: 430, y1: 402, x2: 710, y2: 374 });

      const railNetwork = new RailNetwork({
        stations: [
          { id: 'a1', x: 420, y: 175, kind: 'endpoint' },
          { id: 'a2', x: 485, y: 205, kind: 'junction' },
          { id: 'a3', x: 560, y: 175, kind: 'relay' },
          { id: 'm1', x: 560, y: 250, kind: 'junction' },
          { id: 'b1', x: 420, y: 325, kind: 'endpoint' },
          { id: 'b2', x: 485, y: 295, kind: 'junction' },
          { id: 'b3', x: 560, y: 325, kind: 'relay' },
          { id: 'e1', x: 645, y: 250, kind: 'endpoint' },
        ],
        edges: [
          { from: 'a1', to: 'a2', type: 'primary' },
          { from: 'a2', to: 'a3', type: 'relay' },
          { from: 'a2', to: 'm1', type: 'branch' },
          { from: 'a3', to: 'm1', type: 'primary' },
          { from: 'b1', to: 'b2', type: 'primary' },
          { from: 'b2', to: 'b3', type: 'relay' },
          { from: 'b2', to: 'm1', type: 'branch' },
          { from: 'b3', to: 'm1', type: 'primary' },
          { from: 'm1', to: 'e1', type: 'relay' },
        ],
      });

      const collectors = [
        new LightCollector({
          id: 'c1',
          rail: railUpper,
          t: 0.22,
          speed: 0.19,
          dir: 1,
          chargeRate: 0.45,
        }),
        new LightCollector({
          id: 'c2',
          rail: railLower,
          t: 0.78,
          speed: 0.18,
          dir: -1,
          chargeRate: 0.45,
        }),
      ];

      const nodes = [
        new ChargedNode({
          id: 'n1',
          x: 485,
          y: 205,
          radius: 15,
          chargeRate: 0.72,
          polarity: 'positive',
          stationId: 'a2',
        }),
        new ChargedNode({
          id: 'n2',
          x: 485,
          y: 295,
          radius: 15,
          chargeRate: 0.72,
          polarity: 'negative',
          stationId: 'b2',
        }),
        new ChargedNode({
          id: 'n3',
          x: 560,
          y: 250,
          radius: 15,
          chargeRate: 0.75,
          polarity: 'neutral',
          stationId: 'm1',
        }),
      ];

      const heliostats = [
        new EpicycleArm({
          id: 'h1',
          cx: 290,
          cy: 250,
          primaryRadius: 34,
          primaryAngle: -Math.PI * 0.4,
          primarySpeed: 0.28,
          secondaryRadius: 16,
          secondaryAngle: Math.PI * 0.15,
          secondarySpeed: -0.58,
          mirrorLength: 92,
          mirrorAngle: -Math.PI * 0.2,
          isPlayerControlled: true,
        }),
        new EpicycleArm({
          id: 'h2',
          cx: 545,
          cy: 250,
          primaryRadius: 56,
          primaryAngle: Math.PI * 0.35,
          primarySpeed: -0.26,
          secondaryRadius: 20,
          secondaryAngle: -Math.PI * 0.25,
          secondarySpeed: 0.5,
          mirrorLength: 72,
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
          speed: -0.64,
          discRadius: 18,
          wobbleAmp: 0.26,
          wobbleSpeed: 1.5,
          reverseInterval: 7.5,
          warningWindow: 1.4,
          enabled: true,
        }),
        new RetrogradeArm({
          id: 'r2',
          cx: 605,
          cy: 250,
          armLength: 92,
          angle: Math.PI,
          speed: 0.54,
          discRadius: 16,
          wobbleAmp: 0.2,
          wobbleSpeed: 1.3,
          reverseInterval: 9.0,
          warningWindow: 1.4,
          enabled: true,
        }),
      ];

      return {
        beacon,
        rails: [railUpper, railLower],
        railNetwork,
        collectors,
        nodes,
        heliostats,
        retrogradeArms,
        retrogradeEnabled: true,
      };
    },
  },
];
