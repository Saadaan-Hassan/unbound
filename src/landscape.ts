import * as T from "three";
import type { Block, XYZ } from "./types";
import { height, ground } from "./terrain";
import { mountainRidges, pineCrown, meadowTuft } from "./valleyLandforms";
import { valleySurfaces } from "./valleyMaterials";

function sampler(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const plant = sampler(528);
const landmarks = [
  [0, 38],
  [-35, 22],
  [32, 22],
  [0, 0],
  [-26, -16],
  [22, -25],
  [0, -43],
];
function protectedArea(x: number, z: number) {
  return (
    (x < -38 && x > -59 && z > 13 && z < 28) ||
    (Math.abs(z + 30) < 9 && x > 10 && x < 33) ||
    Math.abs(x) < 5 ||
    Math.abs(Math.abs(z) - 12) < 3 ||
    Math.abs(z) < 6 ||
    Math.abs(x - 42) < 5 ||
    (z < 0 && Math.abs(x - 22) < 5) ||
    landmarks.some(([a, b]) => Math.hypot(x - a, z - b) < 11)
  );
}

// Keep the navigable clearings constant even if visual detail changes.
export const obstacles: Block[] = [];
for (let i = 0; i < 500; i++) {
  const x = plant() * 134 - 67,
    z = plant() * 94 - 47;
  if (
    protectedArea(x, z) ||
    obstacles.some((o) => Math.hypot(o.center[0] - x, o.center[2] - z) < 3)
  )
    continue;
  if (Math.abs(x) < 50 && Math.abs(z) < 40 && plant() < 0.64) continue;
  const rock = plant() < 0.18;
  const h = rock ? 0.8 + plant() * 1.6 : 4 + plant() * 4;
  const w = rock ? h * 1.18 : h * 0.071;
  obstacles.push({
    id: (rock ? "crag" : "cedar") + i,
    center: [x, height(x, z) + h * 0.5, z],
    size: [w, h, w],
  });
}

function sky(scene: T.Scene) {
  scene.background = new T.Color(0xa4b3ae);
  scene.fog = new T.FogExp2(0xbac4c6, 0.0113);
  const sun = new T.DirectionalLight(0xffd299, 2.83);
  const sunDirection = new T.Vector3(-0.82, 0.48, 0.24).normalize();
  sun.position.copy(sunDirection).multiplyScalar(145);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -85,
    right: 85,
    top: 72,
    bottom: -72,
    near: 10,
    far: 250,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00019;
  scene.add(sun, new T.HemisphereLight(0xd5e8ff, 0xb2a494, 1.52));

  const skyDome = new T.Mesh(
    new T.SphereGeometry(345, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sunDirection: { value: sunDirection } },
      vertexShader: `
      varying vec3 vSky;
      void main() {
        vSky = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
      fragmentShader: `
      varying vec3 vSky;
      uniform vec3 sunDirection;
      float cell(vec2 p) { return fract(sin(dot(p,vec2(87.31,41.87))) * 14538.39); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(cell(i), cell(i+vec2(1.,0.)),f.x),
                   mix(cell(i+vec2(0.,1.)),cell(i+1.),f.x),f.y);
      }
      void main() {
        vec3 ray = normalize(vSky);
        float towardSun = max(0., dot(ray,sunDirection));
        float zenith = smoothstep(-0.04,0.75,ray.y);
        vec3 colour = mix(vec3(.52,.59,.55), vec3(.12,.25,.39), zenith);
        colour += vec3(.48,.3,.12)*pow(towardSun,7.);
        vec2 p = ray.xz * 7. / max(.10,ray.y+.11);
        float cloud = noise(p) * .57 + noise(p*2.35)*.28 + noise(p*4.9)*.15;
        float bank = smoothstep(.49,.79,cloud) * smoothstep(.025,.27,ray.y);
        colour = mix(colour, vec3(.52,.55,.53)+vec3(.36,.24,.14)*pow(towardSun,7.),bank*.67);
        colour += vec3(1.2,.78,.4)*smoothstep(.9991,.9997,towardSun);
        gl_FragColor = vec4(colour,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  skyDome.renderOrder = -10;
  scene.add(skyDome);
}

// The trail mask is baked into the render mesh. The collider uses the original samples.
function soil(scene: T.Scene, material: T.MeshStandardMaterial) {
  const geo = ground.clone();
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const uv: number[] = [];
  const trackBlend: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    const variation =
      Math.sin(z * 0.37) * Math.cos(x * 0.47) * 0.19 +
      Math.sin(0.22 * x + 0.31 * z) * 0.24;
    const tint = new T.Color(0xf2f4d6).lerp(
      new T.Color(0xbfca9d),
      0.4 + variation,
    );
    const road =
      1 - T.MathUtils.smoothstep(path(x, z) + variation * 0.9, 0.65, 2.22);
    const bank = 1 - T.MathUtils.smoothstep(Math.abs(z), 3.9, 5.15);
    trackBlend.push(Math.max(road, bank * 0.96));
    tint.lerp(new T.Color(0xc8b694), road * 0.7);
    tint.lerp(new T.Color(0x728277), bank * 0.48);
    colors.push(tint.r, tint.g, tint.b);
    uv.push(x * 0.52, z * 0.52);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("trackBlend", new T.Float32BufferAttribute(trackBlend, 1));
  const terrain = new T.Mesh(geo, material);
  terrain.receiveShadow = true;
  scene.add(terrain);
}

function path(x: number, z: number) {
  const center = Math.abs(x - 1.24 * Math.sin(z * 0.24));
  const crossing = Math.abs(x - 42);
  const crossRoad = Math.abs(Math.abs(z) - 12 - 1.1 * Math.sin(x * 0.24));
  return Math.min(
    center,
    crossing,
    x >= -35 && x <= 42 ? crossRoad : 99,
    z > 12 && z < 28 ? Math.min(Math.abs(x + 26), Math.abs(x - 18)) : 99,
    (x >= -44 && x <= -26) || (x >= 18 && x <= 42) ? Math.abs(z - 27) : 99,
    x >= 22 && x <= 28 ? Math.abs(z + 23) : 99,
    z < -12 && z > -24 ? Math.abs(x + 26) : 99,
    z < -12 && z >= -41 ? Math.abs(x - 22) : 99,
    z <= -37 && x >= 0 && x <= 22 ? Math.abs(z + 38) : 99,
  );
}

type Stamp = { at: XYZ; size: XYZ; color: number; yaw: number; roll: number };
function brush(
  scene: T.Scene,
  geometry: T.BufferGeometry,
  shadow = true,
  material: T.Material = new T.MeshStandardMaterial({ roughness: 0.9 }),
) {
  const all: Stamp[] = [];
  function put(at: XYZ, size: XYZ, color: number, yaw = 0, roll = 0) {
    all.push({ at, size, color, yaw, roll });
  }
  function tiles() {
    const cells = new Map<string, Stamp[]>();
    for (const stamp of all) {
      const [x, , z] = stamp.at;
      const key = Math.floor(x / 20) + "," + Math.floor(z / 20);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(stamp);
    }
    return Array.from(cells.values(), (cell) => {
      const mesh = bake(cell);
      mesh.computeBoundingSphere();
      return mesh;
    });
  }
  function bake(stamps: Stamp[] = all) {
    const mesh = new T.InstancedMesh(geometry, material, stamps.length);
    const t = new T.Object3D();
    stamps.forEach(({ at, size, color, yaw, roll }, i) => {
      t.position.set(...at);
      t.scale.set(...size);
      t.rotation.set(0, yaw, roll);
      t.updateMatrix();
      mesh.setMatrixAt(i, t.matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  return { put, bake, tiles };
}
export function landscape(
  scene: T.Scene,
  surfaces: ReturnType<typeof valleySurfaces>,
) {
  const random = sampler(487);
  const pick = (palette: number[]) =>
    palette[Math.floor(random() * palette.length)];
  sky(scene);
  soil(scene, surfaces.ground);
  mountainRidges(scene);
  const rocks = brush(
    scene,
    new T.DodecahedronGeometry(1, 1),
    true,
    surfaces.stone,
  );
  const stems = brush(
    scene,
    new T.CylinderGeometry(0.22, 1, 1, 8),
    true,
    surfaces.wood,
  );
  const needleMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: T.DoubleSide,
  });
  const needles = [0, 1, 2].map((seed) =>
    brush(scene, pineCrown(seed), true, needleMaterial),
  );
  const farPines = brush(scene, pineCrown(3, 26), false, needleMaterial);
  const timber = brush(scene, new T.BoxGeometry(), true, surfaces.wood);
  const wind = { value: 0 };
  const blades = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: T.DoubleSide,
  });
  blades.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader =
      "uniform float windTime;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      #include <project_vertex>
      vec2 patchPos=instanceMatrix[3].xz;
      float gust=sin(dot(patchPos,vec2(.57,.28))-windTime*1.8)
        + .36*sin(patchPos.y*2.1+windTime*3.3);
      mvPosition.xyz+=mat3(viewMatrix)*vec3(.13,0.,.045)*gust*position.y*position.y*instanceMatrix[1].y;
      gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  const sprigs = brush(scene, meadowTuft(), false, blades);
  const pebbles = brush(scene, new T.IcosahedronGeometry(1), false);
  for (let i = 0; i < 260; i++) {
    const horizontal = random() < 0.5;
    const sign = random() < 0.5 ? -1 : 1;
    const x = horizontal ? random() * 148 - 74 : sign * (72 + random() * 12);
    const z = horizontal ? sign * (51 + random() * 10) : random() * 107 - 54;
    farPines.put(
      [x, 5 + random() * 2, z],
      [12 + random() * 8, 8 + random() * 8, 12 + random() * 8],
      pick([0x425d4a, 0x61735c, 0x406756]),
    );
  }
  for (const {
    id,
    center: [x, y, z],
    size: [w, h],
  } of obstacles) {
    if (id.startsWith("crag")) {
      rocks.put(
        [x, y - h * 0.16, z],
        [w * 0.78, h * 0.75, w * 0.79],
        pick([0x696e66, 0x878273, 0x687568]),
        random() * 6,
        0.12,
      );
      continue;
    }
    stems.put([x, y - h * 0.22, z], [w * 0.67, h * 0.78, w * 0.67], 0x674936);
    const width = h * (0.86 + random() * 0.32);
    needles[Math.trunc(random() * needles.length)].put(
      [x, y - h * 0.5, z],
      [width, h, width * 0.93],
      pick([0x68826c, 0x78947b, 0x7b9074, 0x8a976d]),
      random() * 6.28,
      (random() - 0.5) * 0.07,
    );
  }
  // Patches of gold grass and tiny drifts of flowers, interspersed with trail gravel.
  for (let i = 0; i < 3400; i++) {
    const x = random() * 138 - 69,
      z = random() * 98 - 49;
    if (Math.abs(z) < 4.05) continue;
    if (landmarks.some(([a, b]) => Math.abs(a - x) < 7 && Math.abs(b - z) < 8))
      continue;
    const y = height(x, z),
      road = path(x, z);
    if (road < 1.67) {
      const r = 0.04 + random() * 0.12;
      pebbles.put(
        [x, y + 0.008, z],
        [r, 0.025, r * 0.7],
        pick([0x7d7663, 0xaa9f83, 0xb0a48d]),
        random() * 5,
      );
      continue;
    }
    const h = 0.1 + random() * 0.25;
    const color = pick([0x606847, 0x646e45, 0x82915b, 0x9b9267]);
    sprigs.put([x, y, z], [h * 1.8, h, h * 1.8], color, random() * 6.28);
    if (random() < 0.16)
      pebbles.put(
        [x, y + h * 0.97, z],
        [0.075, 0.063, 0.074],
        pick([0xffcb42, 0xfff0cc, 0xfff1cf, 0xc1a5c5]),
      );
  }
  // Tufts along the worn trail and south bank frame the camera at ground level.
  for (let i = 0; i < 1600; i++) {
    const z = 4.18 + random() * 42;
    const x = (random() - 0.5) * (z < 7 ? 31 : 17);
    const road = path(x, z);
    if (road < 1.4 || (road > 4.7 && z > 6.5)) continue;
    const density = Math.sin(z * 0.66 + x * 0.69) * Math.cos(x * 1.28);
    if (density < -0.22) continue;
    const h = 0.17 + random() * (z < 6.5 ? 0.48 : 0.31);
    sprigs.put(
      [x, height(x, z), z],
      [h * 1.3, h, h * 1.3],
      pick([0x798c57, 0x97a068, 0x8a8c5f, 0xb0ad78]),
      random() * 6.28,
    );
  }
  // The shore and shallow stone causeway share the real ford footprint.
  const waterGeometry = new T.PlaneGeometry(140, 7.86, 140, 8).rotateX(
    -Math.PI / 2,
  );
  const wp = waterGeometry.attributes.position;
  const waterColors: number[] = [];
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i),
      z = wp.getZ(i);
    const tint = new T.Color(0x254247).lerp(
      new T.Color(0x738f82),
      Math.max(
        1 - T.MathUtils.smoothstep(Math.abs(x - 42), 2, 5),
        Math.abs(z) * 0.17,
      ) *
        0.8 +
        random() * 0.14,
    );
    waterColors.push(tint.r, tint.g, tint.b);
  }
  waterGeometry.setAttribute(
    "color",
    new T.Float32BufferAttribute(waterColors, 3),
  );
  const water = new T.Mesh(
    waterGeometry,
    new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.82,
      vertexColors: true,
      roughness: 0.23,
      depthWrite: false,
    }),
  );
  const waterTime = { value: 0 };
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = waterTime;
    shader.vertexShader =
      "varying vec2 vBank;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvBank = position.xz;",
      );
    shader.fragmentShader =
      "uniform float waterTime; varying vec2 vBank;\n" +
      shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
      vec2 p = vBank + vec2(-waterTime * .4, 0.);
      float ripple = sin(p.x * 9.1 + p.y * 3.6 + sin(p.y*2.)*.9) * 0.035 + cos(p.x*5.2 - p.y*8.1) * 0.038;
      vec3 waveNormal = vec3(ripple, 1., cos(p.y * 8. + p.x * 3.) * 0.052);
      normal = normalize(mat3(viewMatrix) * waveNormal);
      float fresnel = pow(1. - max(0.,dot(normal,normalize(vViewPosition))), 3.);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21,.29,.27), fresnel*.62);
      `,
      );
  };
  water.position.y = -0.15;
  water.receiveShadow = true;
  scene.add(water);
  const glints = brush(
    scene,
    new T.BoxGeometry(),
    false,
    new T.MeshBasicMaterial(),
  );
  // Repeat a 20 m strip so the drift wraps without a visible jump.
  for (let i = 0; i < 38; i++) {
    const x = random() * 20 - 10,
      z = random() * 7.4 - 3.7;
    const size: XYZ = [random() * 1.05 + 0.16, 0.004, 0.011 + random() * 0.019];
    const color = pick([0x809998, 0x617e80, 0x668282]);
    const yaw = random() * 0.09 - 0.045;
    for (let j = -4; j < 4; j++)
      glints.put([x + 20 * j, -0.139, z], size, color, yaw);
  }
  const ripples = glints.bake();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 114; i++) {
      const x = random() * 138 - 69;
      if (Math.abs(x) < 3 || Math.abs(x - 42) < 3.2) continue;
      const r = random() * 0.28 + 0.055;
      rocks.put(
        [x, -0.065, side * (3.78 + random() * 0.4)],
        [r * 1.6, r, r],
        pick([0x656558, 0x868873, 0xb0a089]),
        random() * 3,
      );
    }
    for (let i = 0; i < 8; i++) {
      const z = side * (3 + i * 0.4);
      timber.put(
        [0, 0.111, z],
        [3.98, 0.18, 0.377],
        pick([0x998a74, 0xafa189, 0x958c79]),
      );
    }
    for (const x of [-1.7, 1.7]) {
      timber.put([x, -0.26, side * 3.08], [0.48, 0.94, 0.5], 0x625340);
      timber.put([x, 0.209, side * 3.08], [0.48, 0.024, 0.5], 0x362822);
      for (const dx of [-0.24, 0.24])
        timber.put([x + dx, 0.248, side * 3.08], [0.068, 0.1, 0.5], 0xe8ab4f);
      timber.put([x, 0.23, side * 4.45], [0.09, 0.09, 2.17], 0x715138);
    }
    for (let i = 0; i < 4; i++) {
      const x = 42 + side * 2.9,
        z = i * 2.25 - 3.37;
      timber.put([x, 0.09, z], [0.13, 1.26, 0.13], 0x644939);
      timber.put([x, 0.59, z], [0.14, 0.19, 0.14], 0xffdc88);
    }
  }
  for (let i = 0; i < 150; i++) {
    const x = 39 + random() * 6,
      z = random() * 6.6 - 3.3;
    pebbles.put(
      [x, height(x, z) + 0.03, z],
      [0.4, 0.1, 0.29],
      pick([0xa69974, 0x998965, 0xb2a989]),
      random() * 3,
    );
  }
  const flotsam = brush(scene, new T.BoxGeometry());
  for (let i = 0; i < 8; i++)
    flotsam.put(
      [random() * 9 + 3, 0, random() * 4 - 2],
      [0.38 + random() * 0.78, 0.11, 0.19],
      0x8e6038,
      random() * 1.7,
    );
  const debris = flotsam.bake();
  for (const group of [rocks, stems, ...needles, farPines, timber, pebbles])
    group.bake();
  const patches = sprigs.tiles();
  // Sparse pollen over the sunlit trail and riverbanks, fixed to the world.
  const seeds = [];
  for (let i = 0; i < 500; i++) {
    const x = (random() - 0.5) * (i < 200 ? 15 : 92),
      z = i < 200 ? random() * 42 : random() * 14 - 7;
    seeds.push(x, Math.max(0, height(x, z)) + 0.55 + random() * 3.6, z);
  }
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(seeds, 3),
    ),
    new T.PointsMaterial({
      color: 0xffe5ab,
      size: 0.047,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  return (
    time: number,
    low: boolean,
    player: T.Vector3 | undefined,
    reduced: boolean,
  ) => {
    for (const patch of patches) {
      const bounds = patch.boundingSphere!;
      patch.visible =
        !player ||
        player.distanceToSquared(bounds.center) <
          (bounds.radius + (low ? 14 : 34)) ** 2;
    }
    wind.value = time;
    dust.visible = !low && !reduced;
    dust.position.set(
      0.84 * Math.sin(time * 0.47),
      0.21 * Math.sin(time * 0.84),
      0.35 * Math.sin(time * 0.54),
    );
    waterTime.value = time;
    ripples.position.x = (time * 0.92) % 20;
    ripples.position.z = Math.sin(time * 0.5) * 0.07;
    debris.position.set(
      0.42 * Math.sin(time * 0.68),
      -0.143 + 0.023 * Math.sin(time * 2.4),
      0,
    );
  };
}
