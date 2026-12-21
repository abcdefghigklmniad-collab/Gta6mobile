import * as THREE from 'three';

export interface ProceduralTextures {
  roadH: THREE.CanvasTexture;
  roadV: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  windowGlass: THREE.CanvasTexture;
  artDecoFacade: THREE.CanvasTexture;
  container: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skySunset: THREE.CanvasTexture;
  skyNoon: THREE.CanvasTexture;
  skyNight: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const aniso = Math.max(1, maxAnisotropy);
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // Asphalt road (horizontal stripes)
  const buildRoad = (vertical: boolean) => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#2d3039';
    ctx.fillRect(0, 0, 256, 256);
    // Asphalt grit noise
    for (let i = 0; i < 4000; i++) {
      const v = 35 + ((Math.random() * 28) | 0);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    if (vertical) {
      // Edge white lines
      ctx.fillStyle = 'rgba(235,238,245,0.65)';
      ctx.fillRect(14, 0, 5, 256);
      ctx.fillRect(237, 0, 5, 256);
      // Double yellow center dash
      ctx.fillStyle = '#eab308';
      for (let y = 0; y < 256; y += 64) {
        ctx.fillRect(122, y + 6, 4, 34);
        ctx.fillRect(130, y + 6, 4, 34);
      }
      // Sidewalk curbs
      ctx.fillStyle = '#9aa1ad';
      ctx.fillRect(0, 0, 10, 256);
      ctx.fillRect(246, 0, 10, 256);
    } else {
      ctx.fillStyle = 'rgba(235,238,245,0.65)';
      ctx.fillRect(0, 14, 256, 5);
      ctx.fillRect(0, 237, 256, 5);
      ctx.fillStyle = '#eab308';
      for (let x = 0; x < 256; x += 64) {
        ctx.fillRect(x + 6, 122, 34, 4);
        ctx.fillRect(x + 6, 130, 34, 4);
      }
      ctx.fillStyle = '#9aa1ad';
      ctx.fillRect(0, 0, 256, 10);
      ctx.fillRect(0, 246, 256, 10);
    }
    return track(finalizeTexture(c, aniso, 1, 1, true));
  };

  const roadH = buildRoad(false);
  const roadV = buildRoad(true);

