import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3 } from 'three'
import vertexShader from './shaders/vertex.glsl'
import fragmentShader from './shaders/fragment.glsl'

export const MAX_HITS = 8

const COLOR_UNIFORMS = { color: 'uColor', damageColor: 'uDamageColor' }

const FLOAT_UNIFORMS = {
  intensity: 'uIntensity',
  backFace: 'uBackFace',
  fresnelPower: 'uFresnelPower',
  fresnelStrength: 'uFresnelStrength',
  hexScale: 'uHexScale',
  hexWidth: 'uHexWidth',
  hexStrength: 'uHexStrength',
  hexFlicker: 'uHexFlicker',
  seamFade: 'uSeamFade',
  flowScale: 'uFlowScale',
  flowSpeed: 'uFlowSpeed',
  flowStrength: 'uFlowStrength',
  noiseScale: 'uNoiseScale',
  noiseEdgeWidth: 'uNoiseEdgeWidth',
  hitRingSpeed: 'uHitRingSpeed',
  hitMaxRadius: 'uHitMaxRadius',
  hitRingWidth: 'uHitRingWidth',
  hitDuration: 'uHitDuration'
}

const createUniforms = () => {
  const uniforms = {
    uTime: { value: 0 },
    uLife: { value: 1 },
    uReveal: { value: 0 },
    uHitPos: { value: Array.from({ length: MAX_HITS }, () => new Vector3(0, 1, 0)) },
    uHitTime: { value: new Array(MAX_HITS).fill(-1000) }
  }
  Object.values(COLOR_UNIFORMS).forEach((name) => (uniforms[name] = { value: new Color() }))
  Object.values(FLOAT_UNIFORMS).forEach((name) => (uniforms[name] = { value: 0 }))
  return uniforms
}

export const createShieldMaterial = () =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: createUniforms(),
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide
  })

export const syncShieldUniforms = (uniforms, params) => {
  Object.entries(COLOR_UNIFORMS).forEach(([key, name]) => uniforms[name].value.set(params[key]))
  Object.entries(FLOAT_UNIFORMS).forEach(([key, name]) => (uniforms[name].value = params[key]))
}
