import * as THREE from 'three';
import { AnimalId, CropId, DecorationKind, MillId } from '../types';
import { ProceduralTexturePack } from './textures';

export interface AnimatedPropRefs {
  windmillSails: THREE.Object3D[];
  weatherVanes?: THREE.Object3D[];
  lanternBulbs: THREE.MeshToonMaterial[];
  windowMaterials: THREE.MeshToonMaterial[];
  smokePuffs: THREE.Mesh[];
}

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: 0x26170f,
  side: THREE.BackSide,
});

function toonMat(
  tex: ProceduralTexturePack,
  params: THREE.MeshToonMaterialParameters
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    gradientMap: tex.toonRamp,
    ...params,
  });
}

/**
 * Adds a crisp soft-brown anime inverted-hull ink outline to hero meshes!
 */
function addAnimeOutlines(root: THREE.Object3D, thickness = 1.045) {
  const targets: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (
      m.isMesh &&
      !m.userData.noOutline &&
      m.geometry &&
      !((m.material as THREE.Material)?.transparent)
    ) {
      targets.push(m);
    }
  });
  for (const mesh of targets) {
    const outline = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
    outline.scale.setScalar(thickness);
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.userData.noOutline = true;
    outline.userData.isOutline = true;
    mesh.add(outline);
  }
}

function enableShadows(group: THREE.Object3D, cast = true, receive = true) {
  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && !m.userData.isOutline) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

export function buildBarn(
  tex: ProceduralTexturePack,
  refs: AnimatedPropRefs
): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = toonMat(tex, { map: tex.stone });
  const redWoodMat = toonMat(tex, { map: tex.barnWood });
  const creamMat = toonMat(tex, { color: 0xfff8ea });
  const roofMat = toonMat(tex, { map: tex.roofTile });
  const cedarMat = toonMat(tex, { color: 0x99653a });
  const goldMat = toonMat(tex, { color: 0xf7c548, emissive: 0x5c3a04, emissiveIntensity: 0.25 });
  const hayMat = toonMat(tex, { color: 0xf2cd57 });
  const winMat = toonMat(tex, {
    color: 0x4b6c85,
    emissive: 0xffbe55,
    emissiveIntensity: 0.2,
  });
  refs.windowMaterials.push(winMat);

  // Stone foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.56, 4.4), stoneMat);
  base.position.y = 0.28;
  group.add(base);

  // Main barn body
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.85, 4.0), redWoodMat);
  body.position.y = 1.98;
  group.add(body);

  // Gambrel anime-style curved roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.15, 0);
  roofShape.lineTo(-2.1, 1.55);
  roofShape.lineTo(0, 2.55);
  roofShape.lineTo(2.1, 1.55);
  roofShape.lineTo(3.15, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 4.55,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -2.275);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 3.3;
  group.add(roof);

  // White corner trim posts
  const trimGeo = new THREE.BoxGeometry(0.2, 2.9, 0.2);
  [
    [-2.58, 2.0, 1.98],
    [2.58, 2.0, 1.98],
    [-2.58, 2.0, -1.98],
    [2.58, 2.0, -1.98],
  ].forEach(([x, y, z]) => {
    const t = new THREE.Mesh(trimGeo, creamMat);
    t.position.set(x, y, z);
    group.add(t);
  });

  // Double barn doors with X bracing
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.05, 0.14), creamMat);
  door.position.set(0, 1.48, 2.02);
  group.add(door);

  const innerDoor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.74, 0.16), redWoodMat);
  innerDoor.position.set(0, 1.46, 2.04);
  group.add(innerDoor);

  const braceGeo = new THREE.BoxGeometry(0.15, 2.38, 0.2);
  const brace1 = new THREE.Mesh(braceGeo, creamMat);
  brace1.position.set(0, 1.46, 2.06);
  brace1.rotation.z = 0.78;
  group.add(brace1);

  const brace2 = new THREE.Mesh(braceGeo, creamMat);
  brace2.position.set(0, 1.46, 2.06);
  brace2.rotation.z = -0.78;
  group.add(brace2);

  // Loft window + cozy hay peeking out
  const loftFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.18), creamMat);
  loftFrame.position.set(0, 4.3, 2.28);
  group.add(loftFrame);

  const loftInner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.74, 0.2), winMat);
  loftInner.position.set(0, 4.3, 2.3);
  group.add(loftInner);

  const hayPeek = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.3, 0.48), hayMat);
  hayPeek.position.set(0, 4.02, 2.48);
  group.add(hayPeek);

  // Golden rooster weathervane on ridge (rotates gently in the breeze)
  const vanePole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8), goldMat);
  vanePole.position.set(0, 6.25, 0.35);
  group.add(vanePole);
  const vaneSpinner = new THREE.Group();
  vaneSpinner.position.set(0, 6.62, 0.35);
  const vaneArrow = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.08), goldMat);
  vaneSpinner.add(vaneArrow);
  const vaneRooster = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 8), goldMat);
  vaneRooster.position.set(0.24, 0.22, 0);
  vaneRooster.rotation.z = -0.35;
  vaneSpinner.add(vaneRooster);
  group.add(vaneSpinner);
  refs.weatherVanes?.push(vaneSpinner);

  // Attached colorful Hay Day Market Stall Canopy on right side
  const stallDeck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.26, 2.75), cedarMat);
  stallDeck.position.set(4.0, 0.13, 0.3);
  group.add(stallDeck);

  [
    [2.95, 1.2, 1.45],
    [5.1, 1.2, 1.45],
    [2.95, 1.4, -0.75],
    [5.1, 1.4, -0.75],
  ].forEach(([x, y, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.3, 8), cedarMat);
    post.position.set(x, y, z);
    group.add(post);
  });

  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 2.78), creamMat);
  awning.position.set(4.05, 2.35, 0.32);
  awning.rotation.x = 0.22;
  group.add(awning);

  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.21, 2.82), redWoodMat);
    stripe.position.set(2.9 + i * 0.58, 2.36, 0.32);
    stripe.rotation.x = 0.22;
    group.add(stripe);
  }

  // Cheerful pennant bunting flags across stall front!
  const flagCols = [0xff6b81, 0xffd34e, 0x56d47d, 0x55b6ff, 0xff9f43];
  for (let i = 0; i < 5; i++) {
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.32, 3),
      toonMat(tex, { color: flagCols[i] })
    );
    flag.rotation.x = Math.PI;
    flag.position.set(3.15 + i * 0.44, 1.92, 1.56);
    flag.userData.noOutline = true;
    group.add(flag);
  }

  // Produce crates under canopy
  const crateColors = [0xff473a, 0xffc636, 0x55b83b];
  crateColors.forEach((col, i) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.44, 0.65), cedarMat);
    crate.position.set(3.22 + i * 0.8, 0.46, 0.95);
    group.add(crate);
    const fruitMat = toonMat(tex, { color: col });
    for (let j = 0; j < 4; j++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), fruitMat);
      f.position.set(
        3.08 + i * 0.8 + (j % 2) * 0.28,
        0.74,
        0.82 + Math.floor(j / 2) * 0.26
      );
      group.add(f);
    }
  });

  enableShadows(group);
  addAnimeOutlines(group, 1.035);
  return group;
}

export function buildSilo(tex: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = toonMat(tex, { map: tex.stone });
  const siloMat = toonMat(tex, { color: 0xf4ece0 });
  const bandMat = toonMat(tex, { color: 0x6f757d });
  const domeMat = toonMat(tex, { color: 0xc95f36 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.72, 18), stoneMat);
  base.position.y = 0.36;
  group.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.3, 5.0, 20), siloMat);
  tower.position.y = 3.15;
  group.add(tower);

  [1.45, 2.6, 3.75, 4.9].forEach((y) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.31, 0.06, 8, 24), bandMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat
  );
  dome.position.y = 5.6;
  group.add(dome);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.58, 10), bandMat);
  cap.position.y = 7.12;
  group.add(cap);

  enableShadows(group);
  addAnimeOutlines(group, 1.03);
  return group;
}

