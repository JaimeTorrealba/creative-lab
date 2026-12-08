import { PointLight, Vector3 } from 'three'
import { getLiftOffset } from './windField'

// Steady levels (tuned to the mean of a flickering version): the base light never pulses.
// LIGHT_SCALE keeps the body dark: the fire should outline it, not floodlight it.
const LIGHT_SCALE = 0.4
const LIGHT_RIGS = [
  { name: 'main', bone: /Spine2$/, intensity: 5.0, lift: 0.5 },
  { name: 'flank', bone: /RightHand$/, intensity: 2.65, lift: 0.3 },
  { name: 'glow', bone: /Hips$/, intensity: 1.1, lift: 0.15 }
]

const findBox = (proxies, pattern) =>
  proxies.boxes.find((box) => pattern.test(box.bone.name)) ?? proxies.boxes[0]

export const createFireLights = (proxies) =>
  LIGHT_RIGS.map((rig) => ({
    ...rig,
    box: findBox(proxies, rig.bone),
    light: new PointLight('#ff7a1a', rig.intensity, 0, 2)
  }))

const offset = new Vector3()

export const updateFireLights = (lights, { params, wind, color, breath }) => {
  for (const rig of lights) {
    getLiftOffset(offset, params.height * rig.lift, params.height, wind)
    rig.light.position.copy(rig.box.center).add(offset)
    rig.light.color.copy(color)
    rig.light.intensity = rig.intensity * LIGHT_SCALE * params.intensity * (1 + breath * 0.25)
  }
}
