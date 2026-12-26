import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANIMAL_MAP,
  CROP_MAP,
  getAnimalBuyCost,
  getPenFeedCost,
  getPenYield,
} from '../game/catalog';
import {
  AnimatedPropRefs,
  buildAnimalMesh,
  buildBarn,
  buildCottage,
  buildCropMesh,
  buildDecoration,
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
  ToolMode,
  WorldPopup,
} from '../game/types';

// Plot layout in 3D world coordinates (4x4 grid centered on left-front meadow)
const PLOT_SPACING = 2.65;
const PLOT_ORIGIN_X = -5.6;
const PLOT_ORIGIN_Z = 0.6;

export function getPlotWorldPos(plotId: number): [number, number, number] {
  const row = Math.floor(plotId / 4);
  const col = plotId % 4;
  return [
    PLOT_ORIGIN_X + (col - 1.5) * PLOT_SPACING,
    0,
    PLOT_ORIGIN_Z + (row - 1.5) * PLOT_SPACING,
  ];
}

export const PEN_LAYOUTS: Record<
  AnimalId,
  { cx: number; cz: number; w: number; d: number; padColor: number }
> = {
  chicken: { cx: 5.0, cz: 1.0, w: 4.5, d: 4.1, padColor: 0x99d160 },
  sheep: { cx: 10.6, cz: 1.0, w: 4.5, d: 4.1, padColor: 0x86c754 },
  goat: { cx: 5.0, cz: 6.2, w: 4.5, d: 4.1, padColor: 0x91cc5a },
  cow: { cx: 10.6, cz: 6.2, w: 4.5, d: 4.1, padColor: 0x7ec24d },
  bee: { cx: 15.0, cz: 3.6, w: 3.2, d: 3.4, padColor: 0xa2d665 },
};

const PEN_ORDER: AnimalId[] = ['chicken', 'sheep', 'goat', 'cow', 'bee'];

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [0.6, 19.2, 22.5], target: [1.0, 0.2, 0.4] },
  fields: { pos: [-5.6, 12.0, 11.4], target: [-5.6, 0.2, 0.8] },
  pasture: { pos: [8.4, 12.6, 15.8], target: [8.4, 0.2, 3.4] },
  market: { pos: [6.5, 10.2, 5.8], target: [2.8, 1.5, -5.8] },
};

// Reusable scratch math objects (zero GC in render loop)
const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const _zenithDay = new THREE.Color(0x3f96e8);
const _horizonDay = new THREE.Color(0xcff0ff);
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
  onPlotClick: (plotId: number, worldPos: [number, number, number]) => void;
  onPenClick: (animalId: AnimalId, worldPos: [number, number, number]) => void;
  onBarnClick: () => void;
  onPlaceDecoration: (kind: DecorationKind, x: number, z: number, rotY: number) => void;
  onRemoveDecoration: (decId: string) => void;
}

interface FloatingLabelItem {
  key: string;
  x: number;
  y: number;
  text: string;
  kind: 'ready_crop' | 'ready_animal' | 'feed_animal' | 'locked' | 'barn' | 'info' | 'popup';
  tone?: WorldPopup['tone'];
  plotId?: number;
  animalId?: AnimalId;
}

type HoveredTarget =
  | null
  | { type: 'plot'; id: number }
  | { type: 'pen'; animalId: AnimalId }
  | { type: 'barn' };