export function buildCottage(
  tex: ProceduralTexturePack,
  refs: AnimatedPropRefs
): THREE.Group {
  const group = new THREE.Group();
  const plasterMat = toonMat(tex, { color: 0xfff7e8 });
  const roofMat = toonMat(tex, { map: tex.roofTile });
  const stoneMat = toonMat(tex, { map: tex.stone });
  const woodMat = toonMat(tex, { color: 0x875431 });
  const winMat = toonMat(tex, {
    color: 0x5c7c94,
    emissive: 0xffc65c,
    emissiveIntensity: 0.25,
  });
  refs.windowMaterials.push(winMat);

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.48, 3.3), stoneMat);
  base.position.y = 0.24;
  group.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.15, 3.0), plasterMat);
  body.position.y = 1.5;
  group.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.28, 2.05, 4), roofMat);
  roof.position.y = 3.55;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.1, 1, 0.94);
  group.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.4, 0.16), woodMat);
  door.position.set(0, 1.15, 1.52);
  group.add(door);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 0.8), stoneMat);
  porch.position.set(0, 0.11, 1.88);
  group.add(porch);

  // Cute anime flower boxes under glowing windows!
  [-1.08, 1.08].forEach((x) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.14), winMat);
    win.position.set(x, 1.62, 1.52);
    group.add(win);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.26), woodMat);
    box.position.set(x, 1.24, 1.6);
    group.add(box);

    [-0.22, 0, 0.22].forEach((dx, i) => {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 7),
        toonMat(tex, { color: i === 1 ? 0xffd34e : 0xff6b8b })
      );
      fl.position.set(x + dx, 1.38, 1.62);
      fl.userData.noOutline = true;
      group.add(fl);
    });
  });

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.65, 0.58), stoneMat);
  chimney.position.set(-0.98, 3.8, -0.58);
  group.add(chimney);

  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24 + i * 0.09, 10, 10), smokeMat.clone());
    puff.position.set(-0.98, 4.75 + i * 0.48, -0.58);
    puff.userData.baseY = 4.75;
    puff.userData.phase = i * 1.65;
    puff.userData.noOutline = true;
    puff.castShadow = false;
    group.add(puff);
    refs.smokePuffs.push(puff);
  }

  enableShadows(group);
  addAnimeOutlines(group, 1.035);
  return group;
}

export function buildScarecrow(tex: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  const woodMat = toonMat(tex, { color: 0x8a5b32 });
  const shirtMat = toonMat(tex, { color: 0x3f88c5 });
  const strawMat = toonMat(tex, { color: 0xf4c95d });
  const hatMat = toonMat(tex, { color: 0xd99b26 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 7), woodMat);
  pole.position.y = 0.95;
  group.add(pole);

  const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.55, 7), woodMat);
  arms.rotation.z = Math.PI / 2;
  arms.position.y = 1.32;
  group.add(arms);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.7, 0.3), shirtMat);
  torso.position.y = 1.2;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), strawMat);
  head.position.y = 1.82;
  group.add(head);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.08, 12), hatMat);
  brim.position.y = 2.02;
  group.add(brim);

  const top = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 10), hatMat);
  top.position.y = 2.26;
  group.add(top);

  enableShadows(group);
  addAnimeOutlines(group, 1.055);
  return group;
}

export function buildFenceSegment(
  tex: ProceduralTexturePack,
  length = 2.1
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = toonMat(tex, { color: 0xba8552 });
  const darkWood = toonMat(tex, { color: 0x8a5b32 });

  [-length / 2, length / 2].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.18), darkWood);
    post.position.set(x, 0.48, 0);
    group.add(post);
  });

  [0.34, 0.72].forEach((y) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.11, 0.09), woodMat);
    rail.position.y = y;
    group.add(rail);
  });

  enableShadows(group);
  addAnimeOutlines(group, 1.04);
  return group;
}

export function buildDecoration(
  kind: DecorationKind,
  tex: ProceduralTexturePack,
  refs: AnimatedPropRefs
): THREE.Group {
  const group = new THREE.Group();

  switch (kind) {
    case 'apple_tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.36, 1.6, 8),
        toonMat(tex, { color: 0x85522f })
      );
      trunk.position.y = 0.8;
      group.add(trunk);

      const leafMat1 = toonMat(tex, { color: 0x56ab3f });
      const leafMat2 = toonMat(tex, { color: 0x76cc52 });
      const puffs: [number, number, number, number][] = [
        [0, 2.1, 0, 1.12],
        [-0.58, 1.88, 0.32, 0.78],
        [0.62, 1.94, -0.26, 0.8],
        [0.12, 2.75, 0.1, 0.72],
      ];
      puffs.forEach(([x, y, z, r], i) => {
        const s = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 1),
          i % 2 === 0 ? leafMat1 : leafMat2
        );
        s.position.set(x, y, z);
        group.add(s);
      });

      const appleMat = toonMat(tex, { color: 0xf23b2e });
      [
        [0.76, 2.02, 0.6],
        [-0.72, 2.08, 0.55],
        [0.25, 2.6, 0.68],
        [-0.2, 1.76, 0.88],
        [0.58, 1.82, -0.62],
      ].forEach(([x, y, z]) => {
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.15, 9, 9), appleMat);
        a.position.set(x, y, z);
        group.add(a);
      });
      break;
    }

    case 'pine_tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.3, 1.2, 7),
        toonMat(tex, { color: 0x704528 })
      );
      trunk.position.y = 0.6;
      group.add(trunk);

      const cols = [0x337a3f, 0x42964c, 0x57b55c];
      [
        [1.22, 1.6, 1.5],
        [0.98, 1.5, 2.35],
        [0.68, 1.4, 3.15],
      ].forEach(([r, h, y], i) => {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(r, h, 8),
          toonMat(tex, { color: cols[i] })
        );
        cone.position.y = y;
        group.add(cone);
      });
      break;
    }

    case 'flower_patch': {
      const bed = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.1, 0.14, 12),
        toonMat(tex, { color: 0x6cb543 })
      );
      bed.position.y = 0.07;
      group.add(bed);
      const colors = [0xff5c7a, 0xffd645, 0xffffff, 0xff9ec2, 0xff943d, 0xb57cff];
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * Math.PI * 2;
        const dist = 0.36 + (i % 2) * 0.34;
        const fx = Math.cos(angle) * dist;
        const fz = Math.sin(angle) * dist;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.32, 5),
          toonMat(tex, { color: 0x408026 })
        );
        stem.position.set(fx, 0.24, fz);
        stem.userData.noOutline = true;
        group.add(stem);
        const bloom = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.15, 0),
          toonMat(tex, { color: colors[i % colors.length] })
        );
        bloom.position.set(fx, 0.42, fz);
        group.add(bloom);
      }
      break;
    }

    case 'hay_bale': {
      const hayMat = toonMat(tex, { color: 0xf5cc50 });
      const strapMat = toonMat(tex, { color: 0xab6c29 });
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.08, 14), hayMat);
      bale.rotation.z = Math.PI / 2;
      bale.position.y = 0.58;
      group.add(bale);
      [-0.32, 0.32].forEach((x) => {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.035, 6, 18), strapMat);
        strap.rotation.y = Math.PI / 2;
        strap.position.set(x, 0.58, 0);
        strap.userData.noOutline = true;
        group.add(strap);
      });
      break;
    }

    case 'well': {
      const stoneMat = toonMat(tex, { map: tex.stone });
      const woodMat = toonMat(tex, { color: 0x875431 });
      const roofMat = toonMat(tex, { map: tex.roofTile });
      const waterMat = toonMat(tex, { map: tex.water });

      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.9, 0.84, 14), stoneMat);
      ring.position.y = 0.42;
      group.add(ring);

      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.08, 12), waterMat);
      water.position.y = 0.81;
      water.userData.noOutline = true;
      group.add(water);

      [-0.76, 0.76].forEach((x) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.5, 0.15), woodMat);
        post.position.set(x, 1.38, 0);
        group.add(post);
      });

      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.85, 4), roofMat);
      roof.position.y = 2.48;
      roof.rotation.y = Math.PI / 4;
      group.add(roof);

      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.25, 8), woodMat);
      bucket.position.set(0, 1.28, 0);
      group.add(bucket);
      break;
    }

    case 'lantern': {
      const postMat = toonMat(tex, { color: 0x574130 });
      const ironMat = toonMat(tex, { color: 0x373c42 });
      const bulbMat = toonMat(tex, {
        color: 0xffeba8,
        emissive: 0xffb833,
        emissiveIntensity: 0.65,
      });
      refs.lanternBulbs.push(bulbMat);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.22, 8), postMat);
      base.position.y = 0.11;
      group.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 2.1, 8), postMat);
      pole.position.y = 1.12;
      group.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.09), ironMat);
      arm.position.set(0.24, 2.08, 0);
      group.add(arm);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), ironMat);
      cap.position.set(0.45, 1.92, 0);
      group.add(cap);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.28, 8), bulbMat);
      bulb.position.set(0.45, 1.72, 0);
      bulb.userData.noOutline = true;
      group.add(bulb);
      break;
    }

    case 'fence_seg':
      return buildFenceSegment(tex, 2.1);

    case 'windmill': {
      const stoneMat = toonMat(tex, { map: tex.stone });
      const plasterMat = toonMat(tex, { color: 0xfff8ea });
      const roofMat = toonMat(tex, { map: tex.roofTile });
      const woodMat = toonMat(tex, { color: 0x875431 });
      const darkWoodMat = toonMat(tex, { color: 0x5c381f });
      const sailMat = toonMat(tex, { color: 0xfff5d8 });
      const trimMat = toonMat(tex, { color: 0xd1523f });
      const brassMat = toonMat(tex, {
        color: 0xf7c948,
        emissive: 0x5e3b04,
        emissiveIntensity: 0.2,
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.48, 1.32, 14), stoneMat);
      base.position.y = 0.66;
      group.add(base);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.2, 3.15, 14), plasterMat);
      tower.position.y = 2.8;
      group.add(tower);

      // Decorative wooden neck collar ring below roof
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.08, 8, 18), darkWoodMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 4.35;
      group.add(collar);

      // Cozy wooden door & tiny glowing window
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.12, 0.14), woodMat);
      door.position.set(0, 0.62, 1.36);
      group.add(door);

      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.12), darkWoodMat);
      winFrame.position.set(0, 2.35, 1.08);
      group.add(winFrame);

      const winGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.38, 0.14),
        toonMat(tex, { color: 0x628aa6, emissive: 0xffc65c, emissiveIntensity: 0.18 })
      );
      winGlass.position.set(0, 2.35, 1.09);
      winGlass.userData.noOutline = true;
      group.add(winGlass);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.16, 1.35, 14), roofMat);
      cap.position.y = 5.02;
      group.add(cap);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), brassMat);
      finial.position.y = 5.72;
      group.add(finial);

      // Protruding axle shaft so the spinning sails clearly clear the tower wall
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.72, 12), darkWoodMat);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(0, 3.85, 1.08);
      group.add(axle);

      const hubGroup = new THREE.Group();
      hubGroup.position.set(0, 3.85, 1.42);

      // Central brass-capped hub
      const hubBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.28, 12), woodMat);
      hubBody.rotation.x = Math.PI / 2;
      hubGroup.add(hubBody);

      const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), brassMat);
      hubCap.position.z = 0.13;
      hubCap.scale.set(1, 1, 0.65);
      hubGroup.add(hubCap);

      // 4 crisp, balanced, double-framed Studio Ghibli windmill sails
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Group();
        blade.rotation.z = (i * Math.PI) / 2;

        // Slight aerodynamic tilt around the blade spar axis
        const pitched = new THREE.Group();
        pitched.rotation.y = 0.12;

        // Central stout wooden spar extending cleanly from the hub
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.13, 3.05, 0.1), darkWoodMat);
        spar.position.y = 1.56;
        pitched.add(spar);

        // Cream canvas sail sheet (symmetric & solid from front and back)
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.25, 0.045), sailMat);
        cloth.position.set(0.38, 1.85, 0);
        cloth.userData.noOutline = true;
        pitched.add(cloth);

        // Subtle terracotta tip stripe for joyful motion readability
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.26, 0.055), trimMat);
        stripe.position.set(0.38, 2.8, 0);
        stripe.userData.noOutline = true;
        pitched.add(stripe);

        // Wooden lattice crossbars + outer rail
        const outerRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 0.065), woodMat);
        outerRail.position.set(0.71, 1.85, 0);
        outerRail.userData.noOutline = true;
        pitched.add(outerRail);

        for (let r = 0; r < 5; r++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.07), woodMat);
          rib.position.set(0.36, 0.78 + r * 0.54, 0);
          rib.userData.noOutline = true;
          pitched.add(rib);
        }

        blade.add(pitched);
        hubGroup.add(blade);
      }

      group.add(hubGroup);
      refs.windmillSails.push(hubGroup);
      break;
    }
  }

  enableShadows(group);
  addAnimeOutlines(group, 1.04);
  return group;
}

