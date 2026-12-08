const ATTACK_RATE = 18
const RELEASE_RATE = 2.5
const FLOOR_ADAPT_RATE = 0.5
const BREATH_RANGE = 0.12

const readRms = (analyser, samples) => {
  analyser.getFloatTimeDomainData(samples)
  let sum = 0
  for (const sample of samples) sum += sample * sample
  return Math.sqrt(sum / samples.length)
}

// Blowing into the mic: loudness above an adaptive room-noise floor becomes a 0..1 breath
// level with a fast attack and a slow release, so a puff flares the fire and it settles back.
export const createBreathSensor = () => {
  let stream = null
  let context = null
  let analyser = null
  let samples = null
  let noiseFloor = 0.01
  let level = 0

  const start = async () => {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    })
    context = new AudioContext()
    analyser = context.createAnalyser()
    analyser.fftSize = 1024
    context.createMediaStreamSource(stream).connect(analyser)
    samples = new Float32Array(analyser.fftSize)
  }

  const stop = () => {
    stream?.getTracks().forEach((track) => track.stop())
    context?.close()
    stream = context = analyser = null
  }

  const getTargetLevel = (dt) => {
    if (!analyser) return 0
    const rms = readRms(analyser, samples)
    if (rms < noiseFloor * 1.5) {
      noiseFloor += (rms - noiseFloor) * Math.min(1, dt * FLOOR_ADAPT_RATE)
    }
    return Math.min(Math.max((rms - noiseFloor * 2) / BREATH_RANGE, 0), 1)
  }

  const update = (dt) => {
    const target = getTargetLevel(dt)
    const rate = target > level ? ATTACK_RATE : RELEASE_RATE
    level += (target - level) * (1 - Math.exp(-dt * rate))
    return level
  }

  return { start, stop, update }
}
