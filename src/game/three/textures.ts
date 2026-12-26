import * as THREE from 'three';

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(16, maxAnisotropy || 8);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 4-step painterly Studio Ghibli / anime cel-shading gradient map.
 * Never drops to muddy black — keeps shadow bands bright and lively!
 */
export function createToonGradientMap(): THREE.DataTexture {
  const data = new Uint8Array([
    126, 126, 126, 255,
    176, 176, 176, 255,
    224, 224, 224, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  toonRamp: THREE.DataTexture;
  grass: THREE.CanvasTexture;
  soilDry: THREE.CanvasTexture;
  soilWet: THREE.CanvasTexture;
  pathDirt: THREE.CanvasTexture;
  barnWood: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  dispose: () => void;
}

export function createFarmTextures(maxAnisotropy: number): ProceduralTexturePack {
  const toonRamp = createToonGradientMap();

  // 1. Lush 512x512 Ghibli spring meadow grass with brushstrokes, clover & sunlit dapple
  const [gCanvas, gCtx] = createCanvas(512);
  gCtx.fillStyle = '#75B84B';
  gCtx.fillRect(0, 0, 512, 512);

  // Soft painterly sunlight pools
  for (let i = 0; i < 48; i++) {
    const x = (i * 107 + 31) % 512;
    const y = (i * 179 + 47) % 512;
    const r = 24 + (i % 6) * 11;
    const grad = gCtx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(173, 226, 104, 0.36)' : 'rgba(84, 148, 52, 0.25)');
    grad.addColorStop(1, 'rgba(117, 184, 75, 0)');
    gCtx.fillStyle = grad;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }

  // Painted grass tufts & blades
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73 + (i % 7) * 11) % 512;
    const y = (i * 151 + (i % 5) * 17) % 512;
    const h = 7 + (i % 7);
    gCtx.strokeStyle =
      i % 4 === 0
        ? '#9AD662'
        : i % 4 === 1
          ? '#65A33E'
          : i % 4 === 2
            ? '#84C752'
            : '#589436';
    gCtx.lineWidth = 2;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.quadraticCurveTo(x + (i % 2 === 0 ? 3 : -3), y - h * 0.5, x + (i % 2 === 0 ? 4 : -4), y - h);
    gCtx.stroke();
  }

  // Tiny painted daisies & yellow spring dots
  for (let i = 0; i < 38; i++) {
    const x = (i * 139 + 29) % 512;
    const y = (i * 211 + 53) % 512;
    gCtx.fillStyle = i % 3 === 0 ? '#FFF7B2' : i % 3 === 1 ? '#FFFFFF' : '#FFD1DC';
    gCtx.beginPath();
    gCtx.arc(x, y, 3.2, 0, Math.PI * 2);
    gCtx.fill();
    gCtx.fillStyle = '#F2B830';
    gCtx.beginPath();
    gCtx.arc(x, y, 1.4, 0, Math.PI * 2);
    gCtx.fill();
  }
  const grass = finalizeTexture(gCanvas, 16, 16, true, maxAnisotropy);

  // 2. High-detail 512x512 furrowed dry anime soil
  const [sdCanvas, sdCtx] = createCanvas(512);
  sdCtx.fillStyle = '#99623B';
  sdCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    const grad = sdCtx.createLinearGradient(0, y, 0, y + 64);
    grad.addColorStop(0, '#6E4124');
    grad.addColorStop(0.24, '#B3784C');
    grad.addColorStop(0.55, '#99623B');
    grad.addColorStop(0.86, '#754728');
    grad.addColorStop(1, '#5B351C');
    sdCtx.fillStyle = grad;
    sdCtx.fillRect(0, y, 512, 64);
  }
  for (let i = 0; i < 1100; i++) {
    sdCtx.fillStyle =
      i % 3 === 0 ? 'rgba(218, 166, 120, 0.45)' : i % 3 === 1 ? 'rgba(84, 46, 22, 0.45)' : 'rgba(130, 82, 46, 0.35)';
    sdCtx.beginPath();
    sdCtx.ellipse((i * 59) % 512, (i * 113) % 512, 3 + (i % 5), 2 + (i % 3), (i % 5) * 0.4, 0, Math.PI * 2);
    sdCtx.fill();
  }
  const soilDry = finalizeTexture(sdCanvas, 1, 1, true, maxAnisotropy);

  // 3. Rich 512x512 furrowed wet soil with cool sheen
  const [swCanvas, swCtx] = createCanvas(512);
  swCtx.fillStyle = '#52301A';
  swCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    const grad = swCtx.createLinearGradient(0, y, 0, y + 64);
    grad.addColorStop(0, '#2B170B');
    grad.addColorStop(0.24, '#6B4226');
    grad.addColorStop(0.52, '#512F1A');
    grad.addColorStop(0.84, '#361E0E');
    grad.addColorStop(1, '#241207');
    swCtx.fillStyle = grad;
    swCtx.fillRect(0, y, 512, 64);
    // Subtle sky reflection line in wet furrow trough
    swCtx.fillStyle = 'rgba(145, 206, 235, 0.22)';
    swCtx.fillRect(0, y + 54, 512, 4);
  }
  for (let i = 0; i < 900; i++) {
    swCtx.fillStyle = i % 2 === 0 ? 'rgba(116, 72, 42, 0.4)' : 'rgba(26, 13, 6, 0.5)';
    swCtx.beginPath();
    swCtx.arc((i * 61) % 512, (i * 107) % 512, 2 + (i % 4), 0, Math.PI * 2);
    swCtx.fill();
  }
  const soilWet = finalizeTexture(swCanvas, 1, 1, true, maxAnisotropy);

  // 4. Warm watercolor country dirt & stepping-stone path
  const [pCanvas, pCtx] = createCanvas(512);
  pCtx.fillStyle = '#E0BF8B';
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const x = (i * 83) % 512;
    const y = (i * 137) % 512;
    pCtx.fillStyle =
      i % 4 === 0 ? '#EBD0A2' : i % 4 === 1 ? '#CAA772' : i % 4 === 2 ? '#D9B67F' : '#B9945E';
    pCtx.beginPath();
    pCtx.ellipse(x, y, 10 + (i % 16), 8 + (i % 12), i * 0.5, 0, Math.PI * 2);
    pCtx.fill();
  }
  // Subtle rounded cobblestones
  for (let i = 0; i < 42; i++) {
    const x = (i * 127 + 20) % 512;
    const y = (i * 97 + 16) % 512;
    pCtx.fillStyle = i % 2 === 0 ? '#D4CBB8' : '#C2B8A3';
    pCtx.strokeStyle = '#917854';
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.ellipse(x, y, 11 + (i % 7), 8 + (i % 5), (i % 5) * 0.3, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.stroke();
  }
  const pathDirt = finalizeTexture(pCanvas, 4, 4, true, maxAnisotropy);

  // 5. Hand-painted red anime barn planks
  const [bCanvas, bCtx] = createCanvas(512);
  bCtx.fillStyle = '#CC4735';
  bCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 48) {
    bCtx.fillStyle = x % 96 === 0 ? '#C03F2E' : '#D6503D';
    bCtx.fillRect(x, 0, 44, 512);
    // Painted grain highlight
    bCtx.fillStyle = 'rgba(255, 224, 198, 0.14)';
    bCtx.fillRect(x + 6, 0, 6, 512);
    bCtx.fillStyle = '#6B1F14';
    bCtx.fillRect(x + 44, 0, 4, 512);
    // Nail dots
    bCtx.fillStyle = '#52170F';
    [40, 256, 470].forEach((ny) => {
      bCtx.beginPath();
      bCtx.arc(x + 10, ny, 3.2, 0, Math.PI * 2);
      bCtx.arc(x + 34, ny, 3.2, 0, Math.PI * 2);
      bCtx.fill();
    });
  }
  const barnWood = finalizeTexture(bCanvas, 2, 1, true, maxAnisotropy);

  // 6. Cozy terracotta anime roof shingles with moss touches
  const [rCanvas, rCtx] = createCanvas(512);
  rCtx.fillStyle = '#C96238';
  rCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 48) {
    const off = (y / 48) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 544; x += 64) {
      rCtx.fillStyle = (x + y) % 128 === 0 ? '#DA7146' : '#BA562E';
      rCtx.beginPath();
      rCtx.roundRect(x + off + 2, y + 2, 58, 42, [4, 4, 14, 14]);
      rCtx.fill();
      rCtx.fillStyle = 'rgba(255, 232, 196, 0.2)';
      rCtx.fillRect(x + off + 6, y + 5, 48, 6);
      rCtx.strokeStyle = '#6E2A14';
      rCtx.lineWidth = 3;
      rCtx.stroke();
    }
  }
  // Tiny moss patches for storybook charm
  for (let i = 0; i < 14; i++) {
    rCtx.fillStyle = 'rgba(116, 168, 72, 0.35)';
    rCtx.beginPath();
    rCtx.arc((i * 119 + 40) % 512, (i * 173 + 24) % 512, 12 + (i % 10), 0, Math.PI * 2);
    rCtx.fill();
  }
  const roofTile = finalizeTexture(rCanvas, 3, 2, true, maxAnisotropy);

  // 7. Hand-painted stone wall
  const [stCanvas, stCtx] = createCanvas(512);
  stCtx.fillStyle = '#757066';
  stCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    const off = (y / 64) % 2 === 0 ? 0 : 42;
    for (let x = -42; x < 554; x += 84) {
      stCtx.fillStyle = (x * 3 + y) % 5 === 0 ? '#C7C1B2' : (x + y) % 3 === 0 ? '#B5AFA0' : '#A19B8C';
      stCtx.strokeStyle = '#57524A';
      stCtx.lineWidth = 4;
      stCtx.beginPath();
      stCtx.roundRect(x + off + 4, y + 4, 76, 56, 12);
      stCtx.fill();
      stCtx.stroke();
      stCtx.fillStyle = 'rgba(255, 250, 238, 0.25)';
      stCtx.fillRect(x + off + 12, y + 10, 54, 7);
    }
  }
  const stone = finalizeTexture(stCanvas, 2, 2, true, maxAnisotropy);

  // 8. Anime sparkling turquoise pond water
  const [wCanvas, wCtx] = createCanvas(512);
  const wGrad = wCtx.createRadialGradient(256, 256, 30, 256, 256, 260);
  wGrad.addColorStop(0, '#62CBEB');
  wGrad.addColorStop(0.65, '#3AA6D1');
  wGrad.addColorStop(1, '#267EA6');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 512, 512);
  wCtx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  wCtx.lineWidth = 5;
  for (let i = 0; i < 18; i++) {
    wCtx.beginPath();
    wCtx.arc((i * 113 + 60) % 512, (i * 157 + 40) % 512, 18 + (i % 5) * 14, 0, Math.PI * 1.15);
    wCtx.stroke();
  }
  const water = finalizeTexture(wCanvas, 1, 1, true, maxAnisotropy);

  return {
    toonRamp,
    grass,
    soilDry,
    soilWet,
    pathDirt,
    barnWood,
    roofTile,
    stone,
    water,
    dispose: () => {
      toonRamp.dispose();
      grass.dispose();
      soilDry.dispose();
      soilWet.dispose();
      pathDirt.dispose();
      barnWood.dispose();
      roofTile.dispose();
      stone.dispose();
      water.dispose();
    },
  };
}
