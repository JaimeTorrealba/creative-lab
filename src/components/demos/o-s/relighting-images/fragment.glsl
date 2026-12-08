#define SHADOW_STEPS 12
#define MIN_LIGHT_ANGLE 0.15
#define SOFTNESS_GROWTH 3.0
#define DETAIL_GAIN 4.0
#define DETAIL_LOD 3.0
#define DETAIL_STEP_TEXELS 8.0
#define GRADIENT_TEXELS 3.0
#define RECIPROCAL_PI 0.3183098861837907

uniform sampler2D uMap;
uniform sampler2D uDepthMap;
uniform sampler2D uSmoothDepth;
uniform vec2 uViewSize;
uniform vec3 uLightPosition;
uniform vec3 uLightColor;
uniform float uLightIntensity;
uniform float uLightDecay;
uniform vec3 uAmbientColor;
uniform float uAmbientIntensity;
uniform float uDisplacementScale;
uniform float uNormalScale;
uniform float uDetailScale;
uniform float uShadowIntensity;
uniform float uShadowSoftness;
uniform float uDepthThreshold;
uniform int uDebugView;

varying vec2 vScreenUv;

// Fraction of the image visible on each axis so it covers the screen like CSS `cover`.
vec2 getCoverScale() {
  float viewAspect = uViewSize.x / uViewSize.y;
  vec2 mapSize = vec2(textureSize(uMap, 0));
  float imageAspect = mapSize.x / mapSize.y;
  return imageAspect > viewAspect
    ? vec2(viewAspect / imageAspect, 1.0)
    : vec2(1.0, imageAspect / viewAspect);
}

vec2 getDepthGradient(vec2 imageUv, vec2 stepUv) {
  float left = texture(uSmoothDepth, imageUv - vec2(stepUv.x, 0.0)).r;
  float right = texture(uSmoothDepth, imageUv + vec2(stepUv.x, 0.0)).r;
  float bottom = texture(uSmoothDepth, imageUv - vec2(0.0, stepUv.y)).r;
  float top = texture(uSmoothDepth, imageUv + vec2(0.0, stepUv.y)).r;
  return vec2(right - left, top - bottom) * 0.5;
}

float getBlurredLuminance(vec2 imageUv) {
  vec3 color = textureLod(uMap, imageUv, DETAIL_LOD).rgb;
  return dot(color, vec3(0.2126, 0.7152, 0.0722));
}

vec2 getDetailGradient(vec2 imageUv, vec2 stepUv) {
  float left = getBlurredLuminance(imageUv - vec2(stepUv.x, 0.0));
  float right = getBlurredLuminance(imageUv + vec2(stepUv.x, 0.0));
  float bottom = getBlurredLuminance(imageUv - vec2(0.0, stepUv.y));
  float top = getBlurredLuminance(imageUv + vec2(0.0, stepUv.y));
  return vec2(right - left, top - bottom) * 0.5;
}

vec3 getSurfaceNormal(vec2 imageUv, vec2 coverScale) {
  vec2 depthStep = GRADIENT_TEXELS / vec2(textureSize(uSmoothDepth, 0));
  vec2 slope = getDepthGradient(imageUv, depthStep) * coverScale / (depthStep * uViewSize);
  slope *= uDisplacementScale * uNormalScale;

  vec2 detailStep = DETAIL_STEP_TEXELS / vec2(textureSize(uMap, 0));
  vec2 detail = getDetailGradient(imageUv, detailStep) * uDetailScale * DETAIL_GAIN;

  return normalize(vec3(-slope - detail, 1.0));
}

// Screen-space ray march over the depth map from the surface towards the light.
float getShadowFactor(vec2 imageUv, float depth, vec2 worldXY, vec2 coverScale) {
  vec3 surfacePosition = vec3(worldXY, (depth - 1.0) * uDisplacementScale);
  vec3 surfaceToLight = uLightPosition - surfacePosition;
  vec3 lightDirection = surfaceToLight / max(length(surfaceToLight), 0.001);
  float surfaceDepth = texture(uSmoothDepth, imageUv).r;
  float remainingDepth = 1.0 - surfaceDepth;

  vec2 rayOffset = lightDirection.xy / max(lightDirection.z, MIN_LIGHT_ANGLE);
  rayOffset *= uDisplacementScale * coverScale / uViewSize * remainingDepth;

  float maxOcclusion = 0.0;
  for (int i = 0; i < SHADOW_STEPS; i++) {
    float rayProgress = float(i + 1) / float(SHADOW_STEPS);
    float rayDepth = surfaceDepth + remainingDepth * rayProgress;
    float blockerDepth = texture(uSmoothDepth, imageUv + rayOffset * rayProgress).r;
    float softness = uShadowSoftness * (rayProgress * SOFTNESS_GROWTH + 1.0);
    maxOcclusion = max(maxOcclusion, clamp((blockerDepth - rayDepth) / softness, 0.0, 1.0));
  }

  float lightFacing = lightDirection.z > 0.0 ? 1.0 : 0.0;
  return 1.0 - maxOcclusion * uShadowIntensity * lightFacing;
}

// Lambert term of three's Phong model for one point light with physical distance falloff.
vec3 getPointLightIrradiance(vec3 normal, vec2 worldXY) {
  vec3 surfaceToLight = uLightPosition - vec3(worldXY, 0.0);
  float distanceToLight = length(surfaceToLight);
  float falloff = 1.0 / max(pow(distanceToLight, uLightDecay), 0.01);
  float dotNL = clamp(dot(normal, surfaceToLight / distanceToLight), 0.0, 1.0);
  return dotNL * uLightColor * uLightIntensity * falloff;
}

vec3 getDebugColor(float depth, vec3 normal, vec3 diffuse, float shadow) {
  if (uDebugView == 1) return vec3(depth);
  if (uDebugView == 2) return normal * 0.5 + 0.5;
  if (uDebugView == 3) return diffuse;
  return vec3(shadow);
}

void main() {
  vec2 coverScale = getCoverScale();
  vec2 imageUv = (vScreenUv - 0.5) * coverScale + 0.5;
  vec2 worldXY = (vScreenUv - 0.5) * uViewSize;

  float depth = texture(uDepthMap, imageUv).r;
  vec3 diffuse = texture(uMap, imageUv).rgb * step(uDepthThreshold, depth);
  vec3 normal = getSurfaceNormal(imageUv, coverScale);
  float shadow = getShadowFactor(imageUv, depth, worldXY, coverScale);

  vec3 directLight = getPointLightIrradiance(normal, worldXY) * shadow;
  vec3 ambientLight = uAmbientColor * uAmbientIntensity;
  vec3 color = (directLight + ambientLight) * diffuse * RECIPROCAL_PI;

  if (uDebugView > 0) color = getDebugColor(depth, normal, diffuse, shadow);

  gl_FragColor = vec4(color, 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
