import * as THREE from 'three';
import { G, SPLAT_SIZE, WATER_Y } from './globals';
import * as S from './shaders';

type U = Record<string, { value: unknown }>;
const mk = (vs: string, fs: string, u: U = {}, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs,
    uniforms: { ...(G as unknown as U), ...u }, side: THREE.DoubleSide, ...extra,
  });

export const solidUniforms = () => ({
  uTrim: { value: new THREE.Color('#d9a441') }, uBlade: { value: new THREE.Color(0, 0, 0) },
  uFlashCol: { value: new THREE.Color(3, 2.8, 2.6) }, uFlash: { value: 0 }, uEdge: { value: 1 },
});
export const solidMat = (u = solidUniforms()) => mk(S.solidVert, S.solidFrag, u);
export const depthMat = mk(S.solidVert, S.depthFrag);

export const leafMat = (tex: THREE.Texture) => mk(S.leafVert, S.leafFrag, { uLeaf: { value: tex } });
export const leafDepthMat = (tex: THREE.Texture) => mk(S.leafVert, S.leafDepthFrag, { uLeaf: { value: tex } });
export const grassMat = () => mk(S.grassVert, S.grassFrag);
export const groundMat = () => mk(S.groundVert, S.groundFrag, { uSplatSize: { value: SPLAT_SIZE }, uWaterY: { value: WATER_Y } });
export const waterMat = (height: THREE.Texture, size: number) =>
  mk(S.groundVert, S.waterFrag, { uHeight: { value: height }, uHSize: { value: size }, uWaterY: { value: WATER_Y } }, { transparent: true, depthWrite: true });

export const slimeUniforms = () => ({
  uCol: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uCore: { value: new THREE.Color() },
  uFlash: { value: 0 }, uEyes: { value: 1 }, uAnger: { value: 0 }, uBlink: { value: 1 }, uPhase: { value: 0 },
  uWob: { value: 0.03 }, uLean: { value: new THREE.Vector2() }, uInv: { value: new THREE.Matrix4() },
});
export type SlimeU = ReturnType<typeof slimeUniforms>;
export const slimeMat = (u: SlimeU) => mk(S.slimeVert, S.slimeFrag, u);

/** Premultiplied blending lets one pass mix additive glow with opaque puffs. */
const FX: Partial<THREE.ShaderMaterialParameters> = {
  transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
};
export const fxMat = () => mk(S.fxVert, S.fxFrag, {}, FX);
export const ribbonMat = (col: THREE.Color) => mk(S.ribbonVert, S.ribbonFrag, { uCol: { value: col }, uPow: { value: 0.85 } }, FX);
export const discMat = (kind: number) =>
  mk(S.discVert, S.discFrag, { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uKind: { value: kind }, uSeed: { value: 0 } }, FX);
export const beamMat = () => mk(S.beamVert, S.beamFrag, { uCol: { value: new THREE.Color() }, uK: { value: 1 } }, FX);
