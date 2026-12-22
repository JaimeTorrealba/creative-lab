import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  MIN_STATIC_SCALE,
  findStaticPlan,
  getAutoColumnCount,
  getFillTileWidth,
  getLoopColumnCount,
  getVisibleSpan,
  splitItemsIntoColumns,
  splitItemsIntoRows
} from './driftWallFit'

const getColumnSpeedFactor = (index, variance) => {
  const pseudo = ((index * 0.6180339887 + 0.35) % 1) * 2 - 1
  return 1 + variance * pseudo
}

export const useDriftWallLayout = (props, containerRef) => {
  const containerWidth = ref(1200)
  const containerHeight = ref(600)

  const layoutColumnCount = computed(
    () =>
      props.columns ||
      getAutoColumnCount(containerWidth.value, props.tileWidth + props.gap, props.maxColumns)
  )

  const tileAspect = computed(() => props.tileHeight / props.tileWidth)

  const loopTileWidth = computed(() =>
    getFillTileWidth(containerWidth.value, layoutColumnCount.value, props.gap)
  )

  const visibleSpan = computed(() =>
    getVisibleSpan(containerHeight.value, props.verticalInset, props.tilt)
  )

  const staticPlan = computed(() =>
    findStaticPlan(props.items.length, {
      containerWidth: containerWidth.value,
      maxColumns: layoutColumnCount.value,
      baseTileWidth: loopTileWidth.value,
      aspect: tileAspect.value,
      gap: props.gap,
      visibleSpan: visibleSpan.value
    })
  )

  const layoutMode = computed(() =>
    staticPlan.value.scale >= MIN_STATIC_SCALE ? 'static' : 'loop'
  )

  const tileSize = computed(() => {
    const isStatic = layoutMode.value === 'static'
    const width = isStatic ? staticPlan.value.tileWidth : loopTileWidth.value
    return { width, height: width * tileAspect.value }
  })

  const tileUnit = computed(() => tileSize.value.height + props.gap)

  const planeColumnCount = computed(() => {
    if (layoutMode.value === 'static') return staticPlan.value.columns
    return getLoopColumnCount(
      props.items.length,
      layoutColumnCount.value,
      visibleSpan.value,
      tileUnit.value
    )
  })

  const planeHalfWidth = computed(
    () => (planeColumnCount.value * (tileSize.value.width + props.gap)) / 2
  )

  const staticRows = computed(() =>
    layoutMode.value === 'static' ? splitItemsIntoRows(props.items, planeColumnCount.value) : []
  )

  const columnItems = computed(() =>
    layoutMode.value === 'loop' ? splitItemsIntoColumns(props.items, planeColumnCount.value) : []
  )

  const columnMeta = computed(() =>
    columnItems.value.map((column) => {
      const copyHeight = Math.max(tileUnit.value, column.length * tileUnit.value)
      const copies = Math.max(2, Math.ceil((containerHeight.value * 3) / copyHeight) + 2)
      return { copyHeight, copies }
    })
  )

  const baseVelocities = computed(() => {
    const directionSign = props.direction === 'up' ? 1 : -1
    return columnItems.value.map((_, c) => {
      const alternateSign = c % 2 === 0 ? 1 : -1
      return props.speed * getColumnSpeedFactor(c, props.variance) * directionSign * alternateSign
    })
  })

  const renderColumns = computed(() =>
    columnItems.value.map((column, c) => {
      const copies = columnMeta.value[c]?.copies ?? 0
      const tiles = []
      for (let copy = 0; copy < copies; copy++) {
        column.forEach((item) => tiles.push({ id: `${c}-${copy}-${item.id}`, item }))
      }
      return { column: c, tiles }
    })
  )

  let resizeObserver = null

  onMounted(() => {
    resizeObserver = new ResizeObserver(([entry]) => {
      containerWidth.value = entry.contentRect.width || 1200
      containerHeight.value = entry.contentRect.height || 600
    })
    if (containerRef.value) resizeObserver.observe(containerRef.value)
  })

  onUnmounted(() => resizeObserver?.disconnect())

  return {
    layoutMode,
    staticRows,
    columnItems,
    columnMeta,
    baseVelocities,
    renderColumns,
    tileSize,
    planeHalfWidth
  }
}
