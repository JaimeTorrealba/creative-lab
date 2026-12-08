import {
  Data3DTexture,
  LinearFilter,
  RGBAFormat,
  RepeatWrapping,
  UnsignedByteType
} from 'three'

// Tileable gradient-noise fbm baked once into a 64³ RGBA texture. Four decorrelated channels
// let the flame, its breakup and the smoke each scroll their own pattern with one fetch.
const SIZE = 64
const CHANNELS = [
  { seed: 11, period: 4, octaves: 4 },
  { seed: 37, period: 4, octaves: 3 },
  { seed: 59, period: 8, octaves: 3 },
  { seed: 83, period: 4, octaves: 4 }
]

const hashLattice = (x, y, z, seed) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683)
  h = Math.imul(h ^ seed ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

const GRADIENTS = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]
]

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const wrap = (v, period) => ((v % period) + period) % period

const cornerContribution = (ix, iy, iz, fx, fy, fz, period, seed) => {
  const g = GRADIENTS[hashLattice(wrap(ix, period), wrap(iy, period), wrap(iz, period), seed) % 12]
  return g[0] * fx + g[1] * fy + g[2] * fz
}

const lerp = (a, b, t) => a + (b - a) * t

const periodicPerlin = (x, y, z, period, seed) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = x - ix
  const fy = y - iy
  const fz = z - iz
  const corner = (dx, dy, dz) =>
    cornerContribution(ix + dx, iy + dy, iz + dz, fx - dx, fy - dy, fz - dz, period, seed)
  const u = fade(fx)
  const v = fade(fy)
  const w = fade(fz)
  return lerp(
    lerp(lerp(corner(0, 0, 0), corner(1, 0, 0), u), lerp(corner(0, 1, 0), corner(1, 1, 0), u), v),
    lerp(lerp(corner(0, 0, 1), corner(1, 0, 1), u), lerp(corner(0, 1, 1), corner(1, 1, 1), u), v),
    w
  )
}

const periodicFbm = (x, y, z, { seed, period, octaves }) => {
  let sum = 0
  let amplitude = 1
  let frequency = 1
  for (let o = 0; o < octaves; o++) {
    const octavePeriod = period * frequency
    sum +=
      amplitude *
      periodicPerlin(x * frequency, y * frequency, z * frequency, octavePeriod, seed + o)
    amplitude *= 0.5
    frequency *= 2
  }
  return sum
}

const bakeChannel = (channel) => {
  const values = new Float32Array(SIZE * SIZE * SIZE)
  const scale = channel.period / SIZE
  let index = 0
  for (let z = 0; z < SIZE; z++) {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        values[index++] = periodicFbm(x * scale, y * scale, z * scale, channel)
      }
    }
  }
  return values
}

// fbm piles up around its mean; stretching the 2nd–98th percentile to 0..1 gives the shader
// thresholds real contrast to work with
const writeNormalized = (target, values, offset) => {
  const sorted = Float32Array.from(values).sort()
  const low = sorted[Math.floor(sorted.length * 0.02)]
  const high = sorted[Math.floor(sorted.length * 0.98)]
  const range = high - low || 1
  values.forEach((v, i) => {
    target[i * 4 + offset] = Math.round(Math.min(Math.max((v - low) / range, 0), 1) * 255)
  })
}

export const createNoiseVolume = () => {
  const data = new Uint8Array(SIZE * SIZE * SIZE * 4)
  CHANNELS.forEach((channel, offset) => writeNormalized(data, bakeChannel(channel), offset))

  const texture = new Data3DTexture(data, SIZE, SIZE, SIZE)
  texture.format = RGBAFormat
  texture.type = UnsignedByteType
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.wrapR = RepeatWrapping
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  return texture
}
