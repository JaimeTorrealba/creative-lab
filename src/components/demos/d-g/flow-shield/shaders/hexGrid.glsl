const vec2 HEX_RATIO = vec2(1.0, 1.7320508);

// xy: offset from the nearest hex centre, zw: that hex's cell id
vec4 getHexCell(vec2 uv) {
  vec4 centers = floor(vec4(uv, uv - vec2(0.5, 1.0)) / HEX_RATIO.xyxy) + 0.5;
  vec4 offsets = vec4(uv - centers.xy * HEX_RATIO, uv - (centers.zw + 0.5) * HEX_RATIO);
  return dot(offsets.xy, offsets.xy) < dot(offsets.zw, offsets.zw)
    ? vec4(offsets.xy, centers.xy)
    : vec4(offsets.zw, centers.zw + 0.5);
}

float getHexEdgeDistance(vec2 offset) {
  offset = abs(offset);
  return 0.5 - max(dot(offset, normalize(HEX_RATIO)), offset.x);
}

float hashHexCell(vec2 cellId) {
  return fract(sin(dot(cellId, vec2(127.1, 311.7))) * 43758.5453);
}

// Cube-style planar projection: the dominant axis picks the face. seamMask fades the grid
// where two axes are nearly equal, hiding the discontinuity between faces.
vec2 getCubeFaceUv(vec3 dir, float seamWidth, out float faceId, out float seamMask) {
  vec3 a = abs(dir);
  float maxAxis = max(a.x, max(a.y, a.z));
  float midAxis = max(min(a.x, a.y), min(max(a.x, a.y), a.z));
  seamMask = smoothstep(0.0, seamWidth, maxAxis - midAxis);

  if (a.x >= maxAxis) {
    faceId = sign(dir.x);
    return dir.yz / a.x;
  }
  if (a.y >= maxAxis) {
    faceId = 2.0 * sign(dir.y);
    return dir.xz / a.y;
  }
  faceId = 3.0 * sign(dir.z);
  return dir.xy / a.z;
}
