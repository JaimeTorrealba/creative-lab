// One axis of the separable Gaussian (GPU Gems 2, 40.3.1). The first pass reads the colour
// image, the second the grey output of the first; luminance of a grey value is the value
// itself, so both passes share this shader.
#define MAX_RADIUS 7

uniform sampler2D uSource;
uniform vec2 uTexelStep;
uniform float uSigma;

varying vec2 vUv;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float sampleLuma(vec2 uv) {
  return dot(texture2D(uSource, uv).rgb, LUMA);
}

void main() {
  int radius = int(min(ceil(uSigma * 3.0), float(MAX_RADIUS)));
  float twoSigmaSq = 2.0 * uSigma * uSigma;

  float sum = sampleLuma(vUv);
  float weightSum = 1.0;

  for (int i = 1; i <= MAX_RADIUS; i++) {
    if (i > radius) break;
    float offset = float(i);
    float weight = exp(-offset * offset / twoSigmaSq);
    sum += weight * (sampleLuma(vUv + uTexelStep * offset) + sampleLuma(vUv - uTexelStep * offset));
    weightSum += 2.0 * weight;
  }

  float grey = sum / weightSum;
  gl_FragColor = vec4(vec3(grey), 1.0);
}
