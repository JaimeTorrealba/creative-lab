varying vec2 vScreenUv;

void main() {
  vScreenUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
