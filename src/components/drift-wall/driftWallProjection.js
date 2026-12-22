import { PLANE_SCALE } from './driftWallFit'

const toRadians = (degrees) => (degrees * Math.PI) / 180

const projectPlaneEdge = (x, { turn, depth, perspective }) => {
  const angle = toRadians(turn)
  const rotatedX = x * Math.cos(angle) - depth * Math.sin(angle)
  const rotatedZ = -x * Math.sin(angle) - depth * Math.cos(angle)
  return { x: PLANE_SCALE * rotatedX, perspectiveScale: perspective / (perspective - rotatedZ) }
}

// rotateY brings one side closer to the camera; shift the plane so both edges land equally far from the centre
export const getPlaneCenterShift = (halfWidth, props) => {
  const right = projectPlaneEdge(halfWidth, props)
  const left = projectPlaneEdge(-halfWidth, props)
  const weightedSum = right.x * right.perspectiveScale + left.x * left.perspectiveScale
  return -weightedSum / (right.perspectiveScale + left.perspectiveScale)
}
