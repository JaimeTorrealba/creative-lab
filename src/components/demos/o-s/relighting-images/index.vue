<script setup>
import { onUnmounted, watch } from 'vue'
import { useTres } from '@tresjs/core'
import { Color, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3 } from 'three'
import vertexShader from './vertex.glsl'
import fragmentShader from './fragment.glsl'
import { createSmoothDepthMap } from './smoothDepth'
import { MAX_DECAY, SCENES, getSceneSettings } from './scenes'
import { createRelightPane } from './relightPane'

const VIEW_HEIGHT = 4
const BAKE_DELAY_MS = 150
const INITIAL_SCENE = 'rocks'
const INITIAL_LIGHT_POSITION = [1.2, 0.8, 0.9]

const params = { scene: INITIAL_SCENE, debugView: 0, ...getSceneSettings(INITIAL_SCENE) }

const { texture: smoothDepthMap, bakeSmoothDepth } = createSmoothDepthMap()

const uniforms = {
  uMap: { value: new Texture() },
  uDepthMap: { value: new Texture() },
  uSmoothDepth: { value: smoothDepthMap },
  uViewSize: { value: new Vector2(VIEW_HEIGHT, VIEW_HEIGHT) },
  uLightPosition: { value: new Vector3(...INITIAL_LIGHT_POSITION) },
  uLightColor: { value: new Color() },
  uLightIntensity: { value: 0 },
  uLightDecay: { value: 1 },
  uAmbientColor: { value: new Color('#ffffff') },
  uAmbientIntensity: { value: 0 },
  uDisplacementScale: { value: 0 },
  uNormalScale: { value: 0 },
  uDetailScale: { value: 0 },
  uShadowIntensity: { value: 0 },
  uShadowSoftness: { value: 0 },
  uDepthThreshold: { value: 0 },
  uDebugView: { value: 0 }
}

const syncLightUniforms = () => {
  uniforms.uLightColor.value.set(params.lightColor)
  uniforms.uLightIntensity.value = params.brightness
  uniforms.uLightDecay.value = MAX_DECAY - params.radius
  uniforms.uLightPosition.value.z = params.elevation
  uniforms.uAmbientIntensity.value = params.ambient
}

const syncSurfaceUniforms = () => {
  uniforms.uDisplacementScale.value = params.displacementScale
  uniforms.uNormalScale.value = params.normalScale
  uniforms.uDetailScale.value = params.detailScale
  uniforms.uShadowIntensity.value = params.shadowIntensity
  uniforms.uShadowSoftness.value = params.shadowSoftness
  uniforms.uDepthThreshold.value = params.depthThreshold
  uniforms.uDebugView.value = params.debugView
}

const syncUniforms = () => {
  syncLightUniforms()
  syncSurfaceUniforms()
}

let bakeTimer = 0

const rebakeSmoothDepth = () => {
  const depthImage = uniforms.uDepthMap.value.image
  if (depthImage) bakeSmoothDepth(depthImage, params.smoothDepth)
}

const scheduleSmoothDepthBake = () => {
  clearTimeout(bakeTimer)
  bakeTimer = setTimeout(rebakeSmoothDepth, BAKE_DELAY_MS)
}

let pane = null
// pane.refresh() re-emits 'change' for every binding it updates; ignore those.
let isApplyingScene = false

const applySceneSettings = (sceneName) => {
  Object.assign(params, getSceneSettings(sceneName))
  isApplyingScene = true
  pane?.refresh()
  isApplyingScene = false
  syncUniforms()
}

const replaceUniformTexture = (uniformName, texture) => {
  uniforms[uniformName].value.dispose()
  uniforms[uniformName].value = texture
}

const loader = new TextureLoader()
let sceneRequest = 0
let disposed = false

const loadSceneTextures = async (sceneName) => {
  const { map, depth } = SCENES[sceneName]
  const textures = await Promise.all([loader.loadAsync(map), loader.loadAsync(depth)])
  textures[0].colorSpace = SRGBColorSpace
  return textures
}

const showScene = async (sceneName) => {
  const request = ++sceneRequest
  const [mapTexture, depthTexture] = await loadSceneTextures(sceneName)
  if (disposed || request !== sceneRequest) {
    mapTexture.dispose()
    depthTexture.dispose()
    return
  }
  replaceUniformTexture('uMap', mapTexture)
  replaceUniformTexture('uDepthMap', depthTexture)
  applySceneSettings(sceneName)
  clearTimeout(bakeTimer)
  rebakeSmoothDepth()
}

const showSceneSafely = (sceneName) =>
  showScene(sceneName).catch((error) => {
    console.error('RelightingImages: could not load scene', sceneName, error)
  })

pane = createRelightPane(params, {
  onSceneChange: (sceneName) => {
    if (!isApplyingScene) showSceneSafely(sceneName)
  },
  onSettingsChange: () => {
    if (!isApplyingScene) syncUniforms()
  },
  onSmoothDepthChange: () => {
    if (!isApplyingScene) scheduleSmoothDepthBake()
  }
})

const { sizes } = useTres()

watch(
  [sizes.width, sizes.height],
  ([width, height]) => {
    if (width && height) uniforms.uViewSize.value.set((VIEW_HEIGHT * width) / height, VIEW_HEIGHT)
  },
  { immediate: true }
)

const moveLightToPointer = (event) => {
  const ndcX = (event.clientX / innerWidth) * 2 - 1
  const ndcY = 1 - (event.clientY / innerHeight) * 2
  const viewSize = uniforms.uViewSize.value
  uniforms.uLightPosition.value.x = ndcX * viewSize.x * 0.5
  uniforms.uLightPosition.value.y = ndcY * viewSize.y * 0.5
}

addEventListener('pointermove', moveLightToPointer)

onUnmounted(() => {
  disposed = true
  clearTimeout(bakeTimer)
  removeEventListener('pointermove', moveLightToPointer)
  pane.dispose()
  uniforms.uMap.value.dispose()
  uniforms.uDepthMap.value.dispose()
  smoothDepthMap.dispose()
})

await showSceneSafely(INITIAL_SCENE)
</script>

<template>
  <TresMesh :frustum-culled="false">
    <TresPlaneGeometry />
    <TresShaderMaterial
      :vertex-shader="vertexShader"
      :fragment-shader="fragmentShader"
      :uniforms="uniforms"
      :depth-test="false"
      :depth-write="false"
    />
  </TresMesh>
</template>
