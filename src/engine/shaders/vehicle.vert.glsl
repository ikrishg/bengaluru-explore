attribute vec4 aColour; // and how much it glows. Red below 0 means the paint of this vehicle
attribute vec3 aSheet; // where in the painted sides, and in which of them. Below 0 where nothing is painted
varying vec3 vWorld, vNormal, vColour, vSheet;
varying float vGlow, vRests;

void main() {
  float centimetres = fract(instanceMatrix[3].y * 10.0 + 0.0005) * 0.1; // see traffic.js
  vec3 p = position;
  // people: legs and arms swing as they go. -1 and -2 are the legs, -3 and -4 the arms on the same sides
  if (aColour.a < 0.0 && centimetres > 0.025) {
    float stride = sin((instanceMatrix[3].x + instanceMatrix[3].z) * 4.4),
      side = mod(-aColour.a + 0.5, 2.0) > 1.0 ? 1.0 : -1.0;
    p.x += aColour.a > -2.5 ? max(0.0, 0.9 - p.y) * 0.42 * stride * side : max(0.0, 1.38 - p.y) * -0.4 * stride * side;
  }
  vec4 point = instanceMatrix * vec4(p, 1.0);
  vWorld = point.xyz;
  vNormal = mat3(instanceMatrix) * normal;
  vColour = aColour.r < 0.0 ? instanceColor : aColour.rgb;
  vRests = centimetres < 0.025 ? 1.0 : 0.0; // see traffic.js
  vGlow = max(aColour.a, 0.0);
  vSheet = aSheet;
  // where a bus goes: one of several boards
  if (vGlow > 0.7 && aSheet.x >= 0.0) vSheet.y += floor(fract(dot(instanceColor, vec3(91.7, 53.3, 27.1))) * BOARDS) / 16.0;
  gl_Position = projectionMatrix * viewMatrix * point;
}
