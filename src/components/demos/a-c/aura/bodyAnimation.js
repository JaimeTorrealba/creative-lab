import { AnimationMixer, Box3 } from 'three'
import { expandBoundsByCurrentPose } from './boneProxies'

const BOUNDS_SAMPLES = 16
const CROSSFADE_SECONDS = 0.35

// Poses the model through the whole clip with a throwaway mixer to find the space it sweeps.
const measureClipBounds = (model, clip, proxies) => {
  const probe = new AnimationMixer(model)
  probe.clipAction(clip).play()
  const bounds = new Box3()
  for (let k = 0; k <= BOUNDS_SAMPLES; k++) {
    probe.setTime((clip.duration * k) / BOUNDS_SAMPLES)
    model.updateMatrixWorld(true)
    expandBoundsByCurrentPose(proxies, bounds)
  }
  probe.stopAllAction()
  probe.uncacheRoot(model)
  return bounds
}

export const createBodyAnimation = (model, animations, proxies) => {
  const mixer = new AnimationMixer(model)
  const clipBounds = new Map()
  let currentAction = null

  const getClipBounds = (clip) => {
    if (!clipBounds.has(clip.name)) {
      clipBounds.set(clip.name, measureClipBounds(model, clip, proxies))
    }
    return clipBounds.get(clip.name)
  }

  const playClip = (name) => {
    const clip = animations.find((animation) => animation.name === name) ?? animations[0]
    const bounds = getClipBounds(clip)
    const action = mixer.clipAction(clip)
    action.reset().play()
    if (currentAction && currentAction !== action) {
      action.crossFadeFrom(currentAction, CROSSFADE_SECONDS, false)
    }
    currentAction = action
    mixer.update(0)
    model.updateMatrixWorld(true)
    return bounds
  }

  const advance = (dt) => {
    mixer.update(dt)
    model.updateMatrixWorld(true)
  }

  return { playClip, advance, mixer }
}
