import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makePilot, roster } from './pilots'

// Batch rigid parts by material, leaving articulated joints independent.
export function batch(node) {
  const sets = new Map()
  for (const o of [...node.children]) {
    if (o.isGroup) {
      batch(o)
      continue
    }
    if (!o.isMesh || o.isSprite) continue
    if (!sets.has(o.material)) sets.set(o.material, [])
    sets.get(o.material).push(o)
  }
  for (const [material, parts] of sets)
    if (parts.length > 1) {
      const gs = parts.map((p) => {
        p.updateMatrix()
        node.remove(p)
        return (p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()).applyMatrix4(
          p.matrix,
        )
      })
      node.add(new T.Mesh(mergeGeometries(gs), material))
      gs.forEach((g) => g.dispose())
    }
}
// One orthographic pass for the four continuously animated models.
// The 2D compositor can then layer projectiles, shadows and HUD around them.
export function combatRig(stage) {
  const { renderer, scene, render } = stage
  const camera = new T.OrthographicCamera(-20, 20, 5, -5, 0.1, 50)
  camera.position.z = 20
  const arena = new T.Scene()
  arena.environment = scene.environment
  arena.environmentIntensity = scene.environmentIntensity
  for (const o of scene.children) if (o.isLight) arena.add(o.clone())
  const rigs = roster.map((r, i) => {
    const p = makePilot(i)
    p.root.removeFromParent()
    arena.add(p.root)
    p.root.position.set(i * 10 - 15, -2.84, 0)
    p.root.rotation.y = 0.86
    p.head.rotation.y = 0.247
    arena.add(p.gun)
    batch(p.root)
    batch(p.gun)
    return p
  })
  return (actors, t, map) => {
    renderer.setSize(640, 160, false)
    for (const a of actors) {
      const { root, head, gun, legs, ribbon, torso } = rigs[a.i]
      root.visible = gun.visible = !a.dead
      const angle = Math.asin(Math.sin(a.angle)),
        walk = Math.sin(17 * t) * Math.min(1, Math.abs(a.vx) / 160)
      torso.position.y = 2.01 + 0.052 * Math.sin(6 * t)
      head.rotation.x = angle * 0.35
      ribbon.rotation.z = 0.12 * Math.sin(t * 11)
      legs[0].rotation.x = a.ground ? 0.6 * walk : 0.76
      legs[1].rotation.x = a.ground ? -0.6 * walk : 0.21
      gun.position.set(root.position.x + 0.46 - a.recoil * 0.28, -0.27, 2)
      gun.rotation.set(0, -0.08, -angle + 0.061 * a.recoil)
    }
    render(arena, camera, map)
    return renderer.domElement
  }
}
