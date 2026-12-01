<script setup>
import { onUnmounted, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import { createShieldMaterial, syncShieldUniforms } from './shieldMaterial'
import { createShieldState } from './shieldState'
import { createShieldPane, DEFAULT_SHIELD_PARAMS } from './shieldPane'

const SHIELD_RADIUS = 1.8

const params = { ...DEFAULT_SHIELD_PARAMS }
const shieldMaterial = createShieldMaterial()
const shieldState = createShieldState(shieldMaterial.uniforms, params)

const { pane, fpsGraph } = createShieldPane({
  params,
  shield: shieldState.shield,
  actions: {
    onReplayReveal: shieldState.replayReveal,
    onRandomHit: shieldState.spawnRandomHit,
    onRestore: shieldState.restoreShield
  }
})

const shieldRef = shallowRef()
const coreRef = shallowRef()

const onShieldClick = (event) => {
  event.stopPropagation?.()
  if (!shieldRef.value) return
  shieldState.registerHit(shieldRef.value.worldToLocal(event.point.clone()))
}

const spinCore = (elapsed) => {
  if (!coreRef.value) return
  coreRef.value.rotation.set(elapsed * 0.2, elapsed * 0.35, 0)
}

const { onBeforeRender } = useLoop()
onBeforeRender(({ delta, elapsed }) => {
  fpsGraph.begin()
  shieldState.update(delta, elapsed)
  syncShieldUniforms(shieldMaterial.uniforms, params)
  spinCore(elapsed)
  fpsGraph.end()
})

onUnmounted(() => {
  pane.dispose()
  shieldMaterial.dispose()
})
</script>

<template>
  <TresAmbientLight :intensity="0.4" />
  <TresDirectionalLight :position="[5, 8, 3]" :intensity="1.5" cast-shadow />

  <TresMesh ref="coreRef" cast-shadow receive-shadow>
    <TresTorusKnotGeometry :args="[0.6, 0.2, 160, 24]" />
    <TresMeshStandardMaterial color="#c8b89a" :roughness="0.6" :metalness="0.2" />
  </TresMesh>

  <TresMesh :rotation-x="-Math.PI / 2" :position-y="-SHIELD_RADIUS - 0.05" receive-shadow>
    <TresCircleGeometry :args="[6, 64]" />
    <TresMeshStandardMaterial color="#1c1f24" :roughness="0.9" />
  </TresMesh>

  <TresMesh ref="shieldRef" :material="shieldMaterial" @click="onShieldClick">
    <TresSphereGeometry :args="[SHIELD_RADIUS, 64, 64]" />
  </TresMesh>
</template>
