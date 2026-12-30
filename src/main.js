import track from '../assets/Rift-Flight.mp3'
import worlds from '../assets/worlds.png'
import { combatRig } from './combat3d'
import { studio } from './stage'
import { roster } from './pilots'
import display from '@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2'
import logo from '@fontsource/barlow-condensed/files/barlow-condensed-latin-900-italic.woff2'
import text from '@fontsource/rajdhani/files/rajdhani-latin-700-normal.woff2'
import { arena } from './arena'
const $ = (id) => document.getElementById(id)
for (const [name, font, weight] of [
  ['Display', display, 800],
  ['Logo', logo, 900],
  ['Text', text, 700],
]) {
  const face = new FontFace(name, 'url(' + font + ')', {
    weight: String(weight),
    style: name === 'Text' ? 'normal' : 'italic',
  })
  document.fonts.add(face)
  face.load()
}
const icons = {
  keys: 'M2 5h20v14H2z M6 9h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M6 12h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M8 15h8',
  volume: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  gear: 'M10 2h4l.7 2.6 2 .9 2.6-1 2.1 3.7-2 1.9v3.8l2 1.9-2.1 3.7-2.6-1-2 .9L14 22h-4l-.7-2.6-2-.9-2.6 1-2.1-3.7 2-1.9v-3.8l-2-1.9 2.1-3.7 2.6 1 2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M1 12h5m12 0h5M12 1v5m0 12v5M12 12h.1',
  users: 'M15 8A4 4 0 1 1 7 8a4 4 0 1 1 8 0M3 20q0-6 8-6t8 6ZM18 5q5 3 0 6m2 4 2 4',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  tick: 'M4 12l5 5L20 6',
  rotate: 'M8 6C0 7 0 16 12 16S25 7 16 6M9 12l4 4-4 4',
  close: 'M5 5l14 14M19 5 5 19',
  pause: 'M8 5v14M16 5v14',
  bomb: 'M18 14a7 7 0 1 1-14 0 7 7 0 1 1 14 0M11 7V4h4l2-2h3l1 3',
  Assault: 'M3 9l9-6 9 6M3 15l9-6 9 6M3 21l9-6 9 6',
  Scout: 'M14 1 4 14h7l-1 9 10-14h-7Z',
  Heavy: 'M3 4l9-2 9 2v9l-9 9-9-9ZM12 6v11',
  Sniper: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M1 12h7m8 0h7M12 1v7m0 8v7',
}
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="' +
  (['pause', 'tick', 'Assault', 'right', 'left'].includes(name) ? 3 : 2) +
  '"><path d="' +
  icons[name] +
  '"/></svg>'
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)))
const names = ['Sky Citadel', 'Eclipse Forge', 'Jade Ruins', 'Neon Rift']
const url = (i, part) => require('../assets/' + i + '-' + part + '.webp')
const sprites = roster.map((r, i) =>
  [0, 1, 2, 3, 'gun'].map((k) => {
    let img = new Image()
    img.src = url(i, k)
    return img
  }),
)
document.querySelectorAll('.land img').forEach((img) => (img.src = worlds))
let fighter = 0,
  map = 0,
  stage,
  drag = null,
  idle = true,
  redraw = 0,
  state = 'lobby',
  audioCtx
let settings = {
  Sound: true,
  Music: true,
  Difficulty: 'Normal',
  'Screen shake': true,
  'Aim assist': true,
}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('rift-options')))
} catch {}
// Start from a user gesture so the audio context can play on mobile, too.
// Keep one decoded copy across matches and preserve the playhead on pause.
let unlocked = false,
  musicBuffer,
  musicGain,
  musicSource,
  musicStart = 0,
  musicOffset = 0
