import type {
  BuildingDef,
  CharacterProfile,
  CollectibleDef,
  DistrictId,
  DistrictInfo,
  MissionDef,
  RadioStation,
  RoadSegment,
  VehicleKind,
} from './types';

export const WORLD_HALF = 280;
export const OCEAN_SIZE = 1800;

export const CHARACTERS: Record<'lucia' | 'jason', CharacterProfile> = {
  lucia: {
    id: 'lucia',
    name: 'Lucia',
    fullName: 'Lucia Caminos',
    role: 'Tactician & Lookout',
    accent: '#ff5e8e',
    jacketColor: 0xe84a72,
    pantsColor: 0x26354d,
    skinColor: 0xc98f6b,
    hairColor: 0x231817,
    topSpeedMult: 1.1,
    armorBonus: 0,
  },
  jason: {
    id: 'jason',
    name: 'Jason',
    fullName: 'Jason Duval',
    role: 'Driver & Smuggler',
    accent: '#2dd4bf',
    jacketColor: 0x1e8f8a,
    pantsColor: 0x5c5342,
    skinColor: 0xdba783,
    hairColor: 0x4b3826,
    topSpeedMult: 1.0,
    armorBonus: 25,
  },
};

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'vice-wave',
    name: 'Vice Wave 104.9',
    genre: 'Sunset Synthwave',
    bpm: 108,
    bassNotes: [110, 110, 87.31, 98],
    leadNotes: [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 440],
    color: '#ff6b9d',
  },
  {
    id: 'keys-drift',
    name: 'Keys Drift 98.3',
    genre: 'Tropical Electro',
    bpm: 118,
    bassNotes: [130.81, 98, 110, 87.31],
    leadNotes: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440, 493.88],
    color: '#2dd4bf',
  },
  {
    id: 'gellhorn-bass',
    name: 'Port Bass 89.7',
    genre: 'Night Drive',
    bpm: 96,
    bassNotes: [73.42, 73.42, 82.41, 65.41],
    leadNotes: [293.66, 329.63, 349.23, 329.63, 293.66, 261.63, 220, 261.63],
    color: '#fbbf24',
  },
];

export const DISTRICTS: DistrictInfo[] = [
  {
    id: 'vice-beach',
    name: 'Vice Beach',
    subtitle: 'Ocean Drive & Art Deco Strip',
    color: '#ff6b9d',
    centerX: 90,
    centerZ: -5,
    bounds: { minX: 46, maxX: 150, minZ: -120, maxZ: 105 },
  },
  {
    id: 'downtown',
    name: 'Vice Downtown',
    subtitle: 'Financial Towers & Central Plaza',
    color: '#a78bfa',
    centerX: -12,
    centerZ: -10,
    bounds: { minX: -66, maxX: 46, minZ: -120, maxZ: 105 },
  },
  {
    id: 'keys',
    name: 'Leonida Keys',
    subtitle: 'Causeway Islands & Smugglers Pier',
    color: '#2dd4bf',
    centerX: 35,
    centerZ: 178,
    bounds: { minX: -65, maxX: 135, minZ: 120, maxZ: 230 },
  },
  {
    id: 'grassrivers',
    name: 'Grassrivers',
    subtitle: 'Wetlands & Cypress Boardwalk',
    color: '#4ade80',
    centerX: -145,
    centerZ: 45,
    bounds: { minX: -225, maxX: -66, minZ: -35, maxZ: 125 },
  },
  {
    id: 'port-gellhorn',
    name: 'Port Gellhorn',
    subtitle: 'Container Harbor & Cargo Yards',
    color: '#fb923c',
    centerX: -145,
    centerZ: -135,
    bounds: { minX: -225, maxX: -66, minZ: -215, maxZ: -35 },
  },
  {
    id: 'kalaga',
    name: 'Ambrosia & Mt. Kalaga',
    subtitle: 'North Highway & Ridge Overlook',
    color: '#facc15',
    centerX: 40,
    centerZ: -185,
    bounds: { minX: -66, maxX: 145, minZ: -250, maxZ: -120 },
  },
  {
    id: 'hole-in-wall',
    name: 'Hole in the Wall',
    subtitle: 'Wild Coast • Mpako River & Coastal Trails',
    color: '#65a765',
    centerX: 225,
    centerZ: 155,
    bounds: { minX: 165, maxX: 280, minZ: 88, maxZ: 224 },
  },
];

