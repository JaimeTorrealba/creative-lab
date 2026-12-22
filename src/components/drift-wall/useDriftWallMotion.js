import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { getPlaneCenterShift } from './driftWallProjection'
import { PLANE_SCALE } from './driftWallFit'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const dampTowards = (current, target, dt, timeConstant) =>
  current + (target - current) * (1 - Math.exp(-dt / timeConstant))

export const useDriftWallMotion = (props, layout, { containerRef, planeRef, trackRefs }) => {
  const activeId = ref(null)
  const isReduced = ref(false)

  let offsets = []
  let velocities = []
  let hoveredColumn = -1
  let isWallHovered = false
  const pointer = { x: 0, y: 0 }
  const pointerDamped = { x: 0, y: 0 }
  let lastTimestamp = null
  let frameId = null

  watch(
    () => [layout.columnMeta.value, layout.columnItems.value],
    () => {
      offsets = layout.columnMeta.value.map((meta, c) => meta.copyHeight * ((c * 0.37) % 1))
      velocities = layout.columnItems.value.map(() => 0)
    },
    { immediate: true }
  )

  const centerShift = computed(() => getPlaneCenterShift(layout.planeHalfWidth.value, props))

  const applyPlaneTransform = (tiltX, tiltY) => {
    if (!planeRef.value) return
    planeRef.value.style.transform =
      `translate(calc(-50% + ${centerShift.value}px), -50%) scale(${PLANE_SCALE}) ` +
      `rotateX(${props.tilt + tiltY}deg) rotateY(${props.turn + tiltX}deg) ` +
      `rotateZ(${props.roll}deg) translateZ(${-props.depth}px)`
  }

  const updatePlaneTilt = (dt) => {
    const maxTilt = props.parallax * 8
    pointerDamped.x = dampTowards(pointerDamped.x, pointer.x * maxTilt, dt, 0.12)
    pointerDamped.y = dampTowards(pointerDamped.y, -pointer.y * maxTilt, dt, 0.12)
    applyPlaneTransform(pointerDamped.x, pointerDamped.y)
  }

  const getColumnTargetVelocity = (c) => {
    const isPaused = (isWallHovered && props.pauseOnHover) || hoveredColumn === c
    return isPaused ? 0 : layout.baseVelocities.value[c]
  }

  const updateColumnOffset = (c, dt) => {
    const meta = layout.columnMeta.value[c]
    if (!meta) return
    if (!isReduced.value) {
      const target = getColumnTargetVelocity(c)
      velocities[c] = dampTowards(velocities[c] ?? 0, target, dt, target === 0 ? 0.16 : 0.28)
      const next = (offsets[c] ?? 0) + velocities[c] * dt
      offsets[c] = ((next % meta.copyHeight) + meta.copyHeight) % meta.copyHeight
    }
    const track = trackRefs.value[c]
    if (track) track.style.transform = `translate3d(0, ${-(offsets[c] ?? 0)}px, 0)`
  }

  const animateWall = (timestamp) => {
    if (lastTimestamp === null) lastTimestamp = timestamp
    const dt = Math.min(0.05, Math.max(0, timestamp - lastTimestamp) / 1000)
    lastTimestamp = timestamp

    updatePlaneTilt(dt)
    for (let c = 0; c < layout.columnItems.value.length; c++) updateColumnOffset(c, dt)

    frameId = requestAnimationFrame(animateWall)
  }

  const activateTile = (id, column) => {
    hoveredColumn = column
    activeId.value = id
  }

  const releaseTile = () => {
    hoveredColumn = -1
    activeId.value = null
  }

  const findTileAtPoint = (x, y) => document.elementFromPoint(x, y)?.closest?.('[data-tile-id]')

  const onWallPointerMove = (event) => {
    const rect = containerRef.value?.getBoundingClientRect()
    if (!rect) return
    if (props.parallax > 0 && !isReduced.value) {
      pointer.x = (event.clientX - rect.left) / rect.width - 0.5
      pointer.y = (event.clientY - rect.top) / rect.height - 0.5
    }
    const tile = findTileAtPoint(event.clientX, event.clientY)
    if (!tile || tile.dataset.tileId === activeId.value) return
    activateTile(tile.dataset.tileId, Number(tile.dataset.col))
  }

  const onWallPointerEnter = () => {
    isWallHovered = true
  }

  const onWallPointerLeave = () => {
    isWallHovered = false
    pointer.x = 0
    pointer.y = 0
    releaseTile()
  }

  let reducedMotionQuery = null
  const onReducedMotionChange = (event) => {
    isReduced.value = event.matches
  }

  onMounted(() => {
    isReduced.value = prefersReducedMotion()
    reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionQuery.addEventListener('change', onReducedMotionChange)
    frameId = requestAnimationFrame(animateWall)
  })

  onUnmounted(() => {
    if (frameId) cancelAnimationFrame(frameId)
    frameId = null
    lastTimestamp = null
    reducedMotionQuery?.removeEventListener('change', onReducedMotionChange)
  })

  return {
    activeId,
    activateTile,
    releaseTile,
    onWallPointerMove,
    onWallPointerEnter,
    onWallPointerLeave
  }
}
