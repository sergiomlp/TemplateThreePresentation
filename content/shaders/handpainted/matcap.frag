// handpainted/matcap: placeholder. Uniforms disponibles: uMap, uColor, uTime
uniform sampler2D uMap;
uniform vec3 uColor;
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormalView;

void main() {
  gl_FragColor = vec4(1.0);
  // @vfx-fragment
  #include <colorspace_fragment>
}
