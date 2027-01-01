import {
  BUILDINGS,
  GPS_REFERENCE_POINTS,
  ROUTE_EDGES,
  ROUTE_NODES,
} from '@/constants/mapData';
import type { MapPosition } from '@/types/map';
import { initTransform, pathLengthInMeters } from '@/utils/coordinateTransform';
import { findPath, findPathFromPosition } from '@/utils/pathfinding';
import {
  advanceNavigation,
  formatInstruction,
  getGuidance,
  getRemainingPath,
  type NavigationRoute,
  startNavigation,
} from '@/utils/routeNavigation';

// Flat map with 10 pixels per meter and the north at the top
const DEGREES_PER_METER = 1 / 111_320;
const flatMap = [
  [0, 0],
  [400, 0],
  [0, 400],
  [400, 400],
  [150, 230],
].map(([x, y]) => ({
  gps: { latitude: y * DEGREES_PER_METER, longitude: x * DEGREES_PER_METER },
  pixel: { x: x * 10, y: -y * 10 },
}));
const at = (x: number, y: number): MapPosition => ({ x: x * 10, y: -y * 10 });

const start = (path: MapPosition[]): NavigationRoute => {
  const route = startNavigation(path);
  if (!route) throw new Error('no route');
  return route;
};
const instruction = (route: NavigationRoute) =>
  formatInstruction(getGuidance(route), 'Edificio A');

describe('route navigation', () => {
  // 100 m to the north, 80 m to the east, 60 m to the north
  const path = [at(0, 0), at(0, 100), at(80, 100), at(80, 160)];

  beforeEach(() => {
    expect(initTransform(flatMap)).toBe(true);
  });

  it('guides through every turn until the arrival', () => {
    let route = start(path);
    expect(getGuidance(route).remainingMeters).toBeCloseTo(240, 0);

    const walk: [number, number, string][] = [
      [0, 20, 'En 80 m, gira a la derecha'],
      [3, 60, 'En 40 m, gira a la derecha'],
      [-4, 90, 'Gira a la derecha'],
      [30, 104, 'En 50 m, gira a la izquierda'],
      [70, 97, 'Gira a la izquierda'],
      [82, 120, 'Sigue derecho hasta Edificio A'],
      [79, 140, 'Llegaste a Edificio A'],
    ];
    for (const [x, y, expected] of walk) {
      const next = advanceNavigation(route, at(x, y));
      if (!next) throw new Error(`left the route at ${x},${y}`);
      route = next;
      expect(instruction(route)).toBe(expected);
    }
  });

  it('draws only what is left of the route', () => {
    const route = advanceNavigation(start(path), at(5, 50))!;
    const remaining = getRemainingPath(route);
    expect(remaining[0].x).toBeCloseTo(0, 0);
    expect(remaining[0].y).toBeCloseTo(-500, 0);
    expect(pathLengthInMeters(remaining)).toBeCloseTo(190, 0);
  });

  it('reports when the user leaves the route', () => {
    const route = start(path);
    expect(advanceNavigation(route, at(20, 30))).not.toBeNull();
    expect(advanceNavigation(route, at(40, 30))).toBeNull();
  });

  it('does not skip ahead to a part of the route passing nearby', () => {
    const loop = start([at(0, 0), at(0, 100), at(20, 100), at(20, 0)]);
    const route = advanceNavigation(loop, at(11, 10))!;
    expect(route.progress).toBeCloseTo(10, 0);
  });

  it('ignores slight bends', () => {
    const route = start([at(0, 0), at(0, 100), at(20, 200)]);
    expect(instruction(route)).toBe('Sigue derecho hasta Edificio A');
  });

  it('does not count joining a walkway a few meters away as a turn', () => {
    const route = start([at(8, 0), at(0, 0), at(0, 100), at(-50, 100)]);
    expect(instruction(route)).toBe('En 100 m, gira a la izquierda');
  });

  it('needs somewhere to go', () => {
    expect(startNavigation([])).toBeNull();
    expect(startNavigation([at(0, 0)])).toBeNull();
    expect(startNavigation([at(0, 0), at(0, 0)])).toBeNull();
  });
});

describe('navigation on campus', () => {
  const node = (id: number) => ROUTE_NODES.find((n) => n.buildingId === id)!;

  // Deterministic GPS error of up to 60 map pixels, about 4 m
  const noise = (i: number): MapPosition => ({
    x: 60 * Math.sin(i * 7.3),
    y: 60 * Math.cos(i * 4.1),
  });

  it('follows every route to its end with noisy readings', () => {
    initTransform(GPS_REFERENCE_POINTS);
    let worst = 0;
    for (const a of BUILDINGS) {
      for (const b of BUILDINGS) {
        if (a === b) continue;
        const found = findPath(
          ROUTE_NODES,
          ROUTE_EDGES,
          node(a.id).id,
          node(b.id).id,
        );
        const initial = start(found!.path);
        let route = initial;
        initial.pixels.forEach((p, i) => {
          const error = noise(i);
          const next = advanceNavigation(route, {
            x: p.x + error.x,
            y: p.y + error.y,
          });
          if (!next) throw new Error(`${a.code}-${b.code} left the route`);
          // Cutting a tight zigzag shows some more error than the GPS has
          const offset = Math.abs(next.progress - initial.distances[i]);
          worst = Math.max(worst, offset);
          route = next;
        });
        expect(getGuidance(route).arrived).toBe(true);
      }
    }
    expect(worst).toBeLessThan(20);
  });

  it('can start from any point around the campus', () => {
    initTransform(GPS_REFERENCE_POINTS);
    for (let x = 1000; x < 10000; x += 1000) {
      for (let y = 1000; y < 6500; y += 1000) {
        const found = findPathFromPosition(
          ROUTE_NODES,
          ROUTE_EDGES,
          { x, y },
          node(BUILDINGS[0].id).id,
        );
        expect(startNavigation(found!.path)).not.toBeNull();
      }
    }
  });
});
