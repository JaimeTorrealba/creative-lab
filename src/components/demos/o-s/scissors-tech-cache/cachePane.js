import { Pane } from 'tweakpane'
import * as EssentialsPlugin from '@tweakpane/plugin-essentials'

const addCacheFolder = (pane, cache) => {
  const folder = pane.addFolder({ title: 'Cache' })
  folder.addBinding(cache.settings, 'enabled', { label: 'scissor cache' })
  folder.addBinding(cache.settings, 'cellSize', { label: 'cell size (px)', min: 16, max: 256, step: 8 })
}

const addSceneFolder = (pane, sceneParams) => {
  const folder = pane.addFolder({ title: 'Scene' })
  folder.addBinding(sceneParams, 'earthSpeed', { label: 'earth spin', min: 0, max: 2, step: 0.01 })
  folder.addBinding(sceneParams, 'showMoon', { label: 'moon' })
  folder.addBinding(sceneParams, 'moonSpeed', { label: 'moon orbit', min: 0, max: 2, step: 0.01 })
}

const addDebugFolder = (pane, overlay) => {
  const folder = pane.addFolder({ title: 'Debug' })
  folder.addBinding(overlay.settings, 'showMotion', { label: 'debug motion' })
  folder.addBinding(overlay.settings, 'showCells', { label: 'cell grid' })
  folder.addBinding(overlay.settings, 'showScissorRects', { label: 'scissor boxes' })
  folder.addBinding(overlay.settings, 'opacity', { min: 0.05, max: 0.8, step: 0.01 })
}

const addStatsFolder = (pane, stats) => {
  const folder = pane.addFolder({ title: 'Stats' })
  const fpsGraph = folder.addBlade({ view: 'fpsgraph', label: 'fps', rows: 2 })
  const formatInteger = (value) => value.toFixed(0)
  folder.addBinding(stats, 'renderedCells', { label: 'rendered', readonly: true, format: formatInteger })
  folder.addBinding(stats, 'cachedCells', { label: 'cached', readonly: true, format: formatInteger })
  folder.addBinding(stats, 'cachedPercent', {
    label: 'cached %',
    readonly: true,
    format: formatInteger
  })
  folder.addBinding(stats, 'scissorPasses', {
    label: 'scissor passes',
    readonly: true,
    format: formatInteger
  })
  return fpsGraph
}

// No change listeners: every setting is read straight from its object each frame.
export const createCachePane = ({ cache, overlay, sceneParams }) => {
  const pane = new Pane({ title: 'Scissor Tech Cache' })
  pane.registerPlugin(EssentialsPlugin)
  addCacheFolder(pane, cache)
  addSceneFolder(pane, sceneParams)
  addDebugFolder(pane, overlay)
  const fpsGraph = addStatsFolder(pane, cache.stats)
  return { pane, fpsGraph }
}
