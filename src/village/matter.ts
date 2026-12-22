import { AddEquation, Color, CustomBlending, DoubleSide, MeshLambertMaterial, OneFactor, Vector3, Vector4, ZeroFactor, type Texture } from 'three';
import { SEEN } from './skylight';

/*
 * How the village's surfaces take the light: three's own Lambert, with what the
 * walk through the village showed added to it. Each kind of thing gets only the
 * work it needs: the ground knows nothing of rust.
 */
export type Kind = 'solid' | 'roof' | 'ground' | 'road' | 'opening' | 'leaf' | 'photo-leaf' | 'net' | 'bark';

/** What the scene changes from hour to hour, shared by every material. */
export const shared = () => ({
  /** how bright the mosque is lit */
  power: { value: 0 },
  /** the chosen building's place and light, then those of the one chosen before, as it goes dark */
  lit: { value: new Vector4(-1, 0, -1, 0) },
  dark: { value: 1 },
  /** where the sun (or moon) stands, and how strongly it glints */
  sun: { value: new Vector3(0, 1, 0) },
  glint: { value: 0 },
  /** what glass and bare zinc throw back */
  sky: { value: new Color('#bcd4ea') },
  seen: { value: null as Texture | null },
  land: { value: null as Texture | null },
  chance: { value: null as Texture | null },
  ground: { value: new Vector4() },
  /** how far each tree has faded, to give a view of the home behind it */
  gone: { value: null as Texture | null },
});
export type Shared = ReturnType<typeof shared>;

/** For any shader: colour and light of a corner. */
export const GLOW = 'attribute vec4 tone;\nuniform float power;\nuniform vec4 lit;\nvarying float vPower;';
export const GLOW_AT = 'float home = floor(tone.a * 255.0 + 0.5) - 1.0;\nvPower = home < -0.5 ? 0.0 : home < 0.5 ? power : abs(home - lit.x) < 0.5 ? lit.y : abs(home - lit.z) < 0.5 ? lit.w : 0.0;';

const HEAD = `
  varying float vPower; varying float vHome; varying vec3 vPlace; varying vec3 vUp; varying vec3 vTone;
  uniform float dark; uniform vec3 sun; uniform float glint; uniform vec3 sky; uniform sampler2D chance; varying float vGone;
  ${SEEN}
  // smooth chance, a new value every unit; the picture's smaller copies settle it to an even grey far away
  float noise(vec2 p) { vec2 i = floor(p); vec2 f = p - i; return texture2D(chance, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
  // two turned layers of it, which hides the squares it is made of
  float cloud(vec2 p) { return noise(p) * 0.6 + noise(vec2(p.x * 1.6 + p.y * 1.2, p.y * 1.6 - p.x * 1.2) + 17.0) * 0.4; }
  float once(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
`;

/** What the rain does: walls darker where they meet the ground, splashed with earth, streaked from the top, green where they stay damp. */
const WALL = `
  if (abs(up.y) < 0.6 && vPlace.y > -0.02) {
    float across = dot(vPlace.xz, vec2(-up.z, up.x));
    float own = vHome > 0.5 ? 1.0 : 0.25;
    float low = vPlace.y - noise(vec2(across * 2.6, vHome)) * 0.5;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.145, 0.095), own * 0.55 * (1.0 - smoothstep(0.05, 0.55, low)));
    float streak = smoothstep(0.5, 0.85, noise(vec2(across * 4.0, vPlace.y * 0.35 + vHome * 7.0))) * smoothstep(0.7, 2.4, vPlace.y);
    float damp = smoothstep(0.55, 0.8, noise(vec2(across * 0.7 + 31.0, vPlace.y * 0.8 + vHome * 3.0)));
    diffuseColor.rgb *= 1.0 - own * 0.42 * streak;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.76, 0.62), own * damp * 0.7);
  }`;