export function buildCropMesh(
  cropId: CropId,
  stage: 1 | 2 | 3 | 4,
  tex: ProceduralTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const stemMat = toonMat(tex, { color: 0x4ea331 });
  const leafMat = toonMat(tex, { color: 0x73d14b });

  if (stage === 1) {
    [
      [-0.36, -0.32],
      [0.34, -0.26],
      [-0.3, 0.34],
      [0.36, 0.32],
    ].forEach(([x, z]) => {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), leafMat);
      s.position.set(x, 0.17, z);
      group.add(s);
    });
    enableShadows(group, true, false);
    addAnimeOutlines(group, 1.06);
    return group;
  }

  if (stage === 2 || stage === 3) {
    const h = stage === 2 ? 0.56 : 0.86;
    [
      [-0.42, -0.36],
      [0.4, -0.38],
      [0, 0],
      [-0.38, 0.38],
      [0.42, 0.36],
    ].forEach(([x, z]) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 6), stemMat);
      stalk.position.set(x, h / 2, z);
      group.add(stalk);
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(stage === 2 ? 0.19 : 0.25, 0),
        leafMat
      );
      bush.position.set(x, h, z);
      group.add(bush);
    });
    enableShadows(group, true, false);
    addAnimeOutlines(group, 1.05);
    return group;
  }

  // Stage 4: vibrant, unmistakable anime 3D harvestable crops!
  switch (cropId) {
    case 'wheat': {
      const goldMat = toonMat(tex, { color: 0xffd245 });
      const stalkMat = toonMat(tex, { color: 0xd9a129 });
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const x = c * 0.45 + (r % 2) * 0.08;
          const z = r * 0.45;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.88, 6), stalkMat);
          stalk.position.set(x, 0.44, z);
          group.add(stalk);
          const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 4, 6), goldMat);
          head.position.set(x, 0.94, z);
          head.rotation.z = c * 0.14;
          group.add(head);
        }
      }
      break;
    }
    case 'corn': {
      const stalkMat = toonMat(tex, { color: 0x4b9930 });
      const huskMat = toonMat(tex, { color: 0x6ac244 });
      const cobMat = toonMat(tex, { color: 0xffcf33 });
      const tasselMat = toonMat(tex, { color: 0xe6aa28 });
      [
        [-0.42, -0.34],
        [0.42, -0.32],
        [-0.38, 0.36],
        [0.4, 0.34],
        [0, 0],
      ].forEach(([x, z], idx) => {
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.075, 1.38 + (idx === 4 ? 0.18 : 0), 7),
          stalkMat
        );
        stalk.position.set(x, 0.69 + (idx === 4 ? 0.09 : 0), z);
        group.add(stalk);

        // Golden corn cob sticking out from stalk
        const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 4, 8), cobMat);
        cob.position.set(x + (idx % 2 === 0 ? 0.15 : -0.15), 0.78, z + 0.08);
        cob.rotation.z = idx % 2 === 0 ? -0.42 : 0.42;
        group.add(cob);

        // Green side leaf
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.14), huskMat);
        leaf.position.set(x + (idx % 2 === 0 ? -0.16 : 0.16), 0.56, z);
        leaf.rotation.z = idx % 2 === 0 ? 0.45 : -0.45;
        group.add(leaf);

        // Golden top tassel
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 6), tasselMat);
        tassel.position.set(x, 1.48 + (idx === 4 ? 0.18 : 0), z);
        group.add(tassel);
      });
      break;
    }
    case 'tomato': {
      const fruitMat = toonMat(tex, { color: 0xf73b2d });
      [
        [-0.38, -0.32],
        [0.36, -0.32],
        [-0.36, 0.36],
        [0.38, 0.34],
      ].forEach(([x, z]) => {
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), leafMat);
        bush.position.set(x, 0.36, z);
        group.add(bush);
        [
          [0.19, 0.38, 0.19],
          [-0.17, 0.46, 0.17],
          [0.09, 0.6, -0.15],
        ].forEach(([dx, dy, dz]) => {
          const t = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), fruitMat);
          t.position.set(x + dx, dy, z + dz);
          group.add(t);
        });
      });
      break;
    }
    case 'cucumber': {
      const cucMat = toonMat(tex, { color: 0x3ea632 });
      [
        [-0.35, -0.26, 0.4],
        [0.35, -0.24, -0.5],
        [0, 0.35, 1.1],
        [-0.32, 0.32, 0.8],
      ].forEach(([x, z, rot]) => {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), leafMat);
        leaf.position.set(x, 0.22, z);
        group.add(leaf);
        const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.38, 4, 8), cucMat);
        c.position.set(x, 0.3, z + 0.08);
        c.rotation.z = Math.PI / 2;
        c.rotation.y = rot;
        group.add(c);
      });
      break;
    }
    case 'pomegranate': {
      const pomMat = toonMat(tex, { color: 0xc9223e });
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.13, 0.58, 6),
        toonMat(tex, { color: 0x7d4f2b })
      );
      trunk.position.y = 0.29;
      group.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), leafMat);
      crown.position.y = 0.82;
      group.add(crown);
      [
        [0.44, 0.78, 0.38],
        [-0.42, 0.88, 0.34],
        [0.06, 1.12, 0.46],
        [0.36, 0.96, -0.36],
        [-0.34, 0.74, -0.4],
      ].forEach(([x, y, z]) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), pomMat);
        p.position.set(x, y, z);
        group.add(p);
      });
      break;
    }
    case 'watermelon': {
      const rindMat = toonMat(tex, { color: 0x2f8c3d });
      const stripeMat = toonMat(tex, { color: 0x174f20 });
      [
        [-0.38, -0.22, 0.3],
        [0.38, 0.28, -0.4],
      ].forEach(([x, z, rot]) => {
        const melon = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), rindMat);
        melon.scale.set(1.25, 0.9, 0.95);
        melon.position.set(x, 0.3, z);
        melon.rotation.y = rot;
        group.add(melon);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 6, 16), stripeMat);
        band.position.set(x, 0.3, z);
        band.rotation.y = rot;
        band.userData.noOutline = true;
        group.add(band);
      });
      const vine = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), leafMat);
      vine.position.set(-0.08, 0.18, 0.36);
      group.add(vine);
      break;
    }
    case 'saffron': {
      const petalMat = toonMat(tex, { color: 0xb662eb });
      const threadMat = toonMat(tex, {
        color: 0xff4229,
        emissive: 0x8f1a0c,
        emissiveIntensity: 0.35,
      });
      [
        [-0.36, -0.32],
        [0.36, -0.32],
        [0, 0],
        [-0.36, 0.36],
        [0.36, 0.34],
      ].forEach(([x, z]) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.5, 6), stemMat);
        stem.position.set(x, 0.25, z);
        group.add(stem);
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.36, 6), petalMat);
        flower.rotation.x = Math.PI;
        flower.position.set(x, 0.58, z);
        group.add(flower);
        const stigma = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), threadMat);
        stigma.position.set(x, 0.68, z);
        stigma.userData.noOutline = true;
        group.add(stigma);
      });
      break;
    }
    case 'potato': {
      const tuberMat = toonMat(tex, { color: 0xc99652 });
      const tuberDarkMat = toonMat(tex, { color: 0xa47236 });
      const eyeMat = toonMat(tex, { color: 0x6b451a });
      const sproutMat = toonMat(tex, { color: 0x5ea836 });
      [
        [-0.36, -0.26, 0.3],
        [0.34, -0.28, -0.5],
        [-0.32, 0.32, 0.8],
        [0.36, 0.28, -0.2],
        [0, 0.04, 0.15],
      ].forEach(([x, z, rot], idx) => {
        const tuber = new THREE.Mesh(
          new THREE.SphereGeometry(idx === 4 ? 0.24 : 0.2, 10, 8),
          idx % 2 === 0 ? tuberMat : tuberDarkMat
        );
        tuber.scale.set(1.28, 0.78, 0.96);
        tuber.position.set(x, 0.15, z);
        tuber.rotation.y = rot;
        group.add(tuber);

        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
        dot.position.set(x + 0.08, 0.25, z + 0.06);
        dot.userData.noOutline = true;
        group.add(dot);

        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), sproutMat);
        bush.position.set(x, 0.44, z);
        bush.scale.set(1.1, 0.85, 1.1);
        group.add(bush);
      });
      break;
    }
    case 'fava_bean': {
      const podMat = toonMat(tex, { color: 0x6ec244 });
      const leafBushMat = toonMat(tex, { color: 0x458c2e });
      [
        [-0.38, -0.3],
        [0.38, -0.28],
        [-0.34, 0.34],
        [0.36, 0.32],
        [0, 0],
      ].forEach(([x, z], idx) => {
        const h = idx === 4 ? 0.98 : 0.82;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, h, 6), stemMat);
        stalk.position.set(x, h / 2, z);
        group.add(stalk);

        const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), leafBushMat);
        foliage.position.set(x, h * 0.78, z);
        foliage.scale.set(1.0, 0.82, 1.0);
        group.add(foliage);

        const pod1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 4, 7), podMat);
        pod1.position.set(x + 0.16, h * 0.56, z + 0.08);
        pod1.rotation.z = -0.38;
        group.add(pod1);

        const pod2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 4, 7), podMat);
        pod2.position.set(x - 0.15, h * 0.46, z - 0.06);
        pod2.rotation.z = 0.42;
        group.add(pod2);
      });
      break;
    }
    case 'cabbage': {
      const outerLeafMat = toonMat(tex, { color: 0x489c4f });
      const innerHeartMat = toonMat(tex, { color: 0x9ce075 });
      [
        [-0.36, -0.34],
        [0.36, -0.34],
        [-0.36, 0.34],
        [0.36, 0.34],
      ].forEach(([x, z]) => {
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 9), innerHeartMat);
        head.scale.set(1.06, 0.9, 1.06);
        head.position.set(x, 0.25, z);
        group.add(head);

        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + 0.3;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), outerLeafMat);
          petal.scale.set(1.15, 0.72, 0.55);
          petal.position.set(
            x + Math.cos(ang) * 0.19,
            0.22,
            z + Math.sin(ang) * 0.19
          );
          petal.rotation.y = -ang + Math.PI / 2;
          petal.rotation.x = 0.42;
          group.add(petal);
        }
      });
      break;
    }
    case 'chia': {
      const spikeMat = toonMat(tex, { color: 0x6f5ec7 });
      const spikeTipMat = toonMat(tex, { color: 0xa290f0 });
      const chiaLeafMat = toonMat(tex, { color: 0x4d9936 });
      [
        [-0.4, -0.34],
        [0.38, -0.32],
        [0, 0],
        [-0.36, 0.36],
        [0.4, 0.34],
      ].forEach(([x, z], idx) => {
        const h = idx === 2 ? 1.12 : 0.92;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, h, 6), stemMat);
        stalk.position.set(x, h / 2, z);
        group.add(stalk);

        const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.13), chiaLeafMat);
        leafL.position.set(x - 0.14, h * 0.44, z);
        leafL.rotation.z = 0.48;
        group.add(leafL);

        const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.13), chiaLeafMat);
        leafR.position.set(x + 0.14, h * 0.56, z);
        leafR.rotation.z = -0.48;
        group.add(leafR);

        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 7), spikeMat);
        spike.position.set(x, h + 0.12, z);
        group.add(spike);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 7), spikeTipMat);
        tip.position.set(x, h + 0.3, z);
        tip.userData.noOutline = true;
        group.add(tip);
      });
      break;
    }
    case 'flower': {
      const palette = [0xf25ca2, 0xff8c42, 0xf7d046, 0xff6b8b, 0xc77dff];
      const centerMat = toonMat(tex, { color: 0xffe066 });
      [
        [-0.38, -0.32],
        [0.36, -0.3],
        [0, 0],
        [-0.36, 0.36],
        [0.38, 0.32],
      ].forEach(([x, z], idx) => {
        const h = idx === 2 ? 0.78 : 0.62;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, h, 6), stemMat);
        stem.position.set(x, h / 2, z);
        group.add(stem);

        const petalMat = toonMat(tex, { color: palette[idx % palette.length] });
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), petalMat);
          petal.scale.set(1.0, 0.55, 1.0);
          petal.position.set(
            x + Math.cos(ang) * 0.14,
            h + 0.04,
            z + Math.sin(ang) * 0.14
          );
          group.add(petal);
        }
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), centerMat);
        center.position.set(x, h + 0.08, z);
        center.userData.noOutline = true;
        group.add(center);
      });
      break;
    }
    case 'sarmahub': {
      const frondMat = toonMat(tex, { color: 0x268572 });
      const brightFrondMat = toonMat(tex, { color: 0x45b89e });
      const budMat = toonMat(tex, {
        color: 0xffd166,
        emissive: 0x6e4f0a,
        emissiveIntensity: 0.28,
      });
      [
        [-0.38, -0.32],
        [0.38, -0.32],
        [0, 0],
        [-0.36, 0.36],
        [0.36, 0.36],
      ].forEach(([x, z], idx) => {
        const crownY = idx === 2 ? 0.54 : 0.42;
        const base = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), frondMat);
        base.position.set(x, crownY * 0.58, z);
        base.scale.set(1.1, 0.85, 1.1);
        group.add(base);

        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + idx * 0.4;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 6), brightFrondMat);
          frond.position.set(
            x + Math.cos(ang) * 0.15,
            crownY + 0.12,
            z + Math.sin(ang) * 0.15
          );
          frond.rotation.z = -Math.cos(ang) * 0.42;
          frond.rotation.x = Math.sin(ang) * 0.42;
          group.add(frond);
        }

        const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), budMat);
        bud.position.set(x, crownY + 0.32, z);
        bud.userData.noOutline = true;
        group.add(bud);
      });
      break;
    }
    case 'barley': {
      const stalkMat = toonMat(tex, { color: 0xbfa34a });
      const headMat = toonMat(tex, { color: 0xe3ca6d });
      const awnMat = toonMat(tex, { color: 0xf7e7a1 });
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const x = c * 0.42 + (r % 2) * 0.06;
          const z = r * 0.42;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.78, 6), stalkMat);
          stalk.position.set(x, 0.39, z);
          stalk.rotation.z = c * 0.1;
          group.add(stalk);

          const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 4, 6), headMat);
          head.position.set(x + c * 0.04, 0.86, z);
          head.rotation.z = c * 0.28 + 0.12;
          group.add(head);

          const awn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 5), awnMat);
          awn.position.set(x + c * 0.09, 1.12, z);
          awn.rotation.z = c * 0.34 + 0.14;
          awn.userData.noOutline = true;
          group.add(awn);
        }
      }
      break;
    }
    case 'fig': {
      const trunkMat = toonMat(tex, { color: 0x7a5134 });
      const figLeafMat = toonMat(tex, { color: 0x3f8a36 });
      const figFruitMat = toonMat(tex, { color: 0x6f3382 });
      const figHighlightMat = toonMat(tex, { color: 0x9b54ab });

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.14, 0.6, 7), trunkMat);
      trunk.position.y = 0.3;
      group.add(trunk);

      const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), figLeafMat);
      canopy.scale.set(1.12, 0.9, 1.12);
      canopy.position.y = 0.84;
      group.add(canopy);

      [
        [0.4, 0.76, 0.38],
        [-0.38, 0.86, 0.34],
        [0.08, 1.08, 0.44],
        [0.34, 0.92, -0.34],
        [-0.32, 0.74, -0.38],
      ].forEach(([x, y, z], idx) => {
        const fruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.155, 9, 9),
          idx % 2 === 0 ? figFruitMat : figHighlightMat
        );
        fruit.scale.set(0.95, 1.18, 0.95);
        fruit.position.set(x, y, z);
        group.add(fruit);
      });
      break;
    }
  }

  enableShadows(group, true, false);
  addAnimeOutlines(group, 1.055);
  return group;
}

