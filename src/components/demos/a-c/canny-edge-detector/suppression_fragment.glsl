// Non-maximum suppression + threshold, a port of the chapter's CannySearch (Example 40-2).
// The printed listing samples fptexCoord + offset for both neighbours; the backward
// neighbour is meant to be the opposite side, so it is sampled at - offset here.
uniform sampler2D uGradient;
uniform vec2 uTexel;
uniform float uThreshold;

varying vec2 vUv;

// Scales a unit gradient so rounding snaps it to one of the eight 3x3 neighbours.
const float ALPHA = 0.5 / sin(3.14159 / 8.0);

void main() {
  vec4 magdir = texture2D(uGradient, vUv);
  float magnitude = magdir.z;

  if (magnitude < uThreshold || magnitude <= 0.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 offset = floor(magdir.xy / magnitude * ALPHA + 0.5) * uTexel;
  float forward = texture2D(uGradient, vUv + offset).z;
  float backward = texture2D(uGradient, vUv - offset).z;

  float edge = forward > magnitude || backward > magnitude ? 0.0 : 1.0;
  gl_FragColor = vec4(vec3(edge), 1.0);
}
