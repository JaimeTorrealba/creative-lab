import { BoxGeometry, Color, Group, Mesh, Scene, Vector3 } from 'three/webgpu'
import { createBoneProxies, updateBoneProxies } from './boneProxies'
import { createBodyAnimation } from './bodyAnimation'
import { applyBodyMaterials, createDepthOnlySwap } from './bodyMaterial'
import { createProxySdfBake } from './proxySdf'
import { createNoiseVolume } from './noiseVolume'
import { createFireMaterial } from './fireVolume'
import { createBodyDepthTarget, createFireComposite, createFireTarget } from './fireComposite'
import { createSparks } from './sparks'
import { createFireLights, updateFireLights } from './fireLights'
import { updateWindVector } from './windField'
import { GRID_RESOLUTION, params, uniforms } from './auraParams'

const LIMB_LAG_SECONDS = 0.12
const UP = new Vector3(0, 1, 0)

const createFireVolumeMesh = (material) => {
  const mesh = new Mesh(new BoxGeometry(1, 1, 1), material)
  mesh.frustumCulled = false
  const scene = new Scene()
  scene.add(mesh)
  return { mesh, scene }
}

export const createAuraPipeline = ({ renderer, model, animations }) => {
  const bodyMaterials = applyBodyMaterials(model)
  const depthOnly = createDepthOnlySwap(model)
  const proxies = createBoneProxies(model)
  uniforms.boxCount.value = proxies.boxes.length

  const animation = createBodyAnimation(model, animations, proxies)
  const fieldBake = createProxySdfBake(proxies)
  const noiseTexture = createNoiseVolume()
  const bodyDepthTarget = createBodyDepthTarget()
  const fireVolume = createFireVolumeMesh(
    createFireMaterial(fieldBake.texture, noiseTexture, bodyDepthTarget.depthTexture)
  )
  const fireTarget = createFireTarget()
  const composite = createFireComposite(fireTarget)
  const sparks = createSparks(fieldBake.nowData)
  const lights = createFireLights(proxies)

  const root = new Group()
  root.add(model, sparks.sprite, composite, ...lights.map((rig) => rig.light))

  let clipBounds = null
  const savedClearColor = new Color()
  const lightColor = new Color()
  const flowStep = new Vector3()

  const fitGridToClip = () => {
    const sidePad = params.height + params.thickness * 3 + 0.3
    const min = clipBounds.min.clone().sub(new Vector3(sidePad, 0.15, sidePad))
    const max = clipBounds.max.clone().add(new Vector3(sidePad, params.height * 1.6 + 0.3, sidePad))
    const size = max.clone().sub(min)
    uniforms.gridMin.value.copy(min)
    uniforms.gridSize.value.copy(size)
    uniforms.gridCells.value.setScalar(GRID_RESOLUTION)
    uniforms.stepLength.value = (Math.min(size.x, size.y, size.z) / GRID_RESOLUTION) * 0.5
    fireVolume.mesh.position.copy(min).addScaledVector(size, 0.5)
    fireVolume.mesh.scale.copy(size)
    fireVolume.mesh.updateMatrixWorld()
  }

  const playClip = (name) => {
    clipBounds = animation.playClip(name)
    fitGridToClip()
  }

  const setRenderSize = (width, height) => {
    const scaledWidth = Math.max(1, Math.round(width * params.renderScale))
    const scaledHeight = Math.max(1, Math.round(height * params.renderScale))
    fireTarget.setSize(scaledWidth, scaledHeight)
    bodyDepthTarget.setSize(scaledWidth, scaledHeight)
  }

  const advanceFlow = (dt) => {
    updateWindVector(uniforms.wind.value, uniforms.time.value, params)
    flowStep
      .copy(UP)
      .multiplyScalar(params.riseSpeed * (1 + uniforms.breath.value * 1.5))
      .addScaledVector(uniforms.wind.value, 0.35)
    uniforms.flowScroll.value.addScaledVector(flowStep, dt)
  }

  const renderFirePass = (camera) => {
    renderer.getClearColor(savedClearColor)
    const savedAlpha = renderer.getClearAlpha()
    renderer.setClearColor(0x000000, 0)
    renderer.setRenderTarget(bodyDepthTarget)
    depthOnly.renderDepthOnly(() => renderer.render(model, camera))
    camera.getWorldDirection(uniforms.cameraForward.value)
    renderer.setRenderTarget(fireTarget)
    renderer.render(fireVolume.scene, camera)
    renderer.setRenderTarget(null)
    renderer.setClearColor(savedClearColor, savedAlpha)
  }

  const update = (dt, camera) => {
    const step = Math.min(dt, 0.1)
    animation.advance(params.paused ? 0 : step)
    updateBoneProxies(proxies, step, LIMB_LAG_SECONDS)

    uniforms.time.value += step
    uniforms.deltaTime.value = step
    uniforms.frame.value += 1
    advanceFlow(step)

    renderer.compute(fieldBake.computeNode)
    renderer.compute(sparks.computeNode)
    renderFirePass(camera)

    lightColor.set(params.body).lerp(uniforms.glow.value, 0.4)
    updateFireLights(lights, {
      params,
      wind: uniforms.wind.value,
      color: lightColor,
      breath: uniforms.breath.value
    })
  }

  const dispose = () => {
    bodyMaterials.forEach((material) => material.dispose())
    depthOnly.dispose()
    fireVolume.mesh.geometry.dispose()
    fireVolume.mesh.material.dispose()
    composite.geometry.dispose()
    composite.material.dispose()
    sparks.sprite.material.dispose()
    fieldBake.texture.dispose()
    noiseTexture.dispose()
    fireTarget.dispose()
    bodyDepthTarget.dispose()
    animation.mixer.stopAllAction()
  }

  return {
    root,
    clipNames: animations.map((clip) => clip.name),
    playClip,
    fitGridToClip,
    setRenderSize,
    update,
    dispose
  }
}