export const ROADS: RoadSegment[] = [
  // North-South Avenues
  { axis: 'z', pos: -150, from: -195, to: 100, width: 15 },
  { axis: 'z', pos: -56, from: -200, to: 100, width: 16 },
  { axis: 'z', pos: 28, from: -200, to: 105, width: 16 },
  { axis: 'z', pos: 28, from: 105, to: 150, width: 13, bridge: true }, // Keys Causeway Bridge
  { axis: 'z', pos: 28, from: 150, to: 190, width: 14 },
  { axis: 'z', pos: 88, from: -175, to: 90, width: 15 }, // Ocean Drive

  // East-West Crosstown Streets
  { axis: 'x', pos: -170, from: -165, to: 100, width: 15 }, // Ambrosia / Kalaga Hwy
  { axis: 'x', pos: -90, from: -195, to: 98, width: 15 }, // Harbor Crosstown
  { axis: 'x', pos: 0, from: -195, to: 98, width: 16 }, // Vice Blvd
  { axis: 'x', pos: 82, from: -165, to: 98, width: 15 }, // Bayfront Drive
  { axis: 'x', pos: 178, from: -35, to: 105, width: 14 }, // Leonida Keys Island Road
];

export const LAND_MASSES = [
  // Main peninsula (Port Gellhorn, Ambrosia/Kalaga, Downtown, Vice Beach, Grassrivers)
  { cx: -35, cz: -65, hw: 185, hd: 168, y: 0 },
  // Southern Leonida Keys island chain
  { cx: 35, cz: 178, hw: 88, hd: 36, y: 0 },
  // Keys lighthouse islet
  { cx: 108, cz: 196, hw: 24, hd: 22, y: 0 },
  // Separate Wild Coast island: intentionally separated from the city by ocean
  { cx: 225, cz: 155, hw: 55, hd: 65, y: 0 },
];

export const VEHICLE_SPECS: Record<
  VehicleKind,
  { name: string; maxSpeed: number; accel: number; turnRate: number; hp: number }
> = {
  convertible: {
    name: 'Sunset GT Spyder',
    maxSpeed: 42,
    accel: 24,
    turnRate: 2.3,
    hp: 100,
  },
  coupe: {
    name: 'Banshee Turbo Coupe',
    maxSpeed: 46,
    accel: 27,
    turnRate: 2.15,
    hp: 110,
  },
  pickup: {
    name: 'Gellhorn Rancher 4x4',
    maxSpeed: 33,
    accel: 19,
    turnRate: 1.95,
    hp: 150,
  },
  police: {
    name: 'LPD Interceptor',
    maxSpeed: 43,
    accel: 25,
    turnRate: 2.3,
    hp: 130,
  },
};

export interface ParkedVehicleSpawn {
  kind: VehicleKind;
  color: number;
  x: number;
  z: number;
  heading: number;
}

export const INITIAL_VEHICLES: ParkedVehicleSpawn[] = [
  { kind: 'convertible', color: 0xff5a7a, x: 82, z: 22, heading: 0 },
  { kind: 'coupe', color: 0x16b8c4, x: 82, z: -38, heading: 0 },
  { kind: 'coupe', color: 0xffa62b, x: 18, z: -12, heading: Math.PI / 2 },
  { kind: 'pickup', color: 0x3b6e52, x: -138, z: -115, heading: Math.PI / 2 },
  { kind: 'convertible', color: 0xede6ff, x: 36, z: 168, heading: -Math.PI / 2 },
  { kind: 'pickup', color: 0xc25e36, x: 8, z: -162, heading: Math.PI / 2 },
  { kind: 'coupe', color: 0x2f3444, x: -46, z: 32, heading: 0 },
];

