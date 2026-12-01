<script setup>
import { onUnmounted, watch } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import { Pane } from 'tweakpane'
import { createCannyPipeline } from './cannyPipeline'
import {
  listenForDroppedImages,
  loadFileTexture,
  loadImageTexture,
  pickImageFile
} from './imageSource'

const DEFAULT_IMAGE_URL = '/images/imgToShader.jpg'

const FULL_RESOLUTION = 0

const params = {
  image: '-',
  maxResolution: 2048,
  sigma: 1.4,
  threshold: 0.03,
  edgeColor: '#ffffff',
  backgroundColor: '#000000'
}

const pipeline = createCannyPipeline()
const { renderer, sizes } = useTres()
let sourceTexture = null
// The render override outlives the component, so it has to know when to stop.
let disposed = false

// Three shrinks images above maxTextureSize on upload, so "full" is still capped by it.
const getLongestSideLimit = () => {
  const { maxTextureSize } = renderer.capabilities
  return params.maxResolution === FULL_RESOLUTION
    ? maxTextureSize
    : Math.min(params.maxResolution, maxTextureSize)
}

const getProcessingSize = (image) => {
  const scale = Math.min(1, getLongestSideLimit() / Math.max(image.width, image.height))
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) }
}

const resizeProcessing = () => {
  if (!sourceTexture) return
  const { width, height } = getProcessingSize(sourceTexture.image)
  pipeline.setSourceTexture(sourceTexture, width, height)
  params.image = `${width} × ${height}`
}

const applySourceTexture = (texture) => {
  if (disposed) {
    texture.dispose()
    return
  }
  sourceTexture?.dispose()
  sourceTexture = texture
  resizeProcessing()
}

const loadImageFile = async (file) => {
  try {
    applySourceTexture(await loadFileTexture(file))
  } catch (error) {
    console.error('CannyEdgeDetector: could not load the image', error)
  }
}

const uploadImage = async () => {
  const file = await pickImageFile()
  if (file) loadImageFile(file)
}

watch(
  [sizes.width, sizes.height],
  ([width, height]) => {
    if (width && height) pipeline.setScreenAspect(width / height)
  },
  { immediate: true }
)

const { render } = useLoop()

render((notifySuccess) => {
  if (!disposed) pipeline.render(renderer)
  notifySuccess()
})

const setSigma = (value) => {
  pipeline.blurUniforms.uSigma.value = value
  pipeline.requestUpdate()
}

const setThreshold = (value) => {
  pipeline.suppressionUniforms.uThreshold.value = value
  pipeline.requestUpdate()
}

let pane = null

const createPane = () => {
  pane = new Pane({ title: 'Canny Edge Detector' })

  pane.addButton({ title: 'Upload image (or drop one)' }).on('click', uploadImage)
  pane.addBinding(params, 'image', { readonly: true, label: 'size' })

  pane
    .addBinding(params, 'maxResolution', {
      label: 'max res',
      options: { '1024': 1024, '2048': 2048, Full: FULL_RESOLUTION }
    })
    .on('change', resizeProcessing)

  pane
    .addBinding(params, 'sigma', { label: 'blur σ', min: 0.5, max: 2.5, step: 0.1 })
    .on('change', ({ value }) => setSigma(value))

  pane
    .addBinding(params, 'threshold', { min: 0.002, max: 0.15, step: 0.001 })
    .on('change', ({ value }) => setThreshold(value))

  pane
    .addBinding(params, 'edgeColor', { label: 'edges' })
    .on('change', ({ value }) => pipeline.displayUniforms.uEdgeColor.value.set(value))

  pane
    .addBinding(params, 'backgroundColor', { label: 'background' })
    .on('change', ({ value }) => pipeline.displayUniforms.uBackgroundColor.value.set(value))
}

createPane()
const stopListeningForDrops = listenForDroppedImages(loadImageFile)

onUnmounted(() => {
  disposed = true
  stopListeningForDrops()
  pane.dispose()
  pipeline.dispose()
  sourceTexture?.dispose()
})

applySourceTexture(await loadImageTexture(DEFAULT_IMAGE_URL))
</script>

<template>
  <TresGroup />
</template>