  // Tileable grayscale micro-height maps add subtle PBR surface relief.
  const makeHeight = (base: number, spread: number, scale = 1) => {
    const [canvas, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = `rgb(${base},${base},${base})`;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      const v = Math.max(0, Math.min(255, base + (Math.random() - 0.5) * spread));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      const size = Math.random() * 2.2 + 0.5;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, size * scale, size * scale);
    }
    return track(finalizeTexture(canvas, aniso, 1, 1, false));
  };
  const roadBump = makeHeight(128, 48, 1.1);

  // Beach sand texture
  const [sandC, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#e8cf9d';
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    sCtx.fillStyle = `rgba(214, 184, 132, ${0.14 + Math.sin(y * 0.2) * 0.08})`;
    sCtx.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 3200; i++) {
    sCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,244,218,0.3)' : 'rgba(180,145,98,0.22)';
    sCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sand = track(finalizeTexture(sandC, aniso, 6, 14, true));
  const sandBump = makeHeight(128, 34, 1.25);

  // Tropical grass / wetlands turf
  const [grassC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#4e7d47';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3800; i++) {
    const shade = 55 + ((Math.random() * 48) | 0);
    gCtx.fillStyle = `rgb(${shade - 10}, ${shade + 35}, ${shade - 18})`;
    gCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const grass = track(finalizeTexture(grassC, aniso, 16, 16, true));
  const grassBump = makeHeight(128, 64, 1.6);

  // Harbor concrete
  const [concC, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#737982';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = 'rgba(40,45,52,0.28)';
  cCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, 256);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(256, i);
    cCtx.stroke();
  }
  for (let i = 0; i < 2000; i++) {
    const v = 90 + ((Math.random() * 40) | 0);
    cCtx.fillStyle = `rgba(${v},${v},${v + 4},0.28)`;
    cCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const concrete = track(finalizeTexture(concC, aniso, 6, 6, true));
  const concreteBump = makeHeight(128, 24, 1.0);

  // Skyscraper window facade
  const [winC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#253549';
  wCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 8; col++) {
      const lit = Math.random();
      if (lit > 0.72) {
        wCtx.fillStyle = lit > 0.88 ? '#ffe7a3' : '#7ae7ff';
      } else {
        wCtx.fillStyle = '#1b2838';
      }
      wCtx.fillRect(col * 32 + 5, row * 21 + 4, 22, 13);
    }
    wCtx.fillStyle = 'rgba(255,255,255,0.08)';
    wCtx.fillRect(0, row * 21 + 19, 256, 2);
  }
  const windowGlass = track(finalizeTexture(winC, aniso, 1, 2, true));

  // Art Deco hotel facade (bright bands + horizontal eyebrow ledges)
  const [decoC, dCtx] = makeCanvas(256, 256);
  dCtx.fillStyle = '#f5ebe6';
  dCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 6; row++) {
    const y = row * 42;
    dCtx.fillStyle = 'rgba(255,255,255,0.5)';
    dCtx.fillRect(0, y + 3, 256, 4);
    for (let col = 0; col < 6; col++) {
      const lit = Math.random() > 0.48;
      dCtx.fillStyle = lit ? '#ffdca3' : '#41556e';
      dCtx.fillRect(col * 42 + 8, y + 12, 26, 22);
      dCtx.fillStyle = 'rgba(255,255,255,0.35)';
      dCtx.fillRect(col * 42 + 8, y + 12, 26, 3);
    }
  }
  const artDecoFacade = track(finalizeTexture(decoC, aniso, 1, 1, true));

  // Shipping container corrugated ridges
  const [contC, ctCtx] = makeCanvas(128, 128);
  ctCtx.fillStyle = '#d4d4d8';
  ctCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) {
    ctCtx.fillStyle = 'rgba(0,0,0,0.18)';
    ctCtx.fillRect(x, 0, 3, 128);
    ctCtx.fillStyle = 'rgba(255,255,255,0.16)';
    ctCtx.fillRect(x + 3, 0, 2, 128);
  }
  const container = track(finalizeTexture(contC, aniso, 1, 1, true));

  // Soft radial contact shadow
  const [shC, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 12, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10,8,18,0.62)');
  grad.addColorStop(0.6, 'rgba(10,8,18,0.28)');
  grad.addColorStop(1, 'rgba(10,8,18,0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(shC));
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // Gradient sky dome helper
  const makeSky = (stops: Array<[number, string]>, sunY?: number, sunColor?: string) => {
    const [sc, ctx] = makeCanvas(512, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [p, col] of stops) g.addColorStop(p, col);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    if (sunY !== undefined && sunColor) {
      const sg = ctx.createRadialGradient(256, sunY, 4, 256, sunY, 68);
      sg.addColorStop(0, sunColor);
      sg.addColorStop(0.35, 'rgba(255, 190, 140, 0.35)');
      sg.addColorStop(1, 'rgba(255, 160, 120, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 256);
    }
    const t = new THREE.CanvasTexture(sc);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return track(t);
  };

  const skySunset = makeSky(
    [
      [0.0, '#1e1b4b'],
      [0.28, '#582c6e'],
      [0.45, '#d95c7a'],
      [0.54, '#ff9c6e'],
      [0.64, '#ffd39b'],
      [1.0, '#503d5e'],
    ],
    134,
    'rgba(255,244,210,0.92)'
  );

  const skyNoon = makeSky(
    [
      [0.0, '#1d6fa3'],
      [0.35, '#4fb3e8'],
      [0.52, '#9ee0fa'],
      [0.62, '#d8f3ff'],
      [1.0, '#6bb8c9'],
    ],
    70,
    'rgba(255,253,235,0.9)'
  );

  const skyNight = makeSky(
    [
      [0.0, '#070816'],
      [0.35, '#12132f'],
      [0.52, '#2d1c45'],
      [0.62, '#4a2352'],
      [1.0, '#0c1022'],
    ],
    undefined,
    undefined
  );

  return {
    roadH,
    roadV,
    sand,
    grass,
    concrete,
    sandBump,
    grassBump,
    concreteBump,
    roadBump,
    windowGlass,
    artDecoFacade,
    container,
    contactShadow,
    skySunset,
    skyNoon,
    skyNight,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
