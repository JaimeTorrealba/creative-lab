varying vec3 vObjPos;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vObjPos = position;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = cameraPosition - worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
