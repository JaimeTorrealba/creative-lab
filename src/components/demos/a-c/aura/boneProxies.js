import { Quaternion, Vector3, Vector4 } from 'three'

// Each moving body part becomes one soft rounded box riding a bone. Per box the GPU gets
// 4 vec4s per pose: [center.xyz, roundness] [rotation quat] [halfExtents.xyz, 0] [velocity.xyz, 0]
export const MAX_BOXES = 40
export const BOX_STRIDE = 4
const MIN_POINTS = 24
// fingers and other tiny parts fold into their parent so the 40 slots go to limbs and props
const MIN_SPREAD = 0.15
const VELOCITY_SMOOTHING = 0.12

const createVec4Array = () =>
  Array.from({ length: MAX_BOXES * BOX_STRIDE }, () => new Vector4())

const findBoneAncestor = (object) => {
  let node = object.parent
  while (node && !node.isBone) node = node.parent
  return node
}

const getDominantBone = (mesh, vertexIndex) => {
  const skinIndex = mesh.geometry.attributes.skinIndex
  const skinWeight = mesh.geometry.attributes.skinWeight
  let best = 0
  for (let k = 1; k < 4; k++) {
    if (skinWeight.getComponent(vertexIndex, k) > skinWeight.getComponent(vertexIndex, best)) {
      best = k
    }
  }
  return mesh.skeleton.bones[skinIndex.getComponent(vertexIndex, best)]
}

const collectPointsByBone = (model) => {
  const pointsByBone = new Map()
  const addPoint = (bone, point) => {
    if (!pointsByBone.has(bone)) pointsByBone.set(bone, [])
    pointsByBone.get(bone).push(point)
  }

  model.traverse((object) => {
    if (!object.isMesh) return
    const count = object.geometry.attributes.position.count
    const ownerBone = object.isSkinnedMesh ? null : findBoneAncestor(object)
    if (!object.isSkinnedMesh && !ownerBone) return

    for (let i = 0; i < count; i++) {
      const point = object.getVertexPosition(i, new Vector3()).applyMatrix4(object.matrixWorld)
      addPoint(ownerBone ?? getDominantBone(object, i), point)
    }
  })
  return pointsByBone
}

const mergeIntoAncestor = (pointsByBone, bone) => {
  const parent = findBoneAncestor(bone)
  if (!parent) return false
  const points = pointsByBone.get(bone)
  pointsByBone.delete(bone)
  if (!pointsByBone.has(parent)) pointsByBone.set(parent, [])
  pointsByBone.get(parent).push(...points)
  return true
}

const getPointSpread = (points) => {
  const min = new Vector3(Infinity, Infinity, Infinity)
  const max = new Vector3(-Infinity, -Infinity, -Infinity)
  for (const point of points) {
    min.min(point)
    max.max(point)
  }
  return min.distanceTo(max)
}

const isTooSmallForBox = (points) =>
  points.length < MIN_POINTS || getPointSpread(points) < MIN_SPREAD

const mergeSmallBones = (pointsByBone) => {
  let merged = true
  while (merged) {
    merged = false
    for (const [bone, points] of pointsByBone) {
      if (isTooSmallForBox(points) && mergeIntoAncestor(pointsByBone, bone)) merged = true
    }
  }
  while (pointsByBone.size > MAX_BOXES) {
    const [smallest] = [...pointsByBone].sort((a, b) => a[1].length - b[1].length)[0]
    if (!mergeIntoAncestor(pointsByBone, smallest)) break
  }
}

const decomposeBone = (bone, position, quaternion) =>
  bone.matrixWorld.decompose(position, quaternion, new Vector3())

const fitBoxToBone = (bone, points) => {
  const bonePosition = new Vector3()
  const boneRotation = new Quaternion()
  decomposeBone(bone, bonePosition, boneRotation)
  const inverseRotation = boneRotation.clone().invert()

  const min = new Vector3(Infinity, Infinity, Infinity)
  const max = new Vector3(-Infinity, -Infinity, -Infinity)
  const local = new Vector3()
  for (const point of points) {
    local.copy(point).sub(bonePosition).applyQuaternion(inverseRotation)
    min.min(local)
    max.max(local)
  }

  const halfExtents = max.clone().sub(min).multiplyScalar(0.5).max(new Vector3(0.02, 0.02, 0.02))
  const roundness = Math.min(halfExtents.x, halfExtents.y, halfExtents.z) * 0.85
  return {
    bone,
    localCenter: min.clone().add(max).multiplyScalar(0.5),
    halfExtents,
    roundness,
    center: new Vector3(),
    rotation: new Quaternion(),
    lagCenter: new Vector3(),
    lagRotation: new Quaternion(),
    velocity: new Vector3(),
    initialized: false
  }
}

export const createBoneProxies = (model) => {
  model.updateMatrixWorld(true)
  const pointsByBone = collectPointsByBone(model)
  mergeSmallBones(pointsByBone)
  const boxes = [...pointsByBone].map(([bone, points]) => fitBoxToBone(bone, points))
  return { boxes, nowData: createVec4Array(), lagData: createVec4Array() }
}

const scratchPosition = new Vector3()
const previousCenter = new Vector3()
const instantVelocity = new Vector3()

const updateBoxPose = (box, dt, lagSeconds) => {
  decomposeBone(box.bone, scratchPosition, box.rotation)
  previousCenter.copy(box.center)
  box.center.copy(box.localCenter).applyQuaternion(box.rotation).add(scratchPosition)

  if (!box.initialized) {
    box.lagCenter.copy(box.center)
    box.lagRotation.copy(box.rotation)
    box.initialized = true
    return
  }

  const lagBlend = lagSeconds > 1e-3 ? 1 - Math.exp(-dt / lagSeconds) : 1
  box.lagCenter.lerp(box.center, lagBlend)
  box.lagRotation.slerp(box.rotation, lagBlend)

  instantVelocity.subVectors(box.center, previousCenter).divideScalar(dt)
  box.velocity.lerp(instantVelocity, 1 - Math.exp(-dt / VELOCITY_SMOOTHING))
}

const writeBox = (data, index, center, rotation, box) => {
  const base = index * BOX_STRIDE
  data[base].set(center.x, center.y, center.z, box.roundness)
  data[base + 1].set(rotation.x, rotation.y, rotation.z, rotation.w)
  data[base + 2].set(box.halfExtents.x, box.halfExtents.y, box.halfExtents.z, 0)
  data[base + 3].set(box.velocity.x, box.velocity.y, box.velocity.z, 0)
}

export const updateBoneProxies = (proxies, dt, lagSeconds) => {
  const safeDt = Math.min(Math.max(dt, 1e-4), 0.1)
  proxies.boxes.forEach((box, index) => {
    updateBoxPose(box, safeDt, lagSeconds)
    writeBox(proxies.nowData, index, box.center, box.rotation, box)
    writeBox(proxies.lagData, index, box.lagCenter, box.lagRotation, box)
  })
}

// Reads the bones directly, so it works on any pose without touching the lag/velocity state.
export const expandBoundsByCurrentPose = (proxies, bounds) => {
  const bonePosition = new Vector3()
  const boneRotation = new Quaternion()
  const corner = new Vector3()
  for (const box of proxies.boxes) {
    decomposeBone(box.bone, bonePosition, boneRotation)
    for (let c = 0; c < 8; c++) {
      corner
        .set(c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1)
        .multiply(box.halfExtents)
        .add(box.localCenter)
        .applyQuaternion(boneRotation)
        .add(bonePosition)
      bounds.expandByPoint(corner)
    }
  }
  return bounds
}
