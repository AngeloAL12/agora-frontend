import type { MapPosition, RouteEdge, RouteNode } from '@/types/map';

interface PathResult {
  path: MapPosition[];
  distance: number;
}

export function findPath(
  nodes: RouteNode[],
  edges: RouteEdge[],
  startId: string,
  endId: string,
): PathResult | null {
  if (startId === endId) {
    const node = nodes.find((n) => n.id === startId);
    return node ? { path: [node.position], distance: 0 } : null;
  }

  const adjacency = new Map<string, { to: string; weight: number }[]>();
  for (const node of nodes) {
    adjacency.set(node.id, []);
  }
  for (const edge of edges) {
    adjacency.get(edge.from)?.push({ to: edge.to, weight: edge.weight });
    adjacency.get(edge.to)?.push({ to: edge.from, weight: edge.weight });
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const endNode = nodeMap.get(endId);
  if (!endNode || !nodeMap.has(startId)) return null;

  const heuristic = (id: string) => {
    const n = nodeMap.get(id)!;
    const dx = n.position.x - endNode.position.x;
    const dy = n.position.y - endNode.position.y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const cameFrom = new Map<string, string>();
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();

  gScore.set(startId, 0);
  fScore.set(startId, heuristic(startId));

  while (openSet.size > 0) {
    let current = '';
    let lowestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = id;
      }
    }

    if (current === endId) {
      const path: MapPosition[] = [];
      let node = current;
      while (node) {
        path.unshift(nodeMap.get(node)!.position);
        node = cameFrom.get(node)!;
      }
      return { path, distance: gScore.get(endId)! };
    }

    openSet.delete(current);
    closedSet.add(current);

    const neighbors = adjacency.get(current) ?? [];
    for (const { to, weight } of neighbors) {
      if (closedSet.has(to)) continue;
      // Buildings are only entered to start or end a route, never crossed.
      if (to !== endId && nodeMap.get(to)?.buildingId) continue;

      const tentativeG = (gScore.get(current) ?? Infinity) + weight;
      if (tentativeG < (gScore.get(to) ?? Infinity)) {
        cameFrom.set(to, current);
        gScore.set(to, tentativeG);
        fScore.set(to, tentativeG + heuristic(to));
        openSet.add(to);
      }
    }
  }

  return null;
}

function closestPointOnSegment(
  p: MapPosition,
  a: MapPosition,
  b: MapPosition,
): MapPosition {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return a;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared;
  const clamped = Math.max(0, Math.min(1, t));
  return { x: a.x + clamped * dx, y: a.y + clamped * dy };
}

function pixelDistance(a: MapPosition, b: MapPosition): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Whether walking from `start` to `end` goes across segment ab before arriving.
function crossesBeforeEnd(
  start: MapPosition,
  end: MapPosition,
  a: MapPosition,
  b: MapPosition,
): boolean {
  const r = { x: end.x - start.x, y: end.y - start.y };
  const s = { x: b.x - a.x, y: b.y - a.y };
  const det = r.x * s.y - r.y * s.x;
  if (det === 0) return false;
  const t = ((a.x - start.x) * s.y - (a.y - start.y) * s.x) / det;
  const u = ((a.x - start.x) * r.y - (a.y - start.y) * r.x) / det;
  return t > 0 && t < 0.999 && u >= 0 && u <= 1;
}

const START_ID = '__start__';

// Map pixels around a building's marker that count as the building itself.
const BUILDING_RADIUS = 250;

// Walking off the walkways costs more, so routes prefer to join them early.
const OFF_WALKWAY_COST = 1.5;

// Route from any point of the map: walks straight to a walkway, without going
// through buildings or across another walkway, and then follows the network.
// Every reachable walkway is a candidate, so the closest one is not used when
// it means a detour.
export function findPathFromPosition(
  nodes: RouteNode[],
  edges: RouteEdge[],
  start: MapPosition,
  endId: string,
): PathResult | null {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const buildings = nodes.filter((n) => n.buildingId);
  const inside = buildings.find(
    (b) => pixelDistance(start, b.position) <= BUILDING_RADIUS,
  );

  const candidates = edges.flatMap((edge) => {
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) return [];
    const building = [from, to].find((n) => n.buildingId);
    // Inside a building, leave through its entrances; outside, join a walkway.
    if (building?.id !== inside?.id) return [];
    const point = closestPointOnSegment(start, from.position, to.position);
    return [{ from, to, point }];
  });
  const walkways = edges.flatMap((edge) => {
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to || from.buildingId || to.buildingId) return [];
    return [[from.position, to.position] as const];
  });
  const isClear = ({ point }: { point: MapPosition }) =>
    buildings.every(
      (b) =>
        b === inside ||
        pixelDistance(
          b.position,
          closestPointOnSegment(b.position, start, point),
        ) > BUILDING_RADIUS,
    ) && walkways.every(([a, b]) => !crossesBeforeEnd(start, point, a, b));
  const clear = candidates.filter(isClear);

  const extraNodes: RouteNode[] = [{ id: START_ID, position: start }];
  const extraEdges: RouteEdge[] = [];
  (clear.length > 0 ? clear : candidates).forEach(({ from, to, point }, i) => {
    const id = `__join_${i}__`;
    extraNodes.push({ id, position: point });
    extraEdges.push({
      from: START_ID,
      to: id,
      weight: pixelDistance(start, point) * OFF_WALKWAY_COST,
    });
    for (const end of [from, to]) {
      extraEdges.push({
        from: id,
        to: end.id,
        weight: pixelDistance(point, end.position),
      });
    }
  });

  const result = findPath(
    [...nodes, ...extraNodes],
    [...edges, ...extraEdges],
    START_ID,
    endId,
  );
  if (!result) return null;

  const { path } = result;
  const distance = path
    .slice(1)
    .reduce((sum, p, i) => sum + pixelDistance(path[i], p), 0);
  return { path, distance };
}
