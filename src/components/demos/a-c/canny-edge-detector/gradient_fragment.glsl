// Gradient pass (GPU Gems 2, 40.3.1). Output layout follows the chapter's
// { dx, dy, mag, direct } texel. Sobel is divided by 8 so dx/dy are per-pixel derivatives.
uniform sampler2D uBlurred;
uniform vec2 uTexel;

varying vec2 vUv;

float greyAt(float x, float y) {
  return texture2D(uBlurred, vUv + uTexel * vec2(x, y)).r;
}

void main() {
  float tl = greyAt(-1.0, 1.0);
  float t = greyAt(0.0, 1.0);
  float tr = greyAt(1.0, 1.0);
  float l = greyAt(-1.0, 0.0);
  float r = greyAt(1.0, 0.0);
  float bl = greyAt(-1.0, -1.0);
  float b = greyAt(0.0, -1.0);
  float br = greyAt(1.0, -1.0);

  float dx = ((tr + 2.0 * r + br) - (tl + 2.0 * l + bl)) / 8.0;
  float dy = ((tl + 2.0 * t + tr) - (bl + 2.0 * b + br)) / 8.0;
  float magnitude = length(vec2(dx, dy));
  float direction = atan(dy, dx);

  gl_FragColor = vec4(dx, dy, magnitude, direction);
}
