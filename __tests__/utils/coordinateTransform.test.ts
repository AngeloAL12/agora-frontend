import {
  BUILDING_GPS,
  BUILDINGS,
  CAMPUS_BOUNDS,
  GPS_REFERENCE_POINTS,
} from '@/constants/mapData';
import type { MapPosition } from '@/types/map';
import {
  distanceInMeters,
  gpsToPixel,
  initTransform,
  pathLengthInMeters,
} from '@/utils/coordinateTransform';

function nearestBuilding(p: MapPosition): string {
  const distance = (b: (typeof BUILDINGS)[number]) =>
    Math.hypot(b.position.x - p.x, b.position.y - p.y);
  return BUILDINGS.reduce((a, b) => (distance(b) < distance(a) ? b : a)).code;
}

describe('gpsToPixel', () => {
  beforeEach(() => {
    expect(initTransform(GPS_REFERENCE_POINTS)).toBe(true);
  });

  it.each(BUILDINGS.map((b, i) => [b.code, b, GPS_REFERENCE_POINTS[i]]))(
    'places the center of building %s on its marker',
    (_code, building, ref) => {
      const { latitude, longitude } = (ref as (typeof GPS_REFERENCE_POINTS)[0])
        .gps;
      const { position } = building as (typeof BUILDINGS)[0];
      const pixel = gpsToPixel(latitude, longitude)!;

      expect(pixel.x).toBeCloseTo(position.x, 3);
      expect(pixel.y).toBeCloseTo(position.y, 3);
    },
  );

  // Real points at each building that are not the reference points.
  it.each([
    ['G', 32.62112444228933, -115.39584426734908],
    ['L', 32.62081664960056, -115.39860642943313],
    ['J', 32.621167010910185, -115.39477491078955],
    ['H', 32.6208185, -115.3948762],
    ['X', 32.6204216, -115.3948919],
    ['Extra', 32.621886410233344, -115.39791645777757],
    ['A', 32.620234394871936, -115.39720260509587],
    ['Nodo', 32.62009238441384, -115.39321517505978],
  ])('places a real point of building %s on it', (code, lat, lng) => {
    expect(nearestBuilding(gpsToPixel(lat, lng)!)).toBe(code);
  });

  // Points inside open areas, against the center of the drawn area. Each
  // tolerance keeps the point inside the drawing.
  it.each([
    ['soccer field', 32.62202324132407, -115.39502044863302, 5207, 2265, 150],
    [
      'west baseball field',
      32.62166688401749,
      -115.39915377826313,
      1080,
      4995,
      150,
    ],
    [
      'last CESA module',
      32.62196036689214,
      -115.39607366764042,
      3641,
      2936,
      50,
    ],
    [
      'court next to G',
      32.62125337940934,
      -115.39556645091572,
      5146,
      3076,
      150,
    ],
    [
      'southwest parking',
      32.619994543581385,
      -115.39794035686587,
      4184,
      5666,
      150,
    ],
  ])('places a point of the %s inside it', (_name, lat, lng, x, y, max) => {
    const p = gpsToPixel(lat, lng)!;
    expect(Math.hypot(p.x - x, p.y - y)).toBeLessThan(max);
  });

  it('never flips orientation inside the campus bounds', () => {
    const { north, south, east, west } = CAMPUS_BOUNDS;
    const step = 1e-5;
    for (let lat = south; lat <= north; lat += 0.0003) {
      for (let lng = west; lng <= east; lng += 0.0003) {
        const p = gpsToPixel(lat, lng)!;
        const e = gpsToPixel(lat, lng + step)!;
        const n = gpsToPixel(lat + step, lng)!;
        const det = (e.x - p.x) * (n.y - p.y) - (e.y - p.y) * (n.x - p.x);
        expect(det).toBeLessThan(0);
      }
    }
  });
});

describe('initTransform', () => {
  it('rejects too few or collinear references', () => {
    expect(initTransform(GPS_REFERENCE_POINTS.slice(0, 2))).toBe(false);

    const collinear = [0, 1, 2].map((i) => ({
      gps: { latitude: 32.62 + i * 0.001, longitude: -115.39 + i * 0.001 },
      pixel: { x: i, y: i },
    }));
    expect(initTransform(collinear)).toBe(false);
    expect(gpsToPixel(32.62, -115.39)).toBeNull();
  });
});

describe('distanceInMeters', () => {
  // Expected values: haversine distance between the building centers.
  it.each([
    ['L → Nodo', 2, 17, 512],
    ['U → D', 3, 16, 174],
  ])('measures %s on the ground', (_name, from, to, meters) => {
    const d = distanceInMeters(BUILDING_GPS[from], BUILDING_GPS[to]);
    expect(Math.abs(d - meters)).toBeLessThan(2);
  });

  it('is zero at the building itself', () => {
    expect(distanceInMeters(BUILDING_GPS[1], BUILDING_GPS[1])).toBe(0);
  });
});

describe('pathLengthInMeters', () => {
  beforeEach(() => {
    initTransform(GPS_REFERENCE_POINTS);
  });

  it('matches the GPS distance between every pair of buildings', () => {
    for (const a of BUILDINGS) {
      for (const b of BUILDINGS) {
        if (a.id >= b.id) continue;
        const from = BUILDING_GPS[a.id];
        const to = BUILDING_GPS[b.id];
        // The straight line on the ground, drawn on the map.
        const line = Array.from({ length: 41 }, (_, i) => {
          const t = i / 40;
          return gpsToPixel(
            from.latitude + t * (to.latitude - from.latitude),
            from.longitude + t * (to.longitude - from.longitude),
          )!;
        });
        const ratio = pathLengthInMeters(line)! / distanceInMeters(from, to);
        expect(Math.abs(ratio - 1)).toBeLessThan(0.06);
      }
    }
  });

  it('is zero for a single point', () => {
    expect(pathLengthInMeters([{ x: 5000, y: 3000 }])).toBe(0);
  });
});