function addAnimeEye(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  size: number,
  eyeMat: THREE.Material,
  shineMat: THREE.Material
) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 10), eyeMat);
  eye.scale.set(0.95, 1.08, 0.72);
  eye.position.set(x, y, z);
  eye.userData.noOutline = true;
  group.add(eye);

  const shine = new THREE.Mesh(new THREE.SphereGeometry(size * 0.36, 7, 7), shineMat);
  shine.position.set(x + (x < 0 ? size * 0.28 : -size * 0.22), y + size * 0.32, z + size * 0.56);
  shine.userData.noOutline = true;
  group.add(shine);

  const miniShine = new THREE.Mesh(new THREE.SphereGeometry(size * 0.18, 6, 6), shineMat);
  miniShine.position.set(x + (x < 0 ? -size * 0.18 : size * 0.22), y - size * 0.24, z + size * 0.55);
  miniShine.userData.noOutline = true;
  group.add(miniShine);
}

export function buildAnimalMesh(
  animalId: AnimalId,
  tex: ProceduralTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x241913 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xff8fa3,
    transparent: true,
    opacity: 0.85,
  });

  switch (animalId) {
    case 'chicken': {
      const whiteMat = toonMat(tex, { color: 0xfffaf0 });
      const buffMat = toonMat(tex, { color: 0xecc482 });
      const combMat = toonMat(tex, { color: 0xe63b2e });
      const beakMat = toonMat(tex, { color: 0xf7a428 });

      // Plump rounded hen body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 14), whiteMat);
      body.scale.set(0.95, 0.88, 1.18);
      body.position.set(0, 0.44, 0);
      group.add(body);

      // Soft golden neck ruff collar
      const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), buffMat);
      ruff.scale.set(1.02, 0.82, 0.96);
      ruff.position.set(0, 0.66, 0.2);
      group.add(ruff);

      // Fluffy side wings
      [-0.34, 0.34].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), buffMat);
        wing.scale.set(0.42, 0.78, 1.18);
        wing.position.set(side, 0.48, -0.02);
        wing.rotation.z = side > 0 ? -0.18 : 0.18;
        wing.rotation.x = -0.12;
        group.add(wing);

        const wingTip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), whiteMat);
        wingTip.scale.set(0.42, 0.68, 0.95);
        wingTip.position.set(side * 1.03, 0.45, -0.1);
        group.add(wingTip);
      });

      // Cute rounded head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 14), whiteMat);
      head.position.set(0, 0.8, 0.25);
      group.add(head);

      // Layered curved red comb
      [
        [-0.08, 1.02, 0.26, 0.08],
        [0.01, 1.06, 0.22, 0.095],
        [0.09, 1.01, 0.18, 0.075],
      ].forEach(([cx, cy, cz, cr]) => {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 10), combMat);
        lobe.scale.set(0.75, 1.25, 1.05);
        lobe.position.set(0, cy, cz + (cx as number) * 0.4);
        group.add(lobe);
      });

      // Sparkling anime eyes + rosy cheeks
      [-0.105, 0.105].forEach((x) => {
        addAnimeEye(group, x, 0.83, 0.44, 0.042, eyeMat, shineMat);
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), blushMat);
        cheek.scale.set(1.2, 0.72, 0.45);
        cheek.position.set(x * 1.5, 0.74, 0.42);
        cheek.userData.noOutline = true;
        group.add(cheek);
      });

      // Plump beak + cute red wattle
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.2, 8), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.75, 0.51);
      group.add(beak);

      [-0.036, 0.036].forEach((wx) => {
        const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), combMat);
        wattle.scale.set(0.8, 1.28, 0.8);
        wattle.position.set(wx, 0.65, 0.45);
        group.add(wattle);
      });

      // Fanned tail feathers
      [-0.14, 0, 0.14].forEach((tx, idx) => {
        const feather = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 10),
          idx === 1 ? whiteMat : buffMat
        );
        feather.scale.set(0.55, 1.55, 0.9);
        feather.position.set(tx, 0.68 + (idx === 1 ? 0.08 : 0), -0.44);
        feather.rotation.x = -0.58;
        feather.rotation.z = -tx * 1.4;
        group.add(feather);
      });

      // Cute orange feet
      [-0.11, 0.11].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.24, 8), beakMat);
        leg.position.set(x, 0.13, 0.02);
        group.add(leg);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), beakMat);
        foot.scale.set(1.05, 0.42, 1.55);
        foot.position.set(x, 0.03, 0.07);
        group.add(foot);
      });
      break;
    }

    case 'sheep': {
      const woolMat = toonMat(tex, { color: 0xfffaf0 });
      const woolShade = toonMat(tex, { color: 0xf2e8d4 });
      const faceMat = toonMat(tex, { color: 0xfff1e0 });
      const earMat = toonMat(tex, { color: 0x7d5841 });
      const hoofMat = toonMat(tex, { color: 0x45352c });
      const noseMat = toonMat(tex, { color: 0xf29ca8 });

      // Lush cloud-soft body made of smooth overlapping wool spheres
      [
        [0, 0.68, 0, 0.48],
        [-0.25, 0.66, -0.18, 0.34],
        [0.25, 0.66, -0.18, 0.34],
        [-0.24, 0.69, 0.2, 0.33],
        [0.24, 0.69, 0.2, 0.33],
        [0, 0.85, -0.06, 0.36],
        [0, 0.66, -0.34, 0.32],
        [-0.18, 0.56, 0.02, 0.28],
        [0.18, 0.56, 0.02, 0.28],
      ].forEach(([x, y, z, r], i) => {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(r, 14, 12),
          i % 4 === 0 ? woolShade : woolMat
        );
        puff.position.set(x, y, z);
        group.add(puff);
      });

      // Fluffy neck ruff
      const collar = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), woolMat);
      collar.scale.set(1.08, 0.9, 0.85);
      collar.position.set(0, 0.72, 0.42);
      group.add(collar);

      // Cute cotton tail
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), woolMat);
      tail.position.set(0, 0.68, -0.64);
      group.add(tail);

      // Sweet creamy face matching portrait!
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), faceMat);
      head.scale.set(0.95, 1.0, 1.06);
      head.position.set(0, 0.8, 0.56);
      group.add(head);

      // Fluffy wool bangs puff on top of head
      [-0.08, 0.08, 0].forEach((bx, idx) => {
        const bang = new THREE.Mesh(new THREE.SphereGeometry(idx === 2 ? 0.14 : 0.11, 10, 10), woolMat);
        bang.position.set(bx, 1.01, 0.54 + (idx === 2 ? 0.03 : 0));
        group.add(bang);
      });

      // Soft droopy brown ears
      [-0.25, 0.25].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), earMat);
        ear.scale.set(1.45, 0.5, 0.8);
        ear.position.set(ex, 0.86, 0.5);
        ear.rotation.z = ex > 0 ? -0.35 : 0.35;
        group.add(ear);
      });

      // Sparkling big anime eyes + rosy cheeks + pink nose
      [-0.095, 0.095].forEach((x) => {
        addAnimeEye(group, x, 0.82, 0.77, 0.044, eyeMat, shineMat);
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), blushMat);
        cheek.scale.set(1.15, 0.65, 0.45);
        cheek.position.set(x * 1.48, 0.74, 0.74);
        cheek.userData.noOutline = true;
        group.add(cheek);
      });
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), noseMat);
      nose.scale.set(1.25, 0.78, 0.7);
      nose.position.set(0, 0.72, 0.81);
      group.add(nose);

      // Cute legs + dark hooves
      [
        [-0.19, -0.22],
        [0.19, -0.22],
        [-0.19, 0.2],
        [0.19, 0.2],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.36, 10), faceMat);
        leg.position.set(x, 0.24, z);
        group.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.1, 10), hoofMat);
        hoof.position.set(x, 0.05, z);
        group.add(hoof);
      });
      break;
    }

    case 'goat': {
      const creamMat = toonMat(tex, { color: 0xfff6ea });
      const tanMat = toonMat(tex, { color: 0xd99e5b });
      const hornMat = toonMat(tex, { color: 0x997047 });
      const hoofMat = toonMat(tex, { color: 0x5c422c });
      const pinkMat = toonMat(tex, { color: 0xf7a8b4 });
      const leafMat = toonMat(tex, { color: 0x6abf4b });

      // Smooth plump rounded goat torso
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.46, 8, 16), creamMat);
      body.rotation.x = Math.PI / 2;
      body.scale.set(0.96, 1.0, 0.94);
      body.position.set(0, 0.68, 0);
      group.add(body);

      // Warm caramel saddle & shoulder patches
      const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), tanMat);
      saddle.scale.set(1.01, 0.78, 1.05);
      saddle.position.set(0, 0.74, -0.02);
      group.add(saddle);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.46, 12), tanMat);
      neck.position.set(0, 0.93, 0.42);
      neck.rotation.x = 0.42;
      group.add(neck);

      // Rounded sweet head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), creamMat);
      head.scale.set(0.92, 0.98, 1.15);
      head.position.set(0, 1.13, 0.62);
      group.add(head);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), creamMat);
      snout.scale.set(0.95, 0.78, 1.1);
      snout.position.set(0, 1.05, 0.82);
      group.add(snout);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pinkMat);
      nose.scale.set(1.2, 0.78, 0.7);
      nose.position.set(0, 1.05, 0.95);
      group.add(nose);

      // Cute chin beard
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 8), creamMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, 0.88, 0.8);
      group.add(beard);

      // Expressive anime eyes + rosy cheeks
      [-0.105, 0.105].forEach((x) => {
        addAnimeEye(group, x, 1.17, 0.82, 0.044, eyeMat, shineMat);
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), blushMat);
        cheek.scale.set(1.15, 0.65, 0.45);
        cheek.position.set(x * 1.48, 1.08, 0.8);
        cheek.userData.noOutline = true;
        group.add(cheek);
      });

      // Swept-back curved horns
      [-0.11, 0.11].forEach((x) => {
        const horn = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.042, 8, 12, Math.PI * 0.68),
          hornMat
        );
        horn.position.set(x, 1.29, 0.48);
        horn.rotation.y = Math.PI / 2;
        horn.rotation.z = -0.35;
        horn.rotation.x = x > 0 ? 0.22 : -0.22;
        group.add(horn);
      });

      // Adorable tiny spring flower crown matching the goat portrait!
      [-0.08, 0.08].forEach((fx) => {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), pinkMat);
        fl.position.set(fx, 1.32, 0.69);
        fl.userData.noOutline = true;
        group.add(fl);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), leafMat);
        leaf.scale.set(1.4, 0.5, 0.8);
        leaf.position.set(fx * 1.4, 1.3, 0.66);
        leaf.userData.noOutline = true;
        group.add(leaf);
      });

      // Cute floppy caramel ears
      [-0.25, 0.25].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), tanMat);
        ear.scale.set(1.5, 0.48, 0.72);
        ear.position.set(x, 1.17, 0.56);
        ear.rotation.z = x > 0 ? -0.25 : 0.25;
        group.add(ear);
      });

      // Upturned fluffy tail
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), tanMat);
      tail.scale.set(0.75, 1.4, 0.85);
      tail.position.set(0, 0.89, -0.53);
      tail.rotation.x = -0.5;
      group.add(tail);

      // Legs + brown hooves
      [
        [-0.18, -0.32],
        [0.18, -0.32],
        [-0.18, 0.3],
        [0.18, 0.3],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.38, 10), creamMat);
        leg.position.set(x, 0.25, z);
        group.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10), hoofMat);
        hoof.position.set(x, 0.045, z);
        group.add(hoof);
      });
      break;
    }

    case 'cow': {
      const whiteMat = toonMat(tex, { color: 0xfffaf2 });
      const spotMat = toonMat(tex, { color: 0xb87344 });
      const muzzleMat = toonMat(tex, { color: 0xffb8c2 });
      const redMat = toonMat(tex, { color: 0xd93e32 });
      const goldMat = toonMat(tex, { color: 0xffcf42 });
      const hornMat = toonMat(tex, { color: 0xf2dfc0 });
      const hoofMat = toonMat(tex, { color: 0x5c422c });

      // Smooth rounded plump body
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.66, 10, 18), whiteMat);
      body.rotation.x = Math.PI / 2;
      body.scale.set(1.0, 1.0, 0.94);
      body.position.set(0, 0.82, 0);
      group.add(body);

      // Soft rounded caramel patches
      const spot1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), spotMat);
      spot1.scale.set(1.13, 0.72, 0.86);
      spot1.position.set(-0.02, 0.92, -0.18);
      group.add(spot1);
      const spot2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), spotMat);
      spot2.scale.set(1.12, 0.68, 0.78);
      spot2.position.set(0.18, 0.86, 0.28);
      group.add(spot2);

      // Cute pink udder underneath
      const udder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), muzzleMat);
      udder.scale.set(1.0, 0.75, 1.1);
      udder.position.set(0, 0.43, -0.26);
      group.add(udder);

      // Red collar ribbon & shiny golden bell
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 18), redMat);
      collar.position.set(0, 0.93, 0.56);
      collar.rotation.x = 0.6;
      group.add(collar);

      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), goldMat);
      bell.position.set(0, 0.72, 0.78);
      group.add(bell);

      // Rounded sweet cow head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), whiteMat);
      head.scale.set(0.96, 1.0, 1.08);
      head.position.set(0, 1.16, 0.8);
      group.add(head);

      // Cute tuft of hair on forehead
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), whiteMat);
      tuft.scale.set(1.3, 0.75, 1.0);
      tuft.position.set(0, 1.44, 0.8);
      group.add(tuft);

      // Wide caramel ears with soft pink inner tint
      [-0.33, 0.33].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), spotMat);
        ear.scale.set(1.45, 0.52, 0.82);
        ear.position.set(x, 1.24, 0.74);
        ear.rotation.z = x > 0 ? -0.18 : 0.18;
        group.add(ear);
      });

      // Plump rounded pink muzzle with tiny nostrils
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), muzzleMat);
      muzzle.scale.set(1.12, 0.72, 0.76);
      muzzle.position.set(0, 1.01, 1.09);
      group.add(muzzle);

      [-0.08, 0.08].forEach((nx) => {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
        nostril.position.set(nx, 1.03, 1.25);
        nostril.userData.noOutline = true;
        group.add(nostril);
      });

      // Big glossy anime eyes + rosy cheeks
      [-0.145, 0.145].forEach((x) => {
        addAnimeEye(group, x, 1.22, 1.06, 0.048, eyeMat, shineMat);
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), blushMat);
        cheek.scale.set(1.15, 0.62, 0.45);
        cheek.position.set(x * 1.42, 1.12, 1.02);
        cheek.userData.noOutline = true;
        group.add(cheek);
      });

      // Short curved cream horns
      [-0.21, 0.21].forEach((x) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 10), hornMat);
        horn.position.set(x, 1.46, 0.72);
        horn.rotation.z = x > 0 ? -0.4 : 0.4;
        group.add(horn);
      });

      // Swishing tail with brown tuft
      const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.52, 8), whiteMat);
      tailStem.position.set(0, 0.72, -0.78);
      tailStem.rotation.x = 0.25;
      group.add(tailStem);
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), spotMat);
      tailTip.scale.set(0.85, 1.35, 0.85);
      tailTip.position.set(0, 0.46, -0.86);
      group.add(tailTip);

      // Sturdy legs + hooves
      [
        [-0.28, -0.42],
        [0.28, -0.42],
        [-0.28, 0.4],
        [0.28, 0.4],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.46, 10), whiteMat);
        leg.position.set(x, 0.29, z);
        group.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.09, 0.1, 10), hoofMat);
        hoof.position.set(x, 0.05, z);
        group.add(hoof);
      });
      break;
    }

    case 'peacock': {
      const tealMat = toonMat(tex, { color: 0x168ea8 });
      const navyMat = toonMat(tex, { color: 0x0e5e7d });
      const emeraldMat = toonMat(tex, { color: 0x24a168 });
      const goldMat = toonMat(tex, { color: 0xf7c948 });
      const sapphireMat = toonMat(tex, { color: 0x1f6feb });
      const beakMat = toonMat(tex, { color: 0xf0ad4e });
      const legMat = toonMat(tex, { color: 0x9c7b58 });
      const eyeMat = toonMat(tex, { color: 0x1c1714 });

      // Slender legs
      [-0.12, 0.12].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.42, 8), legMat);
        leg.position.set(lx, 0.21, 0);
        group.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.15), legMat);
        foot.position.set(lx, 0.02, 0.04);
        group.add(foot);
      });

      // Plump turquoise body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), tealMat);
      body.scale.set(0.85, 0.92, 1.25);
      body.position.set(0, 0.56, 0.02);
      group.add(body);

      // Folded wings
      [-0.22, 0.22].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), navyMat);
        wing.scale.set(0.42, 0.72, 1.2);
        wing.position.set(wx, 0.56, -0.02);
        group.add(wing);
      });

      // Graceful upright neck & head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.44, 10), tealMat);
      neck.position.set(0, 0.86, 0.24);
      neck.rotation.x = -0.18;
      group.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), tealMat);
      head.position.set(0, 1.09, 0.29);
      group.add(head);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 6), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 1.06, 0.44);
      group.add(beak);

      [-0.085, 0.085].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
        eye.position.set(ex, 1.11, 0.37);
        eye.userData.noOutline = true;
        group.add(eye);
      });

      // Golden royal crest crown (3 dainty plumes)
      [-0.06, 0, 0.06].forEach((cx, i) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), goldMat);
        stem.position.set(cx, 1.24, 0.27);
        stem.rotation.z = -cx * 4;
        stem.userData.noOutline = true;
        group.add(stem);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), i === 1 ? sapphireMat : goldMat);
        tip.position.set(cx * 1.45, 1.31, 0.27);
        tip.userData.noOutline = true;
        group.add(tip);
      });

      // Gorgeous fanned emerald-turquoise tail with golden & sapphire eye-spots!
      const fanGroup = new THREE.Group();
      fanGroup.name = 'peacockFan';
      fanGroup.position.set(0, 0.68, -0.28);
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.34;
        const plume = new THREE.Group();
        plume.rotation.z = ang;
        const blade = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), i % 2 === 0 ? emeraldMat : tealMat);
        blade.scale.set(0.75, 2.4, 0.18);
        blade.position.set(0, 0.44, -Math.abs(i) * 0.015);
        plume.add(blade);

        const goldRing = new THREE.Mesh(new THREE.CircleGeometry(0.095, 10), goldMat);
        goldRing.position.set(0, 0.72, 0.032 - Math.abs(i) * 0.015);
        goldRing.userData.noOutline = true;
        plume.add(goldRing);

        const eyeDot = new THREE.Mesh(new THREE.CircleGeometry(0.052, 8), sapphireMat);
        eyeDot.position.set(0, 0.72, 0.042 - Math.abs(i) * 0.015);
        eyeDot.userData.noOutline = true;
        plume.add(eyeDot);

        fanGroup.add(plume);
      }
      group.add(fanGroup);
      break;
    }

    case 'pig': {
      const pinkMat = toonMat(tex, { color: 0xffa8b8 });
      const softPink = toonMat(tex, { color: 0xffccd6 });
      const snoutMat = toonMat(tex, { color: 0xf27d93 });
      const hoofMat = toonMat(tex, { color: 0x6e4743 });
      const eyeMat = toonMat(tex, { color: 0x261a18 });

      // Chubby round rosy body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), pinkMat);
      body.scale.set(0.95, 0.86, 1.24);
      body.position.set(0, 0.48, 0);
      group.add(body);

      // Cute plump head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), pinkMat);
      head.scale.set(1.06, 0.96, 1.0);
      head.position.set(0, 0.62, 0.48);
      group.add(head);

      // Signature snout disc + nostrils
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.13, 12), snoutMat);
      snout.rotation.x = Math.PI / 2;
      snout.scale.set(1.18, 1, 0.92);
      snout.position.set(0, 0.56, 0.74);
      group.add(snout);

      [-0.048, 0.048].forEach((nx) => {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), hoofMat);
        nostril.position.set(nx, 0.56, 0.805);
        nostril.userData.noOutline = true;
        group.add(nostril);
      });

      // Floppy cute ears
      [-0.22, 0.22].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 6), softPink);
        ear.position.set(ex, 0.82, 0.49);
        ear.rotation.z = ex > 0 ? -0.65 : 0.65;
        ear.rotation.x = 0.55;
        group.add(ear);
      });

      // Happy eyes
      [-0.12, 0.12].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
        eye.position.set(ex, 0.69, 0.71);
        eye.userData.noOutline = true;
        group.add(eye);
      });

      // Adorable curly tail
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.026, 6, 12), snoutMat);
      tail.position.set(0, 0.56, -0.52);
      tail.rotation.y = Math.PI / 3;
      group.add(tail);

      // Four sturdy stubby legs with hooves
      [
        [-0.2, 0.28],
        [0.2, 0.28],
        [-0.2, -0.26],
        [0.2, -0.26],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.26, 8), pinkMat);
        leg.position.set(lx, 0.17, lz);
        group.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.075, 0.07, 8), hoofMat);
        hoof.position.set(lx, 0.035, lz);
        group.add(hoof);
      });
      break;
    }
  }

  enableShadows(group);
  addAnimeOutlines(group, 1.045);
  return group;
}

