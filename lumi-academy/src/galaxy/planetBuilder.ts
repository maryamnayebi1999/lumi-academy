import * as THREE from 'three';
import type { System } from '../data/galaxy';

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function clamp255(v: number) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function sphereFbm(nx: number, ny: number, nz: number, seed: number): number {
  const s1 = seed * 1.37;
  const s2 = seed * 2.91;
  let sum = 0;
  let amp = 0.52;
  let freq = 2.4;
  let px = nx + s1;
  let py = ny - s2 * 0.5;
  let pz = nz + s2;
  for (let o = 0; o < 4; o++) {
    const v =
      Math.sin(px * freq + Math.cos(py * freq * 1.15 + s1)) *
      Math.cos(pz * freq + Math.sin(px * freq * 0.9 - s2)) +
      0.5 * Math.sin((px + py - pz) * freq * 0.85 + s1);
    sum += (v * 0.34 + 0.5) * amp;
    freq *= 2.08;
    amp *= 0.48;
    const tx = px * 0.8 - pz * 0.6;
    const tz = px * 0.6 + pz * 0.8;
    px = tx + 1.3;
    pz = tz - 0.7;
  }
  return Math.max(0, Math.min(1, sum));
}

export interface PlanetMaps {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture;
}

export function makePlanetMaps(sys: System, idx: number, highRes = true): PlanetMaps {
  const W = highRes ? 448 : 320;
  const H = highRes ? 224 : 160;

  const albedoCv = document.createElement('canvas');
  albedoCv.width = W;
  albedoCv.height = H;
  const albedoCtx = albedoCv.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(W, H);

  const bumpCv = document.createElement('canvas');
  bumpCv.width = W;
  bumpCv.height = H;
  const bumpCtx = bumpCv.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(W, H);

  const roughCv = document.createElement('canvas');
  roughCv.width = W;
  roughCv.height = H;
  const roughCtx = roughCv.getContext('2d')!;
  const roughImg = roughCtx.createImageData(W, H);

  const emCv = document.createElement('canvas');
  emCv.width = W;
  emCv.height = H;
  const emCtx = emCv.getContext('2d')!;
  const emImg = emCtx.createImageData(W, H);

  const cDark = hexToRgb(sys.colors[0]);
  const cMid = hexToRgb(sys.colors[1]);
  const cBright = hexToRgb(sys.colors[2]);
  const cGlow = hexToRgb(sys.glow);
  const seed = (idx + 1) * 3.17;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const theta = v * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const polarCap = Math.pow(Math.abs(cosT), 4.2);

    for (let x = 0; x < W; x++) {
      const u = x / W;
      const phi = u * Math.PI * 2;
      const nx = sinT * Math.cos(phi);
      const ny = cosT;
      const nz = sinT * Math.sin(phi);

      const warp = sphereFbm(nx * 1.4, ny * 1.4, nz * 1.4, seed + 5.1);
      const n1 = sphereFbm(nx + warp * 0.55, ny + warp * 0.35, nz - warp * 0.45, seed);
      const n2 = sphereFbm(nx * 2.2 - warp * 0.4, ny * 2.2, nz * 2.2 + warp * 0.4, seed + 11.4);

      let t = n1;
      let relief = n1 * 0.65 + n2 * 0.35;
      let roughVal = 0.68;
      let glowBoost = 0;

      if (sys.kind === 'bands') {
        const bandWave = 0.5 + 0.5 * Math.sin(ny * 15.0 + warp * 4.8 + Math.sin(phi * 2) * 0.35);
        t = lerp(n1, bandWave, 0.62);
        relief = lerp(n2, bandWave, 0.45);
        roughVal = 0.32 + t * 0.42;
        if (polarCap > 0.48) {
          t = Math.min(1, t + polarCap * 0.45);
          glowBoost = (polarCap - 0.48) * 0.8;
        }
      } else if (sys.kind === 'blobs') {
        // Organic oceans/nebula basins + sunlit continents/pearls + bioluminescent coastlines
        const ridge = 1 - Math.abs(n1 * 2 - 1);
        t = Math.min(1, n1 * 0.72 + ridge * 0.38);
        relief = n1 > 0.48 ? 0.55 + (n1 - 0.48) * 0.9 : n2 * 0.3;
        roughVal = n1 < 0.48 ? 0.2 : 0.76; // Glossy oceans vs textured land
        const coast = Math.exp(-Math.pow((n1 - 0.48) * 16, 2));
        glowBoost = coast * 0.75 + Math.max(0, ridge - 0.82) * 2.2;
      } else if (sys.kind === 'neural') {
        // Arcane crystal ridges + luminous golden-violet neural filaments
        const filament = Math.pow(1 - Math.abs(n1 - 0.5) * 2, 7.5);
        const filament2 = Math.pow(1 - Math.abs(n2 - 0.47) * 2, 9.0);
        const net = Math.min(1, filament + filament2 * 0.85);
        t = n1 * 0.55 + net * 0.65;
        relief = 0.35 + n2 * 0.4 + net * 0.45;
        roughVal = 0.52 - net * 0.32;
        glowBoost = net * 1.15;
      } else if (sys.kind === 'grid') {
        // Cyber-crystal lattice + glowing circuit veins
        const latLine = Math.pow(Math.abs(Math.cos(ny * Math.PI * 10)), 22);
        const lonLine = Math.pow(Math.abs(Math.cos(phi * 12)), 24) * sinT;
        const circuit = Math.min(1, latLine + lonLine) * (0.45 + 0.55 * n2);
        t = n1 * 0.55 + circuit * 0.65;
        relief = 0.3 + n1 * 0.4 + circuit * 0.35;
        roughVal = 0.28 + (1 - circuit) * 0.4;
        glowBoost = circuit * 1.05 + (polarCap > 0.55 ? 0.45 : 0);
      } else {
        // Golden/Amber canyon & royal storm bands
        const storm = Math.exp(-Math.pow((nx - 0.55) * 3.5, 2) - Math.pow((ny + 0.18) * 5.2, 2));
        const swirl = 0.5 + 0.5 * Math.sin(ny * 12 + warp * 5.5);
        t = Math.min(1, swirl * 0.65 + n2 * 0.35 + storm * 0.45);
        relief = 0.35 + swirl * 0.35 + n2 * 0.3;
        roughVal = 0.45 - storm * 0.22;
        glowBoost = storm * 0.75 + Math.max(0, t - 0.78) * 1.2;
      }

      // 3-stop rich palette interpolation
      let r: number;
      let gr: number;
      let b: number;
      if (t < 0.52) {
        const k = t / 0.52;
        r = lerp(cDark[0], cMid[0], k);
        gr = lerp(cDark[1], cMid[1], k);
        b = lerp(cDark[2], cMid[2], k);
      } else {
        const k = (t - 0.52) / 0.48;
        r = lerp(cMid[0], cBright[0], k);
        gr = lerp(cMid[1], cBright[1], k);
        b = lerp(cMid[2], cBright[2], k);
      }

      // Polar aurora iridescence on every world
      if (polarCap > 0.32) {
        const aMix = (polarCap - 0.32) * 0.85;
        r = lerp(r, clamp255(cGlow[0] + 45), aMix);
        gr = lerp(gr, clamp255(cGlow[1] + 45), aMix);
        b = lerp(b, clamp255(cGlow[2] + 55), aMix);
      }

      const off = (y * W + x) * 4;
      albedoImg.data[off] = clamp255(r);
      albedoImg.data[off + 1] = clamp255(gr);
      albedoImg.data[off + 2] = clamp255(b);
      albedoImg.data[off + 3] = 255;

      const bByte = clamp255(relief * 255);
      bumpImg.data[off] = bByte;
      bumpImg.data[off + 1] = bByte;
      bumpImg.data[off + 2] = bByte;
      bumpImg.data[off + 3] = 255;

      const rByte = clamp255(roughVal * 255);
      roughImg.data[off] = rByte;
      roughImg.data[off + 1] = rByte;
      roughImg.data[off + 2] = rByte;
      roughImg.data[off + 3] = 255;

      const emFactor = Math.min(1, glowBoost);
      emImg.data[off] = clamp255(cGlow[0] * emFactor);
      emImg.data[off + 1] = clamp255(cGlow[1] * emFactor);
      emImg.data[off + 2] = clamp255(cGlow[2] * emFactor);
      emImg.data[off + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  emCtx.putImageData(emImg, 0, 0);

  // Translucent wispy cloud layer (seamless spherical fBm)
  const cloudCv = document.createElement('canvas');
  cloudCv.width = W;
  cloudCv.height = H;
  const cloudCtx = cloudCv.getContext('2d')!;
  const cloudImg = cloudCtx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const theta = ((y + 0.5) / H) * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    for (let x = 0; x < W; x++) {
      const phi = (x / W) * Math.PI * 2;
      const nx = sinT * Math.cos(phi);
      const ny = cosT;
      const nz = sinT * Math.sin(phi);
      const w = sphereFbm(nx * 1.6, ny * 1.6, nz * 1.6, seed + 29.3);
      const c = sphereFbm(nx * 2.1 + w * 0.7, ny * 1.7, nz * 2.1 - w * 0.7, seed + 41.7);
      const alpha = Math.max(0, (c - 0.51) * 2.35);
      const off = (y * W + x) * 4;
      cloudImg.data[off] = clamp255(lerp(245, cBright[0], 0.35));
      cloudImg.data[off + 1] = clamp255(lerp(245, cBright[1], 0.35));
      cloudImg.data[off + 2] = clamp255(lerp(255, cBright[2], 0.35));
      cloudImg.data[off + 3] = clamp255(Math.min(1, alpha) * 195);
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);

  const upscaleSmooth = (srcCv: HTMLCanvasElement, outW = 1024, outH = 512) => {
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(srcCv, 0, 0, outW, outH);
    return out;
  };

  const configure = (cv: HTMLCanvasElement, isSrgb: boolean) => {
    const smoothCv = upscaleSmooth(cv, highRes ? 1024 : 768, highRes ? 512 : 384);
    const tex = new THREE.CanvasTexture(smoothCv);
    if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  const albedo = configure(albedoCv, true);
  const bump = configure(bumpCv, false);
  const roughness = configure(roughCv, false);
  const emissive = configure(emCv, true);
  const clouds = configure(cloudCv, true);

  return { albedo, bump, roughness, emissive, clouds };
}

export function makeRadialRingGeometry(inner: number, outer: number, segments = 128): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(inner, outer, segments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const r = v3.length();
    const u = Math.max(0, Math.min(1, (r - inner) / Math.max(0.0001, outer - inner)));
    const theta = (Math.atan2(v3.y, v3.x) + Math.PI) / (Math.PI * 2);
    uv.setXY(i, u, theta);
  }
  uv.needsUpdate = true;
  return geo;
}

export function makeRingTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
  const W = 1024;
  const H = 64;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const c1 = hexToRgb(primaryHex);
  const c2 = hexToRgb(secondaryHex);

  for (let x = 0; x < W; x++) {
    const t = x / (W - 1);
    const edgeFade = Math.pow(Math.sin(t * Math.PI), 0.75);
    const cassini = Math.exp(-Math.pow((t - 0.63) * 32, 2));
    const innerGap = Math.exp(-Math.pow((t - 0.28) * 38, 2));
    const fineBands =
      0.58 +
      0.26 * Math.sin(t * 88) +
      0.16 * Math.cos(t * 210) +
      0.11 * Math.sin(t * 380);
    const sparkleBand = Math.exp(-Math.pow((t - 0.48) * 20, 2)) * 0.25;
    const alpha = Math.max(0, edgeFade * (fineBands + sparkleBand) * (1 - cassini * 0.92) * (1 - innerGap * 0.55));
    const mixAmt = 0.5 + 0.5 * Math.sin(t * 26);
    const r = clamp255(lerp(c1[0], c2[0], mixAmt) + sparkleBand * 90);
    const g = clamp255(lerp(c1[1], c2[1], mixAmt) + sparkleBand * 75);
    const b = clamp255(lerp(c1[2], c2[2], mixAmt) + sparkleBand * 110);
    ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, alpha * 0.9).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, H);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function makeMoonTexture(tintHex: string): THREE.CanvasTexture {
  const W = 128;
  const H = 64;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const c = hexToRgb(tintHex);
  ctx.fillStyle = `rgb(${clamp255(c[0] * 0.6 + 90)},${clamp255(c[1] * 0.6 + 88)},${clamp255(c[2] * 0.6 + 108)})`;
  ctx.fillRect(0, 0, W, H);
  let s = 1979;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 36; i++) {
    const cx = rnd() * W;
    const cy = rnd() * H;
    const cr = 2 + rnd() * 6;
    ctx.fillStyle = `rgba(30, 22, 54, ${(0.18 + rnd() * 0.25).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGlowSpriteTexture(coreColor = '#ffffff', midColor = '#cfaeff'): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.22, midColor);
  grad.addColorStop(0.55, 'rgba(180, 140, 255, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeNebulaVeilTexture(c1: string, c2: string, c3: string, seed = 1): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  let s = seed * 4999 + 131;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const palette = [c1, c2, c3];
  for (let i = 0; i < 42; i++) {
    const x = 110 + rnd() * 292;
    const y = 110 + rnd() * 292;
    const rad = 45 + rnd() * 115;
    const col = new THREE.Color(palette[i % palette.length]);
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.16)`);
    grad.addColorStop(0.55, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.05)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAtmosphereMaterial(innerHex: string, outerHex: string, intensity = 0.72): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInnerColor: { value: new THREE.Color(innerHex) },
      uOuterColor: { value: new THREE.Color(outerHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uInnerColor;
      uniform vec3 uOuterColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(clamp(0.72 - dot(vNormal, -vViewDir), 0.0, 1.0), 2.4);
        vec3 col = mix(uOuterColor, uInnerColor, rim);
        gl_FragColor = vec4(col, rim * uIntensity);
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

export function createSolarPlasmaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCore: { value: new THREE.Color('#fffdf8') },
      uMid: { value: new THREE.Color('#f4d8ff') },
      uEdge: { value: new THREE.Color('#9f68ff') },
    },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCore;
      uniform vec3 uMid;
      uniform vec3 uEdge;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      float plasmaNoise(vec3 p) {
        float n = sin(p.x * 2.2 + uTime * 0.55) * cos(p.y * 2.4 - uTime * 0.45) * sin(p.z * 2.3 + uTime * 0.5);
        n += 0.45 * sin(p.x * 4.8 - p.z * 4.2 + uTime * 0.85);
        n += 0.25 * cos(p.y * 8.5 + p.x * 6.0 - uTime * 1.1);
        return clamp(n * 0.25 + 0.62, 0.0, 1.0);
      }

      void main() {
        float p = plasmaNoise(vPos * 1.45);
        float centerGlow = pow(max(0.0, dot(vNormal, vViewDir)), 0.75);
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), 2.4);
        vec3 col = mix(uMid, uCore, clamp(centerGlow * 0.72 + p * 0.35, 0.0, 1.0));
        col = mix(col, uEdge, fresnel * 0.72);
        gl_FragColor = vec4(col * (1.02 + p * 0.16), 1.0);
      }
    `,
  });
}
