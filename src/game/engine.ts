import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CharacterId,
  ControlInputState,
  GameMode,
  HudSnapshot,
  RadarBlip,
  RadarFrameData,
  SavedProgress,
  TimeOfDay,
  VehicleKind,
} from './types';
import {
  BUILDINGS,
  CHARACTERS,
  COLLECTIBLES,
  getDistrictAt,
  getGroundHeight,
  INITIAL_VEHICLES,
  isOnLand,
  LAND_MASSES,
  MISSIONS,
  OCEAN_SIZE,
  RADIO_STATIONS,
  ROADS,
  TRAFFIC_LOOPS,
  VEHICLE_SPECS,
  WORLD_HALF,
} from './worldData';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import {
  createBeacon,
  createBuildingModel,
  createCashPickup,
  createCharacterModel,
  createCypressTree,
  createPalmTree,
  createVehicleModel,
  type CharacterRig,
  type VehicleRig,
} from './models';
import { ProceduralAudio } from './audio';

interface VehicleEntity {
  id: string;
  kind: VehicleKind;
  rig: VehicleRig;
  x: number;
  z: number;
  heading: number;
  speed: number;
  steer: number;
  role: 'parked' | 'player' | 'traffic' | 'police';
  loopIndex?: number;
  loopPoint?: number;
  halfW: number;
  halfL: number;
  color: number;
}