export function buildFeedTrough(
  tex: ProceduralTexturePack,
  filled: boolean
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = toonMat(tex, { color: 0x99653a });
  const darkWood = toonMat(tex, { color: 0x6b4222 });
  const grainMat = toonMat(tex, { color: 0xf7cf4a });
  const emptyInside = toonMat(tex, { color: 0x4f3018 });
  const bowlMat = toonMat(tex, { color: 0xd9edf7 });
  const waterMat = toonMat(tex, { color: 0x4cb8f5 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.56), woodMat);
  base.position.y = 0.17;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.64), darkWood);
  rim.position.y = 0.35;
  group.add(rim);

  const inner = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 0.42), emptyInside);
  inner.position.y = 0.37;
  inner.userData.noOutline = true;
  group.add(inner);

  const grainGroup = new THREE.Group();
  grainGroup.name = 'troughGrain';
  [-0.28, 0, 0.28].forEach((gx, i) => {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(i === 1 ? 0.23 : 0.19, 10, 8),
      grainMat
    );
    mound.scale.set(1.22, 0.68, 0.96);
    mound.position.set(gx, 0.43, 0);
    grainGroup.add(mound);
  });
  grainGroup.visible = filled;
  group.add(grainGroup);

  // Cute companion water bowl beside the feed trough!
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 14), bowlMat);
  bowl.position.set(0.84, 0.08, 0.04);
  group.add(bowl);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), waterMat);
  water.position.set(0.84, 0.15, 0.04);
  water.userData.noOutline = true;
  group.add(water);

  enableShadows(group);
  addAnimeOutlines(group, 1.04);
  return group;
}