export const BUILDINGS: BuildingDef[] = [
  // === VICE BEACH (Ocean Drive pastel Art Deco hotels — west side of Ocean Drive at x=88) ===
  { x: 64, z: -70, w: 18, d: 22, h: 24, style: 'artdeco', color: 0xffc6b8, accent: 0x2de2e6 },
  { x: 64, z: -42, w: 20, d: 20, h: 20, style: 'artdeco', color: 0xaef2e0, accent: 0xff5e9a },
  { x: 64, z: -18, w: 18, d: 18, h: 17, style: 'artdeco', color: 0xffe4a8, accent: 0x38bdf8 },
  { x: 64, z: 22, w: 20, d: 22, h: 22, style: 'artdeco', color: 0xf7b9d8, accent: 0x2dd4bf },
  { x: 64, z: 48, w: 18, d: 20, h: 19, style: 'artdeco', color: 0xd8f3ff, accent: 0xff8a65 },
  { x: 64, z: 68, w: 18, d: 14, h: 15, style: 'artdeco', color: 0xfff0d4, accent: 0xff5e8e },
  { x: 64, z: -115, w: 20, d: 24, h: 28, style: 'artdeco', color: 0xf9cbd8, accent: 0x67e8f9 },
  { x: 64, z: -140, w: 18, d: 18, h: 21, style: 'artdeco', color: 0xbef5e6, accent: 0xfbbf24 },

  // Lifeguard towers on sandy beach (east of Ocean Drive)
  { x: 120, z: -45, w: 4.5, d: 4.5, h: 6.5, style: 'lifeguard', color: 0x4fd1c5, accent: 0xff6b9d },
  { x: 121, z: 18, w: 4.5, d: 4.5, h: 6.5, style: 'lifeguard', color: 0xffb38a, accent: 0x38bdf8 },
  { x: 120, z: 64, w: 4.5, d: 4.5, h: 6.5, style: 'lifeguard', color: 0xffe596, accent: 0xff5e8e },

  // === VICE DOWNTOWN (Glass skyscrapers & stepped modern towers) ===
  { x: -16, z: -46, w: 24, d: 24, h: 62, style: 'skyscraper', color: 0x3a4d66, accent: 0x60efff },
  { x: -16, z: -22, w: 18, d: 16, h: 40, style: 'skyscraper', color: 0x485870, accent: 0xff7eb3 },
  { x: 8, z: -42, w: 16, d: 20, h: 52, style: 'skyscraper', color: 0x2d435a, accent: 0x5ef2d6 },
  { x: -14, z: 40, w: 24, d: 24, h: 56, style: 'skyscraper', color: 0x414868, accent: 0xffa36c },
  { x: -34, z: 38, w: 14, d: 18, h: 36, style: 'skyscraper', color: 0x56647d, accent: 0x67e8f9 },
  { x: 8, z: 44, w: 16, d: 18, h: 46, style: 'skyscraper', color: 0x354d63, accent: 0xff5e9a },
  { x: -16, z: -130, w: 22, d: 22, h: 44, style: 'skyscraper', color: 0x42516b, accent: 0xfacc15 },
  { x: 8, z: -126, w: 16, d: 18, h: 34, style: 'artdeco', color: 0xe6d4ff, accent: 0xff6b9d },
  { x: -34, z: -128, w: 16, d: 18, h: 29, style: 'artdeco', color: 0xc2e9fb, accent: 0xfb923c },

  // === PORT GELLHORN (Industrial harbor warehouses & shipping containers) ===
  { x: -102, z: -132, w: 28, d: 20, h: 13, style: 'warehouse', color: 0x6d747e, accent: 0xf97316 },
  { x: -102, z: -158, w: 24, d: 14, h: 11, style: 'warehouse', color: 0x5d6570, accent: 0x38bdf8 },
  { x: -188, z: -135, w: 24, d: 26, h: 14, style: 'warehouse', color: 0x686b72, accent: 0xeab308 },
  // Stacked containers
  { x: -182, z: -60, w: 14, d: 6, h: 5.5, style: 'container', color: 0xd94e36, accent: 0xffffff },
  { x: -182, z: -50, w: 14, d: 6, h: 5.5, style: 'container', color: 0x1d7894, accent: 0xffffff },
  { x: -168, z: -56, w: 6, d: 14, h: 8.5, style: 'container', color: 0xe08d28, accent: 0xffffff },
  { x: -116, z: -56, w: 16, d: 6, h: 5.5, style: 'container', color: 0x265985, accent: 0xffffff },
  { x: -116, z: -48, w: 16, d: 6, h: 8.2, style: 'container', color: 0xb8374a, accent: 0xffffff },
  { x: -195, z: -182, w: 16, d: 8, h: 6.2, style: 'container', color: 0x2f855a, accent: 0xffffff },

  // === GRASSRIVERS (Rustic marsh boardwalk houses) ===
  { x: -110, z: 32, w: 12, d: 12, h: 7.5, style: 'bungalow', color: 0xb88b61, accent: 0x4ade80 },
  { x: -182, z: 46, w: 14, d: 12, h: 7, style: 'bungalow', color: 0x9c7b5c, accent: 0x2dd4bf },
  { x: -118, z: 62, w: 11, d: 10, h: 6.5, style: 'bungalow', color: 0xc9b492, accent: 0xf59e0b },

  // === LEONIDA KEYS (Coastal bungalows & Lighthouse landmark) ===
  { x: -12, z: 162, w: 12, d: 10, h: 6.5, style: 'bungalow', color: 0xfde2d2, accent: 0x2dd4bf },
  { x: 4, z: 194, w: 13, d: 11, h: 7, style: 'bungalow', color: 0xd4f4f1, accent: 0xff6b9d },
  { x: 58, z: 160, w: 14, d: 10, h: 6.8, style: 'bungalow', color: 0xfff3c4, accent: 0x38bdf8 },
  { x: 74, z: 194, w: 12, d: 11, h: 6.5, style: 'bungalow', color: 0xfbd3e9, accent: 0xfb923c },
  { x: 110, z: 196, w: 8, d: 8, h: 28, style: 'lighthouse', color: 0xf8fafc, accent: 0xe63946 },

  // === HOLE IN THE WALL (Wild Coast village) ===
  { x: 194, z: 177, w: 10, d: 9, h: 5.8, style: 'bungalow', color: 0xb99a72, accent: 0x5e8060 },
  { x: 214, z: 191, w: 11, d: 9, h: 6.2, style: 'bungalow', color: 0xd0b58b, accent: 0x718b62 },
  { x: 255, z: 181, w: 10, d: 8, h: 5.5, style: 'bungalow', color: 0xa98b68, accent: 0x647b54 },

  // === AMBROSIA & MT. KALAGA (Farmstead barn & silo) ===
  { x: -24, z: -198, w: 18, d: 14, h: 12, style: 'barn', color: 0xa63434, accent: 0xf8fafc },
  { x: -8, z: -198, w: 6.5, d: 6.5, h: 18, style: 'silo', color: 0xbac4cf, accent: 0x64748b },
  { x: 105, z: -195, w: 16, d: 12, h: 11, style: 'barn', color: 0x993d2d, accent: 0xfde68a },
];

