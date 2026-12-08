import { BackSide, MeshBasicNodeMaterial } from 'three/webgpu'
import {
  Break,
  Continue,
  Fn,
  If,
  Loop,
  cameraFar,
  cameraNear,
  cameraPosition,
  dot,
  exp,
  float,
  fract,
  max,
  min,
  mix,
  normalize,
  perspectiveDepthToViewZ,
  positionWorld,
  saturate,
  screenCoordinate,
  screenUV,
  smoothstep,
  texture,
  texture3D,
  vec2,
  vec3,
  vec4
} from 'three/tsl'
import { uniforms as u } from './auraParams'

const FIRE_DENSITY = 3
const FIRE_ABSORPTION = 0.12
const SMOKE_DENSITY = 7
// flames are taller than wide: noise is squashed vertically so features stretch upward
const TONGUE_SCALE = vec3(2.2, 0.9, 2.2)
const DETAIL_SCALE = vec3(4.5, 2.2, 4.5)

const interleavedGradientNoise = (pixel) =>
  fract(dot(pixel, vec2(0.06711056, 0.00583715)).fract().mul(52.9829189))

// Same flow as windField.getLiftOffset, on the GPU.
const liftOffset = (travel) =>
  normalize(vec3(0, 1, 0).add(u.wind.mul(travel.div(u.height)))).mul(travel)

const intersectGrid = (origin, direction) => {
  const inverse = vec3(1).div(direction)
  const tA = u.gridMin.sub(origin).mul(inverse)
  const tB = u.gridMin.add(u.gridSize).sub(origin).mul(inverse)
  const tLow = min(tA, tB)
  const tHigh = max(tA, tB)
  const near = max(max(max(tLow.x, tLow.y), tLow.z), 0)
  const far = min(min(tHigh.x, tHigh.y), tHigh.z)
  return vec2(near, far)
}

const getEdgeFade = (gridUvw) => {
  const edge = min(gridUvw, gridUvw.oneMinus())
  return smoothstep(0, 0.06, min(edge.x, min(edge.y, edge.z)))
}

const getFireColor = (heat) =>
  mix(mix(u.tips, u.body, smoothstep(0, 0.5, heat)), u.core, smoothstep(0.7, 1, heat))

// distance along the ray to the real mesh, from the low-res body depth pre-pass
const getBodyHitDistance = (depthTexture, direction) => {
  const depth = texture(depthTexture, screenUV).x
  const viewDepth = perspectiveDepthToViewZ(depth, cameraNear, cameraFar).negate()
  return viewDepth.div(max(dot(direction, u.cameraForward), 1e-3))
}

const breathBoost = (amount) => u.breath.mul(amount).add(1)

// tongue reach: scrolling noise decides how far below this point the surface may be
const getTongueTip = (broad, detail) => {
  const roughness = detail.y.sub(0.5).mul(u.breath.mul(0.3).add(0.3))
  return saturate(broad.x.add(roughness).sub(0.3).div(0.6).mul(breathBoost(0.35)))
}

const getFlameDensity = ({ temperature, heightFraction, detail, distance, edgeFade }) => {
  const breakup = smoothstep(
    0.35,
    0.7,
    detail.z.add(heightFraction.oneMinus().mul(0.25)).add(u.breath.mul(0.15))
  )
  return temperature
    .mul(heightFraction.oneMinus().pow(0.8))
    .mul(breakup)
    .mul(edgeFade)
    .mul(smoothstep(u.thick.negate(), 0, distance))
}

// silhouette burn: SDF slope along the ray is ~0 at grazing angles, ~1 facing the surface
const getSilhouetteWeight = ({ distance, previousDistance, t, previousT, heightFraction }) => {
  const slope = distance.sub(previousDistance).div(max(t.sub(previousT), 1e-4))
  const grazing = saturate(slope.abs()).oneMinus()
  const nearSurface = exp(max(distance, 0).negate().div(u.thick.mul(1.5))).mul(
    heightFraction.oneMinus()
  )
  return mix(1, mix(0.12, 1, grazing.mul(grazing)), nearSurface)
}

const getFireEmission = (heat) => {
  const brightness = heat.mul(heat).mul(1.6).add(0.2).mul(u.intensity).mul(breathBoost(0.35))
  return getFireColor(heat).mul(brightness)
}

