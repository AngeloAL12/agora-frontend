import { BUILDINGS, ROUTE_EDGES, ROUTE_NODES } from '@/constants/mapData';
import type { MapPosition } from '@/types/map';
import { findPath, findPathFromPosition } from '@/utils/pathfinding';

const nodeOf = (code: string) =>
  `b${BUILDINGS.find((b) => b.code === code)!.id}`;
const positionOf = (code: string) =>
  BUILDINGS.find((b) => b.code === code)!.position;
const includes = (path: MapPosition[], p: MapPosition) =>
  path.some((q) => q.x === p.x && q.y === p.y);

describe('campus route network', () => {
  it('has unique node ids and no dangling edges', () => {
    const ids = new Set(ROUTE_NODES.map((n) => n.id));
    expect(ids.size).toBe(ROUTE_NODES.length);
    for (const { from, to } of ROUTE_EDGES) {
      expect(ids.has(from)).toBe(true);
      expect(ids.has(to)).toBe(true);
    }
  });

  it('connects every pair of buildings without crossing another one', () => {
    for (const a of BUILDINGS) {
      for (const b of BUILDINGS) {
        if (a.id === b.id) continue;
        const result = findPath(
          ROUTE_NODES,
          ROUTE_EDGES,
          nodeOf(a.code),
          nodeOf(b.code),
        );
        expect(result).not.toBeNull();
        const between = result!.path.slice(1, -1);
        expect(BUILDINGS.some((c) => includes(between, c.position))).toBe(
          false,
        );
      }
    }
  });
});

describe('findPathFromPosition', () => {
  it('starts at the position and ends at the destination', () => {
    const start = { x: 5207, y: 2265 }; // soccer field
    const { path } = findPathFromPosition(
      ROUTE_NODES,
      ROUTE_EDGES,
      start,
      nodeOf('D'),
    )!;
    expect(path[0]).toEqual(start);
    expect(path[path.length - 1]).toEqual(positionOf('D'));
  });

  // Outdoor spots around the campus, in map pixels.
  it.each([
    ['soccer field', { x: 5207, y: 2265 }],
    ['east parking', { x: 7926, y: 3882 }],
    ['southwest parking', { x: 4184, y: 5666 }],
    ['last CESA module', { x: 3641, y: 2937 }],
    ['west baseball field', { x: 1080, y: 4995 }],
  ])('reaches every building from the %s without crossing any', (_n, start) => {
    for (const building of BUILDINGS) {
      const { path } = findPathFromPosition(
        ROUTE_NODES,
        ROUTE_EDGES,
        start,
        `b${building.id}`,
      )!;
      // Sample the off-walkway stretch, the only one not on the network.
      for (let t = 0; t <= 1; t += 0.02) {
        const x = start.x + t * (path[1].x - start.x);
        const y = start.y + t * (path[1].y - start.y);
        for (const other of BUILDINGS) {
          const d = Math.hypot(other.position.x - x, other.position.y - y);
          expect(d).toBeGreaterThan(249);
        }
      }
    }
  });

  it('prefers a shorter total route over the closest walkway', () => {
    const { path } = findPathFromPosition(
      ROUTE_NODES,
      ROUTE_EDGES,
      { x: 5207, y: 2265 }, // soccer field: the loop around C is the closest
      nodeOf('A'),
    )!;
    const loop = ROUTE_NODES.find((n) => n.id === 'u1')!.position;
    expect(includes(path, loop)).toBe(false);
  });

  it('leaves a building through its entrance', () => {
    const f = positionOf('F');
    const { path } = findPathFromPosition(
      ROUTE_NODES,
      ROUTE_EDGES,
      { x: f.x + 20, y: f.y + 20 },
      nodeOf('D'),
    )!;
    const entrance = ROUTE_NODES.find((n) => n.id === 'c5')!.position;
    expect(includes(path, entrance)).toBe(true);
  });

  it('joins a walkway midway instead of going to its end', () => {
    const nodes = [
      { id: 'a', position: { x: 0, y: 0 } },
      { id: 'b', position: { x: 100, y: 0 } },
    ];
    const edges = [{ from: 'a', to: 'b', weight: 100 }];
    const result = findPathFromPosition(nodes, edges, { x: 40, y: 30 }, 'b')!;
    expect(result.path).toEqual([
      { x: 40, y: 30 },
      { x: 40, y: 0 },
      { x: 100, y: 0 },
    ]);
    expect(result.distance).toBe(90);
  });

  it('returns null without walkways', () => {
    expect(findPathFromPosition([], [], { x: 0, y: 0 }, 'b1')).toBeNull();
  });
});