export const COLLECTIBLES: CollectibleDef[] = [
  { id: 'c-beach-1', x: 110, z: 8, value: 2500, district: 'vice-beach' },
  { id: 'c-beach-2', x: 110, z: -55, value: 2500, district: 'vice-beach' },
  { id: 'c-down-1', x: -16, z: 0, value: 3000, district: 'downtown' },
  { id: 'c-down-2', x: -46, z: -60, value: 3500, district: 'downtown' },
  { id: 'c-keys-1', x: 96, z: 194, value: 5000, district: 'keys' },
  { id: 'c-keys-2', x: -30, z: 178, value: 4000, district: 'keys' },
  { id: 'c-grass-1', x: -166, z: 38, value: 4000, district: 'grassrivers' },
  { id: 'c-grass-2', x: -128, z: 72, value: 3500, district: 'grassrivers' },
  { id: 'c-port-1', x: -168, z: -135, value: 4500, district: 'port-gellhorn' },
  { id: 'c-port-2', x: -190, z: -82, value: 4500, district: 'port-gellhorn' },
  { id: 'c-kalaga-1', x: 52, z: -206, value: 6000, district: 'kalaga' },
  { id: 'c-kalaga-2', x: -16, z: -210, value: 3500, district: 'kalaga' },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 0,
    chapter: 'Chapter 1',
    title: 'Ocean Drive Drop',
    protagonist: 'lucia',
    district: 'vice-beach',
    briefing: 'Grab the sunset duffel off Ocean Drive, then link up at Downtown Plaza.',
    reward: 15000,
    heatOnStart: 0,
    checkpoints: [
      { x: 88, z: -4, radius: 7, label: 'Ocean Drive Duffel', kind: 'pickup' },
      { x: -10, z: 0, radius: 9, label: 'Downtown Plaza', kind: 'drive' },
    ],
  },
  {
    id: 1,
    chapter: 'Chapter 2',
    title: 'Harbor Manifest',
    protagonist: 'jason',
    district: 'port-gellhorn',
    briefing: 'Hit Port Gellhorn container yard and secure three smuggled manifests.',
    reward: 25000,
    heatOnStart: 1,
    checkpoints: [
      { x: -150, z: -90, radius: 9, label: 'Gate Manifest', kind: 'crate' },
      { x: -168, z: -155, radius: 9, label: 'North Container', kind: 'crate' },
      { x: -105, z: -115, radius: 9, label: 'Dock Office Exit', kind: 'drive' },
    ],
  },
  {
    id: 2,
    chapter: 'Chapter 3',
    title: 'Causeway Run',
    protagonist: 'jason',
    district: 'keys',
    briefing: 'Beat the clock across the Leonida Keys causeway to the lighthouse pier.',
    reward: 35000,
    heatOnStart: 1,
    timeLimitSec: 75,
    checkpoints: [
      { x: 28, z: 82, radius: 10, label: 'Causeway Approach', kind: 'drive' },
      { x: 28, z: 178, radius: 10, label: 'Keys Crossing', kind: 'drive' },
      { x: 96, z: 185, radius: 10, label: 'Lighthouse Drop', kind: 'pickup' },
    ],
  },
  {
    id: 3,
    chapter: 'Chapter 4',
    title: 'Grassrivers Stash',
    protagonist: 'lucia',
    district: 'grassrivers',
    briefing: 'Pull the hidden stash from the marsh boardwalk while dodging patrol heat.',
    reward: 45000,
    heatOnStart: 2,
    checkpoints: [
      { x: -150, z: 32, radius: 9, label: 'Boardwalk Cache', kind: 'pickup' },
      { x: -150, z: 82, radius: 10, label: 'Bayou Exit', kind: 'escape' },
      { x: 88, z: 50, radius: 10, label: 'Vice Beach Safehouse', kind: 'drive' },
    ],
  },
  {
    id: 4,
    chapter: 'Chapter 5',
    title: 'Kalaga Skyline',
    protagonist: 'lucia',
    district: 'kalaga',
    briefing: 'Final score — cross Ambrosia Highway and reach the Mt. Kalaga Overlook.',
    reward: 75000,
    heatOnStart: 3,
    checkpoints: [
      { x: -56, z: -170, radius: 10, label: 'Ambrosia Junction', kind: 'drive' },
      { x: 28, z: -170, radius: 10, label: 'Ridge Switchback', kind: 'drive' },
      { x: 52, z: -206, radius: 11, label: 'Mt. Kalaga Overlook', kind: 'escape' },
    ],
  },
];

