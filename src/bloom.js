import * as T from 'three'

// Keep HDR radiance until bloom has been composited. The last pass handles
// the world's color balance, ACES tone map and display transfer function.
export function bloom(renderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return (s, c) => renderer.render(s, c)
  const size = new T.Vector2(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const full = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 2 })
  const small = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const a = small(),
    b = small()
  const pass = (frag, uniforms) =>
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms,
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'varying vec2 v;' + frag,
      }),
    )
  const blur = pass(
    `
 uniform sampler2D img;
 uniform vec2 dir;
 uniform bool first;
 void main(){
  vec3 sum=vec3(0.);
  for(int k=-6;k<=6;k++){
   float f=float(k);
   vec3 c=texture2D(img,v+dir*f).rgb;
   if(first)c=min(vec3(6.),c)*smoothstep(1.45,2.65,max(max(c.r,c.g),c.b));
   sum+=c*exp(-.065*f*f);
  }
  gl_FragColor=vec4(sum*.146,1.);
 }`,
    { img: { value: null }, dir: { value: new T.Vector2() }, first: { value: true } },
  )
  const tint = new T.Vector3()
  const composite = pass(
    `
 uniform sampler2D base;
 uniform sampler2D light;
 uniform vec3 grade;
 void main(){
  vec4 s=texture2D(base,v);
  vec3 scatter=texture2D(light,v).rgb*.58;
  vec3 col=(s.rgb+scatter)*grade;
  col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.058);
  gl_FragColor=vec4(max(vec3(0.),col),s.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=max(s.a,min(.84,max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b)));
 }`,
    { base: { value: full.texture }, light: { value: b.texture }, grade: { value: tint } },
  )
  return function render(scene, cam, world = 0) {
    renderer.getDrawingBufferSize(size)
    const w = Math.ceil(size.x / 3),
      h = Math.ceil(size.y / 3)
    full.setSize(size.x, size.y)
    a.setSize(w, h)
    b.setSize(w, h)
    renderer.setRenderTarget(full)
    renderer.render(scene, cam)
    let u = blur.material.uniforms
    u.dir.value.set(1 / w, 0)
    u.img.value = full.texture
    u.first.value = true
    renderer.setRenderTarget(a)
    renderer.render(blur, camera)
    u.dir.value.set(0, 1 / h)
    u.img.value = a.texture
    u.first.value = false
    renderer.setRenderTarget(b)
    renderer.render(blur, camera)
    tint.fromArray(
      [
        [1, 1.026, 1.081],
        [1.14, 0.95, 0.86],
        [0.92, 1.1, 1.01],
        [1.08, 0.93, 1.16],
      ][world],
    )
    renderer.setRenderTarget(null)
    renderer.render(composite, camera)
  }
}
