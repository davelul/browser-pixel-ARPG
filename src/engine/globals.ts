import * as THREE from 'three';

/** Uniforms shared by reference between every material in the game. */
export const MAX_LIGHTS = 10;
export const MAX_PUSH = 10;
export const MAX_RIPPLES = 14;

const v4s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0.001));

export const G = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(-0.92, 0.86, 0.02).normalize() },
  uSunCol: { value: new THREE.Color(2.75, 1.95, 1.12) },
  uAmbHi: { value: new THREE.Color(0.21, 0.37, 0.50) },
  uAmbLo: { value: new THREE.Color(0.07, 0.13, 0.16) },
  uFog: { value: new THREE.Color(0.03, 0.10, 0.12) },
  uView: { value: new THREE.Vector3() },
  uBR: { value: new THREE.Vector3() },
  uBU: { value: new THREE.Vector3() },
  uPix: { value: new THREE.Vector2() },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowMap: { value: null as THREE.Texture | null },
  uShadowPx: { value: 1 / 2048 },
  uLP: { value: v4s(MAX_LIGHTS) },
  uLC: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  uPush: { value: v4s(MAX_PUSH) },
  uRip: { value: v4s(MAX_RIPPLES) },
  uClipY: { value: -100 },
  uSplat: { value: null as THREE.Texture | null },
  uRefl: { value: null as THREE.Texture | null },
  uDepth: { value: null as THREE.Texture | null },
  uFxDepth: { value: 1 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uHero: { value: new THREE.Vector3() },
  uHeroPx: { value: new THREE.Vector3() },
  uPPM: { value: 36 },
};

export const WATER_Y = -0.12;
export const SPLAT_SIZE = 32;
export const ARENA_R = 8.8;

export const LAYER = { MAIN: 0, REFLECT: 1, FX: 2, SHADOW: 3 } as const;
