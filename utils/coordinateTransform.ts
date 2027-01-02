import type { GpsCoordinates, GpsReference, MapPosition } from '@/types/map';

// The campus map is an isometric illustration that is not drawn to scale, so no
// single affine transform fits it. A thin-plate spline passes exactly through
// every reference point and bends smoothly in between.
interface Spline {
  points: MapPosition[]; // control points
  // One weight per control point, then the affine terms (x, y, constant)
  weightsX: number[];
  weightsY: number[];
}

// Local planar coordinates (~100 m units) to keep the system well conditioned.
function toLocal(
  latitude: number,
  longitude: number,
  origin: GpsCoordinates,
): MapPosition {
  const unitsPerDegree = 1113.2;
  return {
    x:
      (longitude - origin.longitude) *
      unitsPerDegree *
      Math.cos((origin.latitude * Math.PI) / 180),
    y: (latitude - origin.latitude) * unitsPerDegree,
  };
}

function kernel(a: MapPosition, b: MapPosition): number {
  const r2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  return r2 === 0 ? 0 : r2 * Math.log(r2);
}

// Gaussian elimination with partial pivoting. `rows` is the augmented matrix
// [A | bx by]; returns null when A is singular.
function solve(rows: number[][]): [number[], number[]] | null {
  const n = rows.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    }
    if (Math.abs(rows[pivot][col]) < 1e-9) return null;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c < n + 2; c++) rows[r][c] -= factor * rows[col][c];
    }
  }
  return [
    rows.map((row, i) => row[n] / row[i]),
    rows.map((row, i) => row[n + 1] / row[i]),
  ];
}

function fitSpline(
  points: MapPosition[],
  targets: MapPosition[],
): Spline | null {
  if (points.length < 3) return null;

  const solution = solve([
    ...points.map((p, i) => [
      ...points.map((q) => kernel(p, q)),
      p.x,
      p.y,
      1,
      targets[i].x,
      targets[i].y,
    ]),
    [...points.map((p) => p.x), 0, 0, 0, 0, 0],
    [...points.map((p) => p.y), 0, 0, 0, 0, 0],
    [...points.map(() => 1), 0, 0, 0, 0, 0],
  ]);
  if (!solution) return null;

  return { points, weightsX: solution[0], weightsY: solution[1] };
}

function evaluate(
  { points, weightsX, weightsY }: Spline,
  p: MapPosition,
): MapPosition {
  const basis = [...points.map((q) => kernel(p, q)), p.x, p.y, 1];
  return {
    x: basis.reduce((sum, v, i) => sum + v * weightsX[i], 0),
    y: basis.reduce((sum, v, i) => sum + v * weightsY[i], 0),
  };
}

const METERS_PER_LOCAL_UNIT = 100;

// Scaled-down pixels, also to keep the system well conditioned.
const PIXELS_PER_UNIT = 1000;
const toPixelUnits = (p: MapPosition): MapPosition => ({
  x: p.x / PIXELS_PER_UNIT,
  y: p.y / PIXELS_PER_UNIT,
});

interface Transform {
  origin: GpsCoordinates;
  toPixel: Spline;
  toGround: Spline; // fitted the other way around, so an approximate inverse
}

let cachedTransform: Transform | null = null;

export function initTransform(refs: GpsReference[]): boolean {
  cachedTransform = null;
  if (refs.length === 0) return false;

  const origin = refs[0].gps;
  const ground = refs.map((r) =>
    toLocal(r.gps.latitude, r.gps.longitude, origin),
  );
  const pixels = refs.map((r) => r.pixel);
  const toPixel = fitSpline(ground, pixels);
  const toGround = fitSpline(pixels.map(toPixelUnits), ground);
  if (toPixel && toGround) cachedTransform = { origin, toPixel, toGround };
  return cachedTransform !== null;
}

export function gpsToPixel(
  latitude: number,
  longitude: number,
): MapPosition | null {
  if (!cachedTransform) return null;
  const { origin, toPixel } = cachedTransform;
  return evaluate(toPixel, toLocal(latitude, longitude, origin));
}

// Real position of a point of the map, in meters (x to the east, y to the north)
export function pixelToMeters(p: MapPosition): MapPosition | null {
  if (!cachedTransform) return null;
  const ground = evaluate(cachedTransform.toGround, toPixelUnits(p));
  return {
    x: ground.x * METERS_PER_LOCAL_UNIT,
    y: ground.y * METERS_PER_LOCAL_UNIT,
  };
}

// Real length of a path drawn on the map. Each stretch is measured in short
// steps because the scale of the illustration changes along the way.
export function pathLengthInMeters(path: MapPosition[]): number | null {
  if (!cachedTransform) return null;
  const { toGround } = cachedTransform;
  const stepPixels = 100;

  let meters = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / stepPixels),
    );
    let previous = evaluate(toGround, toPixelUnits(a));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const next = evaluate(
        toGround,
        toPixelUnits({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }),
      );
      meters +=
        Math.hypot(next.x - previous.x, next.y - previous.y) *
        METERS_PER_LOCAL_UNIT;
      previous = next;
    }
  }
  return meters;
}

// Measured on GPS coordinates, never on map pixels: the illustration has no
// constant scale. Equirectangular approximation, exact enough at campus size.
export function distanceInMeters(a: GpsCoordinates, b: GpsCoordinates): number {
  const metersPerDegree = 111_320;
  const dx =
    (b.longitude - a.longitude) *
    metersPerDegree *
    Math.cos((a.latitude * Math.PI) / 180);
  const dy = (b.latitude - a.latitude) * metersPerDegree;
  return Math.hypot(dx, dy);
}
