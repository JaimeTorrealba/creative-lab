import { LinearFilter, LinearMipmapLinearFilter, TextureLoader } from 'three'

const loader = new TextureLoader()

// Mipmaps let the first blur pass read an averaged image when the resolution cap
// processes it below its native size, instead of skipping pixels and aliasing.
export const loadImageTexture = async (url) => {
  const texture = await loader.loadAsync(url)
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  return texture
}

export const loadFileTexture = async (file) => {
  const url = URL.createObjectURL(file)
  try {
    return await loadImageTexture(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

const isImageFile = (file) => Boolean(file?.type.startsWith('image/'))

export const pickImageFile = () =>
  new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true })
    input.addEventListener('cancel', () => resolve(null), { once: true })
    input.click()
  })

// Lets an image be dropped anywhere on the page. Returns the cleanup function.
export const listenForDroppedImages = (onImageFile) => {
  const handleDragOver = (event) => event.preventDefault()
  const handleDrop = (event) => {
    event.preventDefault()
    const file = event.dataTransfer?.files?.[0]
    if (isImageFile(file)) onImageFile(file)
  }

  window.addEventListener('dragover', handleDragOver)
  window.addEventListener('drop', handleDrop)

  return () => {
    window.removeEventListener('dragover', handleDragOver)
    window.removeEventListener('drop', handleDrop)
  }
}
