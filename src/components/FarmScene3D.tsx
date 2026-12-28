import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANIMAL_FEED_MAP,
  ANIMAL_MAP,
  CROP_MAP,
  FEED_MILL_MAP,
  getFieldGridSize,
  getPenMaxCapacity,
  getPenUnlockCost,
  getPenUnlockLevel,
  getPenYield,
  makePenKey,
  UPGRADES,
} from '../game/catalog';
import {
  AnimatedPropRefs,
  buildAnimalMesh,
  buildBarn,
  buildCottage,
  buildCropMesh,
  buildDecoration,
  buildFeedMillMesh,
  buildFeedTrough,
  buildFenceSegment,
  buildPenIconPost,
  buildPenShelter,
  buildScarecrow,
  buildSilo,
} from '../game/three/models';
import { createFarmTextures } from '../game/three/textures';
import {
  AnimalId,
  CameraPreset,
  DecorationKind,
  FarmSaveState,
  MillId,
  PenIndex,
  PenKey,
  ToolMode,
  WorldPopup,
} from '../game/types';

// Plot layout anchored at north-east corner (beside the top & right country paths)
// so field expansion grows ONLY leftward (west, -X) and downward (south, +Z).
const BASE_CELL_SPACING = 1.18;
const MAX_FIELD_SPAN = 12.6;
const FIELD_EAST_EDGE = -1.38;
const FIELD_NORTH_EDGE = -3.72;
const BASE_CROP_SCALE = 0.56;

function getCellSpacing(gridSize: number): number {
  return Math.min(BASE_CELL_SPACING, MAX_FIELD_SPAN / gridSize);
}

function getFieldBounds(gridSize: number) {
  const spacing = getCellSpacing(gridSize);
  const span = gridSize * spacing;
  const eastEdge = FIELD_EAST_EDGE;
  const westEdge = FIELD_EAST_EDGE - span;
  const northEdge = FIELD_NORTH_EDGE;
  const southEdge = FIELD_NORTH_EDGE + span;
  return {
    spacing,
    span,
    eastEdge,
    westEdge,
    northEdge,
    southEdge,
    centerX: (eastEdge + westEdge) / 2,
    centerZ: (northEdge + southEdge) / 2,
  };
}

export function getPlotWorldPos(
  plotId: number,
  gridSize = 3
): [number, number, number] {
  const row = Math.floor(plotId / gridSize);
  const col = plotId % gridSize;
  const { westEdge, northEdge, spacing } = getFieldBounds(gridSize);
  return [
    westEdge + (col + 0.5) * spacing,
    0,
    northEdge + (row + 0.5) * spacing,
  ];
}

export interface PenSlotLayout {
  key: PenKey;
  animalId: AnimalId;
  penIndex: PenIndex;
  cx: number;
  cz: number;
  w: number;
  d: number;
  padColor: number;
}

// Dedicated Animal Yard on the right side of the farm:
// 6 species × 2 side-by-side pens each = 12 organized fenced pens!
const PEN_W = 4.1;
const PEN_D = 3.7;

export const PEN_SLOTS: PenSlotLayout[] = [
  // Row 0: Chicken (left pair) & Sheep (right pair)
  { key: 'chicken:0', animalId: 'chicken', penIndex: 0, cx: 4.2, cz: -0.8, w: PEN_W, d: PEN_D, padColor: 0x99d160 },
  { key: 'chicken:1', animalId: 'chicken', penIndex: 1, cx: 8.9, cz: -0.8, w: PEN_W, d: PEN_D, padColor: 0x92cb5a },
  { key: 'sheep:0', animalId: 'sheep', penIndex: 0, cx: 14.6, cz: -0.8, w: PEN_W, d: PEN_D, padColor: 0x86c754 },
  { key: 'sheep:1', animalId: 'sheep', penIndex: 1, cx: 19.3, cz: -0.8, w: PEN_W, d: PEN_D, padColor: 0x80c04e },
  // Row 1: Goat (left pair) & Cow (right pair)
  { key: 'goat:0', animalId: 'goat', penIndex: 0, cx: 4.2, cz: 4.1, w: PEN_W, d: PEN_D, padColor: 0x91cc5a },
  { key: 'goat:1', animalId: 'goat', penIndex: 1, cx: 8.9, cz: 4.1, w: PEN_W, d: PEN_D, padColor: 0x8bc554 },
  { key: 'cow:0', animalId: 'cow', penIndex: 0, cx: 14.6, cz: 4.1, w: PEN_W, d: PEN_D, padColor: 0x7ec24d },
  { key: 'cow:1', animalId: 'cow', penIndex: 1, cx: 19.3, cz: 4.1, w: PEN_W, d: PEN_D, padColor: 0x78bb47 },
  // Row 2: Peacock (left pair) & Pig (right pair)
  { key: 'peacock:0', animalId: 'peacock', penIndex: 0, cx: 4.2, cz: 9.0, w: PEN_W, d: PEN_D, padColor: 0x7ac787 },
  { key: 'peacock:1', animalId: 'peacock', penIndex: 1, cx: 8.9, cz: 9.0, w: PEN_W, d: PEN_D, padColor: 0x73bf80 },
  { key: 'pig:0', animalId: 'pig', penIndex: 0, cx: 14.6, cz: 9.0, w: PEN_W, d: PEN_D, padColor: 0xa2c86a },
  { key: 'pig:1', animalId: 'pig', penIndex: 1, cx: 19.3, cz: 9.0, w: PEN_W, d: PEN_D, padColor: 0x9abf63 },
];

export const PEN_SLOT_MAP: Record<PenKey, PenSlotLayout> = Object.fromEntries(
  PEN_SLOTS.map((s) => [s.key, s])
) as Record<PenKey, PenSlotLayout>;

const HAY_DAY_POLAR = 0.72; // Fixed high overhead tilt (~49° above ground plane)
const _hdY = Math.cos(HAY_DAY_POLAR);
const _hdZ = Math.sin(HAY_DAY_POLAR);

function overheadPreset(
  tx: number,
  tz: number,
  distance: number
): { pos: [number, number, number]; target: [number, number, number] } {
  return {
    pos: [tx, +(distance * _hdY).toFixed(2), +(tz + distance * _hdZ).toFixed(2)],
    target: [tx, 0, tz],
  };
}

export interface MillSlotLayout {
  millId: MillId;
  cx: number;
  cz: number;
}

// Dedicated Feed Mill Yard far to the LEFT (-X) of the crop plots
// Even at max 12x12 crop expansion (westEdge = -13.98), there is a wide grassy buffer!
const MILL_YARD_CX = -22.2;
const MILL_YARD_CZ = 2.4;
const MILL_YARD_W = 8.4;
const MILL_YARD_D = 10.6;

export const MILL_SLOTS: MillSlotLayout[] = [
  { millId: 'chicken_mill', cx: -24.1, cz: 0.0 },
  { millId: 'sheep_goat_mill', cx: -20.3, cz: 0.0 },
  { millId: 'pig_peacock_mill', cx: -24.1, cz: 4.8 },
  { millId: 'cow_mill', cx: -20.3, cz: 4.8 },
];

export const MILL_SLOT_MAP: Record<MillId, MillSlotLayout> = Object.fromEntries(
  MILL_SLOTS.map((s) => [s.millId, s])
) as Record<MillId, MillSlotLayout>;

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: overheadPreset(0.4, 2.2, 39),
  fields: overheadPreset(-6.4, 1.4, 18),
  pasture: overheadPreset(11.75, 4.1, 25),
  market: overheadPreset(2.8, -5.8, 19),
  mills: overheadPreset(MILL_YARD_CX, MILL_YARD_CZ, 20),
};

// Reusable scratch math objects (zero GC in render loop)
const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const _zenithDay = new THREE.Color(0x2d8ff5);
const _horizonDay = new THREE.Color(0xcff4ff);
const _zenithSunset = new THREE.Color(0x524b9e);
const _horizonSunset = new THREE.Color(0xffb380);
const _zenithNight = new THREE.Color(0x131d3d);
const _horizonNight = new THREE.Color(0x334770);
const _zenithRain = new THREE.Color(0x546e85);
const _horizonRain = new THREE.Color(0xa6becf);

const _curZenith = new THREE.Color();
const _curHorizon = new THREE.Color();
const _fogCol = new THREE.Color();

interface FarmScene3DProps {
  state: FarmSaveState;
  selectedTool: ToolMode;
  decorateKind: DecorationKind | null;
  decorateRemoveMode: boolean;
  decorateRotation: number;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  popups: WorldPopup[];
  onPlotClick: (
    plotId: number,
    worldPos: [number, number, number],
    swipeMode?: 'plant' | 'harvest'
  ) => void;
  onPenClick: (animalId: AnimalId, penIndex: PenIndex, worldPos: [number, number, number]) => void;
  onPenIconClick: (animalId: AnimalId, penIndex: PenIndex, worldPos: [number, number, number]) => void;
  onMillClick: (millId: MillId, worldPos: [number, number, number]) => void;
  onBarnClick: () => void;
  onPlaceDecoration: (kind: DecorationKind, x: number, z: number, rotY: number) => void;
  onRemoveDecoration: (decId: string) => void;
  onExpandField: (worldPos: [number, number, number]) => void;
}

interface FloatingLabelItem {
  key: string;
  x: number;
  y: number;
  text: string;
  kind:
    | 'ready_crop'
    | 'ready_animal'
    | 'feed_animal'
    | 'pen_icon'
    | 'mill'
    | 'ready_mill'
    | 'locked'
    | 'expand'
    | 'barn'
    | 'info'
    | 'popup';
  tone?: WorldPopup['tone'];
  plotId?: number;
  animalId?: AnimalId;
  penIndex?: PenIndex;
  millId?: MillId;
  arrowDir?: 'west' | 'south';
}

type HoveredTarget =
  | null
  | { type: 'plot'; id: number }
  | { type: 'pen'; animalId: AnimalId; penIndex: PenIndex }
  | { type: 'pen_icon'; animalId: AnimalId; penIndex: PenIndex }
  | { type: 'mill'; millId: MillId }
  | { type: 'expand'; arrowDir: 'west' | 'south' }
  | { type: 'barn' };

interface AnimalActor {
  instanceId: string;
  animalId: AnimalId;
  penIndex: PenIndex;
  mesh: THREE.Group;
  readyRing: THREE.Mesh;
  goalX: number;
  goalZ: number;
  waitTimer: number;
  hopPhase: number;
}

interface ButterflyActor {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
  height: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface SkyBird {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
  height: number;
}

function buildGhibliCloud(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xfffdf7 });
  const shadeMat = new THREE.MeshBasicMaterial({ color: 0xe3eff7 });
  [
    [0, 0, 0, 2.2],
    [-1.8, -0.3, 0.2, 1.55],
    [1.9, -0.25, -0.1, 1.65],
    [-0.9, 0.85, -0.2, 1.45],
    [0.95, 0.72, 0.25, 1.38],
  ].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(x, y, z);
    group.add(puff);
  });
  const belly = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 2.6), shadeMat);
  belly.position.y = -0.95;
  group.add(belly);
  return group;
}

