// Light "radius" is shown instead of decay: decay = MAX_DECAY - radius.
export const MAX_DECAY = 4

export const DEFAULT_SETTINGS = Object.freeze({
  smoothDepth: 1.3,
  depthThreshold: 0,
  displacementScale: 4,
  normalScale: 3,
  detailScale: 3,
  shadowIntensity: 0.86,
  shadowSoftness: 0.092,
  lightColor: '#e1ded1',
  brightness: 2.35,
  radius: MAX_DECAY - 1,
  elevation: 0.9,
  ambient: 0.3
})

export const SCENES = Object.freeze({
  rocks: {
    map: '/textures/floor_rocks/Ground_Wet_Rocks_001_basecolor.jpg',
    depth: '/textures/floor_rocks/Ground_Wet_Rocks_001_height.png',
    settings: {
      smoothDepth: 0.5,
      displacementScale: 0.35,
      normalScale: 1.5,
      detailScale: 1,
      shadowSoftness: 0.04,
      lightColor: '#ffe2c4',
      brightness: 3.5,
      elevation: 0.8,
      ambient: 0.15
    }
  },
  terrain: {
    map: '/textures/gaea/texture.png',
    depth: '/textures/gaea/height.png',
    settings: {
      smoothDepth: 0.5,
      displacementScale: 1.2,
      normalScale: 1.4,
      detailScale: 0.5,
      shadowIntensity: 0.8,
      shadowSoftness: 0.03,
      lightColor: '#fff1dc',
      brightness: 3.5,
      elevation: 0.8,
      ambient: 0.15
    }
  }
})

export const getSceneSettings = (sceneName) => ({
  ...DEFAULT_SETTINGS,
  ...SCENES[sceneName].settings
})
