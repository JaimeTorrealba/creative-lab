import { Pane } from 'tweakpane'
import {
  PALETTES,
  applyPalette,
  params,
  syncPaletteUniforms,
  syncScalarUniforms
} from './auraParams'

const toOptions = (names) => Object.fromEntries(names.map((name) => [name, name]))

const addBodyFolder = (pane, { clipNames, onClipChange }) => {
  const folder = pane.addFolder({ title: 'Body' })
  folder
    .addBinding(params, 'clip', { label: 'animation', options: toOptions(clipNames) })
    .on('change', ({ value }) => onClipChange(value))
  folder.addBinding(params, 'paused')
  folder.addBinding(params, 'limbTrail', { label: 'limb trail', min: 0, max: 1 })
  folder.addBinding(params, 'bodyGlow', { label: 'surface glow', min: 0, max: 3 })
}

const addFlameFolder = (pane, { onGridChange }) => {
  const folder = pane.addFolder({ title: 'Flame' })
  folder
    .addBinding(params, 'height', { min: 0.2, max: 1.2 })
    .on('change', onGridChange)
  folder
    .addBinding(params, 'thickness', { min: 0.02, max: 0.2 })
    .on('change', onGridChange)
  folder.addBinding(params, 'intensity', { min: 0, max: 3 })
  folder.addBinding(params, 'riseSpeed', { label: 'rise speed', min: 0.2, max: 3 })
  folder.addBinding(params, 'smoke', { min: 0, max: 2 })
}

const addWindFolder = (pane) => {
  const folder = pane.addFolder({ title: 'Wind', expanded: false })
  folder.addBinding(params, 'windStrength', { label: 'strength', min: 0, max: 3 })
  folder.addBinding(params, 'windAngle', { label: 'direction', min: 0, max: 360 })
  folder.addBinding(params, 'gust', { min: 0, max: 1 })
}

const addSparksFolder = (pane) => {
  const folder = pane.addFolder({ title: 'Sparks', expanded: false })
  folder.addBinding(params, 'sparkCount', { label: 'count', min: 0, max: 10000, step: 1 })
  folder.addBinding(params, 'sparkSize', { label: 'size', min: 0.005, max: 0.06 })
}

const addPaletteFolder = (pane) => {
  const folder = pane.addFolder({ title: 'Palette', expanded: false })
  folder
    .addBinding(params, 'palette', { label: 'preset', options: toOptions(Object.keys(PALETTES)) })
    .on('change', ({ value }) => {
      applyPalette(value)
      pane.refresh()
    })
  for (const key of ['core', 'body', 'tips', 'smokeColor', 'glow']) {
    folder.addBinding(params, key).on('change', syncPaletteUniforms)
  }
}

const addQualityFolder = (pane, { onRenderScaleChange }) => {
  const folder = pane.addFolder({ title: 'Quality', expanded: false })
  folder
    .addBinding(params, 'renderScale', { label: 'fire resolution', min: 0.25, max: 1, step: 0.05 })
    .on('change', onRenderScaleChange)
  folder.addBinding(params, 'maxSteps', { label: 'ray steps', min: 32, max: 192, step: 1 })
}

const addMicrophoneToggle = (pane, { onMicrophoneChange }) => {
  pane
    .addBinding(params, 'microphone', { label: 'blow (mic)' })
    .on('change', ({ value }) => onMicrophoneChange(value))
}

export const createAuraPane = (callbacks) => {
  const pane = new Pane({ title: 'Aura' })
  addMicrophoneToggle(pane, callbacks)
  addBodyFolder(pane, callbacks)
  addFlameFolder(pane, callbacks)
  addWindFolder(pane)
  addSparksFolder(pane)
  addPaletteFolder(pane)
  addQualityFolder(pane, callbacks)
  pane.on('change', syncScalarUniforms)
  return pane
}
