export type CharacterId = 'lucia' | 'jason';

export type GameMode = 'title' | 'playing' | 'paused' | 'wasted' | 'victory';

export type TimeOfDay = 'sunset' | 'noon' | 'night';

export type VehicleKind = 'convertible' | 'coupe' | 'pickup' | 'police';

export type DistrictId =
  | 'vice-beach'
  | 'downtown'
  | 'keys'
  | 'grassrivers'
  | 'port-gellhorn'
  | 'kalaga'
  | 'hole-in-wall';

export interface DistrictInfo {
  id: DistrictId;
  name: string;
  subtitle: string;
  color: string;
  centerX: number;
  centerZ: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface BuildingDef {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: 'artdeco' | 'skyscraper' | 'warehouse' | 'bungalow' | 'barn' | 'silo' | 'lighthouse' | 'lifeguard' | 'container';
  color: number;
  accent: number;
  rotY?: number;
}

export interface RoadSegment {
  axis: 'x' | 'z';
  pos: number; // x if axis='z', z if axis='x'
  from: number;
  to: number;
  width: number;
  bridge?: boolean;
}

export interface MissionCheckpoint {
  x: number;
  z: number;
  radius: number;
  label: string;
  kind: 'pickup' | 'drive' | 'escape' | 'crate';
}

export interface MissionDef {
  id: number;
  chapter: string;
  title: string;
  protagonist: CharacterId;
  district: DistrictId;
  briefing: string;
  reward: number;
  heatOnStart: number;
  heatOnComplete?: number;
  timeLimitSec?: number;
  checkpoints: MissionCheckpoint[];
}

export interface CollectibleDef {
  id: string;
  x: number;
  z: number;
  value: number;
  district: DistrictId;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  fullName: string;
  role: string;
  accent: string;
  jacketColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  topSpeedMult: number;
  armorBonus: number;
}

export interface RadioStation {
  id: string;
  name: string;
  genre: string;
  bpm: number;
  bassNotes: number[];
  leadNotes: number[];
  color: string;
}

export interface HudSnapshot {
  mode: GameMode;
  character: CharacterId;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  cash: number;
  wantedStars: number;
  wantedHeat: number; // 0..1 cooling indicator
  wantedVisible: boolean;
  districtName: string;
  districtId: DistrictId;
  inVehicle: boolean;
  vehicleName: string;
  speedMph: number;
  boostCharge: number; // 0..1
  timeOfDay: TimeOfDay;
  radioIndex: number;
  radioName: string;
  muted: boolean;
  nearbyVehicle: boolean;
  missionIndex: number;
  missionTotal: number;
  missionTitle: string;
  missionChapter: string;
  missionObjective: string;
  missionStep: number;
  missionStepTotal: number;
  missionDistance: number;
  missionTimerSec: number | null;
  completedMissions: number[];
  collectedIds: string[];
  totalCollectibles: number;
  bannerText: string | null;
  bannerSub: string | null;
  bannerTone: 'gold' | 'pink' | 'red' | 'cyan';
  playerX: number;
  playerZ: number;
  playerHeading: number;
  waypointX: number | null;
  waypointZ: number | null;
  waypointLabel: string | null;
  isPoliceChasing: boolean;
  bestRunSec: number | null;
  elapsedSec: number;
}

export interface ControlInputState {
  moveX: number; // -1..1 (right positive)
  moveY: number; // -1..1 (forward positive)
  sprint: boolean;
  brake: boolean;
  action: boolean;
  boost: boolean;
}

export interface SavedProgress {
  cash: number;
  completedMissions: number[];
  collectedIds: string[];
  character: CharacterId;
  timeOfDay: TimeOfDay;
  muted: boolean;
  bestRunSec: number | null;
}

export interface RadarBlip {
  x: number;
  z: number;
  heading?: number;
  kind: 'traffic' | 'police' | 'collectible' | 'mission' | 'waypoint' | 'parked';
}

export interface RadarFrameData {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  wantedStars: number;
  blips: RadarBlip[];
}
