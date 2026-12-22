import {
  BufferAttribute, BufferGeometry, Camera, DoubleSide, HalfFloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, Scene, ShaderMaterial, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from 'three';
import { SLAB } from './layout';

/*
 * How much of the sky each place can see. Worked out once, from the model seen
 * from above: at four heights over every spot, how high the roofs around it
 * stand. That is the soft dark between homes, under a porch and at the foot of
 * a tree, and it costs one look at a picture for each dot drawn.
 */
/** The four heights, in metres. */
const AT = [0.1, 1.6, 3.2, 5] as const;
const TOP = 16;
/** Corner and size of the picture on the ground, for the shaders. */
export const GROUND = new Vector4(SLAB.x0, SLAB.z1, 1 / (SLAB.x1 - SLAB.x0), 1 / (SLAB.z1 - SLAB.z0));

/** For the shaders: `seen` and `ground` are the picture and its place; `n` is the way the surface looks. */
export const SEEN = `
  uniform sampler2D seen;
  uniform vec4 ground;
  vec2 onGround(vec2 p) { return vec2(p.x - ground.x, ground.y - p.y) * ground.zw; }
  float skySeen(vec3 p, vec3 n) {
    // a step out from the wall, or it would only see itself
    vec3 q = p + n * vec3(0.9, 0.5, 0.9);
    vec4 s = texture2D(seen, onGround(q.xz));
    float a = mix(s.r, s.g, clamp((q.y - ${AT[0]}) / ${AT[1] - AT[0]}, 0.0, 1.0));
    a = mix(a, s.b, clamp((q.y - ${AT[1]}) / ${(AT[2] - AT[1]).toFixed(1)}, 0.0, 1.0));
    a = mix(a, s.a, clamp((q.y - ${AT[2]}) / ${(AT[3] - AT[2]).toFixed(1)}, 0.0, 1.0));
    return p.y < -0.1 ? 1.0 : mix(a, 1.0, clamp((q.y - 5.0) / 4.0, 0.0, 1.0));
  }`;

export function skylight(renderer: WebGLRenderer, solids: Mesh[], leaves: Mesh[], size: number): { texture: Texture; dispose(): void } {
  const above = new OrthographicCamera((SLAB.x0 - SLAB.x1) / 2, (SLAB.x1 - SLAB.x0) / 2, (SLAB.z1 - SLAB.z0) / 2, (SLAB.z0 - SLAB.z1) / 2, 1, 60);
  above.position.set((SLAB.x0 + SLAB.x1) / 2, 40, (SLAB.z0 + SLAB.z1) / 2);
  above.up.set(0, 0, -1);
  above.lookAt(above.position.x, 0, above.position.z);

  const height = new ShaderMaterial({
    side: DoubleSide,
    vertexShader: 'varying float high; void main() { high = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float high; void main() { gl_FragColor = vec4(clamp(high / ${TOP}.0, 0.0, 1.0), 0.0, 0.0, 1.0); }`,
  });
  const from = (meshes: Mesh[], side: number) => {
    const scene = new Scene();
    for (const m of meshes) scene.add(new Mesh(m.geometry, height));
    const target = new WebGLRenderTarget(side, side, { minFilter: NearestFilter, magFilter: NearestFilter, type: HalfFloatType });
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, above);
    return target;
  };
  const roofs = from(solids, size);
  const crowns = from(leaves, 256);

  const out = new WebGLRenderTarget(size, size, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const look = new ShaderMaterial({
    depthTest: false,
    uniforms: { roofs: { value: roofs.texture }, crowns: { value: crowns.texture }, metre: { value: new Vector4(GROUND.z, GROUND.w, 0, 0) } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 at; uniform sampler2D roofs; uniform sampler2D crowns; uniform vec4 metre;
      void main() {
        const vec4 levels = vec4(${AT.map((h) => h.toFixed(1)).join(', ')});
        // turned a little from dot to dot, which trades bands for fine grain
        float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        vec4 open = vec4(0.0);
        float shade = 0.0;
        for (int i = 0; i < 16; i++) {
          float a = (float(i) + turn) * 0.39269908;
          vec2 way = vec2(cos(a), sin(a)) * metre.xy;
          vec4 rise = vec4(0.0);
          float far = 0.25;
          for (int k = 0; k < 11; k++) {
            float high = texture2D(roofs, at + way * far).r * ${TOP}.0;
            rise = max(rise, (high - levels) / far);
            far *= 1.5;
          }
          // the sky above the highest thing this way, the part overhead counting most
          open += 1.0 / (1.0 + rise * rise);
          shade += step(0.1, texture2D(crowns, at + way * (0.6 + 2.6 * fract(float(i) * 0.618 + turn))).r);
        }
        open /= 16.0;
        // under a roof the light still comes in from the side
        open = max(open, 0.2);
        gl_FragColor = open * (1.0 - vec4(0.62, 0.55, 0.45, 0.2) * shade / 16.0);
      }`,
  });
  const sheet = new BufferGeometry();
  sheet.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const page = new Mesh(sheet, look);
  page.frustumCulled = false;
  const scene = new Scene();
  scene.add(page);
  renderer.setRenderTarget(out);
  renderer.render(scene, new Camera());
  renderer.setRenderTarget(null);
  roofs.dispose();
  crowns.dispose();
  height.dispose();
  look.dispose();
  sheet.dispose();
  return { texture: out.texture, dispose: () => out.dispose() };
}
