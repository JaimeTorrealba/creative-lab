import { Color, Vector3 } from 'three'
import { uniform } from 'three/tsl'

export const MODEL_URL = '/models/footman/source/Footman_RIG.glb'
export const GRID_RESOLUTION = 64
export const MAX_SPARKS = 10000
// full-DPR rendering cost ~3× the frame time on high-DPI screens for little visible gain
export const PIXEL_RATIO_RANGE = [1, 1.5]

export const getCappedPixelRatio = (systemPixelRatio) =>
  Math.min(Math.max(systemPixelRatio, PIXEL_RATIO_RANGE[0]), PIXEL_RATIO_RANGE[1])

export const PALETTES = {
  Ember: {
    core: '#ffd98a',
    body: '#ff6a10',
    tips: '#a8160a',
    smokeColor: '#2a2622',
    glow: '#ff5a1f'
  },
  Spirit: {
    core: '#e8fbff',
    body: '#38b6ff',
    tips: '#1736b8',
    smokeColor: '#1c2230',
    glow: '#4fc3ff'
  },
  Void: {
    core: '#ffe1fb',
    body: '#d03cff',
    tips: '#4a0f9c',
    smokeColor: '#1f1828',
    glow: '#c83cff'
  },
  Toxic: {
    core: '#f6ffd6',
    body: '#8cff2e',
    tips: '#1f7a12',
    smokeColor: '#1d241a',
    glow: '#6dff3a'
  }
}

export const params = {
  clip: 'SwordAndShieldIdle',
  paused: false,
  palette: 'Ember',
  ...structuredClone(PALETTES.Ember),
  height: 0.7,
  thickness: 0.07,
  intensity: 1.0,
  riseSpeed: 1.1,
  smoke: 0.6,
  windStrength: 0.8,
  windAngle: 30,
  gust: 0.6,
  limbTrail: 1.0,
  sparkCount: 400,
  sparkSize: 0.018,
  renderScale: 0.5,
  maxSteps: 128,
  bodyGlow: 1.0,
  microphone: false
}

export const uniforms = {
  time: uniform(0),
  deltaTime: uniform(1 / 60),
  frame: uniform(0),
  gridMin: uniform(new Vector3()),
  gridSize: uniform(new Vector3(1, 1, 1)),
  gridCells: uniform(new Vector3(1, 1, 1)),
  boxCount: uniform(0, 'int'),
  height: uniform(params.height),
  thick: uniform(params.thickness),
  intensity: uniform(params.intensity),
  riseSpeed: uniform(params.riseSpeed),
  smoke: uniform(params.smoke),
  wind: uniform(new Vector3()),
  flowScroll: uniform(new Vector3()),
  stepLength: uniform(0.03),
  cameraForward: uniform(new Vector3(0, 0, -1)),
  limbTrail: uniform(params.limbTrail),
  breath: uniform(0),
  maxSteps: uniform(params.maxSteps, 'int'),
  sparkCount: uniform(params.sparkCount, 'uint'),
  sparkSize: uniform(params.sparkSize),
  bodyGlow: uniform(params.bodyGlow),
  core: uniform(new Color(params.core)),
  body: uniform(new Color(params.body)),
  tips: uniform(new Color(params.tips)),
  smokeColor: uniform(new Color(params.smokeColor)),
  glow: uniform(new Color(params.glow))
}

export const syncScalarUniforms = () => {
  uniforms.height.value = params.height
  uniforms.thick.value = params.thickness
  uniforms.intensity.value = params.intensity
  uniforms.riseSpeed.value = params.riseSpeed
  uniforms.smoke.value = params.smoke
  uniforms.limbTrail.value = params.limbTrail
  uniforms.maxSteps.value = params.maxSteps
  uniforms.sparkCount.value = params.sparkCount
  uniforms.sparkSize.value = params.sparkSize
  uniforms.bodyGlow.value = params.bodyGlow
}

export const syncPaletteUniforms = () => {
  uniforms.core.value.set(params.core)
  uniforms.body.value.set(params.body)
  uniforms.tips.value.set(params.tips)
  uniforms.smokeColor.value.set(params.smokeColor)
  uniforms.glow.value.set(params.glow)
}

export const applyPalette = (name) => {
  Object.assign(params, structuredClone(PALETTES[name]))
  syncPaletteUniforms()
}
