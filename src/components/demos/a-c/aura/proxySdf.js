import { HalfFloatType, LinearFilter, RGBAFormat, Storage3DTexture } from 'three/webgpu'
import {
  Fn,
  Loop,
  abs,
  cross,
  float,
  instanceIndex,
  length,
  max,
  min,
  textureStore,
  uniformArray,
  uvec3,
  vec3,
  vec4
} from 'three/tsl'
import { BOX_STRIDE } from './boneProxies'
import { GRID_RESOLUTION, uniforms } from './auraParams'

const BLEND_RADIUS = 0.06

const rotateByInverseQuat = (v, q) => {
  const axis = q.xyz.negate()
  return v.add(cross(axis, cross(axis, v).add(v.mul(q.w))).mul(2))
}

const roundedBoxDistance = (local, halfExtents, roundness) => {
  const q = abs(local).sub(halfExtents.sub(roundness))
  return length(max(q, 0))
    .add(min(max(q.x, max(q.y, q.z)), 0))
    .sub(roundness)
}

const smoothMin = (a, b, k) => {
  const h = max(float(k).sub(abs(a.sub(b))), 0).div(k)
  return min(a, b).sub(h.mul(h).mul(k * 0.25))
}

const proxyFieldDistance = (point, boxData) => {
  const distance = float(1e3).toVar()
  Loop(uniforms.boxCount, ({ i }) => {
    const base = i.mul(BOX_STRIDE)
    const centerRound = boxData.element(base)
    const rotation = boxData.element(base.add(1))
    const halfExtents = boxData.element(base.add(2)).xyz
    const local = rotateByInverseQuat(point.sub(centerRound.xyz), rotation)
    const boxDistance = roundedBoxDistance(local, halfExtents, centerRound.w)
    distance.assign(smoothMin(distance, boxDistance, BLEND_RADIUS))
  })
  return distance
}

const createFieldTexture = () => {
  const texture = new Storage3DTexture(GRID_RESOLUTION, GRID_RESOLUTION, GRID_RESOLUTION)
  texture.format = RGBAFormat
  texture.type = HalfFloatType
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  return texture
}

// Every frame the bone boxes are re-rasterised into a 64³ distance grid: R = current pose,
// G = pose lagged ~0.12 s (limb trails). The raymarch then only does trilinear fetches.
export const createProxySdfBake = (proxies) => {
  const texture = createFieldTexture()
  const nowData = uniformArray(proxies.nowData, 'vec4')
  const lagData = uniformArray(proxies.lagData, 'vec4')
  const n = GRID_RESOLUTION

  const bakeField = Fn(() => {
    const x = instanceIndex.mod(n)
    const y = instanceIndex.div(n).mod(n)
    const z = instanceIndex.div(n * n)
    const cell = vec3(x, y, z).add(0.5).div(uniforms.gridCells)
    const point = uniforms.gridMin.add(cell.mul(uniforms.gridSize)).toVar()
    const now = proxyFieldDistance(point, nowData)
    const lagged = proxyFieldDistance(point, lagData)
    textureStore(texture, uvec3(x, y, z), vec4(now, lagged, 0, 1)).toWriteOnly()
  })

  return { texture, computeNode: bakeField().compute(n * n * n), nowData, lagData }
}
