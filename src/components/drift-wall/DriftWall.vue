<script setup>
// Adapted from vue-bits DriftWall (https://vue-bits.dev/components/drift-wall)
import { computed, ref } from 'vue'
import DriftWallTile from './DriftWallTile.vue'
import { useDriftWallLayout } from './useDriftWallLayout'
import { useDriftWallMotion } from './useDriftWallMotion'

const props = defineProps({
  items: { type: Array, default: () => [] },
  columns: { type: Number, default: 0 },
  maxColumns: { type: Number, default: 0 },
  verticalInset: { type: Number, default: 0 },
  tileWidth: { type: Number, default: 240 },
  tileHeight: { type: Number, default: 160 },
  gap: { type: Number, default: 18 },
  radius: { type: Number, default: 12 },
  tilt: { type: Number, default: 16 },
  turn: { type: Number, default: -14 },
  roll: { type: Number, default: 0 },
  perspective: { type: Number, default: 1200 },
  depth: { type: Number, default: 120 },
  speed: { type: Number, default: 42 },
  direction: { type: String, default: 'up' },
  variance: { type: Number, default: 0.45 },
  parallax: { type: Number, default: 0.6 },
  pauseOnHover: { type: Boolean, default: false },
  lift: { type: Number, default: 64 },
  fade: { type: Number, default: 0.3 },
  topFade: { type: Number, default: 100 },
  dim: { type: Number, default: 0.9 },
  grayscale: { type: Boolean, default: false },
  overlayColor: { type: String, default: '#000' },
  overlayOpacity: { type: Number, default: 0.12 }
})

const containerRef = ref(null)
const planeRef = ref(null)
const trackRefs = ref([])

const setTrackRef = (el, index) => {
  trackRefs.value[index] = el
}

const layout = useDriftWallLayout(props, containerRef)
const { layoutMode, staticRows, renderColumns, tileSize } = layout
const {
  activeId,
  activateTile,
  releaseTile,
  onWallPointerMove,
  onWallPointerEnter,
  onWallPointerLeave
} = useDriftWallMotion(props, layout, { containerRef, planeRef, trackRefs })

const LOOP_MASK =
  'radial-gradient(ellipse 78% 82% at 50% 46%, #000 var(--dw-edge), transparent 100%), ' +
  'linear-gradient(to top, #000 calc(100% - var(--dw-top-fade)), transparent 100%)'
const STATIC_MASK = 'radial-gradient(ellipse 90% 90% at 50% 50%, #000 75%, transparent 100%)'

const wallMask = computed(() => (layoutMode.value === 'static' ? STATIC_MASK : LOOP_MASK))
const getStaticTileId = (item) => `static-${item.id}`

const wallStyle = computed(() => ({
  '--dw-tile-w': `${tileSize.value.width}px`,
  '--dw-tile-h': `${tileSize.value.height}px`,
  '--dw-gap': `${props.gap}px`,
  '--dw-radius': `${props.radius}px`,
  '--dw-lift': `${props.lift}px`,
  '--dw-dim': props.dim,
  '--dw-gray': props.grayscale ? 1 : 0,
  '--dw-overlay': props.overlayColor,
  '--dw-overlay-opacity': props.overlayOpacity,
  '--dw-edge': `${Math.max(0, (1 - props.fade) * 100)}%`,
  '--dw-top-fade': `${props.topFade}px`,
  perspective: `${props.perspective}px`,
  WebkitMaskImage: wallMask.value,
  maskImage: wallMask.value,
  WebkitMaskComposite: 'source-in',
  maskComposite: 'intersect'
}))
</script>

<template>
  <div
    ref="containerRef"
    class="drift-wall"
    :style="wallStyle"
    role="group"
    aria-label="Drifting wall of demos"
    @pointermove="onWallPointerMove"
    @pointerenter="onWallPointerEnter"
    @pointerleave="onWallPointerLeave"
  >
    <Transition name="drift-wall-fade" mode="out-in">
      <div
        v-if="layoutMode === 'static'"
        key="static"
        ref="planeRef"
        class="drift-wall__plane is-static"
      >
        <div v-for="(row, r) in staticRows" :key="`row-${r}`" class="drift-wall__row">
          <DriftWallTile
            v-for="item in row"
            :key="item.id"
            class="drift-wall__static-tile"
            :item="item"
            :is-active="activeId === getStaticTileId(item)"
            :data-tile-id="getStaticTileId(item)"
            data-col="-1"
            @focus="activateTile(getStaticTileId(item), -1)"
            @blur="releaseTile"
          />
        </div>
      </div>
      <div v-else key="loop" ref="planeRef" class="drift-wall__plane">
        <div
          v-for="columnData in renderColumns"
          :key="`col-${columnData.column}`"
          class="drift-wall__column"
        >
          <div :ref="(el) => setTrackRef(el, columnData.column)" class="drift-wall__track">
            <DriftWallTile
              v-for="tile in columnData.tiles"
              :key="tile.id"
              :item="tile.item"
              :is-active="activeId === tile.id"
              :data-tile-id="tile.id"
              :data-col="columnData.column"
              @focus="activateTile(tile.id, columnData.column)"
              @blur="releaseTile"
            />
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.drift-wall {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  perspective-origin: 50% 50%;
}

.drift-wall__plane {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: row;
  transform-origin: 50% 50%;
  transform-style: preserve-3d;
  will-change: transform;
}

.drift-wall__plane.is-static {
  flex-direction: column;
}

.drift-wall__column {
  position: relative;
  width: calc(var(--dw-tile-w) + var(--dw-gap));
  transform-style: preserve-3d;
}

.drift-wall__row {
  display: flex;
  justify-content: center;
  transform-style: preserve-3d;
}

.drift-wall__row > .drift-wall__static-tile {
  width: calc(var(--dw-tile-w) + var(--dw-gap));
}

.drift-wall-fade-enter-active,
.drift-wall-fade-leave-active {
  transition: opacity 280ms ease;
}

.drift-wall-fade-enter-from,
.drift-wall-fade-leave-to {
  opacity: 0;
}

.drift-wall__track {
  display: flex;
  flex-direction: column;
  transform-style: preserve-3d;
  will-change: transform;
}
</style>