interface AnimalActor {
  instanceId: string;
  animalId: FarmSaveState['animals'][number]['animalId'];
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
  onBarnClick,
  onPlaceDecoration,
  onRemoveDecoration,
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
    onBarnClick,
    onPlaceDecoration,
    onRemoveDecoration,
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
      onBarnClick,
      onPlaceDecoration,
      onRemoveDecoration,
    };
  }, [
    onPlotClick,
    onPenClick,
    onBarnClick,
    onPlaceDecoration,
    onRemoveDecoration,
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
    renderer.toneMappingExposure = 1.1;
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
    controls.dampingFactor = 0.07;
    controls.minDistance = 8;
    controls.maxDistance = 38;
    controls.minPolarAngle = 0.42;
    controls.maxPolarAngle = 1.18;
    controls.screenSpacePanning = false;
    controls.addEventListener('start', () => {
      pendingCameraRef.current = null;
    });

    // Bright anime daylight rig
    const hemiLight = new THREE.HemisphereLight(0xe6f6ff, 0x76ab4e, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5d9, 1.65);
    sunLight.position.set(16, 26, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22;
    sunLight.shadow.camera.bottom = -22;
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
    const ground = new THREE.Mesh(new THREE.CircleGeometry(105, 48), groundMat);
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

    // Outer storybook tree grove
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2 + 0.12;
      if (Math.sin(ang) > 0.76 && Math.abs(Math.cos(ang)) < 0.46) continue;
      const dist = 20 + (i % 3) * 3.0;
      const tree = buildDecoration(i % 3 === 0 ? 'apple_tree' : 'pine_tree', textures, propRefs);
      tree.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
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
    addPathStrip(0.2, 1.0, 2.3, 16.5);
    addPathStrip(0.8, -4.4, 15.2, 2.3);
    addPathStrip(7.8, 3.6, 13.6, 1.25);
    addPathStrip(7.8, 3.6, 1.15, 9.6);
    addPathStrip(-5.6, 0.6, 11.6, 11.6);

    // Sparkling Anime Pond with Lily Pads, Pink Lotus & Pulsing Ripples! (Positioned north of pens)
    const pondBank = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.3, 0.14, 24),
      new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, map: textures.stone })
    );
    pondBank.position.set(10.2, 0.04, -5.6);
    pondBank.scale.set(1.08, 1, 0.78);
    pondBank.receiveShadow = true;
    scene.add(pondBank);

    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.62, 2.62, 0.16, 24),
      new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, map: textures.water })
    );
    pondWater.position.set(10.2, 0.06, -5.6);
    pondWater.scale.set(1.08, 1, 0.78);
    scene.add(pondWater);

    const rippleRing1 = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    rippleRing1.rotation.x = -Math.PI / 2;
    rippleRing1.position.set(9.8, 0.16, -5.4);
    scene.add(rippleRing1);

    const rippleRing2 = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.4, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    rippleRing2.rotation.x = -Math.PI / 2;
    rippleRing2.position.set(11.0, 0.16, -5.9);
    scene.add(rippleRing2);

    // Lily pads & pink lotus flowers
    [
      [9.2, -5.2],
      [11.1, -5.4],
      [10.4, -6.2],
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
    scarecrow.position.set(-11.4, 0, 0.6);
    scarecrow.rotation.y = Math.PI / 2 - 0.2;
    scene.add(scarecrow);

    // Separate Fenced Pens for Each Species (Chicken Coop, Sheep Pen, Goat Pen, Cow Pen, Beehive Corner)
    const penPickTargets: THREE.Object3D[] = [];
    const penVisuals: Record<
      AnimalId,
      {
        troughGrain: THREE.Object3D | null;
        highlightRing: THREE.Mesh;
      }
    > = {} as Record<AnimalId, { troughGrain: THREE.Object3D | null; highlightRing: THREE.Mesh }>;

    const hitPlaneMat = new THREE.MeshBasicMaterial({
      visible: false,
    });

    PEN_ORDER.forEach((animalId) => {
      const layout = PEN_LAYOUTS[animalId];
      const penGroup = new THREE.Group();
      penGroup.position.set(layout.cx, 0, layout.cz);

      // Pen ground pad
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(layout.w, 0.04, layout.d),
        new THREE.MeshToonMaterial({ gradientMap: textures.toonRamp, color: layout.padColor })
      );
      pad.position.y = 0.02;
      pad.receiveShadow = true;
      penGroup.add(pad);

      // Low wood perimeter border for crisp anime framing
      if (animalId !== 'bee') {
        const hw = layout.w / 2;
        const hd = layout.d / 2;
        const segLen = 2.22;
        // Back wall (2 segments)
        [-hw / 2, hw / 2].forEach((fx) => {
          const f = buildFenceSegment(textures, segLen);
          f.position.set(fx, 0, -hd);
          penGroup.add(f);
        });
        // Front wall (left & right corners with wide entrance gap)
        [-hw / 2 - 0.25, hw / 2 + 0.25].forEach((fx) => {
          const f = buildFenceSegment(textures, 1.45);
          f.position.set(fx, 0, hd);
          penGroup.add(f);
        });
        // Side walls (2 segments each)
        [-hd / 2, hd / 2].forEach((fz) => {
          const fl = buildFenceSegment(textures, 2.02);
          fl.position.set(-hw, 0, fz);
          fl.rotation.y = Math.PI / 2;
          penGroup.add(fl);
          const fr = buildFenceSegment(textures, 2.02);
          fr.position.set(hw, 0, fz);
          fr.rotation.y = Math.PI / 2;
          penGroup.add(fr);
        });
      }

      // Cozy shelter tucked inside back-right of each pen
      const shelter = buildPenShelter(textures, animalId);
      if (animalId === 'bee') {
        shelter.position.set(0, 0, 0);
      } else {
        shelter.position.set(layout.w * 0.22, 0, -layout.d * 0.24);
      }
      penGroup.add(shelter);

      // Feed trough at front-left of each pen (shows piled golden grain when fed!)
      const trough = buildFeedTrough(textures, false);
      if (animalId === 'bee') {
        trough.scale.setScalar(0.8);
        trough.position.set(0, 0, 1.35);
      } else {
        trough.position.set(-layout.w * 0.24, 0, layout.d * 0.26);
      }
      penGroup.add(trough);
      const troughGrain = trough.getObjectByName('troughGrain') ?? null;

      // Cute circular portrait medallion post at the front-right corner (no text, pure icon!)
      const iconUrl = ANIMAL_MAP[animalId].imageUrl;
      if (iconUrl) {
        const iconPost = buildPenIconPost(textures, iconUrl);
        if (animalId === 'bee') {
          iconPost.position.set(-1.35, 0, 1.35);
          iconPost.rotation.y = 0.28;
        } else {
          iconPost.position.set(layout.w * 0.44, 0, layout.d * 0.5 + 0.08);
          iconPost.rotation.y = -0.18;
        }
        penGroup.add(iconPost);
      }

      // Subtle hover/ready highlight frame
      const highlightRing = new THREE.Mesh(
        new THREE.RingGeometry(Math.min(layout.w, layout.d) * 0.44, Math.min(layout.w, layout.d) * 0.49, 28),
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

      // Invisible interactive hit box covering the entire pen for effortless clicking/hovering
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(layout.w, 1.6, layout.d),
        hitPlaneMat
      );
      hitBox.position.y = 0.8;
      hitBox.userData = { interactType: 'pen', animalId };
      penGroup.add(hitBox);
      penPickTargets.push(hitBox);

      scene.add(penGroup);
      penVisuals[animalId] = { troughGrain, highlightRing };
    });

    // 85 Floating Pink Sakura / Spring Blossom Petals!
    const petalCount = 85;
    const petalGeo = new THREE.PlaneGeometry(0.18, 0.12);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xffc2d6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalMesh.frustumCulled = false;
    const petalSeeds = Array.from({ length: petalCount }, (_, i) => ({
      x: ((i * 13.7) % 34) - 17,
      y: (i * 0.9) % 14 + 1,
      z: ((i * 17.3) % 30) - 15,
      phase: i * 0.65,
      speed: 0.9 + (i % 4) * 0.25,
    }));
    scene.add(petalMesh);

    // 8 Fluttering Multi-Colored Anime Butterflies!
    const butterflies: ButterflyActor[] = [];
    const bfColors = [0xffd84a, 0xff80b5, 0x73d8ff, 0xff9f45, 0xca8cff];
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const wm = new THREE.MeshBasicMaterial({
        color: bfColors[i % bfColors.length],
        side: THREE.DoubleSide,
      });
      const wingL = new THREE.Mesh(new THREE.CircleGeometry(0.18, 6), wm);
      wingL.position.x = -0.1;
      wingL.rotation.x = Math.PI / 2;
      const wingR = new THREE.Mesh(new THREE.CircleGeometry(0.18, 6), wm);
      wingR.position.x = 0.1;
      wingR.rotation.x = Math.PI / 2;
      g.add(wingL, wingR);
      scene.add(g);
      butterflies.push({
        group: g,
        wingL,
        wingR,
        centerX: i % 2 === 0 ? -5.5 + (i % 3) * 1.8 : 6.5 + (i % 3) * 1.2,
        centerZ: i % 2 === 0 ? 0.5 + (i % 2) * 3 : 1.5 - (i % 2) * 3,
        radius: 1.4 + (i % 3) * 0.7,
        speed: 0.8 + (i % 4) * 0.22,
        phase: i * 1.3,
        height: 1.4 + (i % 3) * 0.45,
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

    // Magical 3D burst particles triggered on plant/water/harvest/animal collect!
    const burstParticles: BurstParticle[] = [];
    const burstGeo = new THREE.OctahedronGeometry(0.14, 0);
    const spawnBurst = (wx: number, wy: number, wz: number, tone: WorldPopup['tone']) => {
      const col =
        tone === 'gold'
          ? 0xffe159
          : tone === 'water'
            ? 0x6dd9ff
            : tone === 'green'
              ? 0x7ef279
              : 0xffffff;
      const mat = new THREE.MeshBasicMaterial({ color: col });
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(burstGeo, mat);
        m.position.set(wx, wy, wz);
        scene.add(m);
        const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 1.6 + Math.random() * 2.0;
        burstParticles.push({
          mesh: m,
          vx: Math.cos(ang) * spd,
          vy: 2.8 + Math.random() * 2.2,
          vz: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.25,
        });
      }
    };

    // 16 Interactive Toon Soil Plots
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

    interface PlotVisual {
      id: number;
      soil: THREE.Mesh;
      border: THREE.Mesh;
      cropAnchor: THREE.Group;
      cropSignature: string;
      popScale: number;
    }

    const plotVisuals: PlotVisual[] = [];
    const plotPickTargets: THREE.Object3D[] = [];

    for (let id = 0; id < 16; id++) {
      const [px, , pz] = getPlotWorldPos(id);
      const group = new THREE.Group();
      group.position.set(px, 0, pz);

      const border = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 2.4), borderMat);
      border.position.y = 0.12;
      border.castShadow = true;
      border.receiveShadow = true;
      group.add(border);

      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 2.14), plotDryMat);
      soil.position.y = 0.14;
      soil.receiveShadow = true;
      soil.userData = { interactType: 'plot', plotId: id };
      group.add(soil);
      plotPickTargets.push(soil);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.y = 0.28;
      group.add(cropAnchor);

      scene.add(group);
      plotVisuals.push({
        id,
        soil,
        border,
        cropAnchor,
        cropSignature: '',
        popScale: 1,
      });
    }

    const hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.38, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffe875,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.position.y = 0.31;
    hoverRing.visible = false;
    scene.add(hoverRing);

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

      const speciesCounters: Record<AnimalId, number> = {
        chicken: 0,
        sheep: 0,
        goat: 0,
        cow: 0,
        bee: 0,
      };

      currentList.forEach((pen) => {
        const localIdx = speciesCounters[pen.animalId];
        speciesCounters[pen.animalId] += 1;
        const layout = PEN_LAYOUTS[pen.animalId];

        let actor = animalActors.get(pen.instanceId);
        if (!actor) {
          const mesh = buildAnimalMesh(pen.animalId, textures);
          const col = localIdx % 2;
          const row = Math.floor(localIdx / 2);
          const hx =
            pen.animalId === 'bee'
              ? layout.cx
              : layout.cx - 0.75 + col * 1.45;
          const hz =
            pen.animalId === 'bee'
              ? layout.cz
              : layout.cz + 0.1 + row * 0.95;
          mesh.position.set(hx, 0, hz);
          mesh.traverse((c) => {
            c.userData.interactType = 'pen';
            c.userData.animalId = pen.animalId;
          });

          const readyRing = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.74, 24),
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

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    let hoveredTarget: HoveredTarget = null;
    let selectedLockedPlotId: number | null = null;
    let lastHoverTs = 0;

    const onPointerMove = (e: PointerEvent) => {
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

      const plotHits = raycaster.intersectObjects(plotPickTargets, false);
      if (plotHits.length > 0) {
        const plotId = plotHits[0].object.userData.plotId as number;
        const [px, , pz] = getPlotWorldPos(plotId);
        hoverRing.position.set(px, 0.32, pz);
        hoverRing.visible = true;
        hoveredTarget = { type: 'plot', id: plotId };
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const penHits = raycaster.intersectObjects([...animalPickTargets, ...penPickTargets], true);
      if (penHits.length > 0) {
        const animalId = penHits[0].object.userData.animalId as AnimalId | undefined;
        hoveredTarget = animalId ? { type: 'pen', animalId } : null;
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

    const onPointerUp = (e: PointerEvent) => {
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

      const penHits = raycaster.intersectObjects([...animalPickTargets, ...penPickTargets], true);
      if (penHits.length > 0) {
        selectedLockedPlotId = null;
        const animalId = penHits[0].object.userData.animalId as AnimalId | undefined;
        if (animalId) {
          const layout = PEN_LAYOUTS[animalId];
          callbacksRef.current.onPenClick(animalId, [layout.cx, 1.8, layout.cz]);
          return;
        }
      }

      const plotHits = raycaster.intersectObjects(plotPickTargets, false);
      if (plotHits.length > 0) {
        const plotId = plotHits[0].object.userData.plotId as number;
        const plotData = stateRef.current.plots[plotId];
        const [px, , pz] = getPlotWorldPos(plotId);

        // On locked plots: first tap reveals the price label; second tap or clicking the badge buys it!
        if (plotData && !plotData.unlocked) {
          if (selectedLockedPlotId === plotId) {
            selectedLockedPlotId = null;
            callbacksRef.current.onPlotClick(plotId, [px, 1.2, pz]);
          } else {
            selectedLockedPlotId = plotId;
            hoveredTarget = { type: 'plot', id: plotId };
          }
          return;
        }

        selectedLockedPlotId = null;
        callbacksRef.current.onPlotClick(plotId, [px, 1.2, pz]);
        return;
      }

      const barnHits = raycaster.intersectObject(barnGroup, true);
      if (barnHits.length > 0) {
        selectedLockedPlotId = null;
        callbacksRef.current.onBarnClick();
        return;
      }

      // Clicking empty ground clears any selected locked plot tooltip
      selectedLockedPlotId = null;
      hoveredTarget = null;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -14, 14);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -12, 12);
      controls.update();

      // Always bright, lush, eternal anime spring!
      const isRainy = false;
      skyUniforms.uZenith.value.copy(_zenithDay);
      skyUniforms.uHorizon.value.copy(_horizonDay);
      sunLight.intensity = 1.65;
      sunLight.color.setHex(0xfff5d9);
      hemiLight.intensity = 1.05;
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

      // Animate drifting pink sakura petals
      for (let i = 0; i < petalCount; i++) {
        const ps = petalSeeds[i];
        ps.y -= dt * ps.speed * 0.65;
        ps.x += Math.sin(elapsed * 1.1 + ps.phase) * dt * 0.75 + dt * 0.45;
        if (ps.y < 0.1) ps.y = 13 + (i % 4);
        if (ps.x > 18) ps.x = -18;
        _dummy.position.set(ps.x, ps.y, ps.z);
        _dummy.rotation.set(elapsed * 2 + ps.phase, elapsed * 1.4, ps.phase);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        petalMesh.setMatrixAt(i, _dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      // Animate fluttering butterflies
      for (const bf of butterflies) {
        const a = elapsed * bf.speed + bf.phase;
        bf.group.position.set(
          bf.centerX + Math.cos(a) * bf.radius,
          bf.height + Math.sin(a * 2.5) * 0.25,
          bf.centerZ + Math.sin(a * 1.5) * bf.radius * 0.7
        );
        bf.group.rotation.y = -a;
        const flap = Math.sin(elapsed * 16 + bf.phase) * 0.78;
        bf.wingL.rotation.y = flap;
        bf.wingR.rotation.y = -flap;
      }

      // Animate pond caustic ripples
      const r1 = (elapsed * 0.55) % 1;
      rippleRing1.scale.setScalar(0.5 + r1 * 1.9);
      (rippleRing1.material as THREE.MeshBasicMaterial).opacity = (1 - r1) * 0.6;
      const r2 = (elapsed * 0.55 + 0.5) % 1;
      rippleRing2.scale.setScalar(0.4 + r2 * 1.7);
      (rippleRing2.material as THREE.MeshBasicMaterial).opacity = (1 - r2) * 0.5;

      // Windmill sails, barn weathervane & chimney smoke
      const breezeSpeed = isRainy ? 2.4 : 1.55 + Math.sin(elapsed * 0.7) * 0.28;
      propRefs.windmillSails.forEach((sail) => {
        sail.rotation.z -= dt * breezeSpeed;
      });
      propRefs.weatherVanes?.forEach((vane) => {
        vane.rotation.y = Math.sin(elapsed * 0.85) * 0.48;
      });
      propRefs.smokePuffs.forEach((puff) => {
        const p = (elapsed * 0.62 + (puff.userData.phase as number)) % 2.8;
        puff.position.y = (puff.userData.baseY as number) + p * 0.8;
        puff.position.x = -0.98 + Math.sin(p * 2.2) * 0.14;
        puff.scale.setScalar(0.7 + p * 0.52);
        (puff.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 * (1 - p / 2.8));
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
        bp.mesh.rotation.x += dt * 7;
        bp.mesh.rotation.y += dt * 6;
        const sc = Math.max(0.01, 1 - bp.life / bp.maxLife);
        bp.mesh.scale.setScalar(sc);
      }

      // Sync 16 plots with juicy pop-in bounce!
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

        const isWet = data.watered || isRainy;
        pv.soil.material = isWet ? plotWetMat : plotDryMat;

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
          const readyPulse = isReady ? 1 + Math.sin(elapsed * 5.0 + pv.id) * 0.06 : 1;
          pv.cropAnchor.scale.setScalar(pv.popScale * readyPulse);
          pv.cropAnchor.rotation.z = Math.sin(elapsed * 2.4 + pv.id * 0.7) * 0.055;
        }
      }

      // Update separated pens (feed trough grain + hover/ready ring)
      PEN_ORDER.forEach((animalId) => {
        const groupAnimals = s.animals.filter((a) => a.animalId === animalId);
        const visual = penVisuals[animalId];
        const anyFed = groupAnimals.some((a) => a.fed);
        const isReady = groupAnimals.some((a) => a.fed && a.progressMs >= a.durationMs);
        if (visual.troughGrain) {
          visual.troughGrain.visible = anyFed;
        }
        const isHovered = hoveredTarget?.type === 'pen' && hoveredTarget.animalId === animalId;
        visual.highlightRing.visible = isHovered || isReady;
        if (visual.highlightRing.visible) {
          (visual.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(
            isReady ? 0xffe042 : anyFed ? 0x9ef078 : 0xffffff
          );
        }
      });

      // Lively roaming anime animals strictly inside their own fenced pen!
      animalActors.forEach((actor) => {
        const pen = s.animals.find((a) => a.instanceId === actor.instanceId);
        const isReady = Boolean(pen && pen.fed && pen.progressMs >= pen.durationMs);
        const layout = PEN_LAYOUTS[actor.animalId];
        actor.readyRing.visible = isReady;

        if (actor.animalId === 'bee') {
          const orbit = actor.mesh.getObjectByName('orbitingBees');
          if (orbit) orbit.rotation.y += dt * (pen?.fed ? 3.2 : 1.0);
        } else {
          const dx = actor.goalX - actor.mesh.position.x;
          const dz = actor.goalZ - actor.mesh.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.14) {
            const speed =
              actor.animalId === 'cow' ? 0.56 : actor.animalId === 'goat' ? 0.92 : 0.85;
            actor.mesh.position.x += (dx / d) * speed * dt;
            actor.mesh.position.z += (dz / d) * speed * dt;
            actor.mesh.rotation.y = Math.atan2(dx, dz);
            actor.hopPhase += dt * 9.5;
            actor.mesh.position.y = Math.abs(Math.sin(actor.hopPhase)) * 0.11;
            actor.mesh.rotation.z = Math.sin(actor.hopPhase) * 0.055;
          } else {
            const happyAmp = pen?.fed ? 0.06 : 0.025;
            const happySpd = pen?.fed ? 4.2 : 2.0;
            actor.mesh.position.y = Math.abs(Math.sin(elapsed * happySpd + actor.hopPhase)) * happyAmp;
            actor.mesh.rotation.z = Math.sin(elapsed * happySpd * 0.5 + actor.hopPhase) * (pen?.fed ? 0.035 : 0.01);
            actor.waitTimer -= dt;
            if (actor.waitTimer <= 0) {
              // Keep inside own pen, clear of back shelter
              actor.goalX = layout.cx + (Math.random() - 0.5) * (layout.w - 1.5);
              actor.goalZ = layout.cz + 0.05 + Math.random() * (layout.d * 0.5 - 0.85);
              actor.waitTimer = 1.6 + Math.random() * 2.8;
            }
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
              const [px, , pz] = getPlotWorldPos(p.id);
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
                    text: p.watered
                      ? `${CROP_MAP[p.cropId].name} · ${left} چرکە`
                      : `${CROP_MAP[p.cropId].name} · ئاوی دەوێت`,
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
          } else if (activeTarget.type === 'pen') {
            const animalId = activeTarget.animalId;
            const layout = PEN_LAYOUTS[animalId];
            const def = ANIMAL_MAP[animalId];
            const groupAnimals = s.animals.filter((a) => a.animalId === animalId);
            const count = groupAnimals.length;
            const pt = project(layout.cx, 2.2, layout.cz);
            if (pt) {
              if (count === 0) {
                const buyCost = getAnimalBuyCost(animalId, 0);
                items.push({
                  key: `pen_buy_${animalId}`,
                  x: pt.x,
                  y: pt.y,
                  text: `${def.penName} · کڕین ${buyCost} سکە`,
                  kind: 'feed_animal',
                  animalId,
                });
              } else {
                const lead = groupAnimals[0];
                if (!lead.fed) {
                  const feedCost = getPenFeedCost(animalId, count);
                  items.push({
                    key: `pen_feed_${animalId}`,
                    x: pt.x,
                    y: pt.y,
                    text: `خواردن بدە · ${feedCost} سکە`,
                    kind: 'feed_animal',
                    animalId,
                  });
                } else if (lead.progressMs >= lead.durationMs) {
                  const yieldQty = getPenYield(count);
                  items.push({
                    key: `pen_ready_${animalId}`,
                    x: pt.x,
                    y: pt.y,
                    text: `وەرگرتن · +${yieldQty} ${def.productName}`,
                    kind: 'ready_animal',
                    animalId,
                  });
                } else {
                  const left = Math.max(1, Math.ceil((lead.durationMs - lead.progressMs) / 1000));
                  items.push({
                    key: `pen_info_${animalId}`,
                    x: pt.x,
                    y: pt.y,
                    text: `${def.name} (${count}) · ${left} چرکە`,
                    kind: 'info',
                  });
                }
              }
            }
          }
        }

        // Also keep tapped locked plot badge visible if hovered elsewhere briefly
        if (
          selectedLockedPlotId !== null &&
          (!activeTarget || activeTarget.type !== 'plot' || activeTarget.id !== selectedLockedPlotId)
        ) {
          const p = s.plots[selectedLockedPlotId];
          if (p && !p.unlocked) {
            const [px, , pz] = getPlotWorldPos(p.id);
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
          if (age < 1.15) {
            const pt = project(pop.worldX, pop.worldY + age * 1.45, pop.worldZ);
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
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
                    onPlotClick(lbl.plotId, getPlotWorldPos(lbl.plotId));
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-[#FFF8EA] border-2 border-[#6B4728] text-[#2E1B02] text-xs font-display font-bold shadow-[0_3px_0_#6B4728] tabular-nums whitespace-nowrap cursor-pointer"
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
                    onPlotClick(lbl.plotId, getPlotWorldPos(lbl.plotId));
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
                    const layout = PEN_LAYOUTS[lbl.animalId];
                    onPenClick(lbl.animalId, [layout.cx, 1.8, layout.cz]);
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-[#FFF8EA] border-2 border-[#7A512A] text-[#332111] text-[11px] font-display font-bold shadow-[0_3px_0_#7A512A] cursor-pointer whitespace-nowrap tabular-nums"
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
                    const layout = PEN_LAYOUTS[lbl.animalId];
                    onPenClick(lbl.animalId, [layout.cx, 1.8, layout.cz]);
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-lg bg-[#FFAD3B] border-2 border-[#7A3F04] text-[#2B1502] text-[11px] font-display font-bold shadow-[0_2px_0_#7A3F04] cursor-pointer whitespace-nowrap animate-ready"
                style={{ left: lbl.x, top: lbl.y }}
              >
                {lbl.text}
              </button>
            );
          }

          return (
            <div
              key={lbl.key}
              className={`absolute -translate-x-1/2 -translate-y-1/2 text-xs sm:text-sm font-display font-bold whitespace-nowrap drop-shadow-[0_2px_3px_rgba(30,18,8,0.85)] ${
                lbl.tone === 'gold'
                  ? 'text-[#FFE96B]'
                  : lbl.tone === 'water'
                    ? 'text-[#9CE9FF]'
                    : lbl.tone === 'green'
                      ? 'text-[#AEFF96]'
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