function syncMusic() {
  const play = unlocked && settings.Sound && settings.Music && !document.hidden && state !== 'paused'
  if (!play) {
    if (musicSource) {
      const t = audioCtx.currentTime
      musicOffset = (t - musicStart + musicOffset) % musicSource.buffer.duration
      musicGain.gain.setTargetAtTime(0, t, 0.012)
      musicSource.stop(t + 0.06)
      musicSource = null
    }
    return
  }
  if (!window.AudioContext) return
  const ctx = (audioCtx ??= new AudioContext())
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  if (!musicBuffer) {
    musicBuffer = ctx.decodeAudioData(track.slice().buffer)
    musicBuffer
      .then((buffer) => {
        musicBuffer = buffer
        syncMusic()
      })
      .catch(() => {
        musicBuffer = null
      })
    return
  }
  if (musicBuffer instanceof Promise) return
  if (!musicSource) {
    musicSource = ctx.createBufferSource()
    musicSource.buffer = musicBuffer
    musicSource.loop = true
    musicGain = ctx.createGain()
    musicGain.gain.value = 0
    musicSource.connect(musicGain).connect(ctx.destination)
    musicStart = ctx.currentTime
    musicSource.start(musicStart, musicOffset)
  }
  musicGain.gain.setTargetAtTime(state === 'match' ? 0.17 : 0.28, ctx.currentTime, 0.12)
}
function unlockMusic() {
  unlocked = true
  syncMusic()
}
document.addEventListener('visibilitychange', syncMusic)
document.addEventListener('click', unlockMusic, { once: true })
document.addEventListener('keydown', unlockMusic, { once: true })
function sound(kind) {
  if (!settings.Sound) return
  try {
    const ctx = (audioCtx ??= new AudioContext())
    if (ctx.state === 'suspended') ctx.resume()
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      gain = ctx.createGain()
    const [f, stop, time, vol, type] = {
      click: [560, 960, 0.07, 0.04, 'sine'],
      start: [180, 730, 0.24, 0.07, 'triangle'],
      hit: [1080, 1710, 0.071, 0.044, 'sine'],
      boom: [140, 27, 0.47, 0.2, 'sawtooth'],
      gun: [188, 38, 0.102, 0.075, 'square'],
      reload: [480, 220, 0.095, 0.04, 'triangle'],
      heal: [440, 990, 0.19, 0.08, 'sine'],
      bot: [137, 46, 0.073, 0.026, 'sawtooth'],
    }[kind]
    osc.type = type
    osc.frequency.setValueAtTime(f, t)
    osc.frequency.exponentialRampToValueAtTime(stop, t + time)
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + time)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + time)
  } catch {}
}
function save() {
  syncMusic()
  $('audio').innerHTML = icon(settings.Sound ? 'volume' : 'mute')
  $('audio').title = settings.Sound ? 'Mute sound' : 'Enable sound'
  try {
    localStorage.setItem('rift-options', JSON.stringify(settings))
  } catch {}
}
save()
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) sound('click')
})
for (let i = 0; i < 52; i++) {
  const e = document.createElement('i')
  e.style.cssText =
    'width:' +
    (1 + Math.random() * 2) +
    'px;height:' +
    (1 + Math.random() * 5) +
    'px;left:' +
    Math.random() * 97 +
    '%;animation-duration:' +
    (6 + Math.random() * 9) +
    's;animation-delay:-' +
    Math.random() * 16 +
    's'
  $('sparks').append(e)
}
function select(i) {
  fighter = i
  $('still').src = url(i, 'poster')
  $('still').hidden = false
  $('hero').hidden = true
  document.querySelectorAll('.fighter').forEach((b, k) => b.setAttribute('aria-pressed', k === i))
  if (stage) {
    stage.show(i)
    if (idle) redraw = performance.now() + 500
  }
}
roster.forEach((r, i) => {
  const b = document.createElement('button')
  b.className = r.name.length > 9 ? 'fighter long-name' : 'fighter'
  b.style.setProperty('--accent', r.color)
  b.innerHTML =
    '<img alt=""><strong>' +
    r.name +
    '</strong><span class="role">' +
    icon(r.role) +
    r.role +
    '</span><span class="tick">' +
    icon('tick') +
    '</span>'
  b.querySelector('img').src = url(i, 'poster')
  b.title = r.gun
  b.onclick = () => select(i)
  $('roster').append(b)
})
function offset(i) {
  return (
    '--left:' + (-(i % 2) * 100.78 - 0.11) + '%;--top:' + (-Math.floor(i / 2) * 100.78 - 0.11) + '%'
  )
}
function world(i) {
  map = (i + 4) % 4
  document.documentElement.style.cssText = offset(map)
  $('index').innerHTML = '<b>0' + (map + 1) + '</b>  /  04'
  $('mapName').textContent = names[map]
  $('marks').innerHTML = names.map((_, k) => (k === map ? '<i class="on"></i>' : '<i></i>')).join('')
  if (stage) {
    stage.world(map)
    if (idle) redraw = performance.now() + 400
  }
}
select(0)
world(0)
$('prev').onclick = () => world(map - 1)
$('next').onclick = () => world(map + 1)
$('audio').onclick = () => {
  settings.Sound = !settings.Sound
  save()
}
$('expand').onclick = async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  } catch {
    panel(
      'Fullscreen',
      '<p>Fullscreen is unavailable in this browser. Open the game in a separate tab or use the browser’s fullscreen controls.</p>',
    )
  }
}
function init() {
  if (stage) return
  try {
    $('hero').hidden = false
    stage = studio($('hero'), !idle)
    stage.show(fighter)
    stage.world(map)
    redraw = performance.now() + 650
  } catch {
    $('hero').hidden = true
    $('rotate').hidden = true
  }
}
const figure = $('figure')
figure.onpointerdown = (e) => {
  init()
  if (!stage) return
  figure.setPointerCapture(e.pointerId)
  drag = e.clientX
}
figure.onpointermove = (e) => {
  if (drag === null) return
  stage.move(e.clientX - drag)
  drag = e.clientX
  redraw = performance.now() + 650
}
figure.onlostpointercapture = () => (drag = null)
figure.ondblclick = () => {
  stage?.reset()
  redraw = performance.now() + 500
}
window.addEventListener('resize', () => {
  if (stage && state === 'lobby') {
    stage.setCam()
    redraw = performance.now() + 400
  }
})
function frame(t) {
  requestAnimationFrame(frame)
  if (!stage || state !== 'lobby' || $('modal').open || (!idle && t > redraw)) return
  $('hero').hidden = false
  stage.draw(t)
  $('still').hidden = true
}
requestAnimationFrame(frame)
try {
  const gl = $('hero').getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  if (!gl) {
    idle = false
    $('rotate').hidden = true
  } else {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    idle =
      !!ext &&
      !/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) &&
      !matchMedia('(prefers-reduced-motion:reduce)').matches
    if (idle)
      setTimeout(() => {
        if (state === 'lobby') init()
      }, 500)
  }
} catch {}
function panel(title, html) {
  $('content').innerHTML = '<h2>' + title + '</h2>' + html
  if (!$('modal').open) $('modal').showModal()
}
function dismiss() {
  if (state === 'paused') {
    resume()
  } else if (state === 'end') {
    lobby()
  } else $('modal').close()
}
$('close').onclick = dismiss
$('modal').oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
$('modal').onclick = (e) => {
  if (e.target !== $('modal')) return
  const r = e.target.getBoundingClientRect()
  if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dismiss()
}
$('choose').onclick = () => {
  panel(
    'Battleworld',
    '<div id="grid">' +
      names
        .map(
          (n, i) =>
            '<button class="thumb" aria-pressed="' +
            (i === map) +
            '" style="' +
            offset(i) +
            '"><div class="land"><img alt=""></div><strong>' +
            n +
            '</strong></button>',
        )
        .join('') +
      '</div>',
  )
  document.querySelectorAll('.thumb').forEach((b, i) => {
    b.firstChild.firstChild.src = worlds
    b.onclick = () => {
      world(i)
      dismiss()
    }
  })
}
const row = (l, r) => '<div class="row">' + l + '<b>' + r + '</b></div>'
$('controls').onclick = () =>
  panel(
    'Controls',
    '<p>First to 10 eliminations wins. After 3 minutes the highest score wins. Collect green health kits and keep your jetpack fueled by landing.</p>' +
      row('Move', 'A / D or ← →') +
      row('Jetpack', 'W / ↑ / Space') +
      row('Drop through', 'S / ↓') +
      row('Aim & fire', 'Mouse + left click') +
      row('Grenade', 'G / Right click') +
      row('Reload', 'R') +
      row('Music', 'M') +
      row('Pause', 'Esc / P') +
      '<p>Touch the left side to move and fly. Drag on the right to aim and fire. Tap the grenade button to throw.</p>',
  )
