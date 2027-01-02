import type {
  BuildingData,
  GpsCoordinates,
  GpsReference,
  PointOfInterestData,
  RouteEdge,
  RouteNode,
} from '@/types/map';

export const MAP_WIDTH = 10068;
export const MAP_HEIGHT = 6644;

// GPS bounding box for the campus. User outside these bounds = not on campus.
export const CAMPUS_BOUNDS = {
  north: 32.6234,
  south: 32.6185,
  west: -115.401,
  east: -115.392,
} as const;

// Building positions measured manually from the map image.
// IDs match the backend seed order (1-18).
export const BUILDINGS: BuildingData[] = [
  {
    id: 1,
    code: 'B',
    label: 'Edificio B',
    aliases: ['Centro de Información', 'Biblioteca'],
    position: { x: 2926, y: 5677 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 2,
    code: 'L',
    label: 'Edificio L',
    aliases: [
      'Departamento de Ingeniería Industrial',
      'Industrial',
      'Servicio Social',
    ],
    position: { x: 2196, y: 5317 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 3,
    code: 'U',
    label: 'Edificio U',
    aliases: [
      'Departamento de Extraescolares',
      'Extraescolares',
      'Comité Ejecutivo de Sociedad de Alumnos',
      'CESA',
      'Departamento de Planeación, Programación y Presupuestos',
      'Ciencias Básicas',
    ],
    position: { x: 3867, y: 3418 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 4,
    code: 'C',
    label: 'Edificio C',
    aliases: [],
    position: { x: 4560, y: 3661 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 5,
    code: 'G',
    label: 'Edificio G',
    aliases: ['Laboratorio de Cómputo'],
    position: { x: 5063, y: 3291 },
    radius: 110,
    category: 'laboratorio',
  },
  {
    id: 6,
    code: 'I',
    label: 'Edificio I',
    aliases: ['Laboratorio de Ingeniería Industrial', 'Industrial'],
    position: { x: 5862, y: 2936 },
    radius: 110,
    category: 'laboratorio',
  },
  {
    id: 7,
    code: 'J',
    label: 'Edificio J',
    aliases: ['Centro de Lenguas Extranjeras', 'Idiomas', 'Inglés'],
    position: { x: 6365, y: 2291 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 8,
    code: 'F',
    label: 'Edificio F',
    aliases: [
      'Departamento de Ingeniería en Sistemas Computacionales',
      'Sistemas',
    ],
    position: { x: 5206, y: 3936 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 9,
    code: 'E',
    label: 'Edificio E',
    aliases: ['Departamento de Ingeniería Eléctrica', 'Eléctrica'],
    position: { x: 6227, y: 3317 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 10,
    code: 'H',
    label: 'Edificio H',
    aliases: ['Centro de Cómputo'],
    position: { x: 6999, y: 2793 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 11,
    code: 'A',
    label: 'Edificio A',
    aliases: ['Dirección', 'Recursos Financieros'],
    position: { x: 4582, y: 4809 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 12,
    code: 'V',
    label: 'Edificio V',
    aliases: [
      'Servicios Escolares',
      'Desarrollo Académico',
      'División de Estudios Profesionales',
    ],
    position: { x: 5084, y: 4539 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 13,
    code: 'Q',
    label: 'Edificio Q',
    aliases: ['Laboratorio de Química', 'Química'],
    position: { x: 6079, y: 3973 },
    radius: 110,
    category: 'laboratorio',
  },
  {
    id: 14,
    code: 'M',
    label: 'Edificio M',
    aliases: [
      'Departamento de Ingeniería Metal-Mecánica',
      'Materiales',
      'Mecánica',
      'Mecatronica',
    ],
    position: { x: 7079, y: 3709 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 15,
    code: 'X',
    label: 'Edificio X',
    aliases: ['Departamento de Ingeniería Electrónica', 'Electrónica'],
    position: { x: 7693, y: 3090 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 16,
    code: 'D',
    label: 'Edificio D',
    aliases: [
      'Departamento de Ciencias Económico-Administrativas',
      'Contabilidad',
    ],
    position: { x: 5751, y: 4677 },
    radius: 110,
    category: 'edificio',
  },
  {
    id: 17,
    code: 'Nodo',
    label: 'Nodo',
    aliases: ['Jefatura de Gestión, Tecnología y Vinculación', 'Posgrado'],
    position: { x: 9100, y: 2963 },
    radius: 120,
    category: 'otro',
  },
  {
    id: 18,
    code: 'Extra',
    label: 'Extraescolares',
    aliases: [],
    position: { x: 1989, y: 4502 },
    radius: 120,
    category: 'otro',
  },
];

export const POINTS_OF_INTEREST: PointOfInterestData[] = [
  {
    id: 1,
    name: 'Plaza Bicentenario',
    position: { x: 3420, y: 3700 },
    radius: 120,
  },
  {
    id: 2,
    name: 'Cancha Basketball',
    position: { x: 1200, y: 2800 },
    radius: 120,
  },
];

// Route graph, traced on the center line of the walkways drawn on the map.
export const ROUTE_NODES: RouteNode[] = [
  // Main walkway, west to east
  { id: 'm1', position: { x: 3362, y: 4715 } },
  { id: 'm2', position: { x: 4368, y: 4133 } },
  { id: 'm3', position: { x: 4805, y: 3882 } },
  { id: 'm4', position: { x: 5191, y: 3658 } },
  { id: 'm5', position: { x: 5398, y: 3541 } },
  { id: 'm6', position: { x: 6102, y: 3132 } },
  { id: 'm7', position: { x: 6544, y: 2875 } },
  { id: 'm8', position: { x: 6902, y: 2668 } },
  // Loop around U and C
  { id: 'u1', position: { x: 3859, y: 3826 } },
  { id: 'u2', position: { x: 4122, y: 3675 } },
  { id: 'u3', position: { x: 4855, y: 3250 } },
  // Middle walkway, between F and V
  { id: 'c1', position: { x: 3859, y: 5040 } },
  { id: 'c2', position: { x: 4889, y: 4447 } },
  { id: 'c3', position: { x: 4950, y: 4413 } },
  { id: 'c4', position: { x: 5414, y: 4145 } },
  { id: 'c5', position: { x: 5454, y: 4122 } },
  { id: 'c6', position: { x: 5722, y: 3966 } },
  { id: 'c7', position: { x: 6225, y: 3675 } },
  { id: 'c8', position: { x: 6505, y: 3513 } },
  { id: 'c9', position: { x: 7076, y: 3183 } },
  // South walkway, between V and D
  { id: 's1', position: { x: 3440, y: 5795 } },
  { id: 's2', position: { x: 4307, y: 5297 } },
  { id: 's3', position: { x: 4877, y: 4967 } },
  { id: 's4', position: { x: 5325, y: 4710 } },
  { id: 's5', position: { x: 5565, y: 4570 } },
  { id: 's6', position: { x: 5862, y: 4396 } },
  { id: 's7', position: { x: 6332, y: 4128 } },
  { id: 's8', position: { x: 6667, y: 3932 } },
  { id: 's9', position: { x: 6796, y: 4005 } },
  // J to X
  { id: 'e1', position: { x: 6477, y: 2422 } },
  { id: 'e2', position: { x: 6695, y: 2964 } },
  { id: 'e3', position: { x: 7322, y: 3328 } },
  { id: 'e4', position: { x: 7473, y: 3412 } },
  { id: 'e5', position: { x: 7618, y: 3490 } },
  { id: 'e6', position: { x: 8351, y: 3088 } },
  { id: 'e7', position: { x: 8726, y: 3048 } },
  // Inner street, Extraescolares, L and B
  { id: 'r1', position: { x: 2685, y: 4290 } },
  { id: 'r2', position: { x: 3149, y: 4581 } },
  { id: 'x1', position: { x: 2377, y: 4469 } },
  { id: 'b0', position: { x: 3076, y: 5582 } },
  { id: 'l1', position: { x: 2813, y: 5431 } },
  { id: 'l2', position: { x: 2545, y: 5537 } },
  { id: 'l3', position: { x: 2265, y: 5509 } },
  // One node per building, at its marker
  ...BUILDINGS.map((b) => ({
    id: `b${b.id}`,
    position: b.position,
    buildingId: b.id,
  })),
];

function dist(n1: RouteNode, n2: RouteNode): number {
  const dx = n1.position.x - n2.position.x;
  const dy = n1.position.y - n2.position.y;
  return Math.round(Math.sqrt(dx * dx + dy * dy));
}

function edge(from: string, to: string): RouteEdge {
  const n1 = ROUTE_NODES.find((n) => n.id === from)!;
  const n2 = ROUTE_NODES.find((n) => n.id === to)!;
  return { from, to, weight: dist(n1, n2) };
}

// Consecutive nodes of a walkway
function chain(...ids: string[]): RouteEdge[] {
  return ids.slice(1).map((id, i) => edge(ids[i], id));
}

export const ROUTE_EDGES: RouteEdge[] = [
  // Main walkway
  ...chain('m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'),
  // Loop around U and C
  ...chain('m2', 'u1', 'u2', 'u3'),
  // Middle walkway
  ...chain('c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'),
  // South walkway
  ...chain('s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'),
  // J to X, then across the parking to the Nodo
  ...chain('m8', 'e1'),
  ...chain('m7', 'e2', 'c9', 'e3', 'e4', 'e5', 'e6', 'e7'),
  // Cross walkways
  ...chain('m2', 'c2'),
  ...chain('m4', 'c6'),
  ...chain('c4', 's6'),
  ...chain('c7', 's8'),
  // Inner street
  ...chain('x1', 'r1', 'r2', 'm1', 'c1', 's2'),
  // B and L
  ...chain('s1', 'b0', 'l1', 'l2', 'l3'),
  // Building entrances
  edge('b1', 'b0'),
  edge('b2', 'l3'),
  edge('b3', 'u2'),
  edge('b4', 'm3'),
  edge('b5', 'm5'),
  edge('b6', 'm6'),
  edge('b7', 'e1'),
  edge('b8', 'c5'),
  edge('b9', 'c8'),
  edge('b10', 'e2'),
  edge('b11', 's3'),
  edge('b12', 's4'),
  edge('b13', 's7'),
  edge('b14', 's9'),
  edge('b15', 'e3'),
  edge('b16', 's5'),
  edge('b17', 'e7'),
  edge('b18', 'x1'),
  edge('b5', 'u3'),
  edge('b12', 'c3'),
  edge('b14', 'e4'),
];

// Real-world center of each building, read from Google Maps satellite view.
// Keyed by building id.
export const BUILDING_GPS: Record<number, GpsCoordinates> = {
  1: { latitude: 32.6202, longitude: -115.398787 }, // B
  2: { latitude: 32.620833, longitude: -115.398611 }, // L
  3: { latitude: 32.621565, longitude: -115.3965 }, // U
  4: { latitude: 32.621164, longitude: -115.396295 }, // C
  5: { latitude: 32.62113, longitude: -115.395843 }, // G
  6: { latitude: 32.620996, longitude: -115.395368 }, // I
  7: { latitude: 32.621179, longitude: -115.394782 }, // J
  8: { latitude: 32.620734, longitude: -115.396207 }, // F
  9: { latitude: 32.62067, longitude: -115.395374 }, // E
  10: { latitude: 32.620818, longitude: -115.39487 }, // H
  11: { latitude: 32.620314, longitude: -115.397221 }, // A
  12: { latitude: 32.620398, longitude: -115.396588 }, // V
  13: { latitude: 32.620314, longitude: -115.395925 }, // Q
  14: { latitude: 32.620175, longitude: -115.395356 }, // M
  15: { latitude: 32.620437, longitude: -115.394829 }, // X
  16: { latitude: 32.620002, longitude: -115.396471 }, // D
  17: { latitude: 32.620116, longitude: -115.393216 }, // Nodo
  18: { latitude: 32.621886, longitude: -115.397919 }, // Extra
};

// Open areas and unlabeled modules, so the location is also right away from
// the labeled buildings. The
// basketball courts east of H are left out on purpose: the illustration draws
// them north of their real place, and using them would fold the map.
const LANDMARK_REFERENCES: GpsReference[] = [
  // Soccer field, center
  {
    gps: { latitude: 32.622064, longitude: -115.394969 },
    pixel: { x: 5207, y: 2265 },
  },
  // Soccer field, NW corner
  {
    gps: { latitude: 32.622563, longitude: -115.395356 },
    pixel: { x: 4486, y: 2137 },
  },
  // Soccer field, SW corner
  {
    gps: { latitude: 32.621575, longitude: -115.395374 },
    pixel: { x: 5381, y: 2741 },
  },
  // Court next to G
  {
    gps: { latitude: 32.621278, longitude: -115.395562 },
    pixel: { x: 5146, y: 3076 },
  },
  // East parking, west half
  {
    gps: { latitude: 32.619983, longitude: -115.394711 },
    pixel: { x: 7551, y: 4111 },
  },
  // East parking, east half
  {
    gps: { latitude: 32.619983, longitude: -115.394096 },
    pixel: { x: 8390, y: 3608 },
  },
  // Parking south of A
  {
    gps: { latitude: 32.619968, longitude: -115.397221 },
    pixel: { x: 4967, y: 5230 },
  },
  // Parking across from A
  {
    gps: { latitude: 32.620017, longitude: -115.397937 },
    pixel: { x: 4184, y: 5666 },
  },
  // Central parking, north
  {
    gps: { latitude: 32.621229, longitude: -115.397321 },
    pixel: { x: 3597, y: 4279 },
  },
  // Central parking, south
  {
    gps: { latitude: 32.620808, longitude: -115.397321 },
    pixel: { x: 4038, y: 4542 },
  },
  // West baseball field
  {
    gps: { latitude: 32.621589, longitude: -115.399156 },
    pixel: { x: 1080, y: 4995 },
  },
  // North baseball field
  {
    gps: { latitude: 32.622845, longitude: -115.396359 },
    pixel: { x: 2114, y: 2825 },
  },
  // Northeast baseball field
  {
    gps: { latitude: 32.623092, longitude: -115.395216 },
    pixel: { x: 2981, y: 2316 },
  },
  // Dirt lot north of the west field
  {
    gps: { latitude: 32.622845, longitude: -115.398441 },
    pixel: { x: 1421, y: 4111 },
  },
  // CESA modules, east end
  {
    gps: { latitude: 32.621965, longitude: -115.396072 },
    pixel: { x: 3641, y: 2936 },
  },
  // CESA modules, west end
  {
    gps: { latitude: 32.622015, longitude: -115.397256 },
    pixel: { x: 2718, y: 3440 },
  },
  // CESA modules, L-shaped one
  {
    gps: { latitude: 32.621718, longitude: -115.397256 },
    pixel: { x: 3300, y: 3876 },
  },
];

// Control points for the GPS → pixel transform: the map is an illustration that
// is not to scale, so a few points are not enough.
export const GPS_REFERENCE_POINTS: GpsReference[] = [
  ...BUILDINGS.map((b) => ({ gps: BUILDING_GPS[b.id], pixel: b.position })),
  ...LANDMARK_REFERENCES,
];
