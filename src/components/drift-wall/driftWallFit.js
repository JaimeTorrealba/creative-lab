export const PLANE_SCALE = 1.18

const MIN_AUTO_COLUMNS = 1
const MASKED_VIEW_RATIO = 0.85
export const MIN_STATIC_SCALE = 0.65

export const getAutoColumnCount = (width, columnWidth, maxColumns) => {
  const fitting = Math.max(MIN_AUTO_COLUMNS, Math.round(width / (columnWidth * PLANE_SCALE)))
  return maxColumns ? Math.min(fitting, maxColumns) : fitting
}

export const getFillTileWidth = (width, columns, gap) =>
  Math.max(80, width / (columns * PLANE_SCALE) - gap)

export const getVisibleSpan = (containerHeight, verticalInset, tiltDegrees) => {
  const usableHeight = Math.max(0, containerHeight - verticalInset) * MASKED_VIEW_RATIO
  return usableHeight / (PLANE_SCALE * Math.cos((tiltDegrees * Math.PI) / 180))
}

// A looping column must be longer than the view plus one tile, or a card shows twice at once
export const getLoopColumnCount = (itemCount, maxColumns, visibleSpan, tileUnit) => {
  const minLoopLength = Math.ceil(visibleSpan / tileUnit) + 1
  return Math.max(1, Math.min(maxColumns, Math.floor(itemCount / minLoopLength)))
}

const getBalancedColumnCount = (itemCount, columns) =>
  Math.ceil(itemCount / Math.ceil(itemCount / columns))

const getStaticTileWidth = (itemCount, columns, fit) => {
  const rows = Math.ceil(itemCount / columns)
  const widthLimit = getFillTileWidth(fit.containerWidth, columns, fit.gap)
  const heightLimit = (fit.visibleSpan / rows - fit.gap) / fit.aspect
  return Math.min(fit.baseTileWidth, widthLimit, heightLimit)
}

// Picks the column count that keeps cards biggest when every result is shown once
export const findStaticPlan = (itemCount, fit) => {
  let best = { columns: 1, tileWidth: 0 }
  for (let columns = 1; columns <= Math.min(fit.maxColumns, itemCount); columns++) {
    const tileWidth = getStaticTileWidth(itemCount, columns, fit)
    if (tileWidth >= best.tileWidth) best = { columns, tileWidth }
  }
  return {
    columns: getBalancedColumnCount(itemCount, best.columns),
    tileWidth: best.tileWidth,
    scale: best.tileWidth / fit.baseTileWidth
  }
}

export const splitItemsIntoColumns = (items, columnCount) => {
  const columns = Array.from({ length: columnCount }, () => [])
  items.forEach((item, i) => columns[i % columnCount].push(item))
  return columns
}

export const splitItemsIntoRows = (items, columnCount) => {
  const rows = []
  for (let i = 0; i < items.length; i += columnCount) rows.push(items.slice(i, i + columnCount))
  return rows
}