function options() {
  panel(
    'Settings',
    Object.keys(settings)
      .map(
        (key) =>
          '<button class="row">' +
          key +
          '<b>' +
          (typeof settings[key] === 'boolean' ? (settings[key] ? 'On' : 'Off') : settings[key]) +
          '</b></button>',
      )
      .join('') +
      '<p>Rift Flight · Press M to toggle the soundtrack. Sound controls all audio.</p><p>Difficulty controls bot accuracy and reaction time. Aim assist helps line up shots near targets.</p>',
  )
  document.querySelectorAll('#content button').forEach(
    (b, i) =>
      (b.onclick = () => {
        let k = Object.keys(settings)[i]
        settings[k] =
          k === 'Difficulty'
            ? { Normal: 'Hard', Hard: 'Easy', Easy: 'Normal' }[settings[k]]
            : !settings[k]
        save()
        options()
      }),
  )
}
$('options').onclick = options
const game = arena(sprites, settings, sound, end, pause)
let combat
function start() {
  if (idle && !stage) init()
  if (idle && stage && !combat) combat = combatRig(stage)
  state = 'match'
  syncMusic()
  $('modal').close()
  $('lobby').hidden = true
  $('play').hidden = false
  sound('start')
  game.start(fighter, map, combat)
}
function pause() {
  if (state !== 'match') return
  state = 'paused'
  syncMusic()
  game.stop()
  panel(
    'Paused',
    '<p>' +
      names[map] +
      ' · Free for all</p><button id="resume" class="primary">Resume</button><button class="row" id="musicToggle"></button><button class="secondary" id="restart">Restart match</button><button class="secondary" id="return">Back to lobby</button>',
  )
  const toggle = $('musicToggle')
  toggle.onclick = toggleMusic
  refreshMusicLabel()
  $('resume').onclick = resume
  $('restart').onclick = start
  $('return').onclick = lobby
}
function resume() {
  state = 'match'
  syncMusic()
  $('modal').close()
  game.resume()
}
function lobby() {
  state = 'lobby'
  syncMusic()
  $('modal').close()
  $('sky').style.transform = ''
  $('lobby').hidden = false
  $('play').hidden = true
  stage?.setCam()
  redraw = performance.now() + 400
}
function end(results) {
  state = 'end'
  syncMusic()
  game.stop()
  panel(
    results[0].score === results[1].score ? 'Draw' : results[0].i === fighter ? 'Victory' : 'Defeat',
    '<p>' +
      names[map] +
      ' · Eliminations / Deaths</p>' +
      results
        .map((a) => row(a.name + (a.i === fighter ? ' · You' : ''), a.score + ' / ' + a.deaths))
        .join('') +
      '<button id="again" class="primary">Play again</button><button id="back" class="secondary">Back to lobby</button>',
  )
  $('again').onclick = start
  $('back').onclick = lobby
}
$('battle').onclick = start
$('pause').onclick = pause
function refreshMusicLabel() {
  const button = $('musicToggle')
  if (button) button.innerHTML = 'Music <b>' + (settings.Music ? 'On' : 'Off') + '</b>'
}
function toggleMusic() {
  settings.Music = !settings.Music
  save()
  refreshMusicLabel()
  if ($('modal').open && $('content').querySelector('h2')?.textContent === 'Settings') options()
}
window.addEventListener('blur', pause)
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) toggleMusic()
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state === 'match') {
      e.preventDefault()
      pause()
    } else if (state === 'paused' && e.code === 'KeyP') resume()
  }
})
