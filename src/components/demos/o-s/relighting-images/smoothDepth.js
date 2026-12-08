import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat } from 'three'

const WORKING_WIDTH = 1024
const BAND_TOLERANCE = 1.5 / 255
const FINAL_SMOOTH_RADIUS = 2

const blurRowsIntoColumns = (source, target, { width, height, radius }) => {
  const span = radius * 2 + 1
  for (let row = 0; row < height; row++) {
    const offset = row * width
    let sum = source[offset] * radius
    for (let column = 0; column <= radius; column++) {
      sum += source[offset + Math.min(column, width - 1)]
    }
    for (let column = 0; column < width; column++) {
      target[column * height + row] = sum / span
      sum -= source[offset + Math.max(column - radius, 0)]
      sum += source[offset + Math.min(column + radius + 1, width - 1)]
    }
  }
}

// Two transposing passes: rows → columns, then columns → rows back into `values`.
const boxBlur = ({ values, width, height }, radius) => {
  if (radius < 1) return
  const transposed = new Float32Array(values.length)
  blurRowsIntoColumns(values, transposed, { width, height, radius })
  blurRowsIntoColumns(transposed, values, { width: height, height: width, radius })
}

// Blur away the 8-bit steps but never move a value more than ~1.5 levels from the original,
// so real depth edges survive.
const smoothDepthBands = (field, radius) => {
  const original = field.values.slice()
  boxBlur(field, radius)
  for (let i = 0; i < field.values.length; i++) {
    const clamped = Math.max(field.values[i], original[i] - BAND_TOLERANCE)
    field.values[i] = Math.min(clamped, original[i] + BAND_TOLERANCE)
  }
  boxBlur(field, FINAL_SMOOTH_RADIUS)
}

const readDepthValues = (image, context) => {
  const scale = Math.min(1, WORKING_WIDTH / image.width)
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  context.canvas.width = width
  context.canvas.height = height
  // Flip so row 0 is the bottom of the image, matching texture uv space.
  context.setTransform(1, 0, 0, -1, 0, height)
  context.drawImage(image, 0, 0, width, height)

  const { data } = context.getImageData(0, 0, width, height)
  const values = new Float32Array(width * height)
  for (let i = 0; i < values.length; i++) values[i] = data[i * 4] / 255
  return { values, width, height }
}

const toHalfFloats = (values) => {
  const halfFloats = new Uint16Array(values.length)
  for (let i = 0; i < values.length; i++) halfFloats[i] = DataUtils.toHalfFloat(values[i])
  return halfFloats
}

export const createSmoothDepthMap = () => {
  const texture = new DataTexture(
    new Uint16Array([DataUtils.toHalfFloat(0.5)]),
    1,
    1,
    RedFormat,
    HalfFloatType
  )
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  // Rows are 2 bytes per texel; the default 4-byte alignment skews odd widths.
  texture.unpackAlignment = 2
  texture.needsUpdate = true

  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  const bakeSmoothDepth = (image, smoothPercent) => {
    const field = readDepthValues(image, context)
    smoothDepthBands(field, Math.round((smoothPercent / 100) * field.width))

    // A size change needs a fresh GPU texture, so drop the old one first.
    texture.dispose()
    texture.image = { data: toHalfFloats(field.values), width: field.width, height: field.height }
    texture.needsUpdate = true
  }

  return { texture, bakeSmoothDepth }
}