export const createFireMaterial = (fieldTexture, noiseTexture, bodyDepthTexture) => {
  const toGridUvw = (point) => point.sub(u.gridMin).div(u.gridSize)
  // explicit LOD 0: implicit derivatives are illegal inside the non-uniform loop
  const sampleField = (point) => texture3D(fieldTexture, toGridUvw(point), 0)
  const sampleNoise = (point, scale) =>
    texture3D(noiseTexture, point.sub(u.flowScroll).mul(scale), 0)

  // smoke rides a taller, wider copy of the flame test and thins out near the hot core
  const getSmokeDensity = ({ point, distance, broad, temperature, edgeFade }) => {
    const smokeReach = u.height.mul(1.3).mul(broad.w.mul(0.6).add(0.4))
    const smokeLifted = sampleField(point.sub(liftOffset(smokeReach))).y
    return saturate(float(1).sub(smokeLifted.div(u.thick.mul(2.4))))
      .mul(smoothstep(0.35, 0.75, broad.w))
      .mul(smoothstep(0.1, 0.6, distance.div(u.height)))
      .mul(temperature.mul(0.7).oneMinus())
      .mul(edgeFade)
      .mul(u.smoke)
  }

  const shadeSample = ({ point, distance, march }) => {
    const edgeFade = getEdgeFade(toGridUvw(point))
    const broad = sampleNoise(point, TONGUE_SCALE).toVar()
    const detail = sampleNoise(point, DETAIL_SCALE).toVar()

    const tip = getTongueTip(broad, detail)
    const reach = u.height.mul(tip.mul(0.92).add(0.08)).toVar()
    const lifted = sampleField(point.sub(liftOffset(reach)))
    const liftedDistance = mix(lifted.x, lifted.y, saturate(tip.mul(u.limbTrail)))
    const temperature = saturate(float(1).sub(liftedDistance.div(u.thick))).toVar()
    const heightFraction = saturate(max(distance, 0).div(reach)).toVar()
    const heat = temperature
      .mul(heightFraction.oneMinus().pow(1.5))
      .mul(detail.x.mul(0.45).add(0.55))

    const flame = getFlameDensity({ temperature, heightFraction, detail, distance, edgeFade })
    const fireDensity = flame.mul(FIRE_DENSITY).mul(u.stepLength)
    const silhouetteWeight = getSilhouetteWeight({ distance, heightFraction, ...march })
    march.radiance.addAssign(
      getFireEmission(heat).mul(fireDensity).mul(silhouetteWeight).mul(march.transmittance)
    )
    march.transmittance.mulAssign(exp(fireDensity.mul(FIRE_ABSORPTION).negate()))

    const smoke = getSmokeDensity({ point, distance, broad, temperature, edgeFade })
    const smokeDensity = smoke.mul(SMOKE_DENSITY).mul(u.stepLength)
    march.radiance.addAssign(
      mix(u.smokeColor, u.glow, 0.1).mul(0.08).mul(smokeDensity).mul(march.transmittance)
    )
    march.transmittance.mulAssign(exp(smokeDensity.negate()))
  }

  const raymarchFire = Fn(() => {
    const origin = cameraPosition
    const direction = normalize(positionWorld.sub(cameraPosition)).toVar()
    const span = intersectGrid(origin, direction).toVar()
    span.y.assign(min(span.y, getBodyHitDistance(bodyDepthTexture, direction)))
    const jitter = interleavedGradientNoise(screenCoordinate.xy)

    const t = span.x.add(jitter.mul(u.stepLength)).toVar()
    const march = {
      t,
      previousT: t.toVar(),
      previousDistance: sampleField(origin.add(direction.mul(t))).x.toVar(),
      radiance: vec3(0).toVar(),
      transmittance: float(1).toVar()
    }
    const reachLimit = u.height.mul(1.3).add(u.thick.mul(2.4))

    const advance = (distance, stepLength) => {
      march.previousT.assign(t)
      march.previousDistance.assign(distance)
      t.addAssign(stepLength)
    }

    Loop(u.maxSteps, () => {
      If(t.greaterThan(span.y).or(march.transmittance.lessThan(0.02)), () => {
        Break()
      })
      const point = origin.add(direction.mul(t)).toVar()
      const distance = sampleField(point).x.toVar()

      // empty-space skip: nothing can burn farther than the tallest smoke reach
      If(distance.greaterThan(reachLimit), () => {
        advance(distance, max(distance.sub(reachLimit), u.stepLength))
        Continue()
      })

      shadeSample({ point, distance, march })
      advance(distance, u.stepLength)
    })

    return vec4(march.radiance, march.transmittance.oneMinus())
  })

  const material = new MeshBasicNodeMaterial({
    side: BackSide,
    depthTest: false,
    depthWrite: false
  })
  material.fragmentNode = raymarchFire()
  return material
}
