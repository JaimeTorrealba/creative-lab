<script setup>
import { TresCanvas } from '@tresjs/core'
import { AgXToneMapping } from 'three'
import TheExperience from '@/components/demos/o-s/relighting-images/index.vue'
</script>

<template>
  <TresCanvas window-size clear-color="#000" :tone-mapping="AgXToneMapping">
    <TresOrthographicCamera :position="[0, 0, 1]" />
    <Suspense>
      <TheExperience />
    </Suspense>
  </TresCanvas>
</template>
