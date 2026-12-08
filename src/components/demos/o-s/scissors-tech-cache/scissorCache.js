import { Matrix4, Vector2 } from 'three'
import { createTileGrid, mergeDirtyCells } from './tileGrid'
import { areMatricesAlmostEqual, createMotionTracker } from './motionTracker'

// Extra CSS pixels around every scissor box and projected rect. Covers the pixel-ratio
// rounding inside setScissor and antialiased edges that bleed one pixel out of the bounds.
const SCISSOR_PADDING = 1
const BOUNDS_PADDING = 2

// The canvas is created with preserveDrawingBuffer, so the drawing buffer itself is the cache:
// whatever is not redrawn this frame keeps last frame's pixels.
export const createScissorCache = () => {
  const tiles = createTileGrid()
  const tracker = createMotionTracker()
  const settings = { enabled: true, cellSize: 64 }
  const stats = { renderedCells: 0, cachedCells: 0, scissorPasses: 0, cachedPercent: 0 }
  const lastCameraWorld = new Matrix4()
  const lastCameraProjection = new Matrix4()
  const cssSize = new Vector2()
  const bufferSize = new Vector2()
  const lastBufferSize = new Vector2()
  let rects = []
  let needsFullRedraw = true

  const invalidateCache = () => {
    needsFullRedraw = true
  }

  const hasCameraChanged = (camera) =>
    !areMatricesAlmostEqual(lastCameraWorld, camera.matrixWorld) ||
    !areMatricesAlmostEqual(lastCameraProjection, camera.projectionMatrix)

  const rememberCamera = (camera) => {
    lastCameraWorld.copy(camera.matrixWorld)
    lastCameraProjection.copy(camera.projectionMatrix)
  }

  // A new buffer size reallocates the drawing buffer and wipes it. A new cell size only
  // changes the bookkeeping: the cached pixels are still valid.
  const syncTileGrid = (renderer) => {
    renderer.getSize(cssSize)
    renderer.getDrawingBufferSize(bufferSize)
    const isBufferResized = !bufferSize.equals(lastBufferSize)
    if (!isBufferResized && tiles.grid.cellSize === settings.cellSize) return
    lastBufferSize.copy(bufferSize)
    tiles.resizeTileGrid(cssSize.x, cssSize.y, settings.cellSize)
    if (isBufferResized) needsFullRedraw = true
  }

  const updateStats = (renderedCells) => {
    const totalCells = tiles.grid.dirty.length
    stats.renderedCells = renderedCells
    stats.cachedCells = totalCells - renderedCells
    stats.scissorPasses = rects.length
    stats.cachedPercent = totalCells ? Math.round((stats.cachedCells / totalCells) * 100) : 0
  }

  const renderFullFrame = (renderer, scene, camera) => {
    renderer.setScissorTest(false)
    renderer.render(scene, camera)
    tiles.markAllCellsDirty()
    rects = [{ col: 0, row: 0, width: tiles.grid.cols, height: tiles.grid.rows }]
    tracker.syncAllObjects(scene)
    rememberCamera(camera)
    needsFullRedraw = false
    updateStats(tiles.grid.dirty.length)
  }

  const getScissorBox = ({ col, row, width, height }) => {
    const { cellSize, width: canvasWidth, height: canvasHeight } = tiles.grid
    const left = Math.max(0, col * cellSize - SCISSOR_PADDING)
    const right = Math.min(canvasWidth, (col + width) * cellSize + SCISSOR_PADDING)
    const top = Math.max(0, row * cellSize - SCISSOR_PADDING)
    const bottom = Math.min(canvasHeight, (row + height) * cellSize + SCISSOR_PADDING)
    return { x: left, y: canvasHeight - bottom, width: right - left, height: bottom - top }
  }

  const renderScissorRects = (renderer, scene, camera) => {
    if (!rects.length) return
    renderer.setScissorTest(true)
    for (const rect of rects) {
      const box = getScissorBox(rect)
      renderer.setScissor(box.x, box.y, box.width, box.height)
      renderer.render(scene, camera)
    }
    renderer.setScissorTest(false)
  }

  const renderDirtyCells = (renderer, scene, camera) => {
    tiles.clearDirtyCells()
    const viewport = { width: cssSize.x, height: cssSize.y, padding: BOUNDS_PADDING }
    tracker.markMovingObjects(scene, camera, viewport, tiles.markRectDirty)
    rects = mergeDirtyCells(tiles.grid)
    renderScissorRects(renderer, scene, camera)
    updateStats(tiles.countDirtyCells())
  }

  const renderCachedFrame = (renderer, scene, camera) => {
    scene.updateMatrixWorld()
    if (!camera.parent) camera.updateMatrixWorld()
    syncTileGrid(renderer)
    const mustRedrawAll = !settings.enabled || needsFullRedraw || hasCameraChanged(camera)
    if (mustRedrawAll) renderFullFrame(renderer, scene, camera)
    else renderDirtyCells(renderer, scene, camera)
  }

  const getMergedRects = () => rects

  const disposeCache = () => tracker.clearSnapshots()

  return {
    settings,
    stats,
    grid: tiles.grid,
    invalidateCache,
    renderCachedFrame,
    getMergedRects,
    disposeCache
  }
}
