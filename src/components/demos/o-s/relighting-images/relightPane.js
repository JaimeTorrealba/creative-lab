import { Pane } from 'tweakpane'
import { MAX_DECAY, SCENES } from './scenes'

const SCENE_OPTIONS = Object.fromEntries(Object.keys(SCENES).map((name) => [name, name]))
const DEBUG_VIEW_OPTIONS = { final: 0, depth: 1, normal: 2, diffuse: 3, shadow: 4 }

const addLightFolder = (pane, params, onSettingsChange) => {
  const folder = pane.addFolder({ title: 'Light' })
  folder.addBinding(params, 'lightColor', { label: 'color' }).on('change', onSettingsChange)
  folder
    .addBinding(params, 'brightness', { min: 0, max: 12, step: 0.05 })
    .on('change', onSettingsChange)
  folder
    .addBinding(params, 'radius', { min: 0, max: MAX_DECAY, step: 0.05 })
    .on('change', onSettingsChange)
  folder
    .addBinding(params, 'elevation', { min: -0.5, max: 4, step: 0.01 })
    .on('change', onSettingsChange)
  folder
    .addBinding(params, 'ambient', { min: 0, max: 4, step: 0.05 })
    .on('change', onSettingsChange)
}

const addDepthFolder = (pane, params, { onSettingsChange, onSmoothDepthChange }) => {
  const folder = pane.addFolder({ title: 'Depth', expanded: false })
  folder
    .addBinding(params, 'smoothDepth', { label: 'smooth %', min: 0.1, max: 12, step: 0.1 })
    .on('change', onSmoothDepthChange)
  folder
    .addBinding(params, 'depthThreshold', { label: 'threshold', min: 0, max: 1, step: 0.01 })
    .on('change', onSettingsChange)
}

const addNormalFolder = (pane, params, onSettingsChange) => {
  const folder = pane.addFolder({ title: 'Normal', expanded: false })
  folder
    .addBinding(params, 'displacementScale', { label: 'displacement', min: 0, max: 4, step: 0.005 })
    .on('change', onSettingsChange)
  folder
    .addBinding(params, 'normalScale', { label: 'normal scale', min: 0, max: 3, step: 0.01 })
    .on('change', onSettingsChange)
  folder
    .addBinding(params, 'detailScale', { label: 'details', min: 0, max: 10, step: 0.01 })
    .on('change', onSettingsChange)
}

const addShadowFolder = (pane, params, onSettingsChange) => {
  const folder = pane.addFolder({ title: 'Shadow', expanded: false })
  folder
    .addBinding(params, 'shadowIntensity', { label: 'intensity', min: 0, max: 1, step: 0.01 })
    .on('change', onSettingsChange)
  folder
    .addBinding(params, 'shadowSoftness', { label: 'softness', min: 0.002, max: 0.2, step: 0.002 })
    .on('change', onSettingsChange)
}

export const createRelightPane = (params, handlers) => {
  const { onSceneChange, onSettingsChange } = handlers
  const pane = new Pane({ title: 'Relighting Images' })

  pane
    .addBinding(params, 'scene', { options: SCENE_OPTIONS })
    .on('change', ({ value }) => onSceneChange(value))
  pane
    .addBinding(params, 'debugView', { label: 'output', options: DEBUG_VIEW_OPTIONS })
    .on('change', onSettingsChange)

  addLightFolder(pane, params, onSettingsChange)
  addDepthFolder(pane, params, handlers)
  addNormalFolder(pane, params, onSettingsChange)
  addShadowFolder(pane, params, onSettingsChange)

  return pane
}
