import * as T from "three";

export function valleySurfaces() {
  const loader = new T.TextureLoader();
  const root = import.meta.env.BASE_URL + "valley/";
  const load = (file: string, color: boolean) => {
    const texture = loader.load(root + file);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    if (color) texture.colorSpace = T.SRGBColorSpace;
    return texture;
  };
  const surface = (name: string) => ({
    map: load(name + ".webp", true),
    normalMap: load(name + ".normal.webp", false),
  });
  const meadow = surface("meadow");
  const track = surface("track");
  return {
    wood: new T.MeshStandardMaterial({
      ...surface("timber"),
      normalScale: new T.Vector2(0.55, 0.55),
      roughness: 0.91,
    }),
    stone: new T.MeshStandardMaterial({
      ...surface("stone"),
      normalScale: new T.Vector2(0.48, 0.48),
      roughness: 0.96,
    }),
    ground: meadowMaterial(meadow, track),
  };
}

type Surface = { map: T.Texture; normalMap: T.Texture };

function meadowMaterial(meadow: Surface, track: Surface) {
  const material = new T.MeshStandardMaterial({
    ...meadow,
    vertexColors: true,
    normalScale: new T.Vector2(0.5, 0.5),
    roughness: 0.97,
  });
  material.customProgramCacheKey = () => "valley-meadow-track-v1";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.trackColor = { value: track.map };
    shader.uniforms.trackNormal = { value: track.normalMap };
    shader.vertexShader =
      "attribute float trackBlend; varying float vTrackBlend;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvTrackBlend = trackBlend;",
      );
    const blendColor = T.ShaderChunk.map_fragment.replace(
      "diffuseColor *= sampledDiffuseColor;",
      `vec4 gravel = texture2D(trackColor, vMapUv * 0.79);
       float wear = smoothstep(0.08, 0.82, vTrackBlend + (gravel.g - 0.45) * 0.17);
       float grassLuma = dot(sampledDiffuseColor.rgb, vec3(.22,.68,.10));
       vec3 green = grassLuma * vec3(.86,1.27,.71) + vec3(.022,.054,.018);
       diffuseColor *= vec4(mix(green, gravel.rgb, wear), sampledDiffuseColor.a);`,
    );
    const blendNormal = T.ShaderChunk.normal_fragment_maps.replace(
      "mapN.xy *= normalScale;",
      `vec3 gravelNormal = texture2D(trackNormal, vNormalMapUv * 0.79).xyz * 2.0 - 1.0;
       mapN = normalize(mix(mapN, gravelNormal, wear));
       mapN.xy *= normalScale;`,
    );
    shader.fragmentShader =
      "varying float vTrackBlend; uniform sampler2D trackColor; uniform sampler2D trackNormal;\n" +
      shader.fragmentShader
        .replace("#include <map_fragment>", blendColor)
        .replace("#include <normal_fragment_maps>", blendNormal);
  };
  return material;
}

// Retain painted colours while borrowing grain and relief from the local PBR maps.
export function weathered(source: T.MeshStandardMaterial) {
  const material = source.clone();
  material.vertexColors = true;
  material.normalScale.setScalar(0.32);
  material.customProgramCacheKey = () => "weathered-paint";
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      T.ShaderChunk.map_fragment.replace(
        "diffuseColor *= sampledDiffuseColor;",
        `float grain=dot(sampledDiffuseColor.rgb,vec3(.25,.65,.1));
       diffuseColor.rgb *= clamp(.72+grain*1.45,.72,1.45);`,
      ),
    );
  };
  return material;
}