export function FarmScene3D({
  state,
  selectedTool,
  decorateKind,
  decorateRemoveMode,
  decorateRotation,
  cameraPreset,
  cameraTrigger,
  popups,
  onPlotClick,
  onPenClick,
  onPenIconClick,
  onMillClick,
  onBarnClick,
  onPlaceDecoration,
  onRemoveDecoration,
  onExpandField,
}: FarmScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [labels, setLabels] = useState<FloatingLabelItem[]>([]);

  const stateRef = useRef(state);
  const selectedToolRef = useRef(selectedTool);
  const decorateKindRef = useRef(decorateKind);
  const decorateRemoveRef = useRef(decorateRemoveMode);
  const decorateRotRef = useRef(decorateRotation);
  const popupsRef = useRef(popups);
  const seenPopupsRef = useRef<Set<string>>(new Set());
  const callbacksRef = useRef({
    onPlotClick,
    onPenClick,
    onPenIconClick,
    onMillClick,
    onBarnClick,
    onPlaceDecoration,
    onRemoveDecoration,
    onExpandField,
  });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    selectedToolRef.current = selectedTool;
  }, [selectedTool]);
  useEffect(() => {
    decorateKindRef.current = decorateKind;
  }, [decorateKind]);
  useEffect(() => {
    decorateRemoveRef.current = decorateRemoveMode;
  }, [decorateRemoveMode]);
  useEffect(() => {
    decorateRotRef.current = decorateRotation;
  }, [decorateRotation]);
  useEffect(() => {
    popupsRef.current = popups;
  }, [popups]);
  useEffect(() => {
    callbacksRef.current = {
      onPlotClick,
      onPenClick,
      onPenIconClick,
      onMillClick,
      onBarnClick,
      onPlaceDecoration,
      onRemoveDecoration,
      onExpandField,
    };
  }, [
    onPlotClick,
    onPenClick,
    onPenIconClick,
    onMillClick,
    onBarnClick,
    onPlaceDecoration,
    onRemoveDecoration,
    onExpandField,
  ]);

  const pendingCameraRef = useRef<{
    pos: [number, number, number];
    target: [number, number, number];
  } | null>(null);

  useEffect(() => {
    if (cameraTrigger === 0) return;
    pendingCameraRef.current = CAMERA_PRESETS[cameraPreset];
  }, [cameraPreset, cameraTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcff0ff);
    scene.fog = new THREE.FogExp2(0xcff0ff, 0.0095);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const textures = createFarmTextures(renderer.capabilities.getMaxAnisotropy());
    const propRefs: AnimatedPropRefs = {
      windmillSails: [],
      weatherVanes: [],
      lanternBulbs: [],
      windowMaterials: [],
      smokePuffs: [],
    };

    // Custom GLSL Anime Sky Dome with lush gradient!
    const skyUniforms = {
      uZenith: { value: _zenithDay.clone() },
      uHorizon: { value: _horizonDay.clone() },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(125, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uHorizon;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
            vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    scene.add(skyDome);

    // Puffy drifting Studio Ghibli clouds!
    const clouds: { group: THREE.Group; speed: number; baseZ: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const c = buildGhibliCloud();
      const s = 0.85 + (i % 3) * 0.38;
      c.scale.setScalar(s);
      const startX = -38 + i * 11;
      const startZ = -34 + (i % 3) * 14;
      c.position.set(startX, 17 + (i % 4) * 3.2, startZ);
      scene.add(c);
      clouds.push({ group: c, speed: 0.75 + (i % 3) * 0.35, baseZ: startZ });
    }

    // Camera
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 220);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new MapControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enableRotate = false;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.minDistance = 11;
    controls.maxDistance = 50;
    controls.minPolarAngle = HAY_DAY_POLAR;
    controls.maxPolarAngle = HAY_DAY_POLAR;
    controls.minAzimuthAngle = 0;
    controls.maxAzimuthAngle = 0;
    controls.panSpeed = 1.05;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.addEventListener('start', () => {
      pendingCameraRef.current = null;
    });

    // Bright vivid anime daylight rig
    const hemiLight = new THREE.HemisphereLight(0xf0fbff, 0x7fd44a, 1.18);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7dc, 1.82);
    sunLight.position.set(16, 26, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -32;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    // Ground meadow with toon shading
    const groundMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      map: textures.grass,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(125, 48), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant anime rolling Zagros hills & snowy peaks
    const hillMat1 = new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0x62b352 });
    const hillMat2 = new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0x729ea8 });
    const snowMat = new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0xf7fbff });

    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dist = 42 + (i % 3) * 11;
      const h = 9 + (i % 4) * 5;
      const r = 14 + (i % 3) * 4.5;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 8),
        dist > 48 ? hillMat2 : hillMat1
      );
      peak.position.set(Math.cos(ang) * dist, h * 0.4 - 1, Math.sin(ang) * dist);
      peak.rotation.y = i * 0.7;
      scene.add(peak);

      if (dist > 48) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.38, 8), snowMat);
        cap.position.set(peak.position.x, peak.position.y + h * 0.31, peak.position.z);
        cap.rotation.y = peak.rotation.y;
        scene.add(cap);
      }
    }

    // Lush swaying InstancedMesh grass tufts across the meadow!
    const grassCount = 240;
    const tuftGeo = new THREE.ConeGeometry(0.11, 0.48, 4);
    tuftGeo.translate(0, 0.24, 0);
    const tuftMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0x90d957,
    });
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
    grassInst.frustumCulled = false;
    const grassData: { x: number; z: number; scale: number; phase: number }[] = [];
    for (let i = 0; i < grassCount; i++) {
      const ang = (i * 2.399) % (Math.PI * 2);
      const rad = 6.5 + Math.sqrt(i / grassCount) * 20;
      const gx = Math.cos(ang) * rad;
      const gz = Math.sin(ang) * rad;
      // Skip plot grid center & barn footprint
      if (gx > -11.6 && gx < 0.2 && gz > -5.2 && gz < 6.4) continue;
      if (gx > -2.5 && gx < 7.0 && gz > -11.0 && gz < -4.2) continue;
      grassData.push({ x: gx, z: gz, scale: 0.75 + (i % 5) * 0.16, phase: i * 0.45 });
    }
    grassInst.count = grassData.length;
    scene.add(grassInst);

    // Outer storybook tree grove (widened around both the 12-pen animal yard and left feed mill yard)
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + 0.12;
      if (Math.sin(ang) > 0.78 && Math.abs(Math.cos(ang)) < 0.45) continue;
      const dist = 33 + (i % 3) * 3.0;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (tx < -17.0 && tz > -6.0 && tz < 11.0) continue;
      const tree = buildDecoration(i % 3 === 0 ? 'apple_tree' : 'pine_tree', textures, propRefs);
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(0.88 + (i % 5) * 0.1);
      tree.rotation.y = i * 1.1;
      scene.add(tree);
    }

    // Country paths
    const pathMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      map: textures.pathDirt,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const addPathStrip = (x: number, z: number, w: number, d: number) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), pathMat);
      p.position.set(x, 0.02, z);
      p.receiveShadow = true;
      scene.add(p);
    };
    // Main farm road + top walkway connecting barn, fields, animals & feed mills
    addPathStrip(0.2, 2.2, 2.3, 21.0);
    addPathStrip(1.2, -4.4, 16.0, 2.2);
    // Dedicated Animal Yard inner walkways between the 6 species pairs
    addPathStrip(11.75, 4.1, 1.5, 14.5);
    addPathStrip(11.75, 1.65, 20.5, 1.0);
    addPathStrip(11.75, 6.55, 20.5, 1.0);
    // Connecting northern side path leading safely to the left-side Feed Mill Yard (clear of west expansion arrow!)
    addPathStrip(-13.8, -4.4, 17.5, 1.6);
    addPathStrip(MILL_YARD_CX, -1.6, 1.6, 5.2);

    // Sparkling Anime Pond with Lily Pads, Pink Lotus & Pulsing Ripples! (Positioned north-east of pens)
    const pondBank = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.3, 0.14, 24),
      new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, map: textures.stone })
    );
    pondBank.position.set(14.6, 0.04, -6.8);
    pondBank.scale.set(1.08, 1, 0.78);
    pondBank.receiveShadow = true;
    scene.add(pondBank);

    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.62, 2.62, 0.16, 24),
      new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, map: textures.water })
    );
    pondWater.position.set(14.6, 0.06, -6.8);
    pondWater.scale.set(1.08, 1, 0.78);
    scene.add(pondWater);

    const rippleRing1 = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    rippleRing1.rotation.x = -Math.PI / 2;
    rippleRing1.position.set(14.2, 0.16, -6.6);
    scene.add(rippleRing1);

    const rippleRing2 = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.4, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    rippleRing2.rotation.x = -Math.PI / 2;
    rippleRing2.position.set(15.4, 0.16, -7.1);
    scene.add(rippleRing2);

    // Lily pads & pink lotus flowers
    [
      [13.6, -6.4],
      [15.5, -6.6],
      [14.8, -7.4],
    ].forEach(([lx, lz], i) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.04, 14, 1, false, 0.2, Math.PI * 1.85),
        new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0x4fb348 })
      );
      pad.position.set(lx, 0.16, lz);
      pad.rotation.y = i * 1.5;
      scene.add(pad);
      if (i % 2 === 0) {
        const lotus = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.22, 6),
          new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0xff8ab8 })
        );
        lotus.rotation.x = Math.PI;
        lotus.position.set(lx, 0.28, lz);
        scene.add(lotus);
      }
    });

    // Hero Buildings + Scarecrow
    const barnGroup = buildBarn(textures, propRefs);
    barnGroup.position.set(1.6, 0, -7.8);
    barnGroup.traverse((c) => {
      c.userData.interactType = 'barn';
    });
    scene.add(barnGroup);

    const silo = buildSilo(textures);
    silo.position.set(-3.2, 0, -8.2);
    scene.add(silo);

    const cottage = buildCottage(textures, propRefs);
    cottage.position.set(-9.4, 0, -7.8);
    cottage.rotation.y = 0.28;
    scene.add(cottage);

    const scarecrow = buildScarecrow(textures);
    scarecrow.position.set(-15.8, 0, -2.5);
    scarecrow.rotation.y = Math.PI / 2 - 0.2;
    scene.add(scarecrow);

    // Dedicated Feed Mill Yard on the LEFT side (-X) far from crop plots
    const millYardGroup = new THREE.Group();
    millYardGroup.position.set(MILL_YARD_CX, 0, MILL_YARD_CZ);

    // Cobblestone terrace pad + wooden edge curb
    const millCurb = new THREE.Mesh(
      new THREE.BoxGeometry(MILL_YARD_W + 0.45, 0.08, MILL_YARD_D + 0.45),
      new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0x7d512c })
    );
    millCurb.position.y = 0.04;
    millCurb.receiveShadow = true;
    millYardGroup.add(millCurb);

    const millPad = new THREE.Mesh(
      new THREE.BoxGeometry(MILL_YARD_W, 0.1, MILL_YARD_D),
      new THREE.MeshToonMaterial({
        gradientMap: textures.toonRamp,
        map: textures.stone,
        color: 0xe6dfd1,
      })
    );
    millPad.position.y = 0.05;
    millPad.receiveShadow = true;
    millYardGroup.add(millPad);

    // Charming low timber perimeter fences around west, south, and back corners
    const yhw = MILL_YARD_W / 2;
    const yhd = MILL_YARD_D / 2;
    [-yhd * 0.52, yhd * 0.52].forEach((fz) => {
      const f = buildFenceSegment(textures, 4.6);
      f.position.set(-yhw + 0.08, 0.06, fz);
      f.rotation.y = Math.PI / 2;
      millYardGroup.add(f);
    });
    [-yhw * 0.5, yhw * 0.5].forEach((fx) => {
      const fSouth = buildFenceSegment(textures, 3.6);
      fSouth.position.set(fx, 0.06, yhd - 0.08);
      millYardGroup.add(fSouth);
    });
    [-2.5, 2.5].forEach((fx) => {
      const fNorth = buildFenceSegment(textures, 2.6);
      fNorth.position.set(fx, 0.06, -yhd + 0.08);
      millYardGroup.add(fNorth);
    });

    // Decorative hay bales in the yard corner
    const yardHay1 = buildDecoration('hay_bale', textures, propRefs);
    yardHay1.position.set(-3.1, 0.1, 4.5);
    yardHay1.rotation.y = 0.4;
    yardHay1.scale.setScalar(0.82);
    millYardGroup.add(yardHay1);

    const yardLantern = buildDecoration('lantern', textures, propRefs);
    yardLantern.position.set(3.65, 0.1, -4.6);
    millYardGroup.add(yardLantern);

    // Festive anime pennant arch at the Feed Mill Yard north entrance!
    const archPostMat = new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0x7a4a24 });
    [-1.4, 1.4].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.75, 8), archPostMat);
      post.position.set(px, 1.42, -yhd + 0.08);
      post.castShadow = true;
      millYardGroup.add(post);
    });
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 0.14), archPostMat);
    crossbar.position.set(0, 2.72, -yhd + 0.08);
    millYardGroup.add(crossbar);
    const millFlagCols = [0xff6b81, 0xffd84d, 0x56d97e, 0x5ec2ff, 0xff9f43, 0xc38cff];
    for (let i = 0; i < 6; i++) {
      const fl = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.36, 3),
        new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: millFlagCols[i] })
      );
      fl.rotation.x = Math.PI;
      fl.position.set(-1.1 + i * 0.44, 2.48, -yhd + 0.08);
      millYardGroup.add(fl);
    }

    scene.add(millYardGroup);

    // 4 Interactive 3D Feed Mill Machines
    const millPickTargets: THREE.Object3D[] = [];
    const millVisuals = {} as Record<
      MillId,
      {
        root: THREE.Group;
        spinner: THREE.Object3D | null;
        steam: THREE.Object3D | null;
        grain: THREE.Object3D | null;
        readyStar: THREE.Object3D | null;
        highlightRing: THREE.Mesh;
        popScale: number;
      }
    >;
    const millHitMat = new THREE.MeshBasicMaterial({ visible: false });

    MILL_SLOTS.forEach((slot) => {
      const mesh = buildFeedMillMesh(slot.millId, textures);
      mesh.position.set(slot.cx, 0.1, slot.cz);
      scene.add(mesh);

      const highlightRing = new THREE.Mesh(
        new THREE.RingGeometry(1.48, 1.76, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffdf59,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        })
      );
      highlightRing.rotation.x = -Math.PI / 2;
      highlightRing.position.set(slot.cx, 0.12, slot.cz);
      highlightRing.visible = false;
      scene.add(highlightRing);

      const hitBox = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.1, 2.75), millHitMat);
      hitBox.position.set(slot.cx, 1.55, slot.cz);
      hitBox.userData = { interactType: 'mill', millId: slot.millId };
      scene.add(hitBox);
      millPickTargets.push(hitBox);

      millVisuals[slot.millId] = {
        root: mesh,
        spinner: mesh.getObjectByName('millSpinner') ?? null,
        steam: mesh.getObjectByName('millSteam') ?? null,
        grain: mesh.getObjectByName('millGrain') ?? null,
        readyStar: mesh.getObjectByName('millReadyStar') ?? null,
        highlightRing,
        popScale: 1,
      };
    });

    // Dedicated Animal Yard: 12 Fenced Pens (6 species × 2 pens each)
    const penPickTargets: THREE.Object3D[] = [];
    const penIconPickTargets: THREE.Object3D[] = [];
    const penVisuals = {} as Record<
      PenKey,
      {
        pad: THREE.Mesh;
        unlockedGroup: THREE.Group;
        lockedGroup: THREE.Group;
        troughGrain: THREE.Object3D | null;
        highlightRing: THREE.Mesh;
        padColor: number;
      }
    >;

    const hitPlaneMat = new THREE.MeshBasicMaterial({
      visible: false,
    });
    const stakeMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0xa07f5e,
    });
    const lockedPadColor = 0xb9c99e;

    PEN_SLOTS.forEach((slot) => {
      const { key, animalId, penIndex, cx, cz, w, d, padColor } = slot;
      const penGroup = new THREE.Group();
      penGroup.position.set(cx, 0, cz);

      // Pen ground pad
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.04, d),
        new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: padColor })
      );
      pad.position.y = 0.02;
      pad.receiveShadow = true;
      penGroup.add(pad);

      // Unlocked fence, shelter, trough & pig mud puddle
      const unlockedGroup = new THREE.Group();
      const hw = w / 2;
      const hd = d / 2;
      const backLen = w / 2 - 0.02;
      [-hw / 2, hw / 2].forEach((fx) => {
        const f = buildFenceSegment(textures, backLen);
        f.position.set(fx, 0, -hd);
        unlockedGroup.add(f);
      });
      // Front wall with entrance gap
      [-hw / 2 - 0.22, hw / 2 + 0.22].forEach((fx) => {
        const f = buildFenceSegment(textures, 1.32);
        f.position.set(fx, 0, hd);
        unlockedGroup.add(f);
      });
      // Side walls
      const sideLen = d / 2 - 0.02;
      [-hd / 2, hd / 2].forEach((fz) => {
        const fl = buildFenceSegment(textures, sideLen);
        fl.position.set(-hw, 0, fz);
        fl.rotation.y = Math.PI / 2;
        unlockedGroup.add(fl);
        const fr = buildFenceSegment(textures, sideLen);
        fr.position.set(hw, 0, fz);
        fr.rotation.y = Math.PI / 2;
        unlockedGroup.add(fr);
      });

      const shelter = buildPenShelter(textures, animalId);
      shelter.scale.setScalar(0.86);
      shelter.position.set(w * 0.22, 0, -d * 0.23);
      unlockedGroup.add(shelter);

      const trough = buildFeedTrough(textures, false);
      trough.scale.setScalar(0.86);
      trough.position.set(-w * 0.24, 0, d * 0.25);
      unlockedGroup.add(trough);
      const troughGrain = trough.getObjectByName('troughGrain') ?? null;

      if (animalId === 'pig') {
        const mud = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.68, 0.035, 16),
          new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: 0x7d573b })
        );
        mud.position.set(-w * 0.18, 0.045, -d * 0.1);
        mud.scale.set(1.25, 1, 0.85);
        unlockedGroup.add(mud);
      }
      penGroup.add(unlockedGroup);

      // Subtle empty-slot corner stakes shown BEFORE unlocking the pen
      const lockedGroup = new THREE.Group();
      [
        [-hw + 0.18, -hd + 0.18],
        [hw - 0.18, -hd + 0.18],
        [-hw + 0.18, hd - 0.18],
        [hw - 0.18, hd - 0.18],
      ].forEach(([sx, sz]) => {
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.45, 8), stakeMat);
        stake.position.set(sx, 0.225, sz);
        lockedGroup.add(stake);
      });
      penGroup.add(lockedGroup);

      // Illustrated portrait medallion post at front-right corner — clickable for upgrade & buying animals!
      const iconUrl = ANIMAL_MAP[animalId].imageUrl;
      if (iconUrl) {
        const iconPost = buildPenIconPost(textures, iconUrl);
        iconPost.scale.setScalar(0.95);
        iconPost.position.set(w * 0.43, 0, d * 0.5 + 0.08);
        iconPost.rotation.y = -0.18;
        iconPost.traverse((child) => {
          child.userData.interactType = 'pen_icon';
          child.userData.animalId = animalId;
          child.userData.penIndex = penIndex;
        });
        penGroup.add(iconPost);

        // Generous invisible hit sphere around the portrait medallion for easy tapping on mobile & desktop
        const iconHit = new THREE.Mesh(
          new THREE.SphereGeometry(0.78, 10, 10),
          hitPlaneMat
        );
        iconHit.position.set(w * 0.43, 1.35, d * 0.5 + 0.14);
        iconHit.userData = { interactType: 'pen_icon', animalId, penIndex };
        penGroup.add(iconHit);
        penIconPickTargets.push(iconHit, iconPost);
      }

      // Subtle hover/ready highlight ring
      const highlightRing = new THREE.Mesh(
        new THREE.RingGeometry(Math.min(w, d) * 0.42, Math.min(w, d) * 0.48, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffdf59,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      highlightRing.rotation.x = -Math.PI / 2;
      highlightRing.position.y = 0.09;
      highlightRing.visible = false;
      penGroup.add(highlightRing);

      // Invisible hit box for clicking/hovering
      const hitBox = new THREE.Mesh(new THREE.BoxGeometry(w, 1.5, d), hitPlaneMat);
      hitBox.position.y = 0.75;
      hitBox.userData = { interactType: 'pen', animalId, penIndex };
      penGroup.add(hitBox);
      penPickTargets.push(hitBox);

      scene.add(penGroup);
      penVisuals[key] = {
        pad,
        unlockedGroup,
        lockedGroup,
        troughGrain,
        highlightRing,
        padColor,
      };
    });

    // 135 Floating Pink Sakura / Spring Blossom Petals covering mills, fields & animal yard!
    const petalCount = 135;
    const petalGeo = new THREE.PlaneGeometry(0.22, 0.14);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xffb8d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalMesh.frustumCulled = false;
    const petalSeeds = Array.from({ length: petalCount }, (_, i) => ({
      x: ((i * 13.7) % 56) - 30,
      y: ((i * 0.9) % 14) + 1.2,
      z: ((i * 17.3) % 32) - 15,
      phase: i * 0.65,
      speed: 0.95 + (i % 4) * 0.25,
    }));
    scene.add(petalMesh);

    // 48 Golden Twinkling Spring Sparkle Motes floating gently across the sunlit farm!
    const moteCount = 48;
    const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xfff08a,
      transparent: true,
      opacity: 0.92,
    });
    const moteMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    moteMesh.frustumCulled = false;
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
      x: ((i * 11.3) % 54) - 29,
      y: 0.9 + (i % 6) * 0.85,
      z: ((i * 7.9) % 28) - 13,
      phase: i * 1.15,
    }));
    scene.add(moteMesh);

    // 12 Fluttering Multi-Colored Anime Butterflies across mills, fields & animals!
    const butterflies: ButterflyActor[] = [];
    const bfColors = [0xffde3b, 0xff70b0, 0x5cd6ff, 0xff9438, 0xc780ff, 0x72f295];
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const wm = new THREE.MeshBasicMaterial({
        color: bfColors[i % bfColors.length],
        side: THREE.DoubleSide,
      });
      const wingL = new THREE.Mesh(new THREE.CircleGeometry(0.22, 6), wm);
      wingL.position.x = -0.12;
      wingL.rotation.x = Math.PI / 2;
      const wingR = new THREE.Mesh(new THREE.CircleGeometry(0.22, 6), wm);
      wingR.position.x = 0.12;
      wingR.rotation.x = Math.PI / 2;
      g.add(wingL, wingR);
      scene.add(g);
      const zone = i % 3;
      butterflies.push({
        group: g,
        wingL,
        wingR,
        centerX:
          zone === 0
            ? -22.2 + ((i % 4) - 1.5) * 1.8
            : zone === 1
              ? -6.5 + ((i % 4) - 1.5) * 2.2
              : 10.5 + ((i % 4) - 1.5) * 3.2,
        centerZ: zone === 0 ? 2.2 + (i % 2) * 2.2 : zone === 1 ? 1.0 + (i % 2) * 2.8 : 2.5 - (i % 2) * 3.5,
        radius: 1.5 + (i % 3) * 0.75,
        speed: 0.9 + (i % 4) * 0.24,
        phase: i * 1.3,
        height: 1.55 + (i % 3) * 0.5,
      });
    }

    // 5 Soaring Anime White Sky Birds gliding gracefully overhead!
    const skyBirds: SkyBird[] = [];
    const birdMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const bg = new THREE.Group();
      const wingGeo = new THREE.PlaneGeometry(0.85, 0.26);
      wingGeo.translate(-0.42, 0, 0);
      const wL = new THREE.Mesh(wingGeo, birdMat);
      const wR = new THREE.Mesh(wingGeo, birdMat);
      wR.scale.x = -1;
      bg.add(wL, wR);
      scene.add(bg);
      skyBirds.push({
        group: bg,
        wingL: wL,
        wingR: wR,
        centerX: -12 + i * 7,
        centerZ: -4 + (i % 2) * 6,
        radius: 14 + i * 2.6,
        speed: 0.28 + (i % 3) * 0.06,
        phase: i * 1.4,
        height: 15.5 + (i % 3) * 2.2,
      });
    }

    // Instanced 3D rain drops
    const rainCount = 260;
    const rainGeo = new THREE.BoxGeometry(0.045, 0.9, 0.045);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.65,
    });
    const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    rainMesh.frustumCulled = false;
    rainMesh.visible = false;
    const rainSeeds = Array.from({ length: rainCount }, (_, i) => ({
      x: ((i * 19.3) % 34) - 17,
      z: ((i * 23.7) % 34) - 17,
      y: (i * 1.7) % 18,
      speed: 14 + (i % 5) * 2.2,
    }));
    scene.add(rainMesh);

    // Magical 3D anime burst particles + expanding ring shockwave on every action!
    const burstParticles: BurstParticle[] = [];
    const shockRings: ShockRing[] = [];
    const burstGeo = new THREE.OctahedronGeometry(0.18, 0);
    const shockGeo = new THREE.RingGeometry(0.38, 0.56, 22);
    const spawnBurst = (wx: number, wy: number, wz: number, tone: WorldPopup['tone']) => {
      const col =
        tone === 'gold'
          ? 0xffe44d
          : tone === 'water'
            ? 0x6ce0ff
            : tone === 'green'
              ? 0x7eff6e
              : 0xffffff;
      const mat = new THREE.MeshBasicMaterial({ color: col });
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(burstGeo, mat);
        m.position.set(wx, wy, wz);
        scene.add(m);
        const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.35;
        const spd = 2.0 + Math.random() * 2.6;
        burstParticles.push({
          mesh: m,
          vx: Math.cos(ang) * spd,
          vy: 3.3 + Math.random() * 2.6,
          vz: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.72 + Math.random() * 0.28,
        });
      }
      const ringMat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const ring = new THREE.Mesh(shockGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(wx, Math.max(0.24, wy - 0.55), wz);
      scene.add(ring);
      shockRings.push({ mesh: ring, life: 0, maxLife: 0.48 });
    };

    // Dynamic Compact Happy Farm (مەزرەعە سەعیدە) Grid: 8x8 -> 9x9 -> 10x10
    const plotDryMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      map: textures.soilDry,
    });
    const plotWetMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      map: textures.soilWet,
    });
    const plotLockedMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0x75b048,
    });
    const borderMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0x7d512c,
    });
    const readyBorderMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0xffd147,
      emissive: 0xc98a12,
      emissiveIntensity: 0.55,
    });
    const fieldPadMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0x5c9b37,
    });
    const sharedBorderGeo = new THREE.BoxGeometry(1.14, 0.14, 1.14);
    const sharedSoilGeo = new THREE.BoxGeometry(1.02, 0.18, 1.02);

    const initBounds = getFieldBounds(8);
    const fieldPad = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), fieldPadMat);
    fieldPad.position.set(initBounds.centerX, 0.03, initBounds.centerZ);
    fieldPad.receiveShadow = true;
    scene.add(fieldPad);

    interface PlotVisual {
      id: number;
      group: THREE.Group;
      soil: THREE.Mesh;
      border: THREE.Mesh;
      cropAnchor: THREE.Group;
      cropSignature: string;
      popScale: number;
    }

    const plotGridGroup = new THREE.Group();
    scene.add(plotGridGroup);
    const plotVisuals: PlotVisual[] = [];
    const plotPickTargets: THREE.Object3D[] = [];
    let currentGridSize = 0;
    let currentCellScale = 1;

    const getCurGridSize = (plotCount: number) =>
      Math.max(3, Math.round(Math.sqrt(plotCount)) || 3);

    const hoverRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe875,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.8, 4),
      hoverRingMat
    );
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.rotation.z = Math.PI / 4;
    hoverRing.position.y = 0.21;
    hoverRing.visible = false;
    scene.add(hoverRing);

    const rebuildPlotGrid = (gridSize: number) => {
      if (gridSize === currentGridSize) return;
      currentGridSize = gridSize;

      const spacing = getCellSpacing(gridSize);
      currentCellScale = spacing / BASE_CELL_SPACING;

      plotGridGroup.clear();
      plotVisuals.length = 0;
      plotPickTargets.length = 0;

      const bounds = getFieldBounds(gridSize);
      const padSpan = bounds.span + 0.52;
      fieldPad.position.set(bounds.centerX, 0.03, bounds.centerZ);
      fieldPad.scale.set(padSpan, 1, padSpan);
      hoverRing.scale.setScalar(currentCellScale);

      const total = gridSize * gridSize;
      for (let id = 0; id < total; id++) {
        const [px, , pz] = getPlotWorldPos(id, gridSize);
        const group = new THREE.Group();
        group.position.set(px, 0, pz);

        const border = new THREE.Mesh(sharedBorderGeo, borderMat);
        border.position.y = 0.07;
        border.scale.set(currentCellScale, 1, currentCellScale);
        border.receiveShadow = true;
        group.add(border);

        const soil = new THREE.Mesh(sharedSoilGeo, plotDryMat);
        soil.position.y = 0.09;
        soil.scale.set(currentCellScale, 1, currentCellScale);
        soil.receiveShadow = true;
        soil.userData = { interactType: 'plot', plotId: id };
        group.add(soil);
        plotPickTargets.push(soil);

        const cropAnchor = new THREE.Group();
        cropAnchor.position.y = 0.18;
        cropAnchor.scale.setScalar(BASE_CROP_SCALE * currentCellScale);
        group.add(cropAnchor);

        plotGridGroup.add(group);
        plotVisuals.push({
          id,
          group,
          soil,
          border,
          cropAnchor,
          cropSignature: '',
          popScale: 1,
        });
      }
    };

    rebuildPlotGrid(getCurGridSize(stateRef.current.plots.length));

    // Outward 3D Expansion Arrows right on the soil field edges (East +X & South +Z)
    const fieldExpandDef = UPGRADES.find((u) => u.id === 'field_size')!;
    const expandPickTargets: THREE.Object3D[] = [];
    const arrowPadMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0xfff5d6,
    });
    const arrowRimMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0x7d512c,
    });
    const arrowBodyMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0x52c42a,
      emissive: 0x1b5e0c,
      emissiveIntensity: 0.25,
    });
    const arrowGoldMat = new THREE.MeshToonMaterial({
      gradientMap: textures.toonRamp,
      color: 0xffd447,
      emissive: 0x996306,
      emissiveIntensity: 0.35,
    });
    const arrowOutlineMat = new THREE.MeshBasicMaterial({
      color: 0x332419,
      side: THREE.BackSide,
    });

    interface ExpandArrowVisual {
      dir: 'west' | 'south';
      root: THREE.Group;
      spinner: THREE.Group;
      glowRing: THREE.Mesh;
      baseX: number;
      baseZ: number;
    }

    const createExpandArrow = (dir: 'west' | 'south'): ExpandArrowVisual => {
      const root = new THREE.Group();

      // Subtle round ground disc marker right on the edge of the soil
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.11, 18), arrowRimMat);
      rim.position.y = 0.055;
      rim.receiveShadow = true;
      root.add(rim);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.13, 18), arrowPadMat);
      disc.position.y = 0.07;
      disc.receiveShadow = true;
      root.add(disc);

      // Soft pulsing ring underneath
      const glowRing = new THREE.Mesh(
        new THREE.RingGeometry(0.58, 0.72, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffe46b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      );
      glowRing.rotation.x = -Math.PI / 2;
      glowRing.position.y = 0.11;
      root.add(glowRing);

      // Chunky outward-pointing 3D arrow (local +X is outward direction)
      const spinner = new THREE.Group();
      spinner.position.y = 0.48;

      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.28), arrowBodyMat);
      shaft.position.set(-0.14, 0, 0);
      shaft.castShadow = true;
      spinner.add(shaft);
      const shaftOut = new THREE.Mesh(shaft.geometry, arrowOutlineMat);
      shaftOut.position.copy(shaft.position);
      shaftOut.scale.set(1.08, 1.16, 1.14);
      spinner.add(shaftOut);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.54, 4), arrowGoldMat);
      head.rotation.z = -Math.PI / 2;
      head.rotation.x = Math.PI / 4;
      head.position.set(0.36, 0, 0);
      head.castShadow = true;
      spinner.add(head);
      const headOut = new THREE.Mesh(head.geometry, arrowOutlineMat);
      headOut.rotation.copy(head.rotation);
      headOut.position.copy(head.position);
      headOut.scale.setScalar(1.09);
      spinner.add(headOut);

      // Point arrow strictly outward: west (-X, left) or south (+Z, down)
      if (dir === 'west') {
        spinner.rotation.y = Math.PI;
      } else {
        spinner.rotation.y = -Math.PI / 2;
      }

      root.add(spinner);

      // Generous invisible tap target so both desktop and mobile tapping feel effortless
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 1.1, 14),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.45;
      hitMesh.userData = { interactType: 'expand', arrowDir: dir };
      root.add(hitMesh);
      expandPickTargets.push(hitMesh);

      scene.add(root);
      return { dir, root, spinner, glowRing, baseX: 0, baseZ: 0 };
    };

    const expandArrows: ExpandArrowVisual[] = [
      createExpandArrow('west'),
      createExpandArrow('south'),
    ];
    let selectedExpandArrow: 'west' | 'south' | null = null;

    const getArrowWorldPos = (dir: 'west' | 'south'): [number, number, number] => {
      const a = expandArrows.find((it) => it.dir === dir);
      return a ? [a.baseX, 0.9, a.baseZ] : [initBounds.centerX, 0.9, initBounds.centerZ];
    };

    const positionExpandArrows = (gridSize: number) => {
      const bounds = getFieldBounds(gridSize);
      const canExpand = gridSize < getFieldGridSize(fieldExpandDef.maxLevel);

      expandArrows.forEach((arrow) => {
        arrow.root.visible = canExpand;
        if (arrow.dir === 'west') {
          arrow.baseX = bounds.westEdge - 0.88;
          arrow.baseZ = bounds.centerZ;
        } else {
          arrow.baseX = bounds.centerX;
          arrow.baseZ = bounds.southEdge + 0.88;
        }
        arrow.root.position.set(arrow.baseX, 0, arrow.baseZ);
      });
    };

    positionExpandArrows(currentGridSize);

    const rebuildPlotGridWithArrows = (gridSize: number) => {
      rebuildPlotGrid(gridSize);
      positionExpandArrows(gridSize);
    };

    const animalActors = new Map<string, AnimalActor>();
    const animalPickTargets: THREE.Object3D[] = [];
    const decorationMeshes = new Map<string, THREE.Group>();
    const decorationPickTargets: THREE.Object3D[] = [];

    let ghostKind: DecorationKind | null = null;
    let ghostMesh: THREE.Group | null = null;

    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitPoint = new THREE.Vector3();

    let pointerDownX = 0;
    let pointerDownY = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const syncDecorations = () => {
      const currentList = stateRef.current.decorations;
      const aliveIds = new Set(currentList.map((d) => d.id));
      for (const [id, mesh] of decorationMeshes.entries()) {
        if (!aliveIds.has(id)) {
          scene.remove(mesh);
          decorationMeshes.delete(id);
        }
      }
      decorationPickTargets.length = 0;
      for (const dec of currentList) {
        let mesh = decorationMeshes.get(dec.id);
        if (!mesh) {
          mesh = buildDecoration(dec.kind, textures, propRefs);
          mesh.position.set(dec.x, 0, dec.z);
          mesh.rotation.y = dec.rotationY;
          mesh.traverse((child) => {
            child.userData.interactType = 'decoration';
            child.userData.decorationId = dec.id;
          });
          scene.add(mesh);
          decorationMeshes.set(dec.id, mesh);
        }
        decorationPickTargets.push(mesh);
      }
    };

    const syncAnimals = () => {
      const currentList = stateRef.current.animals;
      const aliveIds = new Set(currentList.map((a) => a.instanceId));
      for (const [id, actor] of animalActors.entries()) {
        if (!aliveIds.has(id)) {
          scene.remove(actor.mesh);
          scene.remove(actor.readyRing);
          animalActors.delete(id);
        }
      }
      animalPickTargets.length = 0;

      const penCounters = new Map<PenKey, number>();

      currentList.forEach((pen) => {
        const pk = makePenKey(pen.animalId, pen.penIndex);
        const localIdx = penCounters.get(pk) ?? 0;
        penCounters.set(pk, localIdx + 1);
        const layout = PEN_SLOT_MAP[pk];

        let actor = animalActors.get(pen.instanceId);
        if (!actor) {
          const mesh = buildAnimalMesh(pen.animalId, textures);
          const col = localIdx % 3;
          const row = Math.floor(localIdx / 3) % 2;
          const hx = layout.cx - 0.95 + col * 0.95 + (Math.random() - 0.5) * 0.16;
          const hz = layout.cz + 0.05 + row * 0.72 + (Math.random() - 0.5) * 0.14;
          mesh.position.set(hx, 0, hz);
          if (pen.animalId === 'peacock') {
            mesh.scale.setScalar(0.82);
          } else if (pen.animalId === 'cow') {
            mesh.scale.setScalar(0.84);
          } else if (pen.animalId === 'pig') {
            mesh.scale.setScalar(0.88);
          }
          mesh.traverse((c) => {
            c.userData.interactType = 'pen';
            c.userData.animalId = pen.animalId;
            c.userData.penIndex = pen.penIndex;
          });

          const readyRing = new THREE.Mesh(
            new THREE.RingGeometry(0.45, 0.62, 22),
            new THREE.MeshBasicMaterial({
              color: 0xffe04a,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.92,
            })
          );
          readyRing.rotation.x = -Math.PI / 2;
          readyRing.position.set(hx, 0.08, hz);
          readyRing.visible = false;

          scene.add(mesh);
          scene.add(readyRing);

          actor = {
            instanceId: pen.instanceId,
            animalId: pen.animalId,
            penIndex: pen.penIndex,
            mesh,
            readyRing,
            goalX: hx,
            goalZ: hz,
            waitTimer: 0.8 + Math.random() * 2.0,
            hopPhase: Math.random() * Math.PI * 2,
          };
          animalActors.set(pen.instanceId, actor);
        }
        animalPickTargets.push(actor.mesh);
      });
    };

    type SwipeActionMode = 'plant' | 'harvest';
    const activePointers = new Set<number>();
    let swipeMode: SwipeActionMode | null = null;
    let swipePointerId: number | null = null;
    const swipedPlotIds = new Set<number>();
    let swipeLastX = 0;
    let swipeLastY = 0;

    const getSwipeRingColor = (mode: SwipeActionMode | null): number => {
      if (mode === 'harvest') return 0xffd43b;
      if (mode === 'plant') return 0x7ef279;
      return 0xffe875;
    };

    const detectPlotSwipeMode = (plotId: number): SwipeActionMode | null => {
      const plot = stateRef.current.plots[plotId];
      if (!plot || !plot.unlocked) return null;
      if (plot.cropId && plot.progressMs >= plot.durationMs) return 'harvest';
      if (!plot.cropId && selectedToolRef.current.startsWith('seed:')) return 'plant';
      return null;
    };

    const endSwipe = () => {
      if (swipePointerId !== null) {
        try {
          if (renderer.domElement.hasPointerCapture(swipePointerId)) {
            renderer.domElement.releasePointerCapture(swipePointerId);
          }
        } catch {
          // Ignore release failures when pointer already ended
        }
      }
      swipeMode = null;
      swipePointerId = null;
      swipedPlotIds.clear();
      hoverRingMat.color.setHex(0xffe875);
      controls.enabled = true;
    };

    const applySwipeAtClientPos = (clientX: number, clientY: number) => {
      if (!swipeMode) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(plotPickTargets, false);
      if (hits.length === 0) return;

      const plotId = hits[0].object.userData.plotId as number;
      if (swipedPlotIds.has(plotId)) return;

      const plot = stateRef.current.plots[plotId];
      if (!plot || !plot.unlocked) return;

      const matches =
        (swipeMode === 'harvest' &&
          Boolean(plot.cropId) &&
          plot.progressMs >= plot.durationMs) ||
        (swipeMode === 'plant' && !plot.cropId);

      const [px, , pz] = getPlotWorldPos(plotId, currentGridSize);
      hoverRing.position.set(px, 0.21, pz);
      hoverRing.visible = true;
      hoveredTarget = { type: 'plot', id: plotId };

      if (!matches) return;

      swipedPlotIds.add(plotId);
      const pv = plotVisuals[plotId];
      if (pv) pv.popScale = 1.24;
      callbacksRef.current.onPlotClick(plotId, [px, 1.0, pz], swipeMode);
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;

      // Second finger cancels swipe so pinch-to-zoom always stays smooth
      if (activePointers.size >= 2) {
        if (swipeMode !== null) endSwipe();
        return;
      }

      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (decorateKindRef.current || decorateRemoveRef.current) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);

      // Do not hijack clicks on expansion arrows, animal pens, or feed mills
      const expandHits = raycaster.intersectObjects(
        expandPickTargets.filter((t) => t.parent?.visible),
        false
      );
      if (expandHits.length > 0) return;

      const millHits = raycaster.intersectObjects(millPickTargets, false);
      if (millHits.length > 0) return;

      const iconHits = raycaster.intersectObjects(penIconPickTargets, true);
      if (iconHits.length > 0) return;
      const penHits = raycaster.intersectObjects([...animalPickTargets, ...penPickTargets], true);
      if (penHits.length > 0) return;

      const plotHits = raycaster.intersectObjects(plotPickTargets, false);
      if (plotHits.length === 0) return;

      const plotId = plotHits[0].object.userData.plotId as number;
      const mode = detectPlotSwipeMode(plotId);
      if (!mode) return;

      // Start Hay Day–style swipe mode on this actionable plot!
      selectedLockedPlotId = null;
      selectedExpandArrow = null;
      swipeMode = mode;
      swipePointerId = e.pointerId;
      swipedPlotIds.clear();
      swipeLastX = e.clientX;
      swipeLastY = e.clientY;
      controls.enabled = false;
      e.stopPropagation();

      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if browser rejects capture
      }

      hoverRingMat.color.setHex(getSwipeRingColor(mode));
      renderer.domElement.style.cursor = 'crosshair';
      applySwipeAtClientPos(e.clientX, e.clientY);
    };

    let hoveredTarget: HoveredTarget = null;
    let selectedLockedPlotId: number | null = null;
    let lastHoverTs = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (swipeMode !== null && e.pointerId === swipePointerId) {
        const dx = e.clientX - swipeLastX;
        const dy = e.clientY - swipeLastY;
        const dist = Math.hypot(dx, dy);
        const steps = Math.min(8, Math.max(1, Math.ceil(dist / 18)));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          applySwipeAtClientPos(swipeLastX + dx * t, swipeLastY + dy * t);
        }
        swipeLastX = e.clientX;
        swipeLastY = e.clientY;
        renderer.domElement.style.cursor = 'crosshair';
        return;
      }

      const now = performance.now();
      if (now - lastHoverTs < 38) return;
      lastHoverTs = now;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);

      if (decorateKindRef.current) {
        hoveredTarget = null;
        if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          const cx = THREE.MathUtils.clamp(hitPoint.x, -16.5, 16.5);
          const cz = THREE.MathUtils.clamp(hitPoint.z, -12.5, 12.5);
          if (ghostMesh) {
            ghostMesh.position.set(cx, 0, cz);
            ghostMesh.rotation.y = decorateRotRef.current;
            ghostMesh.visible = true;
          }
          hoverRing.visible = false;
          renderer.domElement.style.cursor = 'crosshair';
        }
        return;
      }

      if (ghostMesh) ghostMesh.visible = false;

      if (decorateRemoveRef.current) {
        hoveredTarget = null;
        const hits = raycaster.intersectObjects(decorationPickTargets, true);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default';
        hoverRing.visible = false;
        return;
      }

      const expandHits = raycaster.intersectObjects(
        expandPickTargets.filter((t) => t.parent?.visible),
        false
      );
      if (expandHits.length > 0) {
        const dir = expandHits[0].object.userData.arrowDir as 'west' | 'south';
        hoveredTarget = { type: 'expand', arrowDir: dir };
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const plotHits = raycaster.intersectObjects(plotPickTargets, false);
      if (plotHits.length > 0) {
        const plotId = plotHits[0].object.userData.plotId as number;
        const [px, , pz] = getPlotWorldPos(plotId, currentGridSize);
        hoverRing.position.set(px, 0.21, pz);
        hoverRing.visible = true;
        hoveredTarget = { type: 'plot', id: plotId };
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const millHits = raycaster.intersectObjects(millPickTargets, false);
      if (millHits.length > 0) {
        const millId = millHits[0].object.userData.millId as MillId | undefined;
        hoveredTarget = millId ? { type: 'mill', millId } : null;
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const iconHits = raycaster.intersectObjects(penIconPickTargets, true);
      if (iconHits.length > 0) {
        const animalId = iconHits[0].object.userData.animalId as AnimalId | undefined;
        const penIndex = (iconHits[0].object.userData.penIndex as PenIndex | undefined) ?? 0;
        hoveredTarget = animalId ? { type: 'pen_icon', animalId, penIndex } : null;
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const penHits = raycaster.intersectObjects([...animalPickTargets, ...penPickTargets], true);
      if (penHits.length > 0) {
        const animalId = penHits[0].object.userData.animalId as AnimalId | undefined;
        const penIndex = (penHits[0].object.userData.penIndex as PenIndex | undefined) ?? 0;
        hoveredTarget = animalId ? { type: 'pen', animalId, penIndex } : null;
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const barnHits = raycaster.intersectObject(barnGroup, true);
      if (barnHits.length > 0) {
        hoveredTarget = { type: 'barn' };
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      hoveredTarget = null;
      hoverRing.visible = false;
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (swipeMode !== null && e.pointerId === swipePointerId) {
        endSwipe();
      } else if (activePointers.size === 0 && !controls.enabled) {
        controls.enabled = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (swipeMode !== null && e.pointerId === swipePointerId) {
        endSwipe();
        return;
      }
      if (activePointers.size === 0 && !controls.enabled) {
        controls.enabled = true;
      }

      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 7) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);

      if (decorateKindRef.current) {
        if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          const cx = THREE.MathUtils.clamp(hitPoint.x, -16.5, 16.5);
          const cz = THREE.MathUtils.clamp(hitPoint.z, -12.5, 12.5);
          callbacksRef.current.onPlaceDecoration(
            decorateKindRef.current,
            cx,
            cz,
            decorateRotRef.current
          );
        }
        return;
      }

      if (decorateRemoveRef.current) {
        const decHits = raycaster.intersectObjects(decorationPickTargets, true);
        if (decHits.length > 0) {
          const decId = decHits[0].object.userData.decorationId as string | undefined;
          if (decId) callbacksRef.current.onRemoveDecoration(decId);
        }
        return;
      }

      // Check outward 3D soil-edge expansion arrows first (two-tap confirm/buy!)
      const expandHits = raycaster.intersectObjects(
        expandPickTargets.filter((t) => t.parent?.visible),
        false
      );
      if (expandHits.length > 0) {
        const dir = expandHits[0].object.userData.arrowDir as 'west' | 'south';
        selectedLockedPlotId = null;
        if (selectedExpandArrow === dir) {
          const wp = getArrowWorldPos(dir);
          selectedExpandArrow = null;
          callbacksRef.current.onExpandField(wp);
        } else {
          selectedExpandArrow = dir;
          hoveredTarget = { type: 'expand', arrowDir: dir };
        }
        return;
      }

      const millHits = raycaster.intersectObjects(millPickTargets, false);
      if (millHits.length > 0) {
        selectedLockedPlotId = null;
        selectedExpandArrow = null;
        const millId = millHits[0].object.userData.millId as MillId | undefined;
        if (millId) {
          const mv = millVisuals[millId];
          if (mv) mv.popScale = 1.12;
          const slot = MILL_SLOT_MAP[millId];
          callbacksRef.current.onMillClick(millId, [slot.cx, 2.2, slot.cz]);
          return;
        }
      }

      const iconHits = raycaster.intersectObjects(penIconPickTargets, true);
      if (iconHits.length > 0) {
        selectedLockedPlotId = null;
        selectedExpandArrow = null;
        const animalId = iconHits[0].object.userData.animalId as AnimalId | undefined;
        const penIndex = (iconHits[0].object.userData.penIndex as PenIndex | undefined) ?? 0;
        if (animalId) {
          const layout = PEN_SLOT_MAP[makePenKey(animalId, penIndex)];
          callbacksRef.current.onPenIconClick(animalId, penIndex, [layout.cx, 1.8, layout.cz]);
          return;
        }
      }

      const penHits = raycaster.intersectObjects([...animalPickTargets, ...penPickTargets], true);
      if (penHits.length > 0) {
        selectedLockedPlotId = null;
        selectedExpandArrow = null;
        const animalId = penHits[0].object.userData.animalId as AnimalId | undefined;
        const penIndex = (penHits[0].object.userData.penIndex as PenIndex | undefined) ?? 0;
        if (animalId) {
          const layout = PEN_SLOT_MAP[makePenKey(animalId, penIndex)];
          callbacksRef.current.onPenClick(animalId, penIndex, [layout.cx, 1.8, layout.cz]);
          return;
        }
      }

      const plotHits = raycaster.intersectObjects(plotPickTargets, false);
      if (plotHits.length > 0) {
        const plotId = plotHits[0].object.userData.plotId as number;
        const plotData = stateRef.current.plots[plotId];
        const [px, , pz] = getPlotWorldPos(plotId, currentGridSize);
        selectedExpandArrow = null;

        // On locked plots: first tap reveals the price label; second tap or clicking the badge buys it!
        if (plotData && !plotData.unlocked) {
          if (selectedLockedPlotId === plotId) {
            selectedLockedPlotId = null;
            callbacksRef.current.onPlotClick(plotId, [px, 1.0, pz]);
          } else {
            selectedLockedPlotId = plotId;
            hoveredTarget = { type: 'plot', id: plotId };
          }
          return;
        }

        selectedLockedPlotId = null;
        callbacksRef.current.onPlotClick(plotId, [px, 1.0, pz]);
        return;
      }

      const barnHits = raycaster.intersectObject(barnGroup, true);
      if (barnHits.length > 0) {
        selectedLockedPlotId = null;
        selectedExpandArrow = null;
        callbacksRef.current.onBarnClick();
        return;
      }

      // Clicking empty ground clears any selected tooltip
      selectedLockedPlotId = null;
      selectedExpandArrow = null;
      hoveredTarget = null;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown, true);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let labelAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now / 1000;
      const s = stateRef.current;

      syncAnimals();
      syncDecorations();

      // Spawn 3D sparkle/droplet burst for every new popup!
      for (const pop of popupsRef.current) {
        if (!seenPopupsRef.current.has(pop.id)) {
          seenPopupsRef.current.add(pop.id);
          spawnBurst(pop.worldX, pop.worldY, pop.worldZ, pop.tone);
        }
      }

      // Sync ghost preview
      if (decorateKindRef.current !== ghostKind) {
        if (ghostMesh) {
          scene.remove(ghostMesh);
          ghostMesh = null;
        }
        ghostKind = decorateKindRef.current;
        if (ghostKind) {
          ghostMesh = buildDecoration(ghostKind, textures, propRefs);
          ghostMesh.traverse((c) => {
            if ((c as THREE.Mesh).isMesh && !c.userData.isOutline) {
              const m = c as THREE.Mesh;
              m.castShadow = false;
              const mat = (m.material as THREE.Material).clone();
              mat.transparent = true;
              mat.opacity = 0.6;
              m.material = mat;
            }
          });
          ghostMesh.visible = false;
          scene.add(ghostMesh);
        }
      }

      // Smooth camera glides
      if (pendingCameraRef.current) {
        _targetPos.set(...pendingCameraRef.current.pos);
        _targetLook.set(...pendingCameraRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 5.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 5.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 5.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.2, dt);
        if (camera.position.distanceTo(_targetPos) < 0.08) {
          pendingCameraRef.current = null;
        }
      }
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -28.0, 22.5);
      controls.target.y = 0;
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -11, 13.5);
      controls.update();

      // Always bright, vivid, eternal anime spring!
      const isRainy = false;
      skyUniforms.uZenith.value.copy(_zenithDay);
      skyUniforms.uHorizon.value.copy(_horizonDay);
      sunLight.intensity = 1.82;
      sunLight.color.setHex(0xfff7dc);
      hemiLight.intensity = 1.18;
      _fogCol.copy(_horizonDay);
      (scene.fog as THREE.FogExp2).color.copy(_fogCol);
      (scene.background as THREE.Color).copy(_fogCol);

      propRefs.lanternBulbs.forEach((m) => {
        m.emissiveIntensity = 0.3;
      });
      propRefs.windowMaterials.forEach((m) => {
        m.emissiveIntensity = 0.14;
      });

      // Animate drifting Ghibli clouds
      for (const cl of clouds) {
        cl.group.position.x += dt * cl.speed;
        if (cl.group.position.x > 46) cl.group.position.x = -46;
        cl.group.position.y += Math.sin(elapsed * 0.5 + cl.baseZ) * 0.002;
      }

      // Animate grass tufts waving in spring breeze
      for (let i = 0; i < grassData.length; i++) {
        const gd = grassData[i];
        _dummy.position.set(gd.x, 0, gd.z);
        _dummy.rotation.set(
          Math.sin(elapsed * 1.8 + gd.phase) * 0.16,
          gd.phase,
          Math.cos(elapsed * 1.5 + gd.phase) * 0.18
        );
        _dummy.scale.setScalar(gd.scale);
        _dummy.updateMatrix();
        grassInst.setMatrixAt(i, _dummy.matrix);
      }
      grassInst.instanceMatrix.needsUpdate = true;

      // Animate drifting pink sakura petals across the entire world
      for (let i = 0; i < petalCount; i++) {
        const ps = petalSeeds[i];
        ps.y -= dt * ps.speed * 0.72;
        ps.x += Math.sin(elapsed * 1.2 + ps.phase) * dt * 0.9 + dt * 0.52;
        if (ps.y < 0.1) ps.y = 13.5 + (i % 4);
        if (ps.x > 26) ps.x = -30;
        _dummy.position.set(ps.x, ps.y, ps.z);
        _dummy.rotation.set(elapsed * 2.4 + ps.phase, elapsed * 1.7, ps.phase);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        petalMesh.setMatrixAt(i, _dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      // Animate twinkling golden spring sparkles
      for (let i = 0; i < moteCount; i++) {
        const ms = moteSeeds[i];
        const tw = 0.55 + Math.sin(elapsed * 3.4 + ms.phase) * 0.45;
        _dummy.position.set(
          ms.x + Math.sin(elapsed * 0.65 + ms.phase) * 0.35,
          ms.y + Math.sin(elapsed * 1.15 + ms.phase) * 0.32,
          ms.z + Math.cos(elapsed * 0.6 + ms.phase) * 0.35
        );
        _dummy.rotation.set(elapsed * 1.6 + ms.phase, elapsed * 2.1, 0);
        _dummy.scale.setScalar(0.35 + tw * 0.95);
        _dummy.updateMatrix();
        moteMesh.setMatrixAt(i, _dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;

      // Animate fluttering butterflies
      for (const bf of butterflies) {
        const a = elapsed * bf.speed + bf.phase;
        bf.group.position.set(
          bf.centerX + Math.cos(a) * bf.radius,
          bf.height + Math.sin(a * 2.8) * 0.3,
          bf.centerZ + Math.sin(a * 1.5) * bf.radius * 0.72
        );
        bf.group.rotation.y = -a;
        const flap = Math.sin(elapsed * 18 + bf.phase) * 0.85;
        bf.wingL.rotation.y = flap;
        bf.wingR.rotation.y = -flap;
      }

      // Animate soaring sky birds
      for (const sb of skyBirds) {
        const a = elapsed * sb.speed + sb.phase;
        sb.group.position.set(
          sb.centerX + Math.cos(a) * sb.radius,
          sb.height + Math.sin(a * 2.0) * 0.8,
          sb.centerZ + Math.sin(a) * sb.radius * 0.58
        );
        sb.group.rotation.y = -a;
        const flap = Math.sin(elapsed * 6.5 + sb.phase) * 0.52;
        sb.wingL.rotation.z = flap;
        sb.wingR.rotation.z = -flap;
      }

      // Gentle playful breeze sway on scarecrow
      scarecrow.rotation.z = Math.sin(elapsed * 1.9) * 0.05;

      // Animate pond caustic ripples
      const r1 = (elapsed * 0.6) % 1;
      rippleRing1.scale.setScalar(0.5 + r1 * 2.0);
      (rippleRing1.material as THREE.MeshBasicMaterial).opacity = (1 - r1) * 0.68;
      const r2 = (elapsed * 0.6 + 0.5) % 1;
      rippleRing2.scale.setScalar(0.4 + r2 * 1.8);
      (rippleRing2.material as THREE.MeshBasicMaterial).opacity = (1 - r2) * 0.58;

      // Windmill sails, barn weathervane & chimney smoke
      const breezeSpeed = isRainy ? 2.4 : 1.8 + Math.sin(elapsed * 0.8) * 0.35;
      propRefs.windmillSails.forEach((sail) => {
        sail.rotation.z -= dt * breezeSpeed;
      });
      propRefs.weatherVanes?.forEach((vane) => {
        vane.rotation.y = Math.sin(elapsed * 0.95) * 0.55;
      });
      propRefs.smokePuffs.forEach((puff) => {
        const p = (elapsed * 0.68 + (puff.userData.phase as number)) % 2.8;
        puff.position.y = (puff.userData.baseY as number) + p * 0.88;
        puff.position.x = -0.98 + Math.sin(p * 2.4) * 0.16;
        puff.scale.setScalar(0.72 + p * 0.56);
        (puff.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.78 * (1 - p / 2.8));
      });

      // Rain
      rainMesh.visible = isRainy;
      if (isRainy) {
        for (let i = 0; i < rainCount; i++) {
          const seed = rainSeeds[i];
          seed.y -= dt * seed.speed;
          if (seed.y < 0) seed.y = 17;
          _dummy.position.set(seed.x, seed.y, seed.z);
          _dummy.rotation.set(0, 0, 0.08);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          rainMesh.setMatrixAt(i, _dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      // Burst particles
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const bp = burstParticles[i];
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          scene.remove(bp.mesh);
          burstParticles.splice(i, 1);
          continue;
        }
        bp.vy -= 9.5 * dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y += bp.vy * dt;
        bp.mesh.position.z += bp.vz * dt;
        bp.mesh.rotation.x += dt * 9;
        bp.mesh.rotation.y += dt * 8;
        const sc = Math.max(0.01, 1.15 - bp.life / bp.maxLife);
        bp.mesh.scale.setScalar(sc);
      }

      // Expanding anime shockwave rings
      for (let i = shockRings.length - 1; i >= 0; i--) {
        const sr = shockRings[i];
        sr.life += dt;
        if (sr.life >= sr.maxLife) {
          scene.remove(sr.mesh);
          shockRings.splice(i, 1);
          continue;
        }
        const t = sr.life / sr.maxLife;
        sr.mesh.scale.setScalar(0.8 + t * 2.8);
        (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      }

      // Sync dynamic Happy Farm grid (8x8 -> 12x12) with juicy pop-in bounce!
      const desiredSize = getCurGridSize(s.plots.length);
      if (desiredSize !== currentGridSize) {
        rebuildPlotGridWithArrows(desiredSize);
      }

      // Animate outward soil-edge expansion arrows (gentle beckoning outward slide!)
      const expandLvl = s.upgrades.field_size;
      const canExpandField = expandLvl < fieldExpandDef.maxLevel;
      const expandCostNow = canExpandField ? fieldExpandDef.costs[expandLvl] : 0;
      const canAffordExpand = canExpandField && s.coins >= expandCostNow;
      for (const arrow of expandArrows) {
        arrow.root.visible = canExpandField;
        if (!canExpandField) continue;
        const isFocus =
          selectedExpandArrow === arrow.dir ||
          (hoveredTarget?.type === 'expand' && hoveredTarget.arrowDir === arrow.dir);
        const nudge = Math.sin(elapsed * 3.8 + (arrow.dir === 'west' ? 0 : 0.7)) * 0.14;
        if (arrow.dir === 'west') {
          arrow.spinner.position.set(-nudge, 0.48 + Math.abs(Math.sin(elapsed * 3.8)) * 0.06, 0);
        } else {
          arrow.spinner.position.set(0, 0.48 + Math.abs(Math.sin(elapsed * 3.8)) * 0.06, nudge);
        }
        arrow.spinner.scale.setScalar(isFocus ? 1.18 : 1);
        const ringMat = arrow.glowRing.material as THREE.MeshBasicMaterial;
        ringMat.color.setHex(canAffordExpand ? 0xffe44d : 0xffffff);
        ringMat.opacity = isFocus ? 0.95 : 0.42 + Math.sin(elapsed * 3.2) * 0.25;
        arrow.glowRing.scale.setScalar(isFocus ? 1.18 : 0.95 + Math.sin(elapsed * 3.2) * 0.1);
      }

      for (const pv of plotVisuals) {
        const data = s.plots[pv.id];
        if (!data) continue;

        if (!data.unlocked) {
          pv.soil.material = plotLockedMat;
          pv.border.material = borderMat;
          if (pv.cropSignature !== 'locked') {
            pv.cropAnchor.clear();
            pv.cropSignature = 'locked';
          }
          continue;
        }

        pv.soil.material = data.cropId ? plotWetMat : plotDryMat;

        const isReady = Boolean(data.cropId && data.progressMs >= data.durationMs);
        pv.border.material = isReady ? readyBorderMat : borderMat;

        if (!data.cropId) {
          if (pv.cropSignature !== 'empty') {
            pv.cropAnchor.clear();
            pv.cropSignature = 'empty';
          }
        } else {
          const ratio = data.durationMs > 0 ? data.progressMs / data.durationMs : 0;
          const stage: 1 | 2 | 3 | 4 =
            ratio >= 1 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.32 ? 2 : 1;
          const sig = `${data.cropId}_${stage}`;
          if (pv.cropSignature !== sig) {
            pv.cropAnchor.clear();
            pv.cropAnchor.add(buildCropMesh(data.cropId, stage, textures));
            pv.cropSignature = sig;
            pv.popScale = 0.25;
          }
          pv.popScale = THREE.MathUtils.damp(pv.popScale, 1, 9.5, dt);
          const readyPulse = isReady ? 1 + Math.sin(elapsed * 5.6 + pv.id) * 0.085 : 1;
          const stretchY = isReady ? 1 + Math.sin(elapsed * 5.6 + pv.id) * 0.065 : 1;
          const baseSc = BASE_CROP_SCALE * currentCellScale * pv.popScale;
          pv.cropAnchor.scale.set(
            baseSc * readyPulse,
            baseSc * readyPulse * stretchY,
            baseSc * readyPulse
          );
          pv.cropAnchor.rotation.z = Math.sin(elapsed * 2.8 + pv.id * 0.7) * (isReady ? 0.09 : 0.055);
        }
      }

      // Update all 12 dedicated animal pens (locked vs unlocked visuals, feed trough, hover/ready ring)
      const unlockedPenSet = new Set<PenKey>(s.unlockedPens);
      PEN_SLOTS.forEach((slot) => {
        const groupAnimals = s.animals.filter(
          (a) => a.animalId === slot.animalId && a.penIndex === slot.penIndex
        );
        const isUnlocked = unlockedPenSet.has(slot.key) || groupAnimals.length > 0;
        const visual = penVisuals[slot.key];
        visual.unlockedGroup.visible = isUnlocked;
        visual.lockedGroup.visible = !isUnlocked;
        (visual.pad.material as THREE.MeshToonMaterial).color.setHex(
          isUnlocked ? visual.padColor : lockedPadColor
        );

        const anyFed = groupAnimals.some((a) => a.fed);
        const isReady = groupAnimals.some((a) => a.fed && a.progressMs >= a.durationMs);
        if (visual.troughGrain) {
          visual.troughGrain.visible = anyFed;
        }
        const isHovered =
          hoveredTarget?.type === 'pen' &&
          hoveredTarget.animalId === slot.animalId &&
          hoveredTarget.penIndex === slot.penIndex;
        visual.highlightRing.visible = isHovered || isReady;
        if (visual.highlightRing.visible) {
          (visual.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(
            isReady ? 0xffe042 : !isUnlocked ? 0xe5f9b8 : anyFed ? 0x9ef078 : 0xffffff
          );
        }
      });

      // Animate the 4 Feed Mill Machines with juicy anime squash-and-stretch chugging,
      // dancing hopper grain, puffing white steam, fast gear spin & golden ready star!
      MILL_SLOTS.forEach((slot, idx) => {
        const mv = millVisuals[slot.millId];
        const mDef = FEED_MILL_MAP[slot.millId];
        const mLocked = s.level < mDef.unlockLevel;
        const mState = s.feedMills.find((m) => m.millId === slot.millId);
        const isCrafting = Boolean(mState?.crafting);
        const isReady = (mState?.readyCount ?? 0) > 0;
        const isHovered = hoveredTarget?.type === 'mill' && hoveredTarget.millId === slot.millId;

        if (mv.spinner) {
          mv.spinner.rotation.x += dt * (mLocked ? 0 : isCrafting ? 7.2 : 0.45);
        }
        if (mv.grain) {
          const gw = isCrafting ? 1 + Math.sin(elapsed * 12 + idx) * 0.14 : 1;
          mv.grain.scale.set(gw, 0.42 * (isCrafting ? 1 + Math.cos(elapsed * 12 + idx) * 0.35 : 1), gw);
        }
        if (mv.steam) {
          mv.steam.visible = isCrafting;
          if (isCrafting) {
            mv.steam.children.forEach((puff) => {
              const phase = (elapsed * 1.7 + (puff.userData.phase as number)) % 2.1;
              puff.position.y = (puff.userData.baseY as number) + phase * 0.7;
              puff.position.x = -0.76 + Math.sin(phase * 3.5 + idx) * 0.14;
              puff.scale.setScalar(0.68 + phase * 0.56);
            });
          }
        }
        if (mv.readyStar) {
          mv.readyStar.visible = isReady;
          if (isReady) {
            mv.readyStar.position.y = 3.52 + Math.sin(elapsed * 4.5 + idx) * 0.22;
            mv.readyStar.rotation.y += dt * 3.2;
            const ss = 1 + Math.sin(elapsed * 6 + idx) * 0.12;
            mv.readyStar.scale.setScalar(ss);
          }
        }

        mv.popScale = THREE.MathUtils.damp(mv.popScale, 1, 9.5, dt);
        const chugY = isCrafting ? 1 + Math.sin(elapsed * 13 + idx * 1.1) * 0.045 : isReady ? 1 + Math.sin(elapsed * 4.8 + idx) * 0.032 : 1;
        const chugXZ = isCrafting ? 1 - Math.sin(elapsed * 13 + idx * 1.1) * 0.035 : isReady ? 1 - Math.sin(elapsed * 4.8 + idx) * 0.022 : 1;
        mv.root.scale.set(mv.popScale * chugXZ, mv.popScale * chugY, mv.popScale * chugXZ);
        mv.root.position.y = 0.1 + (isCrafting ? Math.abs(Math.sin(elapsed * 13 + idx * 1.1)) * 0.06 : 0);

        mv.highlightRing.visible = isHovered || isReady || isCrafting;
        if (mv.highlightRing.visible) {
          (mv.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(
            isReady ? 0xffe042 : isCrafting ? 0x7eff6e : 0xffffff
          );
          if (isReady) {
            mv.highlightRing.scale.setScalar(1 + Math.sin(elapsed * 5.8) * 0.09);
          } else if (isCrafting) {
            mv.highlightRing.scale.setScalar(1 + Math.sin(elapsed * 7.2) * 0.05);
          } else {
            mv.highlightRing.scale.setScalar(1);
          }
        }
      });

      // Lively roaming anime animals strictly inside their own fenced pen!
      animalActors.forEach((actor) => {
        const pen = s.animals.find((a) => a.instanceId === actor.instanceId);
        const isReady = Boolean(pen && pen.fed && pen.progressMs >= pen.durationMs);
        const layout = PEN_SLOT_MAP[makePenKey(actor.animalId, actor.penIndex)];
        actor.readyRing.visible = isReady;

        if (actor.animalId === 'peacock') {
          const fan = actor.mesh.getObjectByName('peacockFan');
          if (fan) {
            fan.rotation.x = Math.sin(elapsed * 2.2 + actor.hopPhase) * 0.08;
            fan.rotation.z = Math.sin(elapsed * 1.4 + actor.hopPhase) * 0.05;
          }
        }

        const dx = actor.goalX - actor.mesh.position.x;
        const dz = actor.goalZ - actor.mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.14) {
          const speed =
            actor.animalId === 'cow'
              ? 0.52
              : actor.animalId === 'pig'
                ? 0.62
                : actor.animalId === 'goat'
                  ? 0.88
                  : 0.8;
          actor.mesh.position.x += (dx / d) * speed * dt;
          actor.mesh.position.z += (dz / d) * speed * dt;
          actor.mesh.rotation.y = Math.atan2(dx, dz);
          actor.hopPhase += dt * 10.5;
          const hop = Math.abs(Math.sin(actor.hopPhase));
          actor.mesh.position.y = hop * 0.13;
          actor.mesh.rotation.z = Math.sin(actor.hopPhase) * 0.065;
          actor.mesh.scale.set(1 - hop * 0.07, 1 + hop * 0.09, 1 - hop * 0.07);
        } else {
          const happyAmp = pen?.fed ? 0.07 : 0.032;
          const happySpd = pen?.fed ? 4.8 : 2.3;
          const bob = Math.abs(Math.sin(elapsed * happySpd + actor.hopPhase));
          actor.mesh.position.y = bob * happyAmp;
          actor.mesh.rotation.z = Math.sin(elapsed * happySpd * 0.5 + actor.hopPhase) * (pen?.fed ? 0.045 : 0.015);
          actor.mesh.scale.set(1 - bob * 0.04, 1 + bob * 0.055, 1 - bob * 0.04);
          actor.waitTimer -= dt;
          if (actor.waitTimer <= 0) {
            actor.goalX = layout.cx + (Math.random() - 0.5) * (layout.w - 1.4);
            actor.goalZ = layout.cz + 0.02 + Math.random() * (layout.d * 0.5 - 0.78);
            actor.waitTimer = 1.6 + Math.random() * 2.8;
          }
        }

        actor.readyRing.position.set(actor.mesh.position.x, 0.08, actor.mesh.position.z);
        if (isReady) {
          actor.readyRing.scale.setScalar(1 + Math.sin(elapsed * 5.0) * 0.12);
        }
      });

      // Projected floating labels: clean world by default — show ONLY on hover/tap or action popup!
      labelAccum += dt;
      if (labelAccum >= 0.06) {
        labelAccum = 0;
        const cw = container.clientWidth || window.innerWidth;
        const ch = container.clientHeight || window.innerHeight;
        const items: FloatingLabelItem[] = [];

        const project = (wx: number, wy: number, wz: number) => {
          _projVec.set(wx, wy, wz).project(camera);
          if (_projVec.z > 1) return null;
          return {
            x: (_projVec.x * 0.5 + 0.5) * cw,
            y: (-_projVec.y * 0.5 + 0.5) * ch,
          };
        };

        // Determine active focused target (prefer hovered, else tapped locked plot)
        const activeTarget: HoveredTarget =
          hoveredTarget ??
          (selectedLockedPlotId !== null
            ? { type: 'plot', id: selectedLockedPlotId }
            : null);

        if (activeTarget && !decorateKindRef.current && !decorateRemoveRef.current) {
          if (activeTarget.type === 'barn') {
            const barnPt = project(2.4, 6.4, -6.5);
            if (barnPt) {
              items.push({
                key: 'barn_lbl',
                x: barnPt.x,
                y: barnPt.y,
                text: 'بازاڕ و کۆگا',
                kind: 'barn',
              });
            }
          } else if (activeTarget.type === 'plot') {
            const p = s.plots[activeTarget.id];
            if (p) {
              const [px, , pz] = getPlotWorldPos(p.id, currentGridSize);
              if (!p.unlocked) {
                const pt = project(px, 0.9, pz);
                if (pt) {
                  items.push({
                    key: `lock_${p.id}`,
                    x: pt.x,
                    y: pt.y,
                    text: `کڕینی زەوی · ${p.unlockCost} سکە`,
                    kind: 'locked',
                    plotId: p.id,
                  });
                }
              } else if (p.cropId && p.progressMs >= p.durationMs) {
                const pt = project(px, 1.65, pz);
                if (pt) {
                  items.push({
                    key: `rc_${p.id}`,
                    x: pt.x,
                    y: pt.y,
                    text: `دروێنە · ${CROP_MAP[p.cropId].name}`,
                    kind: 'ready_crop',
                    plotId: p.id,
                  });
                }
              } else if (p.cropId) {
                const left = Math.max(0, Math.ceil((p.durationMs - p.progressMs) / 1000));
                const pt = project(px, 1.4, pz);
                if (pt) {
                  items.push({
                    key: `grow_${p.id}`,
                    x: pt.x,
                    y: pt.y,
                    text: `${CROP_MAP[p.cropId].name} · ${left} چرکە`,
                    kind: 'info',
                    plotId: p.id,
                  });
                }
              } else if (selectedToolRef.current.startsWith('seed:')) {
                const seedId = selectedToolRef.current.replace('seed:', '') as keyof typeof CROP_MAP;
                const seed = CROP_MAP[seedId];
                const pt = project(px, 0.95, pz);
                if (pt && seed) {
                  items.push({
                    key: `empty_${p.id}`,
                    x: pt.x,
                    y: pt.y,
                    text: `چاندنی ${seed.name} · ${seed.seedCost} سکە`,
                    kind: 'info',
                    plotId: p.id,
                  });
                }
              }
            }
          } else if (activeTarget.type === 'pen_icon') {
            const { animalId, penIndex } = activeTarget;
            const pk = makePenKey(animalId, penIndex);
            const layout = PEN_SLOT_MAP[pk];
            const def = ANIMAL_MAP[animalId];
            const pt = project(layout.cx + layout.w * 0.43, 2.25, layout.cz + layout.d * 0.5 + 0.08);
            if (pt) {
              items.push({
                key: `pen_icon_${pk}`,
                x: pt.x,
                y: pt.y,
                text: `بەرزکردنەوە و کڕینی ${def.name}`,
                kind: 'pen_icon',
                animalId,
                penIndex,
              });
            }
          } else if (activeTarget.type === 'pen') {
            const { animalId, penIndex } = activeTarget;
            const pk = makePenKey(animalId, penIndex);
            const layout = PEN_SLOT_MAP[pk];
            const def = ANIMAL_MAP[animalId];
            const groupAnimals = s.animals.filter(
              (a) => a.animalId === animalId && a.penIndex === penIndex
            );
            const count = groupAnimals.length;
            const isUnlocked = s.unlockedPens.includes(pk) || count > 0;
            const maxCap = getPenMaxCapacity(s.penLevels[pk] ?? 0);
            const pt = project(layout.cx, 2.0, layout.cz);
            if (pt) {
              if (!isUnlocked) {
                const unlockCost = getPenUnlockCost(animalId, penIndex);
                const penReqLvl = getPenUnlockLevel(animalId, penIndex);
                const penNum = penIndex === 0 ? '١' : '٢';
                items.push({
                  key: `pen_buy_${pk}`,
                  x: pt.x,
                  y: pt.y,
                  text:
                    s.level < penReqLvl
                      ? `${def.penName} ${penNum} · ئاستی ${penReqLvl}`
                      : `کردنەوەی ${def.penName} ${penNum} · ${unlockCost.toLocaleString('en-US')} سکە`,
                  kind: 'feed_animal',
                  animalId,
                  penIndex,
                });
              } else if (count === 0) {
                items.push({
                  key: `pen_empty_${pk}`,
                  x: pt.x,
                  y: pt.y,
                  text: `${def.penName} ${penIndex + 1} (0/${maxCap})`,
                  kind: 'info',
                });
              } else {
                const lead = groupAnimals[0];
                if (!lead.fed) {
                  const feedDef = ANIMAL_FEED_MAP[animalId];
                  const hasFeed = (s.feedInventory[feedDef.feedId] ?? 0) >= 1;
                  items.push({
                    key: `pen_feed_${pk}`,
                    x: pt.x,
                    y: pt.y,
                    text: hasFeed
                      ? `عەلەف بدە (${count}/${maxCap}) · ١ کیسە`
                      : `عەلەف نییە · ${feedDef.name}`,
                    kind: 'feed_animal',
                    animalId,
                    penIndex,
                  });
                } else if (lead.progressMs >= lead.durationMs) {
                  const yieldQty = getPenYield(count);
                  items.push({
                    key: `pen_ready_${pk}`,
                    x: pt.x,
                    y: pt.y,
                    text: `وەرگرتن · +${yieldQty} ${def.productName}`,
                    kind: 'ready_animal',
                    animalId,
                    penIndex,
                  });
                } else {
                  const left = Math.max(1, Math.ceil((lead.durationMs - lead.progressMs) / 1000));
                  items.push({
                    key: `pen_info_${pk}`,
                    x: pt.x,
                    y: pt.y,
                    text: `${def.name} (${count}/${maxCap}) · ${left} چرکە`,
                    kind: 'info',
                  });
                }
              }
            }
          } else if (activeTarget.type === 'mill') {
            const def = FEED_MILL_MAP[activeTarget.millId];
            const slot = MILL_SLOT_MAP[activeTarget.millId];
            const mState = s.feedMills.find((m) => m.millId === activeTarget.millId);
            const pt = project(slot.cx, 3.35, slot.cz);
            if (pt && def) {
              if (s.level < def.unlockLevel) {
                items.push({
                  key: `mill_locked_${def.id}`,
                  x: pt.x,
                  y: pt.y,
                  text: `${def.name} · ئاستی ${def.unlockLevel}`,
                  kind: 'info',
                  millId: def.id,
                });
              } else if ((mState?.readyCount ?? 0) > 0) {
                items.push({
                  key: `mill_ready_${def.id}`,
                  x: pt.x,
                  y: pt.y,
                  text: `وەرگرتن · +${mState?.readyCount} ${def.feedName}`,
                  kind: 'ready_mill',
                  millId: def.id,
                });
              } else if (mState?.crafting) {
                const left = Math.max(
                  1,
                  Math.ceil((mState.durationMs - mState.progressMs) / 1000)
                );
                items.push({
                  key: `mill_craft_${def.id}`,
                  x: pt.x,
                  y: pt.y,
                  text: `${def.name} · ${left} چرکە`,
                  kind: 'mill',
                  millId: def.id,
                });
              } else {
                items.push({
                  key: `mill_${def.id}`,
                  x: pt.x,
                  y: pt.y,
                  text: `${def.name}`,
                  kind: 'mill',
                  millId: def.id,
                });
              }
            }
          }
        }

        // Also keep tapped expansion arrow price badge visible until second tap or clicking away
        const expandInfoLvl = s.upgrades.field_size;
        const expandStillAvail = expandInfoLvl < fieldExpandDef.maxLevel;
        if (
          expandStillAvail &&
          (selectedExpandArrow !== null || hoveredTarget?.type === 'expand') &&
          !decorateKindRef.current &&
          !decorateRemoveRef.current
        ) {
          const activeDir: 'west' | 'south' =
            selectedExpandArrow ??
            (hoveredTarget?.type === 'expand' ? hoveredTarget.arrowDir : 'west');
          const [ax, , az] = getArrowWorldPos(activeDir);
          const pt = project(ax, 1.35, az);
          if (pt) {
            const curN = getFieldGridSize(expandInfoLvl);
            const nextN = curN + 1;
            const cost = fieldExpandDef.costs[expandInfoLvl];
            const isConfirm = selectedExpandArrow === activeDir;
            items.push({
              key: `expand_${activeDir}`,
              x: pt.x,
              y: pt.y,
              text: isConfirm
                ? `گەورەکردن ${curN}←${nextN} · ${cost.toLocaleString('en-US')} دینار (دووبارە دابگرە)`
                : `فراوانکردن ${curN}←${nextN} · ${cost.toLocaleString('en-US')} دینار`,
              kind: 'expand',
              arrowDir: activeDir,
            });
          }
        }

        // Also keep tapped locked plot badge visible if hovered elsewhere briefly
        if (
          selectedLockedPlotId !== null &&
          (!activeTarget || activeTarget.type !== 'plot' || activeTarget.id !== selectedLockedPlotId)
        ) {
          const p = s.plots[selectedLockedPlotId];
          if (p && !p.unlocked) {
            const [px, , pz] = getPlotWorldPos(p.id, currentGridSize);
            const pt = project(px, 0.9, pz);
            if (pt) {
              items.push({
                key: `lock_${p.id}`,
                x: pt.x,
                y: pt.y,
                text: `کڕینی زەوی · ${p.unlockCost} سکە`,
                kind: 'locked',
                plotId: p.id,
              });
            }
          }
        }

        const ageNow = Date.now();
        for (const pop of popupsRef.current) {
          const age = (ageNow - pop.createdAt) / 1000;
          const maxAge = pop.tone === 'warn' ? 2.55 : 1.15;
          if (age < maxAge) {
            const lift = pop.tone === 'warn' ? Math.min(age * 0.9, 0.55) : age * 1.45;
            const pt = project(pop.worldX, pop.worldY + lift, pop.worldZ);
            if (pt) {
              items.push({
                key: pop.id,
                x: pt.x,
                y: pt.y,
                text: pop.text,
                kind: 'popup',
                tone: pop.tone,
              });
            }
          }
        }

        setLabels(items);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown, true);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      controls.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#5E8242] text-[#FAF7F0] p-6 text-center">
        <div className="max-w-md space-y-2">
          <h2 className="font-display text-2xl font-bold">دیمەنی سێ دووری بەردەست نییە</h2>
          <p className="text-sm text-[#EAF2DE]">
            تکایە وێبگەڕەکەت نوێ بکەرەوە یان پەڕەکە ڕیفرێش بکە بۆ چالاککردنی گرافیکی سێ دووری.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <div ref={mountRef} className="w-full h-full" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((lbl) => {
          if (lbl.kind === 'barn') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={onBarnClick}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-[#FFF8EA] border-2 border-[#7A512A] text-[#332111] text-xs font-display font-bold shadow-[0_3px_0_#7A512A] hover:-translate-y-[58%] transition-transform cursor-pointer whitespace-nowrap"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'locked') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  if (lbl.plotId !== undefined) {
                    onPlotClick(lbl.plotId, getPlotWorldPos(lbl.plotId, Math.max(3, Math.round(Math.sqrt(state.plots.length)) || 3)));
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-[#FFF8EA] border-2 border-[#6B4728] text-[#2E1B02] text-xs font-display font-bold shadow-[0_3px_0_#6B4728] tabular-nums whitespace-nowrap cursor-pointer"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'expand') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  const curN = getFieldGridSize(state.upgrades.field_size);
                  const b = getFieldBounds(curN);
                  const wp: [number, number, number] =
                    lbl.arrowDir === 'south'
                      ? [b.centerX, 1.0, b.southEdge + 0.88]
                      : [b.westEdge - 0.88, 1.0, b.centerZ];
                  onExpandField(wp);
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#E5F9B8] to-[#B7E66E] hover:from-[#EEFFC7] hover:to-[#C2EE7B] border-2 border-[#2B5912] text-[#1A3809] text-xs font-display font-bold shadow-[0_3px_0_#2B5912] tabular-nums whitespace-nowrap cursor-pointer animate-ready"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'info') {
            return (
              <div
                key={lbl.key}
                className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-lg bg-[#2A3D1D]/92 border border-[#D8E8C5]/70 text-[#FFFDF5] text-[11px] font-bold tabular-nums whitespace-nowrap shadow"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </div>
            );
          }

          if (lbl.kind === 'ready_crop') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  if (lbl.plotId !== undefined) {
                    onPlotClick(lbl.plotId, getPlotWorldPos(lbl.plotId, Math.max(3, Math.round(Math.sqrt(state.plots.length)) || 3)));
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-lg bg-[#FFD44D] border-2 border-[#8C5808] text-[#332004] text-[11px] font-display font-bold shadow-[0_2px_0_#8C5808] cursor-pointer whitespace-nowrap animate-ready"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'feed_animal') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  if (lbl.animalId) {
                    const pi: PenIndex = lbl.penIndex ?? 0;
                    const layout = PEN_SLOT_MAP[makePenKey(lbl.animalId, pi)];
                    onPenClick(lbl.animalId, pi, [layout.cx, 1.8, layout.cz]);
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-[#FFF8EA] border-2 border-[#7A512A] text-[#332111] text-[11px] font-display font-bold shadow-[0_3px_0_#7A512A] cursor-pointer whitespace-nowrap tabular-nums"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'pen_icon') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  if (lbl.animalId) {
                    const pi: PenIndex = lbl.penIndex ?? 0;
                    const layout = PEN_SLOT_MAP[makePenKey(lbl.animalId, pi)];
                    onPenIconClick(lbl.animalId, pi, [layout.cx, 1.8, layout.cz]);
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-xl bg-gradient-to-b from-[#FFCA4A] to-[#D98A16] border-2 border-[#7A4A05] text-[#2F1A02] text-[11px] font-display font-bold shadow-[0_3px_0_#7A4A05] cursor-pointer whitespace-nowrap"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'ready_animal') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  if (lbl.animalId) {
                    const pi: PenIndex = lbl.penIndex ?? 0;
                    const layout = PEN_SLOT_MAP[makePenKey(lbl.animalId, pi)];
                    onPenClick(lbl.animalId, pi, [layout.cx, 1.8, layout.cz]);
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-lg bg-[#FFAD3B] border-2 border-[#7A3F04] text-[#2B1502] text-[11px] font-display font-bold shadow-[0_2px_0_#7A3F04] cursor-pointer whitespace-nowrap animate-ready"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.kind === 'mill' || lbl.kind === 'ready_mill') {
            return (
              <button
                key={lbl.key}
                type="button"
                onClick={() => {
                  if (lbl.millId) {
                    const slot = MILL_SLOT_MAP[lbl.millId];
                    onMillClick(lbl.millId, [slot.cx, 2.2, slot.cz]);
                  }
                }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-1 rounded-xl border-2 text-[11px] font-display font-bold cursor-pointer whitespace-nowrap tabular-nums anime-btn-pop ${
                  lbl.kind === 'ready_mill'
                    ? 'bg-gradient-to-b from-[#FFE875] to-[#FFC129] border-[#7A4304] text-[#2F1802] shadow-[0_3px_0_#7A4304] animate-ready anime-shine'
                    : 'bg-[#FFF9EC] border-[#6E451F] text-[#332111] shadow-[0_3px_0_#6E451F]'
                }`}
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          if (lbl.tone === 'warn') {
            return (
              <div
                key={lbl.key}
                className="absolute -translate-x-1/2 -translate-y-full px-3.5 py-1.5 rounded-xl bg-[#FFF9EC] border-2 border-[#B64E22] text-[#571B04] text-xs sm:text-[13px] font-display font-bold whitespace-nowrap shadow-[0_4px_0_rgba(140,46,12,0.72),0_8px_20px_rgba(30,20,10,0.28)]"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
                <span className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3 h-3 bg-[#FFF9EC] border-r-2 border-b-2 border-[#B64E22] rotate-45" />
              </div>
            );
          }

          return (
            <div
              key={lbl.key}
              className={`absolute -translate-x-1/2 -translate-y-1/2 text-sm sm:text-base font-display font-extrabold whitespace-nowrap anime-text-stroke ${
                lbl.tone === 'gold'
                  ? 'text-[#FFEA66]'
                  : lbl.tone === 'water'
                    ? 'text-[#8CE8FF]'
                    : lbl.tone === 'green'
                      ? 'text-[#A2FF82]'
                      : 'text-white'
              }`}
              style={{ left: lbl.x, top: lbl.y }}
            >
              {lbl.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}
