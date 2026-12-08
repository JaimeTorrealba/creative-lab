<script setup>
import { onUnmounted, reactive, shallowRef } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import { Stars } from '@tresjs/cientos'
import { SRGBColorSpace, TextureLoader } from 'three'
import { createScissorCache } from './scissorCache'
import { createDebugOverlay } from './debugOverlay'
import { createCachePane } from './cachePane'

const EARTH_TILT = 0.41

const loadColorTexture = async (loader, url) => {
  const texture = await loader.loadAsync(url)
  texture.colorSpace = SRGBColorSpace
  return texture
}

// Loaded up front: a map arriving later changes pixels without moving anything,
// and the motion tracker only sees moving objects.
const loadSceneTextures = async () => {
  const loader = new TextureLoader()
  const [earthMap, earthNormalMap, moonMap] = await Promise.all([
    loadColorTexture(loader, '/textures/8k_earth_daymap.jpg'),
    loader.loadAsync('/textures/8k_earth_normal_map.jpg'),
    loadColorTexture(loader, '/textures/2k_moon.jpg')
  ])
  return { earthMap, earthNormalMap, moonMap }
}

const sceneParams = reactive({ earthSpeed: 0.3, showMoon: true, moonSpeed: 0.4 })
const earthRef = shallowRef()
const moonPivotRef = shallowRef()

const { renderer, scene, camera } = useTres()
const cache = createScissorCache()
const overlay = createDebugOverlay(renderer.domElement)
const { pane, fpsGraph } = createCachePane({ cache, overlay, sceneParams })
// The render override can outlive the component, so it has to know when to stop.
let disposed = false

const { onBeforeRender, render } = useLoop()

onBeforeRender(({ delta }) => {
  if (earthRef.value) earthRef.value.rotation.y += delta * sceneParams.earthSpeed
  if (moonPivotRef.value) moonPivotRef.value.rotation.y += delta * sceneParams.moonSpeed
})

render((notifySuccess) => {
  if (!disposed && camera.value) {
    fpsGraph.begin()
    cache.renderCachedFrame(renderer, scene.value, camera.value)
    overlay.drawDebugOverlay(cache.grid, cache.getMergedRects())
    fpsGraph.end()
  }
  notifySuccess()
})

const textures = await loadSceneTextures()

onUnmounted(() => {
  disposed = true
  renderer.setScissorTest(false)
  pane.dispose()
  overlay.disposeOverlay()
  cache.disposeCache()
  Object.values(textures).forEach((texture) => texture.dispose())
})
</script>

<template>
  <TresGroup :rotation="[0, 0, EARTH_TILT]">
    <TresMesh ref="earthRef">
      <TresSphereGeometry :args="[2, 64, 64]" />
      <TresMeshStandardMaterial
        :map="textures.earthMap"
        :normal-map="textures.earthNormalMap"
        :roughness="0.8"
      />
    </TresMesh>
  </TresGroup>
  <TresGroup ref="moonPivotRef" :visible="sceneParams.showMoon">
    <TresMesh :position="[4.5, 0.6, 0]">
      <TresSphereGeometry :args="[0.45, 32, 32]" />
      <TresMeshStandardMaterial :map="textures.moonMap" :roughness="1" />
    </TresMesh>
  </TresGroup>
  <TresGridHelper :args="[20, 20, '#444444', '#2a2a2a']" :position="[0, -2.5, 0]" />
  <Stars :radius="60" :depth="30" :count="4000" :size="0.3" />
  <TresAmbientLight :intensity="0.4" />
  <TresDirectionalLight :position="[6, 3, 5]" :intensity="2.5" />
</template>
