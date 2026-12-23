import * as THREE from 'three';
import { G, SPLAT_SIZE, WATER_Y } from './globals';
import * as S from './shaders';

type U = Record<string, { value: unknown }>;
/**
 * three.js forgets a shader when its last material is disposed, and compiles it again for the next one. The first
 * material to go of each kind therefore stays, unused, so a shader is only ever compiled once.
 */
const kept = new Set<string>(),
  ids = new Map<string, number>(),
  id = (s: string) => ids.get(s) ?? (ids.set(s, ids.size), ids.size - 1);
class Shared extends THREE.ShaderMaterial {
  dispose() {
    const k = `${id(this.vertexShader)},${id(this.fragmentShader)},${JSON.stringify(this.defines)}`;
    if (kept.has(k)) super.dispose();
    else kept.add(k);
  }
}
const mk = (vs: string, fs: string, u: U = {}, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new Shared({
    glslVersion: THREE.GLSL3,
    vertexShader: vs,
    fragmentShader: fs,
    uniforms: { ...(G as unknown as U), ...u },
    side: THREE.DoubleSide,
    ...extra,
  });

export const solidUniforms = () => ({
  uTrim: { value: new THREE.Color('#d9a441') },
  uBlade: { value: new THREE.Color(0, 0, 0) },
  uCloth: { value: new THREE.Color('#b8202e') },
  uMetal: { value: new THREE.Color('#b9c6d6') },
  uGlow: { value: new THREE.Color(3, 0.9, 0.2) },
  uFlashCol: { value: new THREE.Color(3, 2.8, 2.6) },
  uFlash: { value: 0 },
  uEdge: { value: 1 },
  uCut: { value: 0 },
  /** burn, freeze, shock, ghost */
  uFx: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** How dark the outline of a hero is drawn. */
  uInk: { value: 0 },
  /** Coloured light along the silhouette, for monsters. */
  uRim: { value: new THREE.Color(0, 0, 0) },
  /** Size of the warts on a toadstool cap. */
  uDot: { value: 1 },
});
export type SolidU = ReturnType<typeof solidUniforms>;
/** NoBlending is what an opaque material gets anyway. Naming it lets veil() switch without a new shader. */
const SOLID = {
  blending: THREE.NoBlending,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const;
export const solidMat = (u = solidUniforms()) => mk(S.solidVert, S.solidFrag, u, SOLID);
/** Let a creature be seen through, for as long as uFx.w is above zero. */
export const veil = (m: THREE.ShaderMaterial, on: boolean) => {
  m.transparent = on;
  m.blending = on ? THREE.CustomBlending : THREE.NoBlending;
};
export const depthMat = mk(S.solidVert, S.depthFrag);
/** Solid material whose parts follow a palette of bone matrices. */
export const boneMats = (u: SolidU, bones: THREE.Matrix4[]) => {
  // A few fixed sizes, so that most monsters share one compiled program
  const n = [16, 32, 48, 64].find((q) => q >= bones.length) ?? bones.length;
  bones = [...bones, ...Array.from({ length: n - bones.length }, () => new THREE.Matrix4())];
  const b = { uBones: { value: bones } },
    d = { defines: { BONES: n } };
  return {
    mat: mk(S.solidVert, S.solidFrag, { ...u, ...b }, { ...d, ...SOLID }),
    dep: mk(S.solidVert, S.depthFrag, b, d),
  };
};
export const ghostMat = (bones: THREE.Matrix4[], col: THREE.Color) =>
  mk(
    S.solidVert,
    S.ghostFrag,
    { uBones: { value: bones }, uA: { value: 0 }, uTint: { value: col }, uDark: { value: 0 } },
    { defines: { BONES: bones.length }, ...FX },
  );

export const leafMat = (tex: THREE.Texture) =>
  mk(S.leafVert, S.leafFrag, { uLeaf: { value: tex } }, { defines: { WINDOW: 1, LEAF_MIN: '.5' } });
export const leafDepthMat = (tex: THREE.Texture) => mk(S.leafVert, S.leafDepthFrag, { uLeaf: { value: tex } });
export const grassMat = (flowers: [string, string, string], glow: number) =>
  mk(S.grassVert, S.grassFrag, {
    uFlowA: { value: new THREE.Color(flowers[0]) },
    uFlowB: { value: new THREE.Color(flowers[1]) },
    uFlowC: { value: new THREE.Color(flowers[2]) },
    uFlowE: { value: glow },
  });
export const groundMat = (glow: THREE.Color) =>
  mk(S.groundVert, S.groundFrag, {
    uSplatSize: { value: SPLAT_SIZE },
    uWaterY: { value: WATER_Y },
    uGlow: { value: glow },
  });
/** The two halves of the light ground: one paints squares of it, the other shows them. See floor.ts. */
export const bakeMat = (glow: THREE.Color, tile: THREE.Vector4) =>
  mk(
    S.bakeVert,
    S.groundFrag,
    {
      uSplatSize: { value: SPLAT_SIZE },
      uWaterY: { value: WATER_Y },
      uGlow: { value: glow },
      uTile: { value: tile },
    },
    { defines: { BAKE: 1 }, depthTest: false, depthWrite: false },
  );
export const groundLiteMat = (glow: THREE.Color, a: THREE.Texture, b: THREE.Texture, tiles: THREE.Vector3) =>
  mk(S.groundVert, S.groundLiteFrag, {
    uSplatSize: { value: SPLAT_SIZE },
    uWaterY: { value: WATER_Y },
    uGlow: { value: glow },
    uTileA: { value: a },
    uTileB: { value: b },
    uTiles: { value: tiles },
  });
export const feetMat = () =>
  mk(
    S.feetVert,
    S.feetFrag,
    {},
    {
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.SrcColorFactor,
    },
  );
export const waterMat = (glow: THREE.Color) =>
  mk(S.groundVert, S.waterFrag, { uWaterY: { value: WATER_Y }, uGlow: { value: glow } }, { transparent: true, depthWrite: true });

export const slimeUniforms = () => ({
  uCol: { value: new THREE.Color() },
  uDeep: { value: new THREE.Color() },
  uCore: { value: new THREE.Color() },
  uFlash: { value: 0 },
  uEyes: { value: 1 },
  uAnger: { value: 0 },
  uBlink: { value: 1 },
  uPhase: { value: 0 },
  uShield: { value: 0 },
  uWob: { value: 0.03 },
  /** Which slime it is, for what floats inside. */
  uSort: { value: 0 },
  uMouth: { value: 0 },
  uRim: { value: new THREE.Color(0, 0, 0) },
  uLean: { value: new THREE.Vector2() },
  uInv: { value: new THREE.Matrix4() },
  uFx: { value: new THREE.Vector4(0, 0, 0, 0) },
});
export type SlimeU = ReturnType<typeof slimeUniforms>;
export const slimeMat = (u: SlimeU) => mk(S.slimeVert, S.slimeFrag, u);

/** Premultiplied blending lets one pass mix additive glow with opaque puffs. */
const FX: Partial<THREE.ShaderMaterialParameters> = {
  transparent: true,
  depthWrite: false,
  depthTest: true,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquation: THREE.AddEquation,
};
export const fxMat = () => mk(S.fxVert, S.fxFrag, {}, FX);
export const orbMat = () => mk(S.orbVert, S.orbFrag, {}, FX);
export const ribbonMat = (col: THREE.Color) => mk(S.ribbonVert, S.ribbonFrag, { uCol: { value: col }, uPow: { value: 0.85 } }, FX);
export const discMat = (kind: number) =>
  mk(
    S.discVert,
    S.discFrag,
    {
      uCol: { value: new THREE.Color() },
      uK: { value: 0 },
      uKind: { value: kind },
      uSeed: { value: 0 },
      uArc: { value: 4 },
      uRad: { value: 1 },
    },
    FX,
  );
export const beamMat = () => mk(S.beamVert, S.beamFrag, { uCol: { value: new THREE.Color() }, uK: { value: 1 } }, FX);
/** A door of light, see fx/portal.ts. */
export const portalMat = (c: THREE.Color) => mk(S.portalVert, S.portalFrag, { uCol: { value: c }, uK: { value: 1 } }, FX);
export const laserMat = () =>
  mk(
    S.laserVert,
    S.laserFrag,
    {
      uCol: { value: new THREE.Color() },
      uK: { value: 1 },
      uW: { value: 0.2 },
      uA: { value: new THREE.Vector3() },
      uB: { value: new THREE.Vector3() },
    },
    FX,
  );
export const slashMat = () =>
  mk(
    S.slashVert,
    S.slashFrag,
    {
      uCol: { value: new THREE.Color() },
      uK: { value: 0 },
      uSeed: { value: 0 },
      uPow: { value: 1 },
      /** 1 paints the cut with shadow instead of light. */
      uShade: { value: 0 },
      uArcs: { value: new THREE.Vector4() },
    },
    FX,
  );
export const zapMat = () => mk(S.zapVert, S.zapFrag, { uCol: { value: new THREE.Color() }, uK: { value: 1 } }, FX);
