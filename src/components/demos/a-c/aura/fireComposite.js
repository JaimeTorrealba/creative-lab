import {
  CustomBlending,
  DepthTexture,
  HalfFloatType,
  Mesh,
  MeshBasicNodeMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  RenderTarget
} from 'three/webgpu'
import { positionGeometry, screenUV, texture, vec4 } from 'three/tsl'

export const createFireTarget = () =>
  new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, generateMipmaps: false })

// Low-res depth of the real mesh: the fire stops where the body actually is, not where its
// box proxies are (those are too coarse for thin props like the sword).
export const createBodyDepthTarget = () => {
  const target = new RenderTarget(1, 1, { depthBuffer: true, generateMipmaps: false })
  target.depthTexture = new DepthTexture(1, 1)
  return target
}

// Full-screen quad living in the main scene: upsamples the low-res fire buffer and lays it
// over the body with premultiplied alpha, so it goes through the scene's tone mapping.
export const createFireComposite = (fireTarget) => {
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor
  })
  material.vertexNode = vec4(positionGeometry.xy, 0, 1)
  const fire = texture(fireTarget.texture, screenUV)
  material.colorNode = fire.rgb
  material.opacityNode = fire.a

  const mesh = new Mesh(new PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = 10
  return mesh
}
