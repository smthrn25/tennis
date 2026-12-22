// How the free foot travels in walking, running and sprinting: from lift-off to touch-down, 13 samples of
// [how far along the step (0 = lift-off, 1 = touch-down), ankle height in m, toe-down pitch in rad].
// Measured from CC0 human animations (Mesh2Motion: walk-relaxed, jog, run-female, sprint), left and right averaged.
const WALK = [[0,0.084,0.49],[0.014,0.094,0.467],[0.058,0.106,0.407],[0.133,0.115,0.336],[0.226,0.122,0.266],[0.339,0.126,0.19],[0.46,0.127,0.114],[0.578,0.124,0.042],[0.699,0.116,-0.034],[0.81,0.102,-0.108],[0.9,0.085,-0.175],[0.967,0.061,-0.238],[1,0.033,-0.289]];
const RUN = [[0,0.128,0.58],[-0.174,0.331,0.396],[-0.238,0.408,0.237],[-0.249,0.454,0.082],[-0.24,0.492,-0.055],[-0.086,0.486,-0.15],[0.31,0.401,0.202],[0.541,0.385,0.579],[0.736,0.331,0.452],[0.879,0.263,-0.05],[0.976,0.19,-0.428],[1.027,0.114,-0.668],[1,0.043,-0.644]];
const SPRINT = [[0,0.098,0.261],[-0.086,0.209,0.537],[-0.143,0.338,0.319],[-0.11,0.362,0.16],[0.01,0.367,0.094],[0.141,0.365,0.08],[0.31,0.351,0.17],[0.499,0.314,0.455],[0.727,0.268,0.34],[0.953,0.233,-0.151],[1.098,0.196,-0.56],[1.103,0.124,-0.815],[1,0.023,-0.917]];
const TAB = [[1.3, WALK], [3.6, RUN], [6.4, SPRINT]];
const at = (T, s, c) => { const x = Math.min(11.999, Math.max(0, s * 12)), i = x | 0; return T[i][c] + (T[i + 1][c] - T[i][c]) * (x - i); };
// s: 0..1 through the swing, v: speed in m/s -> [along, height, pitch]
export function swingFoot(s, v) {
  let i = v > TAB[1][0] ? 1 : 0; const k = Math.min(1, Math.max(0, (v - TAB[i][0]) / (TAB[i + 1][0] - TAB[i][0]))), a = TAB[i][1], b = TAB[i + 1][1];
  const r = [0, 1, 2].map(c => at(a, s, c) * (1 - k) + at(b, s, c) * k), e = s * s * s * s;
  r[1] -= e * (a[12][1] * (1 - k) + b[12][1] * k);      // lands flat on the ground
  return r;
}
