import {
  Color,
  HalfFloatType,
  LinearFilter,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  WebGLRenderTarget
} from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

import fullscreenVertex from './fullscreen_vertex.glsl'
import gaussianFragment from './gaussian_fragment.glsl'
import gradientFragment from './gradient_fragment.glsl'
import suppressionFragment from './suppression_fragment.glsl'
import displayFragment from './display_fragment.glsl'

// Half float keeps the small blurred differences the gradient pass divides out of them.
const createFloatTarget = () =>
  new WebGLRenderTarget(1, 1, {
    format: RGBAFormat,
    type: HalfFloatType,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthBuffer: false,
    generateMipmaps: false
  })

// The edge map is binary, and linear filtering makes it scale to the screen more softly.
const createEdgeTarget = () =>
  new WebGLRenderTarget(1, 1, {
    format: RGBAFormat,
    type: UnsignedByteType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
    generateMipmaps: false
  })

const createPassMaterial = (fragmentShader, uniforms) =>
  new ShaderMaterial({
    vertexShader: fullscreenVertex,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false
  })

export const createCannyPipeline = () => {
  const texel = new Vector2(1, 1)

  const blurHorizontalTarget = createFloatTarget()
  const blurVerticalTarget = createFloatTarget()
  const gradientTarget = createFloatTarget()
  const edgeTarget = createEdgeTarget()

  const blurHorizontalUniforms = {
    uSource: { value: null },
    uTexelStep: { value: new Vector2() },
    uSigma: { value: 1.4 }
  }
  const blurVerticalUniforms = {
    uSource: { value: blurHorizontalTarget.texture },
    uTexelStep: { value: new Vector2() },
    uSigma: blurHorizontalUniforms.uSigma
  }
  const gradientUniforms = {
    uBlurred: { value: blurVerticalTarget.texture },
    uTexel: { value: texel }
  }
  const suppressionUniforms = {
    uGradient: { value: gradientTarget.texture },
    uTexel: { value: texel },
    uThreshold: { value: 0.03 }
  }
  const displayUniforms = {
    uEdges: { value: edgeTarget.texture },
    uImageAspect: { value: 1 },
    uScreenAspect: { value: 1 },
    uEdgeColor: { value: new Color('#ffffff') },
    uBackgroundColor: { value: new Color('#000000') }
  }

  const passes = [
    [blurHorizontalTarget, gaussianFragment, blurHorizontalUniforms],
    [blurVerticalTarget, gaussianFragment, blurVerticalUniforms],
    [gradientTarget, gradientFragment, gradientUniforms],
    [edgeTarget, suppressionFragment, suppressionUniforms]
  ].map(([target, fragmentShader, uniforms]) => ({
    target,
    material: createPassMaterial(fragmentShader, uniforms)
  }))
  const displayMaterial = createPassMaterial(displayFragment, displayUniforms)
  const quad = new FullScreenQuad(displayMaterial)

  // The edge map only changes with the image or a parameter, so the passes run on request
  // and every other frame just redraws the stored result.
  let needsUpdate = false

  const requestUpdate = () => {
    needsUpdate = true
  }

  const setSourceTexture = (texture, width, height) => {
    requestUpdate()
    blurHorizontalUniforms.uSource.value = texture
    texel.set(1 / width, 1 / height)
    blurHorizontalUniforms.uTexelStep.value.set(texel.x, 0)
    blurVerticalUniforms.uTexelStep.value.set(0, texel.y)
    displayUniforms.uImageAspect.value = width / height
    passes.forEach(({ target }) => target.setSize(width, height))
  }

  const setScreenAspect = (aspect) => {
    displayUniforms.uScreenAspect.value = aspect
  }

  const drawQuad = (renderer, material, target) => {
    renderer.setRenderTarget(target)
    quad.material = material
    quad.render(renderer)
  }

  const render = (renderer) => {
    const previousTarget = renderer.getRenderTarget()

    if (needsUpdate && blurHorizontalUniforms.uSource.value) {
      passes.forEach(({ material, target }) => drawQuad(renderer, material, target))
      needsUpdate = false
    }

    drawQuad(renderer, displayMaterial, previousTarget)
  }

  const dispose = () => {
    passes.forEach(({ material, target }) => {
      material.dispose()
      target.dispose()
    })
    displayMaterial.dispose()
    quad.dispose()
  }

  return {
    blurUniforms: blurHorizontalUniforms,
    suppressionUniforms,
    displayUniforms,
    setSourceTexture,
    setScreenAspect,
    requestUpdate,
    render,
    dispose
  }
}
