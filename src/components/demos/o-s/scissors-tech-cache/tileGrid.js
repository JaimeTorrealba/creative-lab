export const createTileGrid = () => {
  const grid = { cellSize: 64, width: 0, height: 0, cols: 0, rows: 0, dirty: new Uint8Array(0) }

  const resizeTileGrid = (width, height, cellSize = grid.cellSize) => {
    grid.cellSize = cellSize
    grid.width = width
    grid.height = height
    grid.cols = Math.ceil(width / cellSize)
    grid.rows = Math.ceil(height / cellSize)
    grid.dirty = new Uint8Array(grid.cols * grid.rows)
  }

  const clearDirtyCells = () => grid.dirty.fill(0)

  const markAllCellsDirty = () => grid.dirty.fill(1)

  // rect is in CSS pixels with a top-left origin: { x0, y0, x1, y1 }
  const markRectDirty = (rect) => {
    const { cellSize, cols, rows, dirty } = grid
    const colStart = Math.max(0, Math.floor(rect.x0 / cellSize))
    const colEnd = Math.min(cols - 1, Math.floor(rect.x1 / cellSize))
    const rowStart = Math.max(0, Math.floor(rect.y0 / cellSize))
    const rowEnd = Math.min(rows - 1, Math.floor(rect.y1 / cellSize))
    for (let row = rowStart; row <= rowEnd; row++) {
      dirty.fill(1, row * cols + colStart, row * cols + colEnd + 1)
    }
  }

  const countDirtyCells = () => grid.dirty.reduce((total, flag) => total + flag, 0)

  return { grid, resizeTileGrid, clearDirtyCells, markAllCellsDirty, markRectDirty, countDirtyCells }
}

const isRowSpanFree = (dirty, claimed, start, width) => {
  for (let index = start; index < start + width; index++) {
    if (!dirty[index] || claimed[index]) return false
  }
  return true
}

// WebGL has a single scissor box, so every rectangle costs one scene render.
// Greedy merge: grow a run along the row, then extend it down while the span below matches.
export const mergeDirtyCells = ({ dirty, cols, rows }) => {
  const claimed = new Uint8Array(dirty.length)
  const rects = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const start = row * cols + col
      if (!dirty[start] || claimed[start]) continue
      let width = 1
      while (col + width < cols && dirty[start + width] && !claimed[start + width]) width++
      let height = 1
      while (row + height < rows && isRowSpanFree(dirty, claimed, start + height * cols, width)) {
        height++
      }
      for (let r = row; r < row + height; r++) claimed.fill(1, r * cols + col, r * cols + col + width)
      rects.push({ col, row, width, height })
    }
  }
  return rects
}
