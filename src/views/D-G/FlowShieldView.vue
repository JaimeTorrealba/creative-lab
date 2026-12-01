<script setup>
import { TresCanvas } from '@tresjs/core'
import { OrbitControls } from '@tresjs/cientos'
import TheExperience from '@/components/demos/d-g/flow-shield/index.vue'
</script>

<template>
  <TresCanvas window-size clear-color="#0b0d12" shadows>
    <TresPerspectiveCamera :position="[5, 3, 5]" :fov="50" />
    <OrbitControls :min-distance="3" :max-distance="14" />
    <Suspense>
      <TheExperience />
    </Suspense>
  </TresCanvas>
</template>
