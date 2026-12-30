// The lit side of a leaf scatters a fraction of its light through the leaf.
// Add only post-attenuation, post-shadow energy from lights in the scene.
// Thus sunset and the car's headlights tint foliage without a night glow.
export function thinLeaves(T, shader, low = false) {
  const direct = 'RE_Direct( directLight, geometryPosition,';
  const lights = T.ShaderChunk.lights_fragment_begin.replaceAll(direct, `
    reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI *
      transmitted(geometryNormal, geometryViewDir, directLight.direction, directLight.color);
    ${direct}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `
      vec3 transmitted(vec3 n,vec3 v,vec3 l,vec3 flux){
        float back=max(0.,-dot(n,l));
        float forward=max(0.,-dot(v,l));
        float lobe=forward*forward*forward;
        float scatter=.074+.32*back+.40*lobe*lobe*(.48+.52*back);
        return vec3(1.06,1.,.6)*flux*(scatter*${low ? '.72' : '1.'});
      }
      void main() {`)
    .replace('#include <alphatest_fragment>', `
      #include <alphatest_fragment>
      // The canopy atlas was photographed in direct light. Desaturate its
      // yellow-green channel before adding the current scene illumination.
      float leafY=dot(diffuseColor.rgb,vec3(.255,.651,.094));
      diffuseColor.rgb=mix(vec3(leafY),diffuseColor.rgb,${low?'.63':'.78'})
        *${low?'vec3(.73,.616,.727)':'vec3(.91,.817,.896)'};
    `)
    .replace('#include <lights_fragment_begin>', lights)
    // Sprays carry a canopy normal on each side, independent of winding.
    .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal *= faceDirection;`);
}
