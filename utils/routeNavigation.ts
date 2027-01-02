import type { MapPosition } from '@/types/map';
import { pixelToMeters } from '@/utils/coordinateTransform';
import { roundMeters } from '@/utils/formatRouteSummary';

interface Turn {
  direction: 'left' | 'right';
  distance: number; // meters from the start of the route
}

// A route being followed. It stays fixed while the user walks it: finding it
// again on every GPS reading makes it jump between similar alternatives.
export interface NavigationRoute {
  pixels: MapPosition[]; // the path, with extra points along each stretch
  ground: MapPosition[]; // the same points in real meters
  distances: number[]; // meters from the start to each point
  turns: Turn[];
  progress: number; // meters already walked
}

export interface RouteGuidance {
  remainingMeters: number;
  arrived: boolean;
  nextTurn: { direction: Turn['direction']; meters: number } | null;
}

// The route ends at the building's marker, which is inside it.
const ARRIVAL_METERS = 25;

// Farther than this from the route, the user is taking another way.
const OFF_ROUTE_METERS = 25;

// Stretch of the route, around the last known progress, where the user can be.
// Keeps the progress from jumping to another part of the route passing nearby.
const MAX_BACKWARD_METERS = 15;
const MAX_FORWARD_METERS = 60;

// A route starting this close to a walkway starts on it: the gap is GPS error.
const ON_WALKWAY_METERS = 15;

// Directions are compared this far before and after each corner, so that small
// bends in the drawn walkways do not count as turns.
const LOOK_METERS = 10;
const MIN_TURN_DEGREES = 40;
const TURN_NOW_METERS = 15;

const STEP_PIXELS = 100;

function interpolate(a: MapPosition, b: MapPosition, t: number): MapPosition {
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}

function distanceBetween(a: MapPosition, b: MapPosition): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointAt(
  points: MapPosition[],
  distances: number[],
  distance: number,
): MapPosition {
  const i = distances.findIndex((d) => d >= distance);
  if (i === -1) return points[points.length - 1];
  if (i === 0) return points[0];
  const length = distances[i] - distances[i - 1];
  return interpolate(
    points[i - 1],
    points[i],
    (distance - distances[i - 1]) / length,
  );
}

export function startNavigation(path: MapPosition[]): NavigationRoute | null {
  const pixels: MapPosition[] = path.slice(0, 1);
  const corners: number[] = [];
  for (let i = 1; i < path.length; i++) {
    const length = distanceBetween(path[i - 1], path[i]);
    if (length === 0) continue;
    const steps = Math.ceil(length / STEP_PIXELS);
    for (let s = 1; s <= steps; s++) {
      pixels.push(interpolate(path[i - 1], path[i], s / steps));
    }
    corners.push(pixels.length - 1);
  }
  if (corners.length === 0) return null;
  corners.pop(); // the destination

  const ground: MapPosition[] = [];
  for (const p of pixels) {
    const point = pixelToMeters(p);
    if (!point) return null;
    ground.push(point);
  }

  const measure = (points: MapPosition[]) => {
    const distances = [0];
    for (let i = 1; i < points.length; i++) {
      distances.push(
        distances[i - 1] + distanceBetween(points[i - 1], points[i]),
      );
    }
    return distances;
  };
  let distances = measure(ground);

  if (corners.length > 0 && distances[corners[0]] <= ON_WALKWAY_METERS) {
    const removed = corners.shift()!;
    pixels.splice(0, removed);
    ground.splice(0, removed);
    corners.forEach((c, i) => (corners[i] = c - removed));
    distances = measure(ground);
  }

  // Measured on the ground: the isometric drawing distorts the angles
  const turns = corners.flatMap((i): Turn[] => {
    const corner = ground[i];
    const distance = distances[i];
    const before = pointAt(ground, distances, distance - LOOK_METERS);
    const after = pointAt(ground, distances, distance + LOOK_METERS);
    const a = { x: corner.x - before.x, y: corner.y - before.y };
    const b = { x: after.x - corner.x, y: after.y - corner.y };
    const degrees =
      (Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y) * 180) /
      Math.PI;
    if (Math.abs(degrees) < MIN_TURN_DEGREES) return [];
    return [{ direction: degrees > 0 ? 'left' : 'right', distance }];
  });

  return { pixels, ground, distances, turns, progress: 0 };
}

// Moves along the route to the point closest to the user, or returns null when
// the user has left it and a new route is needed.
export function advanceNavigation(
  route: NavigationRoute,
  position: MapPosition,
): NavigationRoute | null {
  const user = pixelToMeters(position);
  if (!user) return route;

  const { ground, distances } = route;
  const from = Math.max(0, route.progress - MAX_BACKWARD_METERS);
  const to = route.progress + MAX_FORWARD_METERS;
  let progress = route.progress;
  let closest = Infinity;
  for (let i = 1; i < ground.length; i++) {
    if (distances[i] < from || distances[i - 1] > to) continue;
    const a = ground[i - 1];
    const b = ground[i];
    const length = distances[i] - distances[i - 1];
    if (length === 0) continue;
    const along =
      ((user.x - a.x) * (b.x - a.x) + (user.y - a.y) * (b.y - a.y)) / length;
    const t = Math.max(0, Math.min(1, along / length));
    const gap = distanceBetween(user, interpolate(a, b, t));
    if (gap < closest) {
      closest = gap;
      progress = distances[i - 1] + t * length;
    }
  }
  return closest > OFF_ROUTE_METERS ? null : { ...route, progress };
}

export function getRemainingPath(route: NavigationRoute): MapPosition[] {
  const { pixels, distances, progress } = route;
  return [
    pointAt(pixels, distances, progress),
    ...pixels.filter((_, i) => distances[i] > progress),
  ];
}

export function getGuidance(route: NavigationRoute): RouteGuidance {
  const { distances, turns, progress } = route;
  const remainingMeters = distances[distances.length - 1] - progress;
  const turn = turns.find((t) => t.distance > progress);
  return {
    remainingMeters,
    arrived: remainingMeters <= ARRIVAL_METERS,
    nextTurn: turn
      ? { direction: turn.direction, meters: turn.distance - progress }
      : null,
  };
}

export function formatInstruction(
  { arrived, nextTurn }: RouteGuidance,
  destination: string,
): string {
  if (arrived) return `Llegaste a ${destination}`;
  if (!nextTurn) return `Sigue derecho hasta ${destination}`;
  const side = nextTurn.direction === 'left' ? 'izquierda' : 'derecha';
  return nextTurn.meters < TURN_NOW_METERS
    ? `Gira a la ${side}`
    : `En ${roundMeters(nextTurn.meters)} m, gira a la ${side}`;
}