/** Zinc sheets: each a little different, rust running down them from the laps and the ridge, more on some homes than on others. */
const ZINC = `
  float bare = 0.0;
  if (up.y > 0.45 && up.y < 0.995) {
    vec2 down = normalize(up.xz);
    float a = dot(vPlace.xz, vec2(-down.y, down.x));
    float d = dot(vPlace.xz, down);
    float sheet = floor(a / 0.8);
    float row = d / 1.9 + once(sheet + vHome) * 0.12;
    float each = once(sheet * 3.7 + floor(row) * 11.3 + vHome);
    diffuseColor.rgb *= 0.86 + each * 0.26;
    float lap = 1.0 - smoothstep(0.0, 0.16, fract(row));
    float worn = once(vHome * 1.37);
    float runs = noise(vec2(a * 6.0, d * 0.55 + vHome * 5.0));
    float patches = noise(vec2(a * 0.6, d * 0.45) + vHome * 3.7);
    float rust = smoothstep(0.56, 0.84, patches * 0.55 + runs * 0.42 + lap * 0.16 + worn * 0.3 - 0.13 + (each > 0.86 ? 0.12 : 0.0));
    float fine = noise(vec2(a * 14.0, d * 5.0));
    float level = 0.45 + 0.9 * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17, 0.075, 0.042), vec3(0.36, 0.165, 0.075), fine) * level * 1.5, rust * 0.78);
    // soot and dust gather, washed down
    diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(0.45, 0.9, noise(vec2(a * 1.7 + 9.0, d * 0.3)));
    // the shadow under each row's edge
    diffuseColor.rgb *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.025 + fwidth(row), fract(row)));
    bare = 1.0 - rust * 0.85;
  }`;
const LAND = `
  vec4 lie = texture2D(land, onGround(vPlace.xz));
  vec2 q = vPlace.xz;
  float broad = cloud(q * 0.4); float mid = cloud(q * 1.7 + 40.0); float fine = cloud(q * 8.0); float dust = noise(q * 31.0);
  float grass = smoothstep(0.4, 0.58, lie.r + (broad - 0.5) * 0.34 + (mid - 0.5) * 0.4 + (fine - 0.5) * 0.26);
  float grain = dot(texture2D(map, q / 3.1).rgb, vec3(0.333)) * 0.62 + dot(texture2D(map, q.yx / 7.7 + 0.37).rgb, vec3(0.333)) * 0.5;
  vec3 earth = mix(vec3(0.215, 0.16, 0.108), vec3(0.4, 0.325, 0.235), clamp(lie.g * 0.95 + (broad - 0.5) * 0.7 + (dust - 0.5) * 0.25, 0.0, 1.0)) * grain * grain;
  // stones, where there is rubble
  earth = mix(earth, vec3(0.42, 0.4, 0.36) * (0.6 + 0.7 * dust), smoothstep(0.66, 0.9, cloud(q * 6.5 + 7.0) * 0.75 + lie.b * 0.36) * 0.55);
  vec3 blades = mix(vec3(0.075, 0.11, 0.028), vec3(0.23, 0.225, 0.075), clamp(mid * 0.55 + broad * 0.55 - 0.05, 0.0, 1.0)) * (0.55 + 0.5 * dust + 0.45 * fine);
  diffuseColor.rgb = mix(earth, blades, grass * 0.93);`;
const ROAD = `
  float old = cloud(vPlace.xz * 0.5 + 11.0); float grit = cloud(vPlace.xz * 7.0);
  diffuseColor.rgb *= 0.82 + 0.3 * old;
  // earth carried on to it, and the black of old rain
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.235, 0.165), 0.34 * smoothstep(0.4, 0.85, old * 0.75 + grit * 0.3));
  diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(0.6, 0.85, noise(vPlace.xz * vec2(1.3, 1.9) + 70.0));`;
const LEAF = `
  {
    // smaller copies of a cut-out picture lose their thin parts; give them back
    vec2 step = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv)));
    diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.22 * max(0.0, log2(max(step.x, step.y) * 512.0))));
    diffuseColor.a *= 1.0 - vGone;
  }`;

