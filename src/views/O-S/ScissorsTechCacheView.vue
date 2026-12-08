<script setup>
import { TresCanvas } from '@tresjs/core'
import { OrbitControls } from '@tresjs/cientos'
import ScissorsTechCache from '@/components/demos/o-s/scissors-tech-cache/index.vue'
</script>

<template>
  <TresCanvas window-size clear-color="#111" preserve-drawing-buffer>
    <TresPerspectiveCamera :position="[0, 3, 11]" />
    <OrbitControls />
    <Suspense>
      <ScissorsTechCache />
    </Suspense>
  </TresCanvas>
</template>
