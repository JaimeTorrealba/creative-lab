import { Color, MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu'
import { dot, normalView, positionViewDirection, pow, saturate } from 'three/tsl'
import { uniforms as u } from './auraParams'

const BODY_TINT = new Color(0.14, 0.13, 0.13)

// Dark body: only the fire lights and a thin rim of surface glow reveal it.
const createBodyMaterial = (source) => {
  const material = new MeshStandardNodeMaterial({
    map: source.map ?? null,
    normalMap: source.normalMap ?? null,
    color: BODY_TINT,
    roughness: 0.85,
    metalness: 0.1
  })
  const facing = saturate(dot(normalView, positionViewDirection))
  material.emissiveNode = u.glow.mul(pow(facing.oneMinus(), 3)).mul(u.bodyGlow).mul(0.5)
  return material
}

export const applyBodyMaterials = (model) => {
  const materials = new Map()
  model.traverse((object) => {
    if (!object.isMesh) return
    const source = object.material
    if (!materials.has(source)) materials.set(source, createBodyMaterial(source))
    object.material = materials.get(source)
  })
  return [...materials.values()]
}

// The fire only needs the body's depth: swapping every mesh to one unlit, untextured,
// color-less material for that pass skips all lighting and texture work.
export const createDepthOnlySwap = (model) => {
  const material = new MeshBasicNodeMaterial({ colorWrite: false })
  const meshes = []
  model.traverse((object) => object.isMesh && meshes.push(object))
  const originals = meshes.map((mesh) => mesh.material)

  const renderDepthOnly = (render) => {
    meshes.forEach((mesh) => (mesh.material = material))
    render()
    meshes.forEach((mesh, index) => (mesh.material = originals[index]))
  }

  return { renderDepthOnly, dispose: () => material.dispose() }
}
