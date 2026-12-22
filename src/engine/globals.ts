import * as THREE from 'three';

/** Uniforms shared by reference between every material in the game. */
/** Lights that move or come and go: heroes, spells, loot. The fixed lamps of a map have their own table, see lamps.ts. */
export const MAX_LIGHTS = 12;
/** Room for four lamps in each texel of a cell in that table. */
export const CELL_TEXELS = 3;
/** Lamp number 0 of a map in uSeat, where lower numbers are places in uLP. */
export const LAMP_ID = 100;
/** How far past its radius a lamp still shines in wet stone. */
export const LAMP_REACH = 1.35;
/** How many of the lights throw shadows. */
export const MAX_CASTERS = 4;
export const MAX_PUSH = 12;
/** Everyone who gets a soft shade under their feet. */
export const MAX_FEET = 24;
export const MAX_RIPPLES = 14;

const v4s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0.001));
const col = (h: string) => ({ value: new THREE.Color(h) });

/** The random grid behind noise() in the shaders, 256 cells square. */
function noiseTexture() {
  const n = 256,
    d = new Uint8Array(n * n),
    fr = (x: number) => x - Math.floor(x);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      // Signed cells, so the grid agrees with hash() around the middle of a map
      let a = fr((i < 128 ? i : i - n) * 0.1031),
        b = fr((j < 128 ? j : j - n) * 0.1031);
      const k = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
      a += k;
      b += k;
      d[j * n + i] = fr((a + b) * a) * 255;
    }
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** One pixel that changes nothing, for passes that are switched off. */
const plain = (r: number, g: number, b: number, a: number) => {
  const h = THREE.DataUtils.toHalfFloat,
    t = new THREE.DataTexture(new Uint16Array([h(r), h(g), h(b), h(a)]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
};
export const NO_BOUNCE = plain(0, 0, 0, 1),
  NO_SHADE = plain(1, 1, 1, 1),
  /** Less than nothing covered: use the sharp shadow map alone. */
  NO_SOFT = plain(-1, 0, 0, 1);

export const G = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(-0.92, 0.86, 0.02).normalize() },
  uSunCol: { value: new THREE.Color(2.75, 1.95, 1.12) },
  uAmbHi: { value: new THREE.Color(0.21, 0.37, 0.5) },
  uAmbLo: { value: new THREE.Color(0.07, 0.13, 0.16) },
  uFog: { value: new THREE.Color(0.03, 0.1, 0.12) },
  /** near, far, strength, arena radius */
  uFogR: { value: new THREE.Vector4(14, 30, 0.9, 15) },
  uSkyLo: col('#0d3a4a'),
  uSkyHi: col('#8fb0a8'),
  uEnvLo: col('#04211f'),
  uEnvHi: col('#a8cbd2'),
  uGrassA: col('#203f24'),
  uGrassB: col('#517a26'),
  uGrassC: col('#73842a'),
  uDirtA: col('#5a4a37'),
  uDirtB: col('#796748'),
  uStoneA: col('#59605f'),
  uStoneB: col('#787873'),
  uFallA: col('#a8571d'),
  uFallB: col('#c98a2c'),
  uMoss: col('#4d7033'),
  uWaterA: col('#406b5c'),
  uWaterB: col('#164248'),
  /** ground style, water style, path amount, wetness */
  uKind: { value: new THREE.Vector4(0, 0, 1, 0) },
  /** Lawns and sand in the town: x, z, radius, kind. */
  uTown: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) },
  uView: { value: new THREE.Vector3() },
  uBR: { value: new THREE.Vector3() },
  uBU: { value: new THREE.Vector3() },
  uPix: { value: new THREE.Vector2() },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowMap: { value: null as THREE.Texture | null },
  uShadowPx: { value: 1 / 2048 },
  /** Blurred depth from the sun, for shadows that soften with distance. */
  uSoft: { value: NO_SOFT as THREE.Texture },
  /** Light from surface to surface and how open a place is, then the shade from the first lamps, both from the last picture. */
  uGI: { value: NO_BOUNCE as THREE.Texture },
  uLV: { value: NO_SHADE as THREE.Texture },
  uGIMat: { value: new THREE.Matrix4() },
  uGIOn: { value: 0 },
  /** The lights that throw shadows: place and radius, and which light it is. */
  uSP: { value: v4s(MAX_CASTERS) },
  uSeat: { value: new THREE.Vector4(-1, -1, -1, -1) },
  /** How many of them this device has the strength for. */
  uLamps: { value: MAX_CASTERS },
  /** Which lamps reach each square of the map, what those lamps are, and the side of the map in metres and squares. */
  uLampCells: { value: null as THREE.Texture | null },
  uLampData: { value: null as THREE.Texture | null },
  uLampSide: { value: new THREE.Vector2(1, 0) },
  /** How dark the shadow of each of those lights is. It is 0 whenever one takes over from another. */
  uLS: { value: new THREE.Vector4() },
  uLP: { value: v4s(MAX_LIGHTS) },
  uLC: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  /** x, height of the ground, z and radius of each. A radius of 0 ends the list. */
  uFeet: { value: Array.from({ length: MAX_FEET }, () => new THREE.Vector4()) },
  uPush: { value: v4s(MAX_PUSH) },
  uRip: { value: v4s(MAX_RIPPLES) },
  uClipY: { value: -100 },
  uNoise: { value: noiseTexture() },
  uSplat: { value: null as THREE.Texture | null },
  uSplatPx: { value: 1 / 2048 },
  /** World position in the middle of the splat texture. It follows the hero across big maps. */
  uSplatOff: { value: new THREE.Vector2() },
  /** Height, metres to the edge of the walkable ground, metres to the path, paving. Then the side of that square. */
  uArea: { value: null as THREE.Texture | null },
  uAreaSize: { value: 88 },
  /** Drifting cloud shade, ground mist, mist height, fallen leaves */
  uMood: { value: new THREE.Vector4(0, 0, 1, 0) },
  uRefl: { value: null as THREE.Texture | null },
  uDepth: { value: null as THREE.Texture | null },
  uFxDepth: { value: 1 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uHero: { value: new THREE.Vector3() },
  /** Hero position in drawn pixels, plus depth. Foliage and roofs in front of it are cut away. */
  uHeroPx: { value: new THREE.Vector3() },
  uPPM: { value: 48 },
  /** 1 at the lowest quality, where the shaders take shorter ways. See "Laveste innstilling" in the README. */
  uLite: { value: 0 },
};

export const WATER_Y = -0.12;
export const SPLAT_SIZE = 44;
/** Side of the town and of any map that does not set its own size. */
export const WORLD = 88;

export const LAYER = { MAIN: 0, REFLECT: 1, FX: 2, SHADOW: 3 } as const;
