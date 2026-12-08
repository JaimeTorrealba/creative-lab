import { Vector3 } from 'three'

const UP = new Vector3(0, 1, 0)

// Three detuned sines instead of random jitter: gusts swell and settle without popping.
export const getGustFactor = (time, phase = 0) =>
  0.5 * Math.sin(time * 0.71 + phase) +
  0.3 * Math.sin(time * 1.37 + phase * 1.7 + 0.4) +
  0.2 * Math.sin(time * 2.93 + phase * 2.3 + 2.1)

export const updateWindVector = (target, time, { windStrength, windAngle, gust }) => {
  const angle = (windAngle * Math.PI) / 180
  const strength = Math.max(0, windStrength * (1 + gust * getGustFactor(time)))
  return target.set(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(strength)
}

// Shared flow: the root of a flame of height H rises straight, the tip leans into the wind.
// Renormalising keeps the flame length equal to the distance travelled, so it never stretches.
export const getLiftOffset = (target, travel, flameHeight, wind) =>
  target
    .copy(wind)
    .multiplyScalar(travel / flameHeight)
    .add(UP)
    .normalize()
    .multiplyScalar(travel)
