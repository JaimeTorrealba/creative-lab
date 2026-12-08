import { AdditiveBlending, Sprite, SpriteNodeMaterial } from 'three/webgpu'
import {
  Fn,
  If,
  atan,
  cameraViewMatrix,
  clamp,
  cross,
  exp,
  float,
  hash,
  instanceIndex,
  instancedArray,
  int,
  length,
  max,
  mix,
  mx_noise_vec3,
  normalize,
  select,
  smoothstep,
  uv,
  vec2,
  vec3,
  vec4
} from 'three/tsl'
import { BOX_STRIDE } from './boneProxies'
import { MAX_SPARKS, uniforms as u } from './auraParams'

const CURL_EPSILON = 0.1

// 6 of every 25 particles are embers: rounder, longer-lived, leaning harder into the wind
const isEmberIndex = (index) => index.mod(25).greaterThanEqual(19)

const rotateByQuat = (v, q) => v.add(cross(q.xyz, cross(q.xyz, v).add(v.mul(q.w))).mul(2))

const curlNoise = (p) => {
  const sample = (offset) => mx_noise_vec3(p.add(offset))
  const dx = vec3(CURL_EPSILON, 0, 0)
  const dy = vec3(0, CURL_EPSILON, 0)
  const dz = vec3(0, 0, CURL_EPSILON)
  const gx = sample(dx).sub(sample(dx.negate()))
  const gy = sample(dy).sub(sample(dy.negate()))
  const gz = sample(dz).sub(sample(dz.negate()))
  return vec3(gy.z.sub(gz.y), gz.x.sub(gx.z), gx.y.sub(gy.x)).div(2 * CURL_EPSILON)
}

const createSpawnKernel = (boxData, positions, velocities) => (index) => {
  const seed = index.add(u.frame.toUint().mul(7919))
  const random = (k) => hash(seed.add(k * 1013))
  const boxIndex = clamp(int(random(1).mul(float(u.boxCount))), 0, u.boxCount.sub(1))
  const base = boxIndex.mul(BOX_STRIDE)
  const centerRound = boxData.element(base)
  const rotation = boxData.element(base.add(1))
  const halfExtents = boxData.element(base.add(2)).xyz
  const boxVelocity = boxData.element(base.add(3)).xyz

  const cube = vec3(random(2), random(3), random(4)).mul(2).sub(1).toVar()
  const onSurface = cube.div(max(cube.x.abs(), max(cube.y.abs(), cube.z.abs())))
  const surfacePoint = rotateByQuat(onSurface.mul(halfExtents), rotation)
  positions.element(index).assign(centerRound.xyz.add(surfacePoint))
  velocities.element(index).assign(boxVelocity.mul(0.3).add(vec3(0, 0.3, 0)))
}

const createUpdateKernel = (boxData, positions, velocities, ages) => {
  const spawn = createSpawnKernel(boxData, positions, velocities)

  return Fn(() => {
    const index = instanceIndex
    const age = ages.element(index)

    If(index.greaterThanEqual(u.sparkCount), () => {
      age.assign(hash(index).negate())
    }).Else(() => {
      const isEmber = isEmberIndex(index)
      const lifeSpan = select(isEmber, 2.2, 1.3).mul(hash(index.add(7)).mul(0.6).add(0.7))
      const previousAge = age.toVar()
      age.addAssign(u.deltaTime.div(lifeSpan))

      If(age.greaterThanEqual(1).or(previousAge.lessThan(0).and(age.greaterThanEqual(0))), () => {
        age.assign(0)
        spawn(index)
      }).ElseIf(age.greaterThanEqual(0), () => {
        const position = positions.element(index)
        const velocity = velocities.element(index)
        const lean = select(isEmber, 1.3, 0.8)
        const flowDirection = normalize(vec3(0, 1, 0).add(u.wind.mul(lean)))
        const rise = select(isEmber, 0.45, 1.1).mul(u.riseSpeed)
        const swirl = curlNoise(position.mul(1.4).sub(u.flowScroll.mul(0.5)))
        const target = flowDirection.mul(rise).add(swirl.mul(select(isEmber, 0.08, 0.2)))
        velocity.assign(mix(velocity, target, exp(u.deltaTime.mul(-2.2)).oneMinus()))
        position.addAssign(velocity.mul(u.deltaTime))
      })
    })
  })().compute(MAX_SPARKS)
}

const createSparkMaterial = (positions, velocities, ages) => {
  const material = new SpriteNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending
  })
  const age = ages.toAttribute()
  const isEmber = isEmberIndex(instanceIndex)
  const viewVelocity = cameraViewMatrix.mul(vec4(velocities.toAttribute(), 0)).xy
  const speed = length(viewVelocity)
  const alive = age.greaterThanEqual(0).and(age.lessThan(1))
  const size = u.sparkSize.mul(select(isEmber, 1.5, 1)).mul(age.oneMinus().max(0).sqrt())
  const stretch = select(isEmber, speed.mul(0.4), speed.mul(3)).add(1)

  material.positionNode = positions.toAttribute()
  material.rotationNode = atan(viewVelocity.y, viewVelocity.x)
  material.scaleNode = select(alive, vec2(size.mul(stretch), size), vec2(0))

  const heat = age.oneMinus()
  const ember = mix(u.tips, u.body, smoothstep(0, 0.45, heat))
  const color = mix(ember, u.core, smoothstep(0.6, 1, heat))
  const disc = smoothstep(0.5, 0.1, length(uv().sub(0.5)))
  material.colorNode = color.mul(u.intensity).mul(3)
  material.opacityNode = disc.mul(smoothstep(0, 0.06, age)).mul(heat)
  return material
}

export const createSparks = (boxData) => {
  const positions = instancedArray(MAX_SPARKS, 'vec3')
  const velocities = instancedArray(MAX_SPARKS, 'vec3')
  // negative age = waiting to be born, so the pool fades in instead of bursting on frame one
  const initialAges = Float32Array.from({ length: MAX_SPARKS }, () => -Math.random())
  const ages = instancedArray(initialAges, 'float')
  const sprite = new Sprite(createSparkMaterial(positions, velocities, ages))
  sprite.count = MAX_SPARKS
  sprite.frustumCulled = false
  return { sprite, computeNode: createUpdateKernel(boxData, positions, velocities, ages) }
}
