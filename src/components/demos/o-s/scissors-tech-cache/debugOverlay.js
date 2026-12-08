const RENDERED_COLOR = '0, 255, 90'
const CACHED_COLOR = '255, 40, 40'
const GRID_LINE_COLOR = 'rgba(255, 255, 255, 0.25)'
const SCISSOR_OUTLINE_COLOR = 'rgba(255, 220, 0, 0.9)'

const createOverlayCanvas = (webglCanvas) => {
  const canvas = document.createElement('canvas')
  Object.assign(canvas.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
  })
  webglCanvas.after(canvas)
  return canvas
}

// Lives outside WebGL on purpose: painting the debug colours into the drawing buffer would
// bake them into the cache and leave red/green ghosts behind in cells that are never redrawn.
export const createDebugOverlay = (webglCanvas) => {
  const canvas = createOverlayCanvas(webglCanvas)
  const context = canvas.getContext('2d')
  const settings = { showMotion: true, showCells: true, showScissorRects: false, opacity: 0.25 }

  const resizeOverlay = (width, height) => {
    const pixelRatio = window.devicePixelRatio || 1
    const pixelWidth = Math.round(width * pixelRatio)
    const pixelHeight = Math.round(height * pixelRatio)
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth
      canvas.height = pixelHeight
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  }

  const drawMotionCells = ({ cellSize, cols, rows, dirty }) => {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const color = dirty[row * cols + col] ? RENDERED_COLOR : CACHED_COLOR
        context.fillStyle = `rgba(${color}, ${settings.opacity})`
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize)
      }
    }
  }

  const drawCellLines = ({ cellSize, cols, rows, width, height }) => {
    context.strokeStyle = GRID_LINE_COLOR
    context.lineWidth = 1
    context.beginPath()
    for (let col = 1; col < cols; col++) {
      context.moveTo(col * cellSize + 0.5, 0)
      context.lineTo(col * cellSize + 0.5, height)
    }
    for (let row = 1; row < rows; row++) {
      context.moveTo(0, row * cellSize + 0.5)
      context.lineTo(width, row * cellSize + 0.5)
    }
    context.stroke()
  }

  const drawScissorRects = ({ cellSize }, rects) => {
    context.strokeStyle = SCISSOR_OUTLINE_COLOR
    context.lineWidth = 2
    for (const { col, row, width, height } of rects) {
      context.strokeRect(col * cellSize + 1, row * cellSize + 1, width * cellSize - 2, height * cellSize - 2)
    }
  }

  const drawDebugOverlay = (grid, rects) => {
    resizeOverlay(grid.width, grid.height)
    context.clearRect(0, 0, grid.width, grid.height)
    if (settings.showMotion) drawMotionCells(grid)
    if (settings.showCells) drawCellLines(grid)
    if (settings.showScissorRects) drawScissorRects(grid, rects)
  }

  const disposeOverlay = () => canvas.remove()

  return { settings, drawDebugOverlay, disposeOverlay }
}
