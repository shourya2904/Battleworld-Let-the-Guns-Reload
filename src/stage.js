import { bloom } from './bloom'
import { batch } from './combat3d'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { makePilot, metal, lit, group, cyl, box, roster } from './pilots'
export function studio(canvas, low = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.94
  const render = low ? (s, c) => renderer.render(s, c) : bloom(renderer)
  let level = 0
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.1, 80)
  const env = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(env, 0.04).texture
  scene.environmentIntensity = 0.48
  pm.dispose()
  env.dispose()
  const light = (x, y, z, col, power) => {
    let l = new T.DirectionalLight(col, power)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  light(-4, 7, 4, 0xffedd3, 2.34)
  light(4, 3, 1, 0xafdfff, 1.13)
  const rim = light(-3, 3, -3, 0x4bdfff, 8),
    bounce = light(2, -1, -2, 0xff6a18, 3)
  scene.add(new T.HemisphereLight(0xb3dbff, 0xeaa57d, 0.38))
  const base = group(scene)
  const black = metal(0x101827),
    gray = metal(0x40546a),
    orange = lit(0xff6600, 2.5)
  cyl(base, black, 0, -0.31, 0, 3.55, 3.3, 0.52, 64)
  cyl(base, gray, 0, -0.093, 0, 3.47, 3.57, 0.13, 64)
  const mirror = new Reflector(new T.CircleGeometry(3.03, 64), {
    color: 0x384559,
    textureWidth: low ? 200 : 512,
    textureHeight: low ? 200 : 512,
    multisample: 0,
  })
  mirror.material.fragmentShader = mirror.material.fragmentShader.replace(
    'blendOverlay( base.rgb, color )',
    'vec3(.009,.021,.037)+min(base.rgb,vec3(1.4))*.144',
  )
  mirror.rotation.x = -Math.PI / 2
  mirror.position.y = 0.012
  base.add(mirror)
  function ring(r, w, y, m, start = 0, len = Math.PI * 2) {
    const mesh = new T.Mesh(new T.RingGeometry(r, r + w, 120, 1, start, len), m)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = y
    base.add(mesh)
  }
  ring(2.95, 0.054, 0.018, orange)
  ring(2.89, 0.012, 0.018, orange)
  ring(3.1, 0.4, -0.008, black)
  for (let j = 0; j < 12; j++) {
    let a = (j * Math.PI) / 6
    ring(3.08, 0.36, 0.01, gray, a, 0.505)
    ring(3.39, 0.052, 0.02, orange, a, 0.422)
  }
  const marks = new T.InstancedMesh(new T.BoxGeometry(0.028, 0.023, 0.139), gray, 108),
    dummy = new T.Object3D()
  for (let j = 0; j < 108; j++) {
    let a = (j * Math.PI) / 54
    dummy.position.set(Math.sin(a) * 2.743, 0.024, Math.cos(a) * 2.743)
    dummy.rotation.y = a
    dummy.updateMatrix()
    marks.setMatrixAt(j, dummy.matrix)
  }
  base.add(marks)
  for (const s of [-1, 1]) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d'),
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#000e')
    g.addColorStop(1, '#0000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    const mesh = new T.Mesh(
      new T.PlaneGeometry(2.55, 2.31),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
    )
    mesh.position.set(s * 0.865, 0.025, 0.123)
    mesh.rotation.x = -Math.PI / 2
    base.add(mesh)
  }
  const pilots = roster.map((r, i) => makePilot(i))
  let active,
    angle = 0,
    turn = 0,
    spin = 0,
    last = 0
  function show(i) {
    if (active) scene.remove(active.root)
    active = pilots[i]
    scene.add(active.root)
    if (!active.batched) {
      batch(active.root)
      active.batched = true
    }
    active.head.rotation.y = 0.25
    angle = turn = -0.26
    spin = 0
  }
  function setCam() {
    canvas.hidden = false
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.position.set(0, 4.8, 14.37)
    camera.lookAt(0, 2.6, 0)
    camera.updateProjectionMatrix()
    const scale = Math.min(1.65, devicePixelRatio, (low ? 520 : 1370) / canvas.clientHeight)
    renderer.setSize(canvas.clientWidth * scale, canvas.clientHeight * scale, false)
  }
  function draw(time) {
    const t = time * 0.001,
      dt = Math.min(0.15, t - last)
    last = t
    spin *= Math.exp(-dt * 6)
    angle += (turn - angle) * (low ? 1 : 1 - Math.exp(-dt * 12))
    active.root.rotation.y = angle + spin + Math.sin(t * 0.65) * 0.057
    active.torso.position.y = 2.01 + Math.sin(t * 2.28) * 0.026
    active.head.rotation.y = 0.78 + Math.sin(t * 1.21) * 0.088
    active.head.rotation.x = 0.037 + Math.sin(t * 2.28) * 0.013
    active.gun.rotation.z = -0.33 + Math.sin(t * 2.28) * 0.014
    active.ribbon.rotation.y = 0.061 + Math.sin(t * 2) * 0.099
    active.ribbon.rotation.z = Math.sin(t * 3.4) * 0.113
    render(scene, camera, level)
  }
  show(0)
  setCam()
  return {
    render,
    renderer,
    scene,
    camera,
    base,
    show,
    draw,
    setCam,
    pilots,
    move: (dx) => (turn += dx * 0.014),
    reset: () => (turn = -0.26),
    world: (id) => {
      level = id
      rim.color.set([0x4bdfff, 0xff6d19, 0x35ffbb, 0xbc66ff][id])
    },
  }
}
