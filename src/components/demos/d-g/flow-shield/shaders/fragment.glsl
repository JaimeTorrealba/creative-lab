#define MAX_HITS 8

uniform float uTime;
uniform vec3 uColor;
uniform vec3 uDamageColor;
uniform float uLife;
uniform float uIntensity;
uniform float uBackFace;

uniform float uFresnelPower;
uniform float uFresnelStrength;

uniform float uHexScale;
uniform float uHexWidth;
uniform float uHexStrength;
uniform float uHexFlicker;
uniform float uSeamFade;

uniform float uFlowScale;
uniform float uFlowSpeed;
uniform float uFlowStrength;

uniform float uNoiseScale;
uniform float uReveal;
uniform float uNoiseEdgeWidth;

uniform vec3 uHitPos[MAX_HITS];
uniform float uHitTime[MAX_HITS];
uniform float uHitRingSpeed;
uniform float uHitMaxRadius;
uniform float uHitRingWidth;
uniform float uHitDuration;

varying vec3 vObjPos;
varying vec3 vNormal;
varying vec3 vViewDir;

#include '../../../../shaders/SHARED/simplexNoise3D.glsl';

#include './hexGrid.glsl';

float getRevealMask() {
  float revealNoise = simplexNoise3d(vObjPos * uNoiseScale) * 0.5 + 0.5;
  float threshold = uReveal * (1.0 + uNoiseEdgeWidth);
  return 1.0 - smoothstep(threshold - uNoiseEdgeWidth, threshold, revealNoise);
}

float getFresnel() {
  vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  float facing = clamp(dot(normal, normalize(vViewDir)), 0.0, 1.0);
  return pow(1.0 - facing, uFresnelPower) * uFresnelStrength;
}

float getFlowEnergy(float t) {
  float flowA = simplexNoise3d(vObjPos * uFlowScale + vec3(t, t * 0.6, t * 0.4));
  float flowB = simplexNoise3d(vObjPos * uFlowScale * 2.1 - vec3(t * 0.5, t * 0.8, -t * 0.3));
  return (flowA * 0.6 + flowB * 0.4) * 0.5 + 0.5;
}

// x: line intensity, y: cell fill pulse
vec2 getHexGrid(vec3 dir) {
  float faceId;
  float seamMask;
  vec2 faceUv = getCubeFaceUv(dir, uSeamFade, faceId, seamMask) * uHexScale;
  vec4 cell = getHexCell(faceUv);
  float edgeDistance = getHexEdgeDistance(cell.xy);
  float aa = fwidth(edgeDistance);
  float line = 1.0 - smoothstep(uHexWidth, uHexWidth + aa, edgeDistance);

  float seed = hashHexCell(cell.zw + faceId * 17.0);
  float pulse = sin(uTime * (0.6 + seed * 2.4) + seed * 6.2831) * 0.5 + 0.5;
  float fill = pow(pulse, 12.0) * uHexFlicker;
  return vec2(line, fill) * seamMask;
}

// x: expanding rings, y: flash at the impact point
vec2 getHitRings(vec3 dir) {
  vec2 hits = vec2(0.0);
  for (int i = 0; i < MAX_HITS; i++) {
    float elapsed = uTime - uHitTime[i];
    if (elapsed < 0.0 || elapsed > uHitDuration) continue;

    float dist = acos(clamp(dot(dir, normalize(uHitPos[i])), -1.0, 1.0));
    float ringRadius = min(elapsed * uHitRingSpeed, uHitMaxRadius);
    float noiseOffset = simplexNoise3d(dir * 5.0 + float(i) * 3.7) * 0.06;
    float ring = smoothstep(uHitRingWidth, 0.0, abs(dist + noiseOffset - ringRadius));
    float fade = 1.0 - smoothstep(uHitDuration * 0.3, uHitDuration, elapsed);

    hits.x += ring * fade;
    hits.y += exp(-dist * 9.0) * exp(-elapsed * 5.0);
  }
  return hits;
}

float getLowLifeFlicker() {
  float lowLife = 1.0 - smoothstep(0.0, 0.35, uLife);
  float stutter = step(0.55, fract(sin(floor(uTime * 14.0) * 91.31) * 437.58));
  return 1.0 - lowLife * stutter * 0.55;
}

void main() {
  float revealMask = getRevealMask();
  if (revealMask < 0.001) discard;
  float revealEdge = revealMask * (1.0 - revealMask) * 4.0;

  vec3 dir = normalize(vObjPos);
  float energy = getFlowEnergy(uTime * uFlowSpeed);
  vec2 hex = getHexGrid(dir);
  vec2 hits = getHitRings(dir);

  float hexGlow = (hex.x * (0.25 + energy * 1.5) + hex.y) * uHexStrength;
  float flowGlow = smoothstep(0.5, 1.0, energy) * uFlowStrength;
  float glow = getFresnel() + hexGlow + flowGlow + 0.03;

  vec3 baseColor = mix(uDamageColor, uColor, uLife);
  vec3 hotColor = mix(baseColor, vec3(1.0), 0.55);

  vec3 color = baseColor * glow;
  color += hotColor * (hits.x * (0.6 + hex.x * 2.5) + hits.y * 2.0);
  color += hotColor * revealEdge * 2.5;
  color *= uIntensity * getLowLifeFlicker() * (gl_FrontFacing ? 1.0 : uBackFace);

  gl_FragColor = vec4(color * revealMask, 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
