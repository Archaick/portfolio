// gradient noise, each layer turned from the last, so that no grid shows through
export const NOISE = `
vec3 grad(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0; }
float noise(vec3 p){
  vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(o) dot(grad(i + o), f - o)
  float a = mix(mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
                mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
  return clamp(0.5 + 0.62 * a, 0.0, 1.0);
}
const mat3 TURN = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
float layers(vec3 p, int n){ float a = 0.5, s = 0.0; for (int i = 0; i < 8; i++) { if (i >= n) break; s += a * noise(p); p = TURN * p * 2.03 + 17.1; a *= 0.52; } return s; }
float fbm(vec3 p){ return layers(p, 6); }
`;
