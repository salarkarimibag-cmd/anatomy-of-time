import {
  Camera,
  Color,
  DoubleSide,
  HalfFloatType,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from "three";

/** Half the width of the square that the map covers, in mm. The lugs reach 28. */
const MAP_REACH = 30;
const HEIGHT_MAP_SIZE = 1024;
const SHADOW_MAP_SIZE = 512;
/** No part of the watch is further than this from the dial, in mm. */
const DEEPEST = 20;

/** Read by every metal part. The matrix leads from the scene into the watch. */
export const contactUniforms = {
  surroundings: { value: null as Texture | null },
  sceneToWatch: { value: new Matrix4() },
  /** From 1 for the closed watch to 0, where no part touches another. */
  contact: { value: 1 },
};

/** Writes how far each point sticks out, seen from the front or the back. */
const heightMaterial = new ShaderMaterial({
  side: DoubleSide,
  uniforms: { facing: { value: 1 } },
  vertexShader: /* glsl */ `
    uniform float facing;
    varying float height;
    void main() {
      vec3 place = (modelMatrix * vec4(position, 1.0)).xyz * 1000.0;
      height = place.z * facing;
      gl_Position = vec4(
        place.xy / ${MAP_REACH.toFixed(1)},
        -height / ${DEEPEST.toFixed(1)},
        1.0
      );
    }
  `,
  fragmentShader: /* glsl */ `
    varying float height;
    void main() {
      gl_FragColor = vec4(height, 0.0, 0.0, 1.0);
    }
  `,
});

/** Averages the heights around each point: close by and in a wider circle. */
const averageMaterial = new ShaderMaterial({
  uniforms: { front: { value: null }, back: { value: null } },
  vertexShader: /* glsl */ `
    varying vec2 vPlace;
    void main() {
      vPlace = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vPlace;
    uniform sampler2D front;
    uniform sampler2D back;
    const float MAP_WIDTH = ${(MAP_REACH * 2).toFixed(1)};
    const float CLOSE = 0.5;
    const float WIDE = 1.8;
    const int STEPS = 4;

    float average(sampler2D heights, float reach) {
      float sum = 0.0;
      float weights = 0.0;
      for (int x = -STEPS; x <= STEPS; x++) {
        for (int y = -STEPS; y <= STEPS; y++) {
          vec2 offset = vec2(x, y) / float(STEPS);
          float weight = exp(-dot(offset, offset) * 2.0);
          sum += texture2D(heights, vPlace + offset * reach / MAP_WIDTH).r * weight;
          weights += weight;
        }
      }
      return sum / weights;
    }

    void main() {
      gl_FragColor = vec4(
        average(front, CLOSE), average(front, WIDE),
        average(back, CLOSE), average(back, WIDE)
      );
    }
  `,
});

/**
 * Measures the closed watch once, so its parts can darken where they lie deeper
 * than what surrounds them. Returns a function that frees the memory.
 */
export function measureSurroundings(gl: WebGLRenderer, parts: Mesh[]) {
  const target = (size: number, depthBuffer: boolean) =>
    new WebGLRenderTarget(size, size, { type: HalfFloatType, depthBuffer });
  const front = target(HEIGHT_MAP_SIZE, true);
  const back = target(HEIGHT_MAP_SIZE, true);
  const surroundings = target(SHADOW_MAP_SIZE, false);

  const camera = new Camera();
  const watch = new Scene();
  watch.background = new Color(-DEEPEST, 0, 0);
  for (const { geometry, position } of parts) {
    const mesh = new Mesh(geometry, heightMaterial);
    mesh.position.copy(position);
    mesh.frustumCulled = false;
    watch.add(mesh);
  }
  const screen = new Mesh(new PlaneGeometry(2, 2), averageMaterial);
  screen.frustumCulled = false;

  const previousTarget = gl.getRenderTarget();
  heightMaterial.uniforms.facing.value = 1;
  gl.setRenderTarget(front);
  gl.render(watch, camera);
  heightMaterial.uniforms.facing.value = -1;
  gl.setRenderTarget(back);
  gl.render(watch, camera);
  averageMaterial.uniforms.front.value = front.texture;
  averageMaterial.uniforms.back.value = back.texture;
  gl.setRenderTarget(surroundings);
  gl.render(screen, camera);
  gl.setRenderTarget(previousTarget);

  screen.geometry.dispose();
  front.dispose();
  back.dispose();
  contactUniforms.surroundings.value = surroundings.texture;
  return () => surroundings.dispose();
}

export const CONTACT_VERTEX_PARS = /* glsl */ `
  uniform mat4 sceneToWatch;
  varying vec3 vWatch;
  varying vec3 vWatchNormal;
`;

export const CONTACT_VERTEX = /* glsl */ `
  mat4 partToWatch = sceneToWatch * modelMatrix;
  vWatch = (partToWatch * vec4(position, 1.0)).xyz * 1000.0;
  vWatchNormal = (partToWatch * vec4(normal, 0.0)).xyz;
`;

export const CONTACT_FRAGMENT_PARS = /* glsl */ `
  uniform sampler2D surroundings;
  uniform float contact;
  varying vec3 vWatch;
  varying vec3 vWatchNormal;

  // A face that looks sideways gets its light from beside the part. Measured on
  // the spot, it would lie deep under its own edge and turn black.
  const float SIDE_STEP = 2.0;

  // How much light reaches a point between its neighbours, from 0 to 1.
  float getOpenness() {
    vec3 facing = normalize(vWatchNormal);
    vec2 place = vWatch.xy + facing.xy * SIDE_STEP;
    vec4 heights = texture2D(surroundings, place / ${(MAP_REACH * 2).toFixed(1)} + 0.5);
    vec2 frontDepth = max(heights.rg - vWatch.z, 0.0);
    vec2 backDepth = max(heights.ba + vWatch.z, 0.0);
    vec2 depth = mix(backDepth, frontDepth, smoothstep(-0.3, 0.3, facing.z));
    return exp(-(depth.x * 1.2 + depth.y * 0.8) * contact);
  }
`;
