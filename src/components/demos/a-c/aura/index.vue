<script setup>
import { onUnmounted, watch } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createAuraPipeline } from './auraPipeline'
import { createAuraPane } from './auraPane'
import { createBreathSensor } from './breathSensor'
import {
  MODEL_URL,
  getCappedPixelRatio,
  params,
  syncPaletteUniforms,
  syncScalarUniforms,
  uniforms
} from './auraParams'

const { renderer, camera, sizes } = useTres()
await renderer.init()
const gltf = await new GLTFLoader().loadAsync(MODEL_URL)

syncScalarUniforms()
syncPaletteUniforms()
const pipeline = createAuraPipeline({ renderer, model: gltf.scene, animations: gltf.animations })
pipeline.playClip(params.clip)

const breathSensor = createBreathSensor()

const resizeFireBuffers = () => {
  const pixelRatio = getCappedPixelRatio(sizes.pixelRatio.value)
  pipeline.setRenderSize(sizes.width.value * pixelRatio, sizes.height.value * pixelRatio)
}

const toggleMicrophone = async (enabled) => {
  if (!enabled) return breathSensor.stop()
  try {
    await breathSensor.start()
  } catch (error) {
    console.warn('Aura: microphone unavailable', error)
    params.microphone = false
    pane.refresh()
  }
}

const pane = createAuraPane({
  clipNames: pipeline.clipNames,
  onClipChange: pipeline.playClip,
  onGridChange: pipeline.fitGridToClip,
  onRenderScaleChange: resizeFireBuffers,
  onMicrophoneChange: toggleMicrophone
})

watch([sizes.width, sizes.height, sizes.pixelRatio], resizeFireBuffers, { immediate: true })

const { onBeforeRender } = useLoop()
onBeforeRender(({ delta }) => {
  uniforms.breath.value = breathSensor.update(delta)
  pipeline.update(delta, camera.value)
})

onUnmounted(() => {
  breathSensor.stop()
  pane.dispose()
  pipeline.dispose()
})
</script>

<template>
  <primitive :object="pipeline.root" />
</template>
