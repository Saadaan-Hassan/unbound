import * as T from "three";

// The crown is a tiered spiral of tapered boughs. Uneven tips avoid circular bands.
export function pineCrown(seed: number, branches = 52) {
  const points: number[] = [];
  const colours: number[] = [];
  const light = new T.Color(0xb2bca4);
  const dark = new T.Color(0x58695a);
  function triangle(
    a: T.Vector3,
    b: T.Vector3,
    c: T.Vector3,
    exposure: number,
  ) {
    points.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    const colour = dark.clone().lerp(light, exposure);
    for (let i = 0; i < 3; i++) colours.push(colour.r, colour.g, colour.b);
  }
  // Fill gaps between the sparse distant boughs with a shaded inner crown.
  if (branches < 52) {
    const apex = new T.Vector3(0, 0.98, 0);
    const base = (i: number) =>
      new T.Vector3(
        0.116 * Math.cos((i * Math.PI) / 4),
        0.26,
        0.116 * Math.sin((i * Math.PI) / 4),
      );
    for (let i = 0; i < 8; i++) triangle(base(i), apex, base(i + 1), 0.41);
  }
  for (let i = 0; i < branches; i++) {
    const t = i / branches;
    const y = 0.23 + t * 0.76;
    const angle = (i + seed) * 2.399963;
    const length = (1 - t) ** 0.9 * (0.155 + 0.048 * Math.sin(i * 11 + seed));
    const dir = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new T.Vector3(-dir.z, 0, dir.x);
    const base = new T.Vector3(0, y + 0.06 * (1 - t), 0);
    const tip = new T.Vector3(0, y - 0.022 * (1 - t), 0).addScaledVector(
      dir,
      length,
    );
    const centre = base.clone().lerp(tip, 0.55);
    const left = centre.clone().addScaledVector(side, length * 0.34);
    const right = centre.clone().addScaledVector(side, -length * 0.29);
    const crest = centre.clone().add(new T.Vector3(0, length * 0.29, 0));
    triangle(base, left, crest, 0.65);
    triangle(base, crest, right, 0.78);
    triangle(crest, left, tip, 0.93);
    triangle(crest, tip, right, 0.68);
    triangle(base, tip, left, 0.25);
    triangle(base, right, tip, 0.34);
    if (branches < 52) continue;
    const leftTwig = base
      .clone()
      .lerp(tip, 0.8)
      .addScaledVector(side, length * 0.29);
    const rightTwig = base
      .clone()
      .lerp(tip, 0.43)
      .addScaledVector(side, -length * 0.39);
    triangle(left, crest, leftTwig, 0.71);
    triangle(right, rightTwig, crest, 0.55);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Continuous ridges with offset foothills leave the observatory between peaks.
export function mountainRidges(scene: T.Scene) {
  const count = 144;
  for (const [layer, radius, color] of [
    [0, 233, 0x7b8e98],
    [1, 182, 0x667a7c],
    [2, 132, 0x556763],
  ] as const) {
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const base = new T.Color(color);
    for (let row = 0; row < 6; row++) {
      const t = row / 5;
      for (let i = 0; i <= count; i++) {
        const a = (i / count) * Math.PI * 2;
        const profile =
          0.4 +
          0.26 * Math.sin(a * 4 + layer) ** 2 +
          0.25 * Math.cos(a * 9 + 0.75 * layer) ** 2;
        const crest = 14 + profile * (layer === 0 ? 58 : 35);
        const r = radius + (t - 1) * 52 + 8 * Math.sin(a * 5 + layer);
        const texture =
          Math.sin(a * 33 + t * 7 + layer) * Math.cos(a * 17 - t * 13);
        const y = -16 + (crest + 16) * t ** 1.15 + texture * (3 + 2 * t);
        positions.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.87);
        const c = base.clone().multiplyScalar(0.77 + t * 0.35 + texture * 0.08);
        colors.push(c.r, c.g, c.b);
        if (row && i) {
          const j = row * (count + 1) + i;
          indices.push(
            j - count - 2,
            j - 1,
            j,
            j - count - 2,
            j,
            j - count - 1,
          );
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const ridge = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        roughness: 1,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
    scene.add(ridge);
  }
}

// Three-segment ribbons keep the meadow silhouette soft at player height.
export function meadowTuft() {
  const vertices: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  for (let blade = 0; blade < 6; blade++) {
    const angle = blade * 2.399963;
    const x = Math.cos(angle),
      z = Math.sin(angle);
    const h = 0.62 + (blade % 3) * 0.17;
    const start = vertices.length / 3;
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      const reach = 0.2 + t * t * (0.32 + (blade % 2) * 0.21);
      const width = (1 - t) * 0.067 + 0.003;
      for (const side of [-1, 1]) {
        vertices.push(
          x * reach - z * width * side,
          t * h,
          z * reach + x * width * side,
        );
        const colour = 0.52 + t * 0.41;
        colours.push(colour * 1.04, colour, colour * 0.87);
      }
      if (i) {
        const a = start + (i - 1) * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