// Simple continuous elevation function so Mt. Kalaga rises naturally out of Ambrosia
export function getGroundHeight(x: number, z: number): number {
  const dx = x - 52;
  const dz = z - -206;
  const distSq = dx * dx + dz * dz;
  if (distSq < 46 * 46) {
    const t = 1 - Math.sqrt(distSq) / 46;
    const smooth = t * t * (3 - 2 * t);
    return smooth * 14.5;
  }
  return 0;
}

export function isOnLand(x: number, z: number): boolean {
  // Timber footbridge from the Keys to the offshore Wild Coast island.
  if (x >= 121 && x <= 173 && Math.abs(z - 155) <= 3.2) return true;
  // Bridge connects mainland to Keys
  if (Math.abs(x - 28) <= 8 && z >= 96 && z <= 156) {
    return true;
  }
  for (const m of LAND_MASSES) {
    if (m.cx === 225) {
      const nx = (x - m.cx) / (m.hw - 2);
      const nz = (z - m.cz) / (m.hd - 2);
      if (nx * nx + nz * nz <= 0.88) return true;
      continue;
    }
    if (
      Math.abs(x - m.cx) <= m.hw - 2 &&
      Math.abs(z - m.cz) <= m.hd - 2
    ) {
      return true;
    }
  }
  return false;
}

export function getDistrictAt(x: number, z: number): DistrictInfo {
  for (const d of DISTRICTS) {
    if (
      x >= d.bounds.minX &&
      x <= d.bounds.maxX &&
      z >= d.bounds.minZ &&
      z <= d.bounds.maxZ
    ) {
      return d;
    }
  }
  // Nearest fallback
  let best = DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of DISTRICTS) {
    const dd = (x - d.centerX) ** 2 + (z - d.centerZ) ** 2;
    if (dd < bestDist) {
      bestDist = dd;
      best = d;
    }
  }
  return best;
}

export function getDistrictName(id: DistrictId): string {
  return DISTRICTS.find((d) => d.id === id)?.name ?? 'Leonida';
}

// Traffic waypoint loops matching exact road axes
export const TRAFFIC_LOOPS: Array<Array<{ x: number; z: number }>> = [
  // Ocean Drive + Downtown loop
  [
    { x: 88, z: -86 },
    { x: 88, z: 78 },
    { x: 28, z: 78 },
    { x: 28, z: -86 },
  ],
  // Central Crosstown loop
  [
    { x: -56, z: -86 },
    { x: 28, z: -86 },
    { x: 28, z: 0 },
    { x: -56, z: 0 },
  ],
  // Port & Grassrivers loop
  [
    { x: -150, z: -166 },
    { x: -56, z: -166 },
    { x: -56, z: 78 },
    { x: -150, z: 78 },
  ],
  // Outer North loop
  [
    { x: -56, z: -170 },
    { x: 88, z: -170 },
    { x: 88, z: -90 },
    { x: -56, z: -90 },
  ],
  // Keys shuttle loop
  [
    { x: 28, z: 82 },
    { x: 28, z: 178 },
    { x: 88, z: 178 },
    { x: 28, z: 178 },
  ],
];
