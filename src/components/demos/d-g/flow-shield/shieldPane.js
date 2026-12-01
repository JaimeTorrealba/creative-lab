import { Pane } from 'tweakpane'
import * as EssentialsPlugin from '@tweakpane/plugin-essentials'

export const DEFAULT_SHIELD_PARAMS = {
  color: '#26aeff',
  damageColor: '#ff1408',
  intensity: 1,
  backFace: 0.35,
  fresnelPower: 2.6,
  fresnelStrength: 1.4,
  hexScale: 5,
  hexWidth: 0.03,
  hexStrength: 0.8,
  hexFlicker: 0.5,
  seamFade: 0.06,
  flowScale: 0.7,
  flowSpeed: 0.35,
  flowStrength: 0.35,
  noiseScale: 1.4,
  noiseEdgeWidth: 0.08,
  revealDuration: 2.2,
  collapseDuration: 0.8,
  rechargeDelay: 2,
  hitRingSpeed: 1.6,
  hitMaxRadius: 1.4,
  hitRingWidth: 0.12,
  hitDuration: 1.4,
  damage: 0.12,
  regenRate: 0.04,
  autoImpacts: true,
  autoInterval: 1.2
}

const addSlider = (folder, params, key, label, [min, max, step]) =>
  folder.addBinding(params, key, { label, min, max, step })

const addLookFolder = (pane, params) => {
  const folder = pane.addFolder({ title: 'Shield' })
  folder.addBinding(params, 'color', { label: 'colour' })
  folder.addBinding(params, 'damageColor', { label: 'damage colour' })
  addSlider(folder, params, 'intensity', 'intensity', [0, 3, 0.01])
  addSlider(folder, params, 'backFace', 'back faces', [0, 1, 0.01])
  addSlider(folder, params, 'fresnelPower', 'fresnel power', [0.5, 8, 0.05])
  addSlider(folder, params, 'fresnelStrength', 'fresnel strength', [0, 4, 0.01])
}

const addHexFolder = (pane, params) => {
  const folder = pane.addFolder({ title: 'Hex grid', expanded: false })
  addSlider(folder, params, 'hexScale', 'cells / face', [1, 16, 0.1])
  addSlider(folder, params, 'hexWidth', 'line width', [0, 0.2, 0.005])
  addSlider(folder, params, 'hexStrength', 'strength', [0, 3, 0.01])
  addSlider(folder, params, 'hexFlicker', 'cell flicker', [0, 2, 0.01])
  addSlider(folder, params, 'seamFade', 'seam fade', [0.001, 0.3, 0.001])
}

const addFlowFolder = (pane, params) => {
  const folder = pane.addFolder({ title: 'Energy flow', expanded: false })
  addSlider(folder, params, 'flowScale', 'scale', [0.1, 3, 0.01])
  addSlider(folder, params, 'flowSpeed', 'speed', [0, 2, 0.01])
  addSlider(folder, params, 'flowStrength', 'strength', [0, 2, 0.01])
}

const addDissolveFolder = (pane, params, onReplayReveal) => {
  const folder = pane.addFolder({ title: 'Dissolve', expanded: false })
  addSlider(folder, params, 'noiseScale', 'noise scale', [0.2, 5, 0.01])
  addSlider(folder, params, 'noiseEdgeWidth', 'edge width', [0.01, 0.4, 0.005])
  addSlider(folder, params, 'revealDuration', 'reveal (s)', [0.2, 6, 0.1])
  addSlider(folder, params, 'collapseDuration', 'collapse (s)', [0.2, 4, 0.1])
  addSlider(folder, params, 'rechargeDelay', 'offline (s)', [0, 6, 0.1])
  folder.addButton({ title: 'Replay reveal' }).on('click', onReplayReveal)
}

const addImpactFolder = (pane, params, { onRandomHit, onRestore }) => {
  const folder = pane.addFolder({ title: 'Impacts' })
  addSlider(folder, params, 'hitRingSpeed', 'ring speed (rad/s)', [0.2, 5, 0.05])
  addSlider(folder, params, 'hitMaxRadius', 'max radius (rad)', [0.1, 3.14, 0.01])
  addSlider(folder, params, 'hitRingWidth', 'ring width', [0.01, 0.5, 0.005])
  addSlider(folder, params, 'hitDuration', 'duration (s)', [0.2, 4, 0.05])
  addSlider(folder, params, 'damage', 'damage / hit', [0, 0.5, 0.01])
  addSlider(folder, params, 'regenRate', 'regen / s', [0, 0.3, 0.005])
  folder.addBinding(params, 'autoImpacts', { label: 'auto impacts' })
  addSlider(folder, params, 'autoInterval', 'auto interval (s)', [0.2, 5, 0.05])
  folder.addButton({ title: 'Random hit' }).on('click', onRandomHit)
  folder.addButton({ title: 'Restore shield' }).on('click', onRestore)
}

const addStatusFolder = (pane, shield) => {
  const folder = pane.addFolder({ title: 'Status' })
  const fpsGraph = folder.addBlade({ view: 'fpsgraph', label: 'fps', rows: 2 })
  folder.addBinding(shield, 'life', {
    label: 'life',
    readonly: true,
    format: (value) => value.toFixed(2)
  })
  folder.addBinding(shield, 'state', { label: 'state', readonly: true })
  return fpsGraph
}

// No change listeners: uniforms are synced from params every frame.
export const createShieldPane = ({ params, shield, actions }) => {
  const pane = new Pane({ title: 'Flow Shield · click to hit' })
  pane.registerPlugin(EssentialsPlugin)
  addLookFolder(pane, params)
  addHexFolder(pane, params)
  addFlowFolder(pane, params)
  addDissolveFolder(pane, params, actions.onReplayReveal)
  addImpactFolder(pane, params, actions)
  const fpsGraph = addStatusFolder(pane, shield)
  return { pane, fpsGraph }
}
