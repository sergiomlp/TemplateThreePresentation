// Vertex por defecto: compatible con skinning y morph targets
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>

varying vec2 vUv;
varying vec3 vNormalView;

void main() {
  vUv = uv;
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vNormalView = normalize(normalMatrix * objectNormal);
  #include <begin_vertex>
  // @vfx-vertex
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
}