export function buildPenShelter(
  tex: ProceduralTexturePack,
  kind: AnimalId
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = toonMat(tex, { color: 0x99653a });
  const creamMat = toonMat(tex, { color: 0xfff8ea });
  const roofMat = toonMat(tex, { map: tex.roofTile });

  if (kind === 'chicken') {
    const redMat = toonMat(tex, { map: tex.barnWood });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 1.15), redMat);
    body.position.y = 0.525;
    group.add(body);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.08), creamMat);
    door.position.set(0, 0.34, 0.58);
    group.add(door);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.28, 0.72, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1, 0.92);
    roof.position.y = 1.38;
    group.add(roof);

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.7), woodMat);
    ramp.position.set(0, 0.12, 0.85);
    ramp.rotation.x = 0.32;
    group.add(ramp);

    // Cozy straw egg nest right beside coop ramp!
    const nestRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.08, 8, 16),
      toonMat(tex, { color: 0xba8242 })
    );
    nestRim.rotation.x = Math.PI / 2;
    nestRim.position.set(-0.98, 0.08, 0.42);
    group.add(nestRim);
    const strawBed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12),
      toonMat(tex, { color: 0xf7d254 })
    );
    strawBed.position.set(-0.98, 0.06, 0.42);
    strawBed.userData.noOutline = true;
    group.add(strawBed);
  } else if (kind === 'peacock') {
    const tealPost = toonMat(tex, { color: 0x1e889b });
    const goldTrim = toonMat(tex, { color: 0xf7cf4a });
    const canopyMat = toonMat(tex, { color: 0x1ca382 });
    const postCoords: [number, number][] = [
      [-0.72, -0.52],
      [0.72, -0.52],
      [-0.72, 0.52],
      [0.72, 0.52],
    ];
    postCoords.forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.32, 8), tealPost);
      p.position.set(px, 0.66, pz);
      group.add(p);
    });
    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.55, 8), woodMat);
    perch.rotation.z = Math.PI / 2;
    perch.position.set(0, 0.45, 0);
    group.add(perch);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.65, 6), canopyMat);
    roof.position.y = 1.62;
    group.add(roof);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldTrim);
    finial.position.y = 1.98;
    group.add(finial);
  } else {
    const shedColor =
      kind === 'sheep'
        ? 0xfff5e0
        : kind === 'goat'
          ? 0xd6b07c
          : kind === 'pig'
            ? 0xe08f88
            : 0xb87646;
    const wallMat = toonMat(tex, { color: shedColor });
    const postCoords: [number, number][] = [
      [-0.82, -0.58],
      [0.82, -0.58],
      [-0.82, 0.58],
      [0.82, 0.58],
    ];
    postCoords.forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), woodMat);
      p.position.set(px, 0.625, pz);
      group.add(p);
    });
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.1, 0.12), wallMat);
    back.position.set(0, 0.58, -0.58);
    group.add(back);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 1.62), roofMat);
    roof.position.set(0, 1.32, 0.02);
    roof.rotation.x = 0.2;
    group.add(roof);

    // Cozy golden hay bed inside shed
    const hay = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.16, 0.78),
      toonMat(tex, { color: 0xf4cb4d })
    );
    hay.position.set(0, 0.08, -0.05);
    group.add(hay);
  }

  enableShadows(group);
  addAnimeOutlines(group, 1.04);
  return group;
}

