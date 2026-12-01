<script setup>
import { TresCanvas } from '@tresjs/core'
import TheExperience from '@/components/demos/a-c/canny-edge-detector/index.vue'
</script>

<template>
  <TresCanvas window-size clear-color="#111">
    <TresOrthographicCamera :position="[0, 0, 1]" />
    <Suspense>
      <TheExperience />
    </Suspense>
  </TresCanvas>
</template>
