<script setup>
import { toValue } from 'vue'
import { TresCanvas } from '@tresjs/core'
import { OrbitControls } from '@tresjs/cientos'
import { WebGPURenderer } from 'three/webgpu'
import { ACESFilmicToneMapping } from 'three'
import Aura from '@/components/demos/a-c/aura/index.vue'
import { PIXEL_RATIO_RANGE } from '@/components/demos/a-c/aura/auraParams'

// no MSAA: the soft fire hides aliased edges, and MSAA at high DPR was the single largest cost
const createRenderer = (ctx) => {
  const renderer = new WebGPURenderer({
    canvas: toValue(ctx.canvas),
    antialias: false,
    powerPreference: 'high-performance'
  })
  renderer.toneMapping = ACESFilmicToneMapping
  return renderer
}
</script>

<template>
  <TresCanvas
    window-size
    clear-color="#0b0b0d"
    :dpr="PIXEL_RATIO_RANGE"
    :renderer="createRenderer"
  >
    <TresPerspectiveCamera :position="[2.4, 1.8, 4.4]" :fov="40" />
    <OrbitControls :target="[0, 1.15, 0]" :min-distance="2" :max-distance="10" />
    <Suspense>
      <Aura />
    </Suspense>
  </TresCanvas>
</template>