/**
 * Pure illustrated circular wood sign post (no text labels!) featuring each species' storybook portrait.
 */
export function buildPenIconPost(
  tex: ProceduralTexturePack,
  imageUrl: string
): THREE.Group {
  const group = new THREE.Group();
  const postMat = toonMat(tex, { color: 0x7d4f28 });
  const rimMat = toonMat(tex, { color: 0xfff5de });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.22, 10), postMat);
  post.position.y = 0.61;
  group.add(post);

  const backing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 20), postMat);
  backing.rotation.x = Math.PI / 2;
  backing.position.set(0, 1.26, 0);
  group.add(backing);

  const creamRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 8, 24), rimMat);
  creamRing.position.set(0, 1.26, 0.03);
  creamRing.userData.noOutline = true;
  group.add(creamRing);

  const loader = new THREE.TextureLoader();
  const imgTex = loader.load(imageUrl);
  imgTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshBasicMaterial({ map: imgTex });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.37, 22), faceMat);
  face.position.set(0, 1.26, 0.052);
  face.userData.noOutline = true;
  group.add(face);

  enableShadows(group);
  addAnimeOutlines(group, 1.045);
  return group;
}

/**
 * Rich composite 3D Feed Mill Machine with spinning gear/drum/flywheel, ingredient hopper,
 * discharge chute, feed sack prop, and subtle puff chimney for active milling feedback.
 */
