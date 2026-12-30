import { build } from 'esbuild'
import assert from 'node:assert/strict'
// Exercise the actual loop, physics, bot AI and scoreboard without a browser.
let frame,
  time = 0
const noop = () => {}
const ctx = new Proxy(
  { createRadialGradient: () => ({ addColorStop: noop }) },
  { get: (obj, key) => obj[key] || noop },
)
const node = { style: {}, getContext: () => ctx, setPointerCapture: noop }
const events = {}
Object.assign(globalThis, {
  document: { getElementById: () => node, createElement: () => node },
  window: { addEventListener: (name, fn) => (events[name] = fn) },
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 1,
  requestAnimationFrame: (fn) => (frame = fn),
  matchMedia: () => ({ matches: false }),
  performance: { now: () => time },
})
let seed = 5426
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const bundle = await build({
  entryPoints: ['src/arena.js'],
  format: 'esm',
  bundle: true,
  write: false,
  minify: true,
})
const { arena } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const settings = { Difficulty: 'Normal', 'Aim assist': true }
let result
const game = arena(
  [[], [], [], []],
  settings,
  noop,
  (r) => {
    game.stop()
    result = r
  },
  noop,
)
for (let i = 0; i < 4; i++) {
  result = undefined
  game.start(i, i)
  for (let j = 0; j < 2300 && !result; j++) {
    if (j === 40) node.onpointerdown({ clientX: 955, clientY: 401, button: 0, pointerType: 'mouse' })
    if (j % 50 === 0) events.keydown({ code: 'KeyG' })
    if (j === 100) {
      game.stop()
      game.resume()
    }
    frame((time += 90))
  }
  assert.equal(result?.length, 4)
  assert.equal(
    result.reduce((a, b) => a + b.score - b.deaths, 0),
    0,
  )
  assert(result.every((a) => Number.isFinite(a.x + a.y) && a.y <= 751 && a.hp >= 0))
  console.log('Map', i + 1, 'scores', result.map((a) => a.name + ' ' + a.score).join(', '))
}

// Capture the world transform before any fighters or HUD elements are drawn.
let camera, nextWorld
ctx.setTransform = () => {
  nextWorld = true
}
ctx.translate = (x, y) => {
  if (nextWorld) camera = { x: -x, y: -y, sky: node.style.transform }
  nextWorld = false
}
function advance(n) {
  for (let i = 0; i < n; i++) frame((time += 50))
  return camera
}
settings.Difficulty = 'Easy'
for (const [level, size] of [
  [1280, 720],
  [844, 390],
  [390, 844],
  [1536, 640],
].entries()) {
  globalThis.innerWidth = size[0]
  globalThis.innerHeight = size[1]
  game.start(0, level)
  const start = advance(46)
  events.keydown({ code: 'KeyD' })
  events.keydown({ code: 'Space', preventDefault: noop })
  const flying = advance(14)
  assert(flying.x > start.x && flying.y < start.y)
  assert.notEqual(start.sky, flying.sky)
  events.keyup({ code: 'KeyD' })
  events.keyup({ code: 'Space', preventDefault: noop })
  events.keydown({ code: 'KeyA' })
  events.keydown({ code: 'KeyS' })
  const peak = advance(7)
  const returning = advance(15)
  assert(returning.x < flying.x && returning.y > peak.y)
  game.stop()
  console.log('Camera movement passed on map', level + 1, size)
}