interface PedEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  heading: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Pre-allocated math helpers (zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class LeonidaEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onRadarUpdate: (data: RadarFrameData) => void;
  private onSave: (p: SavedProgress) => void;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextures;
  private audio = new ProceduralAudio();

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private skyMat!: THREE.MeshBasicMaterial;
  private oceanMat!: THREE.MeshStandardMaterial;
  private neonMats: THREE.MeshStandardMaterial[] = [];

  private playerRigs: Record<CharacterId, CharacterRig> = {} as Record<CharacterId, CharacterRig>;
  private activeCharacter: CharacterId = 'lucia';
  private vehicles: VehicleEntity[] = [];
  private peds: PedEntity[] = [];
  private colliders: ColliderBox[] = [];
  private collectibleMeshes = new Map<string, THREE.Group>();
  private particles: Particle[] = [];
  private missionBeacon!: THREE.Group;
  private waypointBeacon!: THREE.Group;

  // Game state
  private mode: GameMode = 'title';
  private timeOfDay: TimeOfDay = 'sunset';
  private playerX = 88;
  private playerZ = 28;
  private playerHeading = Math.PI;
  private playerSpeed = 0;
  private playerStride = 0;
  private activeVehicle: VehicleEntity | null = null;
  private health = 100;
  private armor = 50;
  private cash = 12500;
  private wantedStars = 0;
  private wantedHeat = 0; // 0..1 timer toward cooling a star
  private boostCharge = 1;
  private missionIndex = 0;
  private missionStep = 0;
  private missionTimerSec: number | null = null;
  private completedMissions: number[] = [];
  private collectedIds: string[] = [];
  private waypointX: number | null = null;
  private waypointZ: number | null = null;
  private waypointLabel: string | null = null;
  private elapsedSec = 0;
  private bestRunSec: number | null = null;

  // Feedback
  private shakeAmp = 0;
  private hitstopTimer = 0;
  private bannerText: string | null = null;
  private bannerSub: string | null = null;
  private bannerTone: 'gold' | 'pink' | 'red' | 'cyan' = 'gold';
  private bannerTimer = 0;
  private policePulseTimer = 0;
  private damageCooldown = 0;

  // Inputs
  private keys = new Set<string>();
  private touchInput: ControlInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    brake: false,
    action: false,
    boost: false,
  };
  private camYaw = Math.PI;
  private camCurrentPos = new THREE.Vector3(112, 16, 60);
  private camCurrentLook = new THREE.Vector3(88, 3, 18);

  // Loop
  private frameId = 0;
  private lastTs = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSave: SavedProgress,
    onHudUpdate: (snap: HudSnapshot) => void,
    onRadarUpdate: (data: RadarFrameData) => void,
    onSave: (p: SavedProgress) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onRadarUpdate = onRadarUpdate;
    this.onSave = onSave;
    this.isSoftwareGl = detectSoftwareGl();

    // Hydrate saved state
    this.cash = initialSave.cash;
    this.completedMissions = [...initialSave.completedMissions];
    this.collectedIds = [...initialSave.collectedIds];
    this.activeCharacter = initialSave.character;
    this.timeOfDay = initialSave.timeOfDay;
    this.bestRunSec = initialSave.bestRunSec;
    this.audio.setMuted(initialSave.muted);

    // Jump mission index to first uncompleted chapter
    const nextIdx = MISSIONS.findIndex((m) => !this.completedMissions.includes(m.id));
    this.missionIndex = nextIdx >= 0 ? nextIdx : 0;

    this.initScene();
    this.buildWorld();
    this.spawnEntities();
    this.applyTimeOfDay(this.timeOfDay);
    this.updateMissionBeacon();
    this.bindEvents();

    // Pre-warm shaders once on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTs = performance.now();
    this.emitHud();
    this.loop(this.lastTs);
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd96b78, 0.0028);

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.4, 1400);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    // Keep mobile thermal load predictable while retaining sharper desktop rendering.
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    // XR-class phones benefit more from a stable frame rate than excess pixel fill.
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.0 : 1.75)
    );
    this.renderer.setSize(w, h);
    // Disable real-time shadow-map rendering on touch devices; contact-shadow
    // textures remain, preserving grounding while removing a major GPU cost.
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !isTouchDevice;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment reflections (mandatory for crisp metallic clearcoat cars & glass)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // Sky dome
    this.skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skySunset,
      side: THREE.BackSide,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(950, 28, 16), this.skyMat);
    this.scene.add(sky);

    // 3-point warm/cool coastal lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x3b2c44, 0.9);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffb580, 2.2);
    this.keyLight.position.set(120, 95, -80);
    this.keyLight.castShadow = !isTouchDevice;
    this.keyLight.shadow.mapSize.set(isTouchDevice ? 512 : 1024, isTouchDevice ? 512 : 1024);
    const d = 95;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 360;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x66e3ff, 0.65);
    this.rimLight.position.set(-110, 50, 120);
    this.scene.add(this.rimLight);
  }

  private buildWorld() {
    // 1. Shimmering coastal ocean stretching to horizon
    this.oceanMat = new THREE.MeshStandardMaterial({
      color: 0x107d94,
      roughness: 0.18,
      metalness: 0.35,
    });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(OCEAN_SIZE, OCEAN_SIZE), this.oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.8;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    // 2. Land masses (grass/turf core + golden beach skirts)
    const grassMat = new THREE.MeshStandardMaterial({
      map: this.textures.grass,
      bumpMap: this.textures.grassBump,
      bumpScale: 0.055,
      roughness: 0.92,
      metalness: 0,
    });
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.textures.sand,
      bumpMap: this.textures.sandBump,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0,
    });
    const concMat = new THREE.MeshStandardMaterial({
      map: this.textures.concrete,
      bumpMap: this.textures.concreteBump,
      bumpScale: 0.025,
      roughness: 0.86,
      metalness: 0.05,
    });

    for (const m of LAND_MASSES) {
      if (m.cx === 225) {
        // Irregular shoreline for the Wild Coast island instead of a rectangular slab.
        const outline = [
          [-0.78, -0.25], [-0.62, -0.72], [-0.18, -0.94], [0.34, -0.86],
          [0.76, -0.55], [0.94, -0.12], [0.82, 0.42], [0.48, 0.82],
          [0.02, 0.96], [-0.46, 0.78], [-0.86, 0.42], [-0.98, 0.02],
        ];
        const makeCoastShape = (scale: number) => {
          const shape = new THREE.Shape();
          outline.forEach(([px, pz], index) => {
            const x = px * m.hw * scale;
            const y = -pz * m.hd * scale;
            if (index === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
          });
          shape.closePath();
          const geometry = new THREE.ShapeGeometry(shape, 2);
          geometry.rotateX(-Math.PI / 2);
          return geometry;
        };
        const beach = new THREE.Mesh(makeCoastShape(1.12), sandMat);
        beach.position.set(m.cx, -0.48, m.cz);
        beach.receiveShadow = true;
        this.scene.add(beach);
        const top = new THREE.Mesh(makeCoastShape(0.98), grassMat);
        top.position.set(m.cx, -0.42, m.cz);
        top.receiveShadow = true;
        this.scene.add(top);
        continue;
      }
      // Sandy outer apron
      const beach = new THREE.Mesh(
        new THREE.BoxGeometry(m.hw * 2 + 12, 1.0, m.hd * 2 + 12),
        sandMat
      );
      beach.position.set(m.cx, -0.52, m.cz);
      beach.receiveShadow = true;
      this.scene.add(beach);

      // Turf top slightly offset to avoid Z-fighting
      const top = new THREE.Mesh(new THREE.BoxGeometry(m.hw * 2 - 4, 0.9, m.hd * 2 - 4), grassMat);
      top.position.set(m.cx, -0.45, m.cz);
      top.receiveShadow = true;
      this.scene.add(top);
    }

    // Wild Coast island: Hole in the Wall / esiKhaleni.
    // The broad landmass is deliberately offshore from the city, with a quiet rural feel.
    const coastRock = new THREE.MeshStandardMaterial({ color: 0x786b5c, roughness: 0.96, bumpMap: this.textures.concreteBump, bumpScale: 0.12 });
    const darkRock = new THREE.MeshStandardMaterial({ color: 0x4f5149, roughness: 0.98 });
    const greenCover = new THREE.MeshStandardMaterial({ color: 0x52794b, map: this.textures.grass, bumpMap: this.textures.grassBump, bumpScale: 0.09, roughness: 1 });
    const archBase = new THREE.Group();
    archBase.position.set(238, 0, 112);
    // Two weathered sandstone shoulders and an eroded natural arch.
    const leftShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(9, 1), coastRock);
    leftShoulder.scale.set(1.1, 1.35, 1.5);
    leftShoulder.position.set(-10, 7, 0);
    const rightShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(9, 1), coastRock);
    rightShoulder.scale.set(1.15, 1.55, 1.5);
    rightShoulder.position.set(10, 8, 0);
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(9.2, 3.1, 9, 28), coastRock);
    archRing.scale.set(1.35, 1.08, 0.72);
    archRing.position.set(0, 10.4, 0);
    archRing.castShadow = true;
    archBase.add(leftShoulder, rightShoulder, archRing);
    // Darker weathering bands on the seaward rock face.
    for (let band = 0; band < 3; band++) {
      const layer = new THREE.Mesh(new THREE.TorusGeometry(9.15 + band * 0.18, 0.22, 5, 28), darkRock);
      layer.scale.set(1.35, 1.08, 0.73);
      layer.position.set(0, 10.4 - band * 0.52, 0.18);
      archBase.add(layer);
    }
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(10, 1), greenCover);
    crown.scale.set(1.45, 0.34, 1.5);
    crown.position.set(0, 21.2, 0);
    archBase.add(crown);
    this.scene.add(archBase);
    // Solid side shoulders block vehicles; the central opening remains clear.
    this.colliders.push(
      { minX: 225, maxX: 231, minZ: 105, maxZ: 119 },
      { minX: 245, maxX: 251, minZ: 105, maxZ: 119 }
    );

    // Rolling green coastal headlands, scrub and a small river-mouth channel.
    for (const [hx, hz, sx, sy, sz] of [
      [184, 126, 25, 7, 18], [190, 194, 27, 8, 18],
      [260, 154, 24, 8, 22], [218, 211, 24, 6, 12],
    ]) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), greenCover);
      hill.scale.set(sx, sy, sz);
      hill.position.set(hx, sy * 0.62, hz);
      hill.receiveShadow = true;
      this.scene.add(hill);
    }
    const riverMat = new THREE.MeshStandardMaterial({ color: 0x347f83, roughness: 0.24, metalness: 0.12 });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(16, 56), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.rotation.z = 0.18;
    river.position.set(264, 0.08, 125);
    this.scene.add(river);

    // Narrow timber footbridge links the Leonida Keys to the remote Wild Coast island.
    const timber = new THREE.MeshStandardMaterial({ color: 0x76563a, roughness: 0.94, map: this.textures.concrete, bumpMap: this.textures.concreteBump, bumpScale: 0.035 });
    const footbridge = new THREE.Mesh(new THREE.BoxGeometry(49, 0.42, 4.6), timber);
    footbridge.position.set(147, 0.38, 155);
    footbridge.receiveShadow = true;
    this.scene.add(footbridge);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x59432f, roughness: 0.9 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(49, 0.72, 0.18), railMat);
      rail.position.set(147, 0.92, 155 + side * 2.2);
      this.scene.add(rail);
    }

    // Narrow unpaved tracks instead of city streets.
    const dirtMat = new THREE.MeshStandardMaterial({ color: 0x9a7954, map: this.textures.sand, bumpMap: this.textures.sandBump, bumpScale: 0.045, roughness: 1 });
    const trailPaths = [
      [[176, 0.12, 190], [190, 0.12, 178], [207, 0.12, 165], [220, 0.12, 145], [230, 0.12, 126]],
      [[207, 0.13, 165], [226, 0.13, 176], [247, 0.13, 188], [264, 0.13, 184]],
      [[190, 0.12, 178], [183, 0.12, 154], [190, 0.12, 132]],
    ];
    for (const points of trailPaths) {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const trail = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 1.65, 6, false), dirtMat);
      trail.receiveShadow = true;
      this.scene.add(trail);
    }
    // Low scrub and scattered coastal trees; sparse placement keeps the island open.
    for (const [tx, tz, scale] of [[176, 146, 0.8], [188, 207, 0.72], [208, 216, 0.9], [260, 204, 0.8], [267, 143, 0.75], [196, 112, 0.7], [218, 93, 0.72]]) {
      const shrub = createCypressTree(scale);
      shrub.position.set(tx, 0, tz);
      this.scene.add(shrub);
    }

    // Vice Beach wide golden sand strip on east coast
    const viceSand = new THREE.Mesh(new THREE.PlaneGeometry(46, 250), sandMat);
    viceSand.rotation.x = -Math.PI / 2;
    viceSand.position.set(126, 0.05, -20);
    viceSand.receiveShadow = true;
    this.scene.add(viceSand);

    // Port Gellhorn concrete harbor deck
    const portDeck = new THREE.Mesh(new THREE.PlaneGeometry(148, 175), concMat);
    portDeck.rotation.x = -Math.PI / 2;
    portDeck.position.set(-146, 0.05, -125);
    portDeck.receiveShadow = true;
    this.scene.add(portDeck);

    // Grassrivers shallow turquoise marsh pools
    const marshWaterMat = new THREE.MeshStandardMaterial({
      color: 0x1e8078,
      roughness: 0.22,
      metalness: 0.28,
    });
    const poolCoords = [
      [-178, 22, 34, 24],
      [-126, 68, 30, 22],
      [-182, 74, 28, 26],
    ];
    for (const [px, pz, pw, pd] of poolCoords) {
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), marshWaterMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(px, 0.06, pz);
      this.scene.add(pool);
    }

    // Mt. Kalaga Overlook hill mesh matching getGroundHeight(x, z)
    const hillGeo = new THREE.PlaneGeometry(98, 98, 28, 28);
    hillGeo.rotateX(-Math.PI / 2);
    const posAttr = hillGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const wx = posAttr.getX(i) + 52;
      const wz = posAttr.getZ(i) - 206;
      posAttr.setY(i, getGroundHeight(wx, wz));
    }
    hillGeo.computeVertexNormals();
    const hillMesh = new THREE.Mesh(
      hillGeo,
      new THREE.MeshStandardMaterial({
        color: 0x456e3e,
        roughness: 0.9,
      })
    );
    hillMesh.position.set(52, 0.02, -206);
    hillMesh.receiveShadow = true;
    this.scene.add(hillMesh);

    // Mt. Kalaga wooden overlook deck at peak
    const overlook = new THREE.Mesh(
      new THREE.CylinderGeometry(7, 7.5, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.85 })
    );
    overlook.position.set(52, getGroundHeight(52, -206) + 0.1, -206);
    overlook.receiveShadow = true;
    this.scene.add(overlook);

    // 3. Road network + Leonida Keys Causeway Bridge
    for (const r of ROADS) {
      const len = Math.abs(r.to - r.from);
      const mid = (r.from + r.to) * 0.5;
      const tex = (r.axis === 'z' ? this.textures.roadV : this.textures.roadH).clone();
      tex.needsUpdate = true;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (r.axis === 'z') {
        tex.repeat.set(1, Math.max(1, len / 18));
      } else {
        tex.repeat.set(Math.max(1, len / 18), 1);
      }
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        bumpMap: this.textures.roadBump,
        bumpScale: 0.018,
        roughness: 0.82,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

      const w = r.axis === 'z' ? r.width : len;
      const d = r.axis === 'z' ? len : r.width;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), mat);
      mesh.position.set(r.axis === 'z' ? r.pos : mid, r.bridge ? 0.45 : 0.08, r.axis === 'z' ? mid : r.pos);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      if (r.bridge) {
        // Guardrails + concrete support pillars into the turquoise channel
        const railMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.6 });
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, len), railMat);
          rail.position.set(r.pos + side * (r.width * 0.5 - 0.35), 1.15, mid);
          this.scene.add(rail);
        }
        for (let pz = r.from + 6; pz <= r.to - 6; pz += 14) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4.5, 10), railMat);
          p.position.set(r.pos, -1.7, pz);
          this.scene.add(p);
        }
      }
    }

    // 4. Downtown Central Plaza monument fountain
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 12, 0.3, 24),
      new THREE.MeshStandardMaterial({ color: 0xd8d3cc, roughness: 0.72 })
    );
    plaza.position.set(-10, 0.14, 0);
    this.scene.add(plaza);
    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.8, 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4 })
    );
    fountain.position.set(-10, 0.75, 0);
    this.scene.add(fountain);

    // 5. Buildings + collider boxes
    for (const b of BUILDINGS) {
      const m = createBuildingModel(b, this.textures, this.neonMats);
      this.scene.add(m);
      this.colliders.push({
        minX: b.x - b.w * 0.5 - 0.3,
        maxX: b.x + b.w * 0.5 + 0.3,
        minZ: b.z - b.d * 0.5 - 0.3,
        maxZ: b.z + b.d * 0.5 + 0.3,
      });
    }

    // 6. Iconic Port Gellhorn Gantry Crane
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.45 });
    const crane = new THREE.Group();
    crane.position.set(-206, 0, -108);
    const legGeo = new THREE.BoxGeometry(1.6, 26, 1.6);
    for (const lx of [-6, 6]) {
      for (const lz of [-4, 4]) {
        const leg = new THREE.Mesh(legGeo, craneMat);
        leg.position.set(lx, 13, lz);
        crane.add(leg);
      }
    }
    const boom = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 3.6), craneMat);
    boom.position.set(-4, 25, 0);
    crane.add(boom);
    this.scene.add(crane);

    // 7. Palm trees along Ocean Drive, Vice Blvd, and Leonida Keys
    const palmCoords: Array<[number, number, number]> = [];
    for (let z = -155; z <= 82; z += 22) {
      if (Math.abs(z) < 12 || Math.abs(z - -90) < 12) continue;
      palmCoords.push([99, z, 0.95 + (z & 3) * 0.08]);
      palmCoords.push([77, z + 6, 0.9 + (Math.abs(z) % 3) * 0.08]);
    }
    // Keys palms
    for (const [x, z] of [
      [-24, 158],
      [-4, 198],
      [42, 154],
      [66, 200],
      [92, 165],
      [112, 182],
      [14, 196],
      [-40, 174],
    ]) {
      palmCoords.push([x, z, 0.9 + Math.random() * 0.25]);
    }
    // Downtown palms
    for (const x of [-42, -26, 12, 42]) {
      palmCoords.push([x, 14, 0.95]);
      palmCoords.push([x, -14, 0.95]);
    }
    for (const [px, pz, sc] of palmCoords) {
      const p = createPalmTree(sc, ((px + pz) % 2 === 0 ? 1 : -1) * 0.08);
      p.position.set(px, getGroundHeight(px, pz), pz);
      this.scene.add(p);
    }

    // 8. Cypress & pine trees in Grassrivers and around Mt. Kalaga
    const treeCoords: Array<[number, number]> = [
      [-126, 18],
      [-172, 14],
      [-194, 34],
      [-196, 62],
      [-136, 52],
      [-104, 72],
      [-166, 74],
      [-140, 14],
      [22, -198],
      [34, -220],
      [68, -224],
      [82, -204],
      [64, -184],
      [36, -184],
      [78, -188],
      [44, -230],
    ];
    for (const [tx, tz] of treeCoords) {
      const c = createCypressTree(0.85 + Math.random() * 0.45);
      c.position.set(tx, getGroundHeight(tx, tz), tz);
      this.scene.add(c);
    }

    // 9. Collectibles (Cash briefcases)
    for (const col of COLLECTIBLES) {
      const mesh = createCashPickup();
      mesh.position.set(col.x, getGroundHeight(col.x, col.z), col.z);
      mesh.visible = !this.collectedIds.includes(col.id);
      this.scene.add(mesh);
      this.collectibleMeshes.set(col.id, mesh);
    }

    // 10. Mission & Custom GPS Beacons
    this.missionBeacon = createBeacon(0xffbe3b);
    this.scene.add(this.missionBeacon);

    this.waypointBeacon = createBeacon(0x2dd4bf);
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);
  }

  private spawnEntities() {
    // Protagonists (Lucia & Jason)
    this.playerRigs.lucia = createCharacterModel('lucia', this.textures);
    this.playerRigs.jason = createCharacterModel('jason', this.textures);
    this.scene.add(this.playerRigs.lucia.group);
    this.scene.add(this.playerRigs.jason.group);
    this.syncCharacterVisibility();

    // Parked stealable vehicles
    INITIAL_VEHICLES.forEach((sp, i) => {
      this.addVehicle(`parked-${i}`, sp.kind, sp.color, sp.x, sp.z, sp.heading, 'parked');
    });

    // Moving traffic cars following road loops
    const trafficPalette = [0xf8fafc, 0x3b82f6, 0xf59e0b, 0xec4899, 0x10b981, 0x94a3b8, 0xdc2626];
    const trafficKinds: VehicleKind[] = ['coupe', 'convertible', 'pickup'];
    for (let li = 0; li < TRAFFIC_LOOPS.length; li++) {
      const loop = TRAFFIC_LOOPS[li];
      const count = li === 4 ? 1 : 2;
      for (let k = 0; k < count; k++) {
        const ptIdx = k % loop.length;
        const nextIdx = (ptIdx + 1) % loop.length;
        const a = loop[ptIdx];
        const b = loop[nextIdx];
        const heading = Math.atan2(b.x - a.x, b.z - a.z);
        this.addVehicle(
          `traffic-${li}-${k}`,
          trafficKinds[(li + k) % trafficKinds.length],
          trafficPalette[(li * 2 + k) % trafficPalette.length],
          a.x + (k === 1 ? 3 : -3),
          a.z + (k === 1 ? 3 : -3),
          heading,
          'traffic',
          li,
          nextIdx
        );
      }
    }

    // 3 Police Interceptor cruisers (patrol/chase pool)
    const policeSpawns = [
      [28, -45, 0],
      [-56, 30, Math.PI],
      [-150, -60, 0],
    ];
    policeSpawns.forEach(([px, pz, ph], idx) => {
      this.addVehicle(`police-${idx}`, 'police', 0x141926, px, pz, ph, 'police', idx % 3, 0);
    });

    // Ambient NPC pedestrians strolling Ocean Drive & Downtown sidewalks
    const pedCoords: Array<{ axis: 'x' | 'z'; fixed: number; min: number; max: number }> = [
      { axis: 'z', fixed: 97, min: -80, max: 70 },
      { axis: 'z', fixed: 97, min: -40, max: 80 },
      { axis: 'z', fixed: 79, min: -70, max: 50 },
      { axis: 'x', fixed: 10, min: -45, max: 75 },
      { axis: 'x', fixed: -10, min: -45, max: 75 },
      { axis: 'z', fixed: 38, min: -65, max: 60 },
      // Wild Coast village footpaths (small number of walkers, away from traffic).
      { axis: 'z', fixed: 205, min: 145, max: 195 },
      { axis: 'x', fixed: 184, min: 174, max: 220 },
      { axis: 'z', fixed: -46, min: -75, max: 65 },
      { axis: 'x', fixed: 186, min: -10, max: 75 },
    ];
    pedCoords.forEach((p, i) => {
      const rig = createCharacterModel(i % 2 === 0 ? 'lucia' : 'jason', this.textures);
      rig.group.scale.setScalar(0.96);
      const start = p.min + Math.random() * (p.max - p.min);
      const x = p.axis === 'z' ? p.fixed : start;
      const z = p.axis === 'z' ? start : p.fixed;
      rig.group.position.set(x, 0, z);
      this.scene.add(rig.group);
      this.peds.push({
        rig,
        x,
        z,
        heading: 0,
        axis: p.axis,
        min: p.min,
        max: p.max,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 1.9 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
      });
    });

    // Pooled particle meshes (sparks / dust bursts)
    const pGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    for (let i = 0; i < 40; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
    }
  }

  private addVehicle(
    id: string,
    kind: VehicleKind,
    color: number,
    x: number,
    z: number,
    heading: number,
    role: VehicleEntity['role'],
    loopIndex?: number,
    loopPoint?: number
  ) {
    const rig = createVehicleModel(kind, color, this.textures);
    rig.group.position.set(x, getGroundHeight(x, z), z);
    rig.group.rotation.y = heading;
    this.scene.add(rig.group);
    this.vehicles.push({
      id,
      kind,
      rig,
      x,
      z,
      heading,
      speed: 0,
      steer: 0,
      role,
      loopIndex,
      loopPoint,
      halfW: kind === 'pickup' ? 1.1 : 1.05,
      halfL: kind === 'pickup' ? 2.4 : 2.2,
      color,
    });
  }

  private syncCharacterVisibility() {
    const inCar = Boolean(this.activeVehicle);
    const active = this.playerRigs[this.activeCharacter];
    const inactiveId: CharacterId = this.activeCharacter === 'lucia' ? 'jason' : 'lucia';
    const inactive = this.playerRigs[inactiveId];

    // Explicitly hide both rigs first, then reveal only the active one.
    // This prevents stale visibility from ever rendering two protagonists together.
    this.playerRigs.lucia.group.visible = false;
    this.playerRigs.jason.group.visible = false;

    if (active && inactive) {
      inactive.group.position.copy(active.group.position);
      inactive.group.rotation.copy(active.group.rotation);
    }

    if (!inCar && active) active.group.visible = true;
  }

  private applyTimeOfDay(t: TimeOfDay) {
    this.timeOfDay = t;
    if (t === 'sunset') {
      this.skyMat.map = this.textures.skySunset;
      (this.scene.fog as THREE.FogExp2).color.setHex(0xd46a7a);
      (this.scene.fog as THREE.FogExp2).density = 0.0026;
      this.hemiLight.color.setHex(0x96a8ff);
      this.hemiLight.groundColor.setHex(0x472f46);
      this.hemiLight.intensity = 0.95;
      this.keyLight.color.setHex(0xffb580);
      this.keyLight.intensity = 2.3;
      this.keyLight.position.set(130, 75, -60);
      this.rimLight.color.setHex(0x63e6ff);
      this.rimLight.intensity = 0.7;
      this.oceanMat.color.setHex(0x0f829a);
      this.renderer.toneMappingExposure = 1.08;
      this.neonMats.forEach((m) => (m.emissiveIntensity = 1.6));
    } else if (t === 'noon') {
      this.skyMat.map = this.textures.skyNoon;
      (this.scene.fog as THREE.FogExp2).color.setHex(0xa8dff5);
      (this.scene.fog as THREE.FogExp2).density = 0.0018;
      this.hemiLight.color.setHex(0x9ad8ff);
      this.hemiLight.groundColor.setHex(0x706853);
      this.hemiLight.intensity = 1.15;
      this.keyLight.color.setHex(0xfff5db);
      this.keyLight.intensity = 2.6;
      this.keyLight.position.set(60, 145, 70);
      this.rimLight.color.setHex(0x8be9ff);
      this.rimLight.intensity = 0.45;
      this.oceanMat.color.setHex(0x0ca4c2);
      this.renderer.toneMappingExposure = 1.0;
      this.neonMats.forEach((m) => (m.emissiveIntensity = 0.6));
    } else {
      this.skyMat.map = this.textures.skyNight;
      (this.scene.fog as THREE.FogExp2).color.setHex(0x161430);
      (this.scene.fog as THREE.FogExp2).density = 0.0032;
      this.hemiLight.color.setHex(0x4b4a8c);
      this.hemiLight.groundColor.setHex(0x1b152a);
      this.hemiLight.intensity = 0.65;
      this.keyLight.color.setHex(0xa5b4fc);
      this.keyLight.intensity = 1.05;
      this.keyLight.position.set(-70, 110, -80);
      this.rimLight.color.setHex(0xff5e9a);
      this.rimLight.intensity = 0.9;
      this.oceanMat.color.setHex(0x0a3954);
      this.renderer.toneMappingExposure = 1.16;
      this.neonMats.forEach((m) => (m.emissiveIntensity = 2.4));
    }
    this.skyMat.needsUpdate = true;
    this.persist();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onBlur = () => {
    this.keys.clear();
    this.touchInput = {
      moveX: 0,
      moveY: 0,
      sprint: false,
      brake: false,
      action: false,
      boost: false,
    };
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.audio.unlock();
    const isFresh = !this.keys.has(e.code);
    this.keys.add(e.code);

    if (this.mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && isFresh) {
      this.start();
      return;
    }
    if (!isFresh) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.mode === 'playing') this.pause();
      else if (this.mode === 'paused') this.resume();
    } else if (this.mode === 'playing') {
      if (e.code === 'KeyE') this.toggleVehicle();
      else if (e.code === 'KeyQ') this.switchCharacter();
      else if (e.code === 'KeyT') this.cycleTime();
      else if (e.code === 'KeyR') this.cycleRadio();
      else if (e.code === 'KeyF') this.triggerAction();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // === Public API ===

  public start() {
    this.audio.unlock();
    this.mode = 'playing';
    this.showBanner(
      `${MISSIONS[this.missionIndex].chapter}: ${MISSIONS[this.missionIndex].title}`,
      MISSIONS[this.missionIndex].briefing,
      'gold',
      4.5
    );
    this.emitHud();
  }

  public pause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.emitHud();
    }
  }

  public resume() {
    if (this.mode === 'paused') {
      this.mode = 'playing';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public restart() {
    this.audio.unlock();
    this.activeVehicle = null;
    this.playerX = 88;
    this.playerZ = 28;
    this.playerHeading = Math.PI;
    this.playerSpeed = 0;
    this.health = 100;
    this.armor = 50 + CHARACTERS[this.activeCharacter].armorBonus;
    this.wantedStars = 0;
    this.wantedHeat = 0;
    this.boostCharge = 1;
    this.missionStep = 0;
    this.missionTimerSec = MISSIONS[this.missionIndex].timeLimitSec ?? null;
    this.elapsedSec = 0;
    this.mode = 'playing';
    this.syncCharacterVisibility();
    this.updateMissionBeacon();
    this.showBanner('Back on Ocean Drive', 'Grab the nearest car and chase the beacon.', 'pink', 3.5);
    this.emitHud();
  }

  public setTouchInput(partial: Partial<ControlInputState>) {
    Object.assign(this.touchInput, partial);
  }

  public switchCharacter(explicit?: CharacterId) {
    this.audio.unlock();
    const target: CharacterId = explicit ?? (this.activeCharacter === 'lucia' ? 'jason' : 'lucia');
    if (target === this.activeCharacter) return;
    this.activeCharacter = target;
    const p = CHARACTERS[target];
    this.armor = Math.min(100, Math.max(this.armor, 40 + p.armorBonus));
    this.syncCharacterVisibility();
    this.spawnBurst(this.playerX, 1.4, this.playerZ, target === 'lucia' ? 0xff5e8e : 0x2dd4bf, 10);
    this.audio.playSwitch();
    this.showBanner(p.fullName, p.role, target === 'lucia' ? 'pink' : 'cyan', 2.4);
    this.persist();
    this.emitHud();
  }

  public toggleVehicle() {
    this.audio.unlock();
    if (this.mode !== 'playing') return;
    if (this.activeVehicle) {
      // Exit car onto driver's left side
      const car = this.activeVehicle;
      car.speed *= 0.4;
      car.role = car.kind === 'police' ? 'police' : 'parked';
      const exX = car.x - Math.cos(car.heading) * 2.8;
      const exZ = car.z + Math.sin(car.heading) * 2.8;
      this.playerX = exX;
      this.playerZ = exZ;
      this.playerHeading = car.heading;
      this.activeVehicle = null;
      this.syncCharacterVisibility();
      this.audio.playDoor();
      this.emitHud();
      return;
    }

    // Find closest vehicle within 6.2m
    let best: VehicleEntity | null = null;
    let bestDist = 6.2;
    for (const v of this.vehicles) {
      const dist = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (dist < bestDist) {
        bestDist = dist;
        best = v;
      }
    }
    if (best) {
      if (best.kind === 'police' && this.wantedStars < 2) {
        this.wantedStars = 2;
        this.wantedHeat = 1;
        this.showBanner('Police Cruiser Hijacked', 'Lose the interceptors to clear heat!', 'red', 3.0);
      } else if (best.role === 'traffic' && this.wantedStars === 0) {
        this.wantedStars = 1;
        this.wantedHeat = 1;
      }
      best.role = 'player';
      this.activeVehicle = best;
      this.playerX = best.x;
      this.playerZ = best.z;
      this.playerHeading = best.heading;
      this.syncCharacterVisibility();
      this.audio.playDoor();
      this.emitHud();
    }
  }

  public triggerAction() {
    this.audio.unlock();
    if (this.mode !== 'playing') return;
    if (this.activeVehicle) {
      // Honk / tactical boost burst
      if (this.boostCharge > 0.25) {
        this.activeVehicle.speed = Math.min(
          VEHICLE_SPECS[this.activeVehicle.kind].maxSpeed * 1.45,
          this.activeVehicle.speed + 14
        );
        this.boostCharge = Math.max(0, this.boostCharge - 0.35);
        this.shakeAmp = Math.max(this.shakeAmp, 0.22);
        this.spawnBurst(this.playerX, 0.8, this.playerZ, 0x38bdf8, 8);
        this.audio.playPulse();
      }
    } else {
      // Quick stun/emp pulse that knocks back nearby cops & breaks crates
      this.spawnBurst(this.playerX, 1.2, this.playerZ, 0xffbe3b, 12);
      this.audio.playPulse();
      for (const v of this.vehicles) {
        if (v.kind === 'police') {
          const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
          if (d < 10) {
            v.speed = -8;
            this.shakeAmp = Math.max(this.shakeAmp, 0.25);
          }
        }
      }
    }
  }

  public cycleTime() {
    const order: TimeOfDay[] = ['sunset', 'noon', 'night'];
    const next = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
    this.applyTimeOfDay(next);
    this.emitHud();
  }

  public cycleRadio() {
    this.audio.unlock();
    const next = (this.audio.getRadioIndex() + 1) % (RADIO_STATIONS.length + 1);
    this.audio.setRadioIndex(next);
    const label = next < RADIO_STATIONS.length ? RADIO_STATIONS[next].name : 'Radio Off';
    this.showBanner(label, next < RADIO_STATIONS.length ? RADIO_STATIONS[next].genre : 'Ambient Leonida', 'cyan', 1.8);
    this.emitHud();
  }

  public toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.persist();
    this.emitHud();
  }

  public setWaypoint(x: number | null, z: number | null, label: string | null = null) {
    this.waypointX = x;
    this.waypointZ = z;
    this.waypointLabel = label;
    if (x !== null && z !== null) {
      this.waypointBeacon.visible = true;
      this.waypointBeacon.position.set(x, getGroundHeight(x, z), z);
    } else {
      this.waypointBeacon.visible = false;
    }
    this.emitHud();
  }

  public startChapter(index: number) {
    if (index < 0 || index >= MISSIONS.length) return;
    this.missionIndex = index;
    this.missionStep = 0;
    const m = MISSIONS[index];
    this.missionTimerSec = m.timeLimitSec ?? null;
    if (m.heatOnStart > this.wantedStars) {
      this.wantedStars = m.heatOnStart;
      this.wantedHeat = 1;
    }
    this.updateMissionBeacon();
    this.showBanner(`${m.chapter}: ${m.title}`, m.briefing, 'gold', 4.0);
    if (this.mode === 'paused' || this.mode === 'victory') {
      this.mode = 'playing';
    }
    this.emitHud();
  }

  private showBanner(
    text: string,
    sub: string | null,
    tone: HudSnapshot['bannerTone'],
    duration = 3.0
  ) {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTone = tone;
    this.bannerTimer = duration;
  }

  private persist() {
    this.onSave({
      cash: this.cash,
      completedMissions: this.completedMissions,
      collectedIds: this.collectedIds,
      character: this.activeCharacter,
      timeOfDay: this.timeOfDay,
      muted: this.audio.isMuted(),
      bestRunSec: this.bestRunSec,
    });
  }

  private updateMissionBeacon() {
    const m = MISSIONS[this.missionIndex];
    if (!m || this.completedMissions.includes(m.id) && this.completedMissions.length === MISSIONS.length) {
      this.missionBeacon.visible = false;
      return;
    }
    const cp = m.checkpoints[this.missionStep];
    if (!cp) {
      this.missionBeacon.visible = false;
      return;
    }
    this.missionBeacon.visible = true;
    this.missionBeacon.position.set(cp.x, getGroundHeight(cp.x, cp.z), cp.z);
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.life = 0.38 + Math.random() * 0.25;
      p.maxLife = p.life;
      p.mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 7;
      p.vx = Math.cos(a) * sp;
      p.vy = 2.5 + Math.random() * 5;
      p.vz = Math.sin(a) * sp;
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private resolveBuildingCollision(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let hit = false;
    let nx = x;
    let nz = z;
    for (const b of this.colliders) {
      if (nx + radius > b.minX && nx - radius < b.maxX && nz + radius > b.minZ && nz - radius < b.maxZ) {
        const dl = Math.abs(nx + radius - b.minX);
        const dr = Math.abs(b.maxX - (nx - radius));
        const dt = Math.abs(nz + radius - b.minZ);
        const db = Math.abs(b.maxZ - (nz - radius));
        const minPen = Math.min(dl, dr, dt, db);
        if (minPen === dl) nx = b.minX - radius;
        else if (minPen === dr) nx = b.maxX + radius;
        else if (minPen === dt) nz = b.minZ - radius;
        else nz = b.maxZ + radius;
        hit = true;
      }
    }
    // Keep inside ocean outer bounds
    nx = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, nx));
    nz = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, nz));
    return { x: nx, z: nz, hit };
  }

  private readInput(): { moveX: number; moveY: number; sprint: boolean; brake: boolean; boost: boolean } {
    let mx = this.touchInput.moveX;
    let my = this.touchInput.moveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my -= 1;
    mx = Math.max(-1, Math.min(1, mx));
    my = Math.max(-1, Math.min(1, my));
    const sprint = this.touchInput.sprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const brake = this.touchInput.brake || this.keys.has('Space');
    const boost = this.touchInput.boost || this.keys.has('KeyF');
    return { moveX: mx, moveY: my, sprint, brake, boost };
  }

  private stepSimulation(dt: number, elapsed: number) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Banner countdown
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSub = null;
      }
    }

    // Animate collectibles & beacon
    for (const [id, mesh] of this.collectibleMeshes.entries()) {
      if (!mesh.visible) continue;
      mesh.rotation.y = elapsed * 2.1;
      mesh.position.y = getGroundHeight(mesh.position.x, mesh.position.z) + Math.sin(elapsed * 3.5 + id.length) * 0.25;
    }
    if (this.missionBeacon.visible) {
      const gem = this.missionBeacon.children[2];
      if (gem) {
        gem.rotation.y = elapsed * 2.4;
        gem.position.y = 4.2 + Math.sin(elapsed * 3) * 0.6;
      }
    }

    // Animate pedestrians
    for (const ped of this.peds) {
      ped.phase += dt * ped.speed * 3.6;
      if (ped.axis === 'z') {
        ped.z += ped.dir * ped.speed * dt;
        if (ped.z > ped.max) ped.dir = -1;
        if (ped.z < ped.min) ped.dir = 1;
        ped.heading = ped.dir > 0 ? 0 : Math.PI;
      } else {
        ped.x += ped.dir * ped.speed * dt;
        if (ped.x > ped.max) ped.dir = -1;
        if (ped.x < ped.min) ped.dir = 1;
        ped.heading = ped.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      ped.rig.group.position.set(ped.x, getGroundHeight(ped.x, ped.z), ped.z);
      ped.rig.group.rotation.y = ped.heading;
      const swing = Math.sin(ped.phase) * 0.45;
      ped.rig.leftLeg.rotation.x = swing;
      ped.rig.rightLeg.rotation.x = -swing;
      ped.rig.leftArm.rotation.x = -swing * 0.7;
      ped.rig.rightArm.rotation.x = swing * 0.7;
    }

    // Title screen keeps the world alive while camera sweeps Ocean Drive!
    if (this.mode !== 'playing') {
      this.stepTraffic(dt, elapsed);
      this.stepParticles(dt);
      this.audio.updateContinuous(false, 0, false, 0, elapsed, false);
      return;
    }

    this.elapsedSec += dt;
    this.damageCooldown = Math.max(0, this.damageCooldown - dt);
    const input = this.readInput();

    // Update active player (either driving or on-foot)
    if (this.activeVehicle) {
      this.stepPlayerVehicle(this.activeVehicle, input, dt);
    } else {
      this.stepPlayerOnFoot(input, dt);
    }

    // Traffic & Police AI
    this.stepTraffic(dt, elapsed);
    const nearestCopDist = this.stepPolice(dt, elapsed);

    // Wanted Heat cooling when out of cop sight
    if (this.wantedStars > 0) {
      if (nearestCopDist > 42) {
        this.wantedHeat -= dt * (0.08 / Math.max(1, this.wantedStars * 0.55));
        if (this.wantedHeat <= 0) {
          this.wantedStars = Math.max(0, this.wantedStars - 1);
          this.wantedHeat = this.wantedStars > 0 ? 1 : 0;
          if (this.wantedStars === 0) {
            this.showBanner('Heat Cleared', 'Leonida Patrol lost your trail.', 'cyan', 2.4);
          }
        }
      } else {
        this.wantedHeat = 1;
      }
    }

    // Check collectibles pickup
    for (const col of COLLECTIBLES) {
      if (this.collectedIds.includes(col.id)) continue;
      if (Math.hypot(col.x - this.playerX, col.z - this.playerZ) < (this.activeVehicle ? 4.8 : 2.6)) {
        this.collectedIds.push(col.id);
        this.cash += col.value;
        const mesh = this.collectibleMeshes.get(col.id);
        if (mesh) mesh.visible = false;
        this.spawnBurst(col.x, 1.5, col.z, 0x4ade80, 14);
        this.audio.playPickup();
        this.showBanner(`+$${col.value.toLocaleString()}`, 'Hidden stash collected', 'gold', 2.2);
        this.persist();
      }
    }

    // Check mission checkpoint & timer
    const mission = MISSIONS[this.missionIndex];
    if (mission && !this.completedMissions.includes(mission.id)) {
      if (this.missionTimerSec !== null) {
        this.missionTimerSec -= dt;
        if (this.missionTimerSec <= 0) {
          this.missionTimerSec = mission.timeLimitSec ?? null;
          this.missionStep = 0;
          this.updateMissionBeacon();
          this.showBanner('Time Expired', 'Checkpoint reset — try again!', 'red', 3.0);
        }
      }
      const cp = mission.checkpoints[this.missionStep];
      if (cp) {
        const d = Math.hypot(cp.x - this.playerX, cp.z - this.playerZ);
        if (d < cp.radius) {
          this.missionStep++;
          this.spawnBurst(cp.x, 2.2, cp.z, 0xffbe3b, 16);
          if (this.missionStep >= mission.checkpoints.length) {
            this.completedMissions.push(mission.id);
            this.cash += mission.reward;
            this.wantedStars = 0;
            this.wantedHeat = 0;
            this.audio.playMissionComplete();
            this.showBanner(
              `${mission.chapter} Complete`,
              `+$${mission.reward.toLocaleString()} · ${mission.title}`,
              'gold',
              4.2
            );
            // Advance to next chapter or Victory!
            if (this.completedMissions.length >= MISSIONS.length) {
              if (this.bestRunSec === null || this.elapsedSec < this.bestRunSec) {
                this.bestRunSec = Math.round(this.elapsedSec);
              }
              this.mode = 'victory';
            } else {
              const next = MISSIONS.findIndex((mm) => !this.completedMissions.includes(mm.id));
              if (next >= 0) {
                this.missionIndex = next;
                this.missionStep = 0;
                this.missionTimerSec = MISSIONS[next].timeLimitSec ?? null;
                if (MISSIONS[next].heatOnStart > 0) {
                  this.wantedStars = MISSIONS[next].heatOnStart;
                  this.wantedHeat = 1;
                }
              }
            }
            this.persist();
          } else {
            this.audio.playPickup();
            this.showBanner(
              'Checkpoint Cleared',
              `Next: ${mission.checkpoints[this.missionStep].label}`,
              'cyan',
              2.2
            );
          }
          this.updateMissionBeacon();
        }
      }
    }

    // Clear custom waypoint upon arrival
    if (this.waypointX !== null && this.waypointZ !== null) {
      if (Math.hypot(this.waypointX - this.playerX, this.waypointZ - this.playerZ) < 10) {
        this.setWaypoint(null, null, null);
      }
    }

    // Update particles & continuous audio
    this.stepParticles(dt);
    const speedNorm = this.activeVehicle
      ? Math.min(1, Math.abs(this.activeVehicle.speed) / VEHICLE_SPECS[this.activeVehicle.kind].maxSpeed)
      : 0;
    const sirenStrength = this.wantedStars > 0 ? Math.max(0, 1 - nearestCopDist / 75) : 0;
    this.audio.updateContinuous(
      Boolean(this.activeVehicle),
      speedNorm,
      Boolean(this.activeVehicle && input.boost && this.boostCharge > 0.05),
      sirenStrength,
      elapsed,
      true
    );

    // Health death check
    if (this.health <= 0) {
      this.health = 0;
      this.mode = 'wasted';
      this.audio.playCrash(1.0);
      this.emitHud();
    }
  }

  private stepPlayerOnFoot(
    input: { moveX: number; moveY: number; sprint: boolean },
    dt: number
  ) {
    const profile = CHARACTERS[this.activeCharacter];
    const maxSpeed = (input.sprint ? 12.8 : 7.8) * profile.topSpeedMult;
    const len = Math.hypot(input.moveX, input.moveY);

    if (len > 0.05) {
      // Move relative to current camera facing
      const fx = Math.sin(this.camYaw);
      const fz = Math.cos(this.camYaw);
      const rx = Math.cos(this.camYaw);
      const rz = -Math.sin(this.camYaw);
      const wx = fx * input.moveY - rx * input.moveX;
      const wz = fz * input.moveY - rz * input.moveX;
      const targetHeading = Math.atan2(wx, wz);
      const diff = normalizeAngle(targetHeading - this.playerHeading);
      this.playerHeading += diff * Math.min(1, dt * 12);
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, maxSpeed, 10, dt);

      const nx = this.playerX + (wx / Math.max(0.01, Math.hypot(wx, wz))) * this.playerSpeed * dt;
      const nz = this.playerZ + (wz / Math.max(0.01, Math.hypot(wx, wz))) * this.playerSpeed * dt;
      if (isOnLand(nx, nz)) {
        const col = this.resolveBuildingCollision(nx, nz, 0.7);
        this.playerX = col.x;
        this.playerZ = col.z;
      }
      this.playerStride += dt * this.playerSpeed * 1.6;
    } else {
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, 0, 12, dt);
    }

    const rig = this.playerRigs[this.activeCharacter];
    rig.group.position.set(this.playerX, getGroundHeight(this.playerX, this.playerZ), this.playerZ);
    rig.group.rotation.y = this.playerHeading;
    const amp = Math.min(0.65, this.playerSpeed * 0.055);
    rig.leftLeg.rotation.x = Math.sin(this.playerStride) * amp;
    rig.rightLeg.rotation.x = -Math.sin(this.playerStride) * amp;
    rig.leftArm.rotation.x = -Math.sin(this.playerStride) * amp * 0.75;
    rig.rightArm.rotation.x = Math.sin(this.playerStride) * amp * 0.75;
  }

  private stepPlayerVehicle(
    car: VehicleEntity,
    input: { moveX: number; moveY: number; brake: boolean; boost: boolean },
    dt: number
  ) {
    const spec = VEHICLE_SPECS[car.kind];
    const boosting = input.boost && this.boostCharge > 0.04;
    if (boosting) {
      this.boostCharge = Math.max(0, this.boostCharge - dt * 0.36);
    } else {
      this.boostCharge = Math.min(1, this.boostCharge + dt * 0.14);
    }

    const topSpeed = spec.maxSpeed * (boosting ? 1.38 : 1);
    const accel = spec.accel * (boosting ? 1.45 : 1);

    if (input.moveY > 0.05) {
      car.speed += accel * input.moveY * dt;
    } else if (input.moveY < -0.05) {
      car.speed += accel * 0.78 * input.moveY * dt;
    } else {
      car.speed *= Math.pow(0.28, dt);
    }

    if (input.brake) {
      car.speed *= Math.pow(0.06, dt);
    }

    car.speed = Math.max(-14, Math.min(topSpeed, car.speed));

    const speedFactor = Math.min(1, Math.abs(car.speed) / 8);
    const steerSign = car.speed >= -0.1 ? 1 : -1;
    const driftBonus = input.brake && Math.abs(car.speed) > 10 ? 1.42 : 1.0;
    car.steer = -input.moveX * spec.turnRate * driftBonus * speedFactor * steerSign;
    car.heading += car.steer * dt;

    const nx = car.x + Math.sin(car.heading) * car.speed * dt;
    const nz = car.z + Math.cos(car.heading) * car.speed * dt;

    if (isOnLand(nx, nz)) {
      const col = this.resolveBuildingCollision(nx, nz, 1.85);
      if (col.hit && Math.abs(car.speed) > 9) {
        this.audio.playCrash(Math.min(1, Math.abs(car.speed) / 40));
        this.shakeAmp = Math.max(this.shakeAmp, 0.35);
        this.hitstopTimer = 0.04;
        this.spawnBurst(col.x, 1.0, col.z, 0xfbbf24, 10);
        car.speed *= -0.35;
      }
      car.x = col.x;
      car.z = col.z;
    } else {
      // Soft coastal bounce prevents sinking into ocean
      car.speed *= -0.3;
      this.shakeAmp = Math.max(this.shakeAmp, 0.16);
    }

    // Visual update + wheel spin + suspension roll
    const y = getGroundHeight(car.x, car.z);
    car.rig.group.position.set(car.x, y, car.z);
    car.rig.group.rotation.y = car.heading;
    for (const w of car.rig.wheels) {
      w.rotation.x += car.speed * dt * 2.2;
    }
    car.rig.chassis.rotation.z = THREE.MathUtils.damp(
      car.rig.chassis.rotation.z,
      -input.moveX * Math.min(0.08, Math.abs(car.speed) * 0.0024),
      8,
      dt
    );
    car.rig.brakeMat.emissiveIntensity = input.brake || input.moveY < 0 ? 2.8 : 0.6;

    // Sync player transform to vehicle
    this.playerX = car.x;
    this.playerZ = car.z;
    this.playerHeading = car.heading;
    this.playerSpeed = Math.abs(car.speed);

    // Smooth camera follows car tail
    const targetYaw = car.heading + Math.PI;
    const diff = normalizeAngle(targetYaw - this.camYaw);
    this.camYaw += diff * Math.min(1, dt * 6.5);
  }

  private stepTraffic(dt: number, elapsed: number) {
    for (const v of this.vehicles) {
      if (v.role !== 'traffic' || v.loopIndex === undefined || v.loopPoint === undefined) continue;
      const loop = TRAFFIC_LOOPS[v.loopIndex];
      const target = loop[v.loopPoint];
      const dx = target.x - v.x;
      const dz = target.z - v.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 6) {
        v.loopPoint = (v.loopPoint + 1) % loop.length;
      } else {
        const desiredHeading = Math.atan2(dx, dz);
        const diff = normalizeAngle(desiredHeading - v.heading);
        v.heading += diff * Math.min(1, dt * 4.5);
        v.speed = THREE.MathUtils.damp(v.speed, 13.5, 4, dt);
        v.x += Math.sin(v.heading) * v.speed * dt;
        v.z += Math.cos(v.heading) * v.speed * dt;
      }

      // Collision with player vehicle
      if (this.activeVehicle && this.activeVehicle !== v) {
        const dPlayer = Math.hypot(v.x - this.activeVehicle.x, v.z - this.activeVehicle.z);
        if (dPlayer < 3.6 && Math.abs(this.activeVehicle.speed) > 6) {
          this.audio.playCrash(0.65);
          this.shakeAmp = Math.max(this.shakeAmp, 0.28);
          this.spawnBurst((v.x + this.activeVehicle.x) * 0.5, 1.0, (v.z + this.activeVehicle.z) * 0.5, 0xfbbf24, 9);
          const nx = (v.x - this.activeVehicle.x) / Math.max(0.1, dPlayer);
          const nz = (v.z - this.activeVehicle.z) / Math.max(0.1, dPlayer);
          v.x += nx * 2.1;
          v.z += nz * 2.1;
          this.activeVehicle.speed *= 0.65;
          if (this.wantedStars < 2 && this.mode === 'playing') {
            this.wantedStars = Math.min(5, this.wantedStars + 1);
            this.wantedHeat = 1;
          }
        }
      }

      v.rig.group.position.set(v.x, getGroundHeight(v.x, v.z), v.z);
      v.rig.group.rotation.y = v.heading;
      for (const w of v.rig.wheels) w.rotation.x += v.speed * dt * 2.1;
      v.rig.headMat.emissiveIntensity = this.timeOfDay === 'night' ? 2.4 : 1.0 + Math.sin(elapsed) * 0.05;
    }
  }

  private stepPolice(dt: number, elapsed: number): number {
    this.policePulseTimer += dt;
    let nearest = Infinity;
    const chasing = this.wantedStars > 0 && this.mode === 'playing';
    const flash = Math.floor(elapsed * 8) % 2 === 0;

    for (const v of this.vehicles) {
      if (v.role !== 'police' || v === this.activeVehicle) continue;
      const dist = Math.hypot(this.playerX - v.x, this.playerZ - v.z);
      if (dist < nearest) nearest = dist;

      if (v.rig.sirenRed && v.rig.sirenBlue) {
        v.rig.sirenRed.emissiveIntensity = chasing && flash ? 4.0 : 0.25;
        v.rig.sirenBlue.emissiveIntensity = chasing && !flash ? 4.0 : 0.25;
      }

      if (chasing && dist < 120) {
        const dx = this.playerX - v.x;
        const dz = this.playerZ - v.z;
        const desiredHeading = Math.atan2(dx, dz);
        v.heading += normalizeAngle(desiredHeading - v.heading) * Math.min(1, dt * 3.8);
        const chaseSpeed = 16 + this.wantedStars * 3.2;
        v.speed = THREE.MathUtils.damp(v.speed, chaseSpeed, 4, dt);
        const nx = v.x + Math.sin(v.heading) * v.speed * dt;
        const nz = v.z + Math.cos(v.heading) * v.speed * dt;
        if (isOnLand(nx, nz)) {
          const col = this.resolveBuildingCollision(nx, nz, 1.85);
          v.x = col.x;
          v.z = col.z;
        }
        // Ram damage
        if (dist < (this.activeVehicle ? 3.8 : 2.5) && this.damageCooldown <= 0) {
          const dmg = 10 + this.wantedStars * 2;
          if (this.armor > 0) {
            this.armor = Math.max(0, this.armor - dmg);
          } else {
            this.health = Math.max(0, this.health - dmg);
          }
          this.damageCooldown = 0.85;
          this.shakeAmp = Math.max(this.shakeAmp, 0.36);
          this.hitstopTimer = 0.035;
          this.audio.playCrash(0.8);
          this.spawnBurst(this.playerX, 1.2, this.playerZ, 0xff4466, 10);
          v.speed *= -0.35;
        }
      } else {
        // Gentle idle patrol loop around Vice Ave
        v.heading += dt * 0.25;
        v.speed = THREE.MathUtils.damp(v.speed, 6, 3, dt);
        const nx = v.x + Math.sin(v.heading) * v.speed * dt;
        const nz = v.z + Math.cos(v.heading) * v.speed * dt;
        if (isOnLand(nx, nz)) {
          v.x = nx;
          v.z = nz;
        } else {
          v.heading += Math.PI * 0.6;
        }
      }

      v.rig.group.position.set(v.x, getGroundHeight(v.x, v.z), v.z);
      v.rig.group.rotation.y = v.heading;
      for (const w of v.rig.wheels) w.rotation.x += v.speed * dt * 2.0;
    }

    return nearest;
  }

  private stepParticles(dt: number) {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.life / p.maxLife);
    }
  }

  private updateCamera(dt: number, elapsed: number) {
    if (this.mode === 'title') {
      // Sweeping golden-hour flyover of Vice Beach & Ocean Drive Art Deco strip
      const angle = elapsed * 0.14;
      const cx = 104 + Math.sin(angle) * 28;
      const cz = -10 + Math.cos(angle * 0.85) * 58;
      _v1.set(cx, 20 + Math.sin(angle * 1.4) * 3.5, cz);
      _v2.set(62, 10, cz - 26);
      this.camCurrentPos.lerp(_v1, Math.min(1, dt * 2.2));
      this.camCurrentLook.lerp(_v2, Math.min(1, dt * 2.2));
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    const groundY = getGroundHeight(this.playerX, this.playerZ);
    const inCar = Boolean(this.activeVehicle);
    const distBack = inCar ? 10.8 + Math.min(3.4, this.playerSpeed * 0.08) : 7.6;
    const heightUp = inCar ? 4.8 : 4.2;

    if (!inCar) {
      // Gentle yaw alignment when moving forward
      const targetYaw = this.playerHeading + Math.PI;
      const input = this.readInput();
      if (Math.abs(input.moveY) > 0.3 && Math.abs(input.moveX) < 0.2) {
        this.camYaw += normalizeAngle(targetYaw - this.camYaw) * Math.min(1, dt * 1.2);
      }
    }

    _v1.set(
      this.playerX + Math.sin(this.camYaw) * distBack,
      groundY + heightUp,
      this.playerZ + Math.cos(this.camYaw) * distBack
    );
    _v2.set(this.playerX, groundY + (inCar ? 1.5 : 1.7), this.playerZ);

    this.camCurrentPos.lerp(_v1, Math.min(1, dt * 7.5));
    this.camCurrentLook.lerp(_v2, Math.min(1, dt * 11));

    // Apply decaying camera shake
    let sx = 0;
    let sy = 0;
    if (this.shakeAmp > 0.01) {
      sx = (Math.random() - 0.5) * this.shakeAmp;
      sy = (Math.random() - 0.5) * this.shakeAmp;
      this.shakeAmp *= Math.pow(0.02, dt);
    } else {
      this.shakeAmp = 0;
    }

    this.camera.position.set(this.camCurrentPos.x + sx, this.camCurrentPos.y + sy, this.camCurrentPos.z);
    this.camera.lookAt(this.camCurrentLook);

    // Subtle speed FOV widening
    const targetFov = inCar ? 58 + Math.min(15, this.playerSpeed * 0.32) : 56;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    // Keep key directional shadow frustum centered around player
    this.keyLight.target.position.set(this.playerX, 0, this.playerZ);
    if (this.timeOfDay === 'sunset') {
      this.keyLight.position.set(this.playerX + 110, 72, this.playerZ - 55);
    } else if (this.timeOfDay === 'noon') {
      this.keyLight.position.set(this.playerX + 55, 140, this.playerZ + 65);
    } else {
      this.keyLight.position.set(this.playerX - 60, 100, this.playerZ - 70);
    }
  }

  private emitHud() {
    const dist = getDistrictAt(this.playerX, this.playerZ);
    const mission = MISSIONS[this.missionIndex];
    const cp = mission && !this.completedMissions.includes(mission.id) ? mission.checkpoints[this.missionStep] : null;
    const missionDist = cp ? Math.round(Math.hypot(cp.x - this.playerX, cp.z - this.playerZ)) : 0;

    let nearbyVehicle = false;
    if (!this.activeVehicle) {
      for (const v of this.vehicles) {
        if (Math.hypot(v.x - this.playerX, v.z - this.playerZ) < 6.2) {
          nearbyVehicle = true;
          break;
        }
      }
    }

    const rIdx = this.audio.getRadioIndex();
    this.onHudUpdate({
      mode: this.mode,
      character: this.activeCharacter,
      health: Math.round(this.health),
      maxHealth: 100,
      armor: Math.round(this.armor),
      maxArmor: 100,
      cash: this.cash,
      wantedStars: this.wantedStars,
      wantedHeat: this.wantedHeat,
      wantedVisible: this.wantedStars > 0,
      districtName: dist.name,
      districtId: dist.id,
      inVehicle: Boolean(this.activeVehicle),
      vehicleName: this.activeVehicle ? VEHICLE_SPECS[this.activeVehicle.kind].name : '',
      speedMph: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 2.95) : 0,
      boostCharge: this.boostCharge,
      timeOfDay: this.timeOfDay,
      radioIndex: rIdx,
      radioName: rIdx < RADIO_STATIONS.length ? RADIO_STATIONS[rIdx].name : 'Radio Off',
      muted: this.audio.isMuted(),
      nearbyVehicle,
      missionIndex: this.missionIndex,
      missionTotal: MISSIONS.length,
      missionTitle: mission ? mission.title : 'Free Roam',
      missionChapter: mission ? mission.chapter : 'Leonida',
      missionObjective: cp ? cp.label : 'Explore Leonida & Collect Stashes',
      missionStep: this.missionStep,
      missionStepTotal: mission ? mission.checkpoints.length : 0,
      missionDistance: missionDist,
      missionTimerSec: this.missionTimerSec !== null ? Math.max(0, Math.ceil(this.missionTimerSec)) : null,
      completedMissions: [...this.completedMissions],
      collectedIds: [...this.collectedIds],
      totalCollectibles: COLLECTIBLES.length,
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      bannerTone: this.bannerTone,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      waypointX: this.waypointX,
      waypointZ: this.waypointZ,
      waypointLabel: this.waypointLabel,
      isPoliceChasing: this.wantedStars > 0,
      bestRunSec: this.bestRunSec,
      elapsedSec: Math.round(this.elapsedSec),
    });

    const blips: RadarBlip[] = [];
    for (const v of this.vehicles) {
      if (v === this.activeVehicle) continue;
      if (v.role === 'police') blips.push({ x: v.x, z: v.z, kind: 'police' });
      else if (v.role === 'traffic') blips.push({ x: v.x, z: v.z, kind: 'traffic' });
      else blips.push({ x: v.x, z: v.z, kind: 'parked' });
    }
    for (const c of COLLECTIBLES) {
      if (!this.collectedIds.includes(c.id)) {
        blips.push({ x: c.x, z: c.z, kind: 'collectible' });
      }
    }
    if (cp) {
      blips.push({ x: cp.x, z: cp.z, kind: 'mission' });
    }
    if (this.waypointX !== null && this.waypointZ !== null) {
      blips.push({ x: this.waypointX, z: this.waypointZ, kind: 'waypoint' });
    }
    this.onRadarUpdate({
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      wantedStars: this.wantedStars,
      blips,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private loop = (ts: number) => {
    if (this.disposed) return;
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = ts / 1000;

    this.stepSimulation(dt, elapsed);
    this.updateCamera(dt, elapsed);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.075) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.loop(performance.now()));
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.audio.dispose();
    this.textures.dispose();
    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