export function buildFeedMillMesh(
  millId: MillId,
  tex: ProceduralTexturePack
): THREE.Group {
  const group = new THREE.Group();

  const configs: Record<
    MillId,
    {
      body: number;
      accent: number;
      hopperFill: number;
      sackBand: number;
      metal: number;
    }
  > = {
    chicken_mill: {
      body: 0xfff1d6,
      accent: 0xc9442b,
      hopperFill: 0xffcf3d,
      sackBand: 0xc9442b,
      metal: 0x8b6a42,
    },
    sheep_goat_mill: {
      body: 0xeef5df,
      accent: 0x3e7a34,
      hopperFill: 0x99d655,
      sackBand: 0x3e7a34,
      metal: 0x6f7a72,
    },
    pig_peacock_mill: {
      body: 0xe1f4f0,
      accent: 0x1e889b,
      hopperFill: 0xe8486d,
      sackBand: 0x1e889b,
      metal: 0x5c727a,
    },
    cow_mill: {
      body: 0xe6eef7,
      accent: 0x3b66a8,
      hopperFill: 0xf0be42,
      sackBand: 0x3b66a8,
      metal: 0x646e78,
    },
  };

  const cfg = configs[millId];
  const stoneMat = toonMat(tex, { map: tex.stone });
  const bodyMat = toonMat(tex, { color: cfg.body });
  const accentMat = toonMat(tex, { color: cfg.accent });
  const woodMat = toonMat(tex, { color: 0x8f5b31 });
  const darkWoodMat = toonMat(tex, { color: 0x5c381f });
  const metalMat = toonMat(tex, { color: cfg.metal });
  const brassMat = toonMat(tex, { color: 0xf5c84c });
  const fillMat = toonMat(tex, { color: cfg.hopperFill });
  const sackMat = toonMat(tex, { color: 0xe5cca0 });
  const sackBandMat = toonMat(tex, { color: cfg.sackBand });

  // Grounded stone plinth foundation (bottom flush at y=0)
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.34, 2.25), stoneMat);
  base.position.y = 0.17;
  group.add(base);

  // Main machine housing
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.52, 1.7), bodyMat);
  body.position.set(0, 1.08, -0.05);
  group.add(body);

  // Corner timber beams
  [
    [-0.98, 1.08, 0.77],
    [0.98, 1.08, 0.77],
    [-0.98, 1.08, -0.87],
    [0.98, 1.08, -0.87],
  ].forEach(([bx, by, bz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.58, 0.16), darkWoodMat);
    beam.position.set(bx, by, bz);
    group.add(beam);
  });

  // Slanted pitched roof awning over machine
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.2, 2.08), accentMat);
  roof.position.set(0, 1.98, -0.02);
  roof.rotation.x = 0.14;
  group.add(roof);

  // Top funnel hopper for loading crop ingredients
  const hopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.3, 0.72, 10),
    metalMat
  );
  hopper.position.set(0, 2.4, -0.08);
  group.add(hopper);

  const hopperRim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.06, 8, 18), brassMat);
  hopperRim.rotation.x = Math.PI / 2;
  hopperRim.position.set(0, 2.74, -0.08);
  group.add(hopperRim);

  // Colorful visible mixed crop grain mound inside hopper
  const grainMound = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8), fillMat);
  grainMound.name = 'millGrain';
  grainMound.scale.set(1, 0.42, 1);
  grainMound.position.set(0, 2.66, -0.08);
  grainMound.userData.noOutline = true;
  group.add(grainMound);

  // Distinct machine silhouettes: chimney pipe or side silo canister
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.85, 10), metalMat);
  chimney.position.set(-0.76, 2.48, -0.45);
  group.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), accentMat);
  chimneyCap.position.set(-0.76, 2.92, -0.45);
  group.add(chimneyCap);

  // Animated steam puff group sitting above the chimney (toggled visible while crafting!)
  const steamGroup = new THREE.Group();
  steamGroup.name = 'millSteam';
  steamGroup.visible = false;
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xfffef8,
    transparent: true,
    opacity: 0.9,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.2 + i * 0.06, 10, 10), puffMat);
    puff.position.set(-0.76 + (i - 1.5) * 0.08, 3.16 + i * 0.34, -0.45);
    puff.userData.baseY = 3.16;
    puff.userData.phase = i * 0.72;
    puff.userData.noOutline = true;
    puff.castShadow = false;
    steamGroup.add(puff);
  }
  group.add(steamGroup);

  // Floating spinning golden anime star halo shown above the machine when feed is ready!
  const readyStar = new THREE.Group();
  readyStar.name = 'millReadyStar';
  readyStar.position.set(0, 3.45, 0);
  readyStar.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe042 });
  const starRimMat = new THREE.MeshBasicMaterial({ color: 0xff9b1f });
  const diamond1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), starMat);
  diamond1.scale.set(0.95, 1.32, 0.48);
  diamond1.userData.noOutline = true;
  readyStar.add(diamond1);
  const diamond2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starRimMat);
  diamond2.rotation.z = Math.PI / 2;
  diamond2.scale.set(0.95, 1.25, 0.44);
  diamond2.userData.noOutline = true;
  readyStar.add(diamond2);
  const starHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.045, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
  );
  starHalo.rotation.x = Math.PI / 2;
  starHalo.userData.noOutline = true;
  readyStar.add(starHalo);
  group.add(readyStar);

  // Front discharge chute & wooden trough tray
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.56), metalMat);
  chute.position.set(0, 0.92, 0.95);
  chute.rotation.x = 0.28;
  group.add(chute);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.62), woodMat);
  tray.position.set(0, 0.4, 1.0);
  group.add(tray);

  // Spinning flywheel / gear assembly mounted on right wall (rotates during crafting!)
  const spinner = new THREE.Group();
  spinner.name = 'millSpinner';
  spinner.position.set(1.16, 1.12, -0.02);

  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.09, 8, 18), brassMat);
  wheelRim.rotation.y = Math.PI / 2;
  spinner.add(wheelRim);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 10), darkWoodMat);
  axle.rotation.z = Math.PI / 2;
  spinner.add(axle);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.11), accentMat);
    spoke.rotation.x = (i * Math.PI) / 4;
    spinner.add(spoke);
  }
  group.add(spinner);

  // Extra machine-specific front crest & drum accent so each of the 4 reads uniquely at a glance
  if (millId === 'sheep_goat_mill') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 14), accentMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 1.48, 0.85);
    group.add(drum);
  } else if (millId === 'pig_peacock_mill') {
    const glassTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.72, 14),
      toonMat(tex, { color: 0xff8fab, transparent: true, opacity: 0.86 })
    );
    glassTank.position.set(-0.56, 1.38, 0.82);
    glassTank.userData.noOutline = true;
    group.add(glassTank);
  } else if (millId === 'cow_mill') {
    const miniSilo = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 1.35, 12), bodyMat);
    miniSilo.position.set(-1.14, 1.0, 0.1);
    group.add(miniSilo);
    const miniCap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.44, 12), accentMat);
    miniCap.position.set(-1.14, 1.88, 0.1);
    group.add(miniCap);
  }

  // Feed sack sitting beside the chute to visually signify output!
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), sackMat);
  sack.scale.set(0.95, 1.18, 0.82);
  sack.position.set(0.76, 0.56, 0.96);
  group.add(sack);
  const sackBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 12), sackBandMat);
  sackBand.rotation.x = Math.PI / 2;
  sackBand.position.set(0.76, 0.72, 0.96);
  sackBand.userData.noOutline = true;
  group.add(sackBand);

  enableShadows(group);
  addAnimeOutlines(group, 1.04);
  return group;
}
