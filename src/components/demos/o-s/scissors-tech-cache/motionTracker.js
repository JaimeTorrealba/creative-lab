import { Matrix4, Sphere, Vector4 } from 'three'

const OFFSCREEN = null
const CORNER_SIGNS = [-1, 1]

const viewProjection = new Matrix4()
const worldSphere = new Sphere()
const corner = new Vector4()

// Far below a pixel at any sane distance, but stops damped controls from redrawing for
// seconds while their deltas decay towards zero.
const MATRIX_TOLERANCE = 1e-6

export const areMatricesAlmostEqual = (first, second) =>
  first.elements.every((value, index) => Math.abs(value - second.elements[index]) < MATRIX_TOLERANCE)

const isDrawable = (object) => object.isMesh || object.isPoints || object.isLine || object.isSprite

const getLocalBoundingSphere = (object) => {
  if (!object.geometry) return null
  if (!object.geometry.boundingSphere) object.geometry.computeBoundingSphere()
  return object.geometry.boundingSphere
}

// Projects the 8 corners of the sphere's world AABB. A conservative box is fine: a cell
// marked dirty by mistake only costs a redraw, a missed one leaves a stale ghost.
const projectSphereToScreenRect = (sphere, width, height, padding) => {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const sx of CORNER_SIGNS) {
    for (const sy of CORNER_SIGNS) {
      for (const sz of CORNER_SIGNS) {
        const { center, radius } = sphere
        corner.set(center.x + sx * radius, center.y + sy * radius, center.z + sz * radius, 1)
        corner.applyMatrix4(viewProjection)
        if (corner.w <= 1e-4) return { x0: 0, y0: 0, x1: width, y1: height }
        minX = Math.min(minX, corner.x / corner.w)
        maxX = Math.max(maxX, corner.x / corner.w)
        minY = Math.min(minY, corner.y / corner.w)
        maxY = Math.max(maxY, corner.y / corner.w)
      }
    }
  }
  if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return OFFSCREEN
  return {
    x0: (minX * 0.5 + 0.5) * width - padding,
    x1: (maxX * 0.5 + 0.5) * width + padding,
    y0: (0.5 - maxY * 0.5) * height - padding,
    y1: (0.5 - minY * 0.5) * height + padding
  }
}

const getScreenRectForMatrix = (localSphere, matrixWorld, viewport) => {
  worldSphere.copy(localSphere).applyMatrix4(matrixWorld)
  return projectSphereToScreenRect(worldSphere, viewport.width, viewport.height, viewport.padding)
}

export const createMotionTracker = () => {
  const snapshots = new Map()
  let frameId = 0

  const markObjectAtMatrix = (localSphere, matrixWorld, viewport, markRectDirty) => {
    if (!localSphere) return
    const rect = getScreenRectForMatrix(localSphere, matrixWorld, viewport)
    if (rect) markRectDirty(rect)
  }

  const trackObject = (object, viewport, markRectDirty) => {
    const snapshot = snapshots.get(object)
    const localSphere = getLocalBoundingSphere(object)
    if (!snapshot) {
      snapshots.set(object, { matrix: object.matrixWorld.clone(), frameId, localSphere })
      markObjectAtMatrix(localSphere, object.matrixWorld, viewport, markRectDirty)
      return
    }
    snapshot.frameId = frameId
    if (areMatricesAlmostEqual(snapshot.matrix, object.matrixWorld)) return
    markObjectAtMatrix(snapshot.localSphere, snapshot.matrix, viewport, markRectDirty)
    markObjectAtMatrix(localSphere, object.matrixWorld, viewport, markRectDirty)
    snapshot.matrix.copy(object.matrixWorld)
    snapshot.localSphere = localSphere
  }

  // Hidden or removed objects are not visited this frame: erase where they used to be.
  const releaseUnseenObjects = (viewport, markRectDirty) => {
    for (const [object, snapshot] of snapshots) {
      if (snapshot.frameId === frameId) continue
      markObjectAtMatrix(snapshot.localSphere, snapshot.matrix, viewport, markRectDirty)
      snapshots.delete(object)
    }
  }

  const markMovingObjects = (scene, camera, viewport, markRectDirty) => {
    frameId++
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    scene.traverseVisible((object) => {
      if (isDrawable(object)) trackObject(object, viewport, markRectDirty)
    })
    releaseUnseenObjects(viewport, markRectDirty)
  }

  // After a full redraw every snapshot already matches the screen, so only resync matrices.
  const syncAllObjects = (scene) => {
    frameId++
    scene.traverseVisible((object) => {
      if (!isDrawable(object)) return
      const snapshot = snapshots.get(object)
      const localSphere = getLocalBoundingSphere(object)
      if (!snapshot) {
        snapshots.set(object, { matrix: object.matrixWorld.clone(), frameId, localSphere })
        return
      }
      snapshot.frameId = frameId
      snapshot.matrix.copy(object.matrixWorld)
      snapshot.localSphere = localSphere
    })
    for (const [object, snapshot] of snapshots) {
      if (snapshot.frameId !== frameId) snapshots.delete(object)
    }
  }

  const clearSnapshots = () => snapshots.clear()

  return { markMovingObjects, syncAllObjects, clearSnapshots }
}
