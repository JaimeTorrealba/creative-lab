// Fits the edge map inside the screen (contain) and colours it.
uniform sampler2D uEdges;
uniform float uImageAspect;
uniform float uScreenAspect;
uniform vec3 uEdgeColor;
uniform vec3 uBackgroundColor;

varying vec2 vUv;

void main() {
  vec2 scale = uScreenAspect > uImageAspect
    ? vec2(uScreenAspect / uImageAspect, 1.0)
    : vec2(1.0, uImageAspect / uScreenAspect);
  vec2 uv = (vUv - 0.5) * scale + 0.5;

  bool outside = any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)));
  float edge = outside ? 0.0 : texture2D(uEdges, uv).r;

  gl_FragColor = vec4(mix(uBackgroundColor, uEdgeColor, edge), 1.0);
  #include <colorspace_fragment>
}