export function matter(kind: Kind, map: Texture | null, with_: Shared) {
  const leaf = kind === 'leaf' || kind === 'photo-leaf';
  // a tree's corners carry the tree's own number, not a home's
  const plant = leaf || kind === 'bark';
  const bumpy = kind === 'roof' || kind === 'solid';
  const material = new MeshLambertMaterial({
    map,
    ...(bumpy && map && { bumpMap: map, bumpScale: kind === 'roof' ? 1.6 : 1 }),
    // soft-edged leaves for the price of hard ones; the canvas behind the model stays see-through
    ...(leaf && { alphaTest: 0.42, alphaToCoverage: true, side: DoubleSide, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor }),
    ...(kind === 'net' && { transparent: true, depthWrite: false, side: DoubleSide }),
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, with_);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLOW}\nvarying vec3 vPlace;\nvarying vec3 vUp;\nvarying vec3 vTone;\nvarying float vHome;\nvarying float vGone;\nuniform sampler2D gone;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${GLOW_AT}\nvPlace = position;\nvUp = normal;\nvTone = tone.rgb * tone.rgb;\nvHome = home;\n${plant ? 'vPower = 0.0;\nvGone = home < -0.5 ? 0.0 : texelFetch(gone, ivec2(int(home), 0), 0).r;' : 'vGone = 0.0;'}`);
    const colour = [
      '#include <map_fragment>',
      kind === 'opening' ? 'float glass = smoothstep(0.95, 0.6, diffuseColor.a);\ndiffuseColor.a = 1.0;' : '',
      // painted leaves: a canvas keeps no colour where it is see-through
      kind === 'leaf' ? 'diffuseColor.rgb /= max(diffuseColor.a, 0.2);' : '',
      'vec3 up = normalize(vUp);',
      kind === 'opening' ? 'diffuseColor.rgb *= mix(vTone, vec3(1.0), glass);' : 'diffuseColor.rgb *= vTone;',
      kind === 'solid' ? WALL : kind === 'roof' ? ZINC : kind === 'ground' ? LAND : kind === 'road' ? ROAD : leaf ? LEAF : kind === 'bark' ? 'if (vGone > 0.01 && noise(vPlace.xy * 9.0 + vPlace.z * 7.0) < vGone * 1.2 - 0.1) discard;' : '',
      'float open = skySeen(vPlace, up);',
    ].join('\n');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}${kind === 'ground' ? '\nuniform sampler2D land;' : ''}`)
      .replace('#include <map_fragment>', colour)
      // a crown takes the light as a round thing does, not card by card
      .replace('#include <normal_fragment_maps>', leaf
        ? 'normal = normalize((viewMatrix * vec4(normalize(up + sun * 0.45), 0.0)).xyz);'
        : '#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>', `
        // what little sky a place sees lights it; between walls the light picks up their colour
        vec3 hidden = mix(vec3(open), vec3(1.0), diffuseColor.rgb * 0.35);
        outgoingLight -= reflectedLight.indirectDiffuse * (1.0 - hidden);
        ${leaf ? `// the sun shines through leaves
        outgoingLight += diffuseColor.rgb * vec3(0.9, 1.0, 0.35) * reflectedLight.directDiffuse * 0.5 * pow(max(dot(normalize(vPlace - cameraPosition), sun), 0.0), 2.0);` : ''}
        ${kind === 'roof' ? `if (bare > 0.0) {
          vec3 eye = normalize(cameraPosition - vPlace);
          vec3 bent = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float inSun = clamp(dot(reflectedLight.directDiffuse, vec3(0.6)) * 2.0, 0.0, 1.0);
          float shine = 0.5 * pow(max(dot(reflect(-sun, bent), eye), 0.0), 14.0) + 0.16 * pow(max(dot(reflect(-sun, up), eye), 0.0), 3.0);
          outgoingLight += vec3(1.0, 0.97, 0.9) * shine * glint * bare * inSun;
          outgoingLight = mix(outgoingLight, sky * open, bare * (0.05 + 0.3 * pow(1.0 - max(dot(up, eye), 0.0), 4.0)));
        }` : ''}
        ${kind === 'opening' ? `vec3 eye = normalize(cameraPosition - vPlace);
        outgoingLight = mix(outgoingLight, sky * (0.35 + 0.65 * open), glass * (0.1 + 0.6 * pow(1.0 - max(dot(up, eye), 0.0), 4.0)));
        // the lamp inside
        outgoingLight += glass * vPower * vec3(1.0, 0.5, 0.16) * (0.35 + 1.15 * dark) * (0.55 + diffuseColor.rgb * 3.0);` : ''}
        ${kind === 'net' ? '' : `// lit walls catch their own light, most near the ground
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.6, 0.26) * vPower * dark * 0.6 * (1.0 - smoothstep(0.2, 4.6, vPlace.y));`}
        #include <opaque_fragment>`);
    // the film: a little more contrast and colour than the plain curve gives
    shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
      gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0.0, 1.0);
      gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(1.22)) * 1.06;
      gl_FragColor.rgb = max(vec3(0.0), mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 1.14));`);
  };
  material.customProgramCacheKey = () => kind;
  return material;
}
