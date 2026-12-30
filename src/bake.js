import { studio } from './stage'
const stage = studio(hero)
window.renderFrame = (i, type) => {
  const { renderer, scene, camera, pilots, base } = stage
  stage.show(i)
  const { root, gun, head, torso, legs } = pilots[i]
  if (type === 'poster') {
    renderer.setSize(1450, 1364, false)
    camera.aspect = 1450 / 1364
    camera.updateProjectionMatrix()
    stage.draw(0)
  } else {
    renderer.setSize(256, 256, false)
    camera.aspect = 1
    camera.fov = 28
    base.visible = false
    root.rotation.y = 0.87
    head.rotation.y = 0.24
    const body = type !== 'gun'
    root.traverse((o) => {
      if (o.isMesh || o.isSprite) o.visible = body
    })
    gun.traverse((o) => (o.visible = !body))
    if (body) {
      for (let k = 0; k < 2; k++) legs[k].rotation.x = (k ? 1 : -1) * [0, 0.63, -0.63, 0.44][type]
      if (type === 3) legs[0].rotation.x = 0.8
      camera.position.set(0, 3.56, 13)
      camera.lookAt(0, 2.85, 0)
    } else {
      root.rotation.y = 0
      gun.rotation.set(0, 0, 0)
      camera.position.set(0.615, 2.535, 11.35)
      camera.lookAt(0.615, 2.535, 0)
    }
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  return renderer.domElement.toDataURL('image/webp', 0.95).split(',')[1]
}
