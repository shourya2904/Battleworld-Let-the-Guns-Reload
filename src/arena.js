import { roster } from './pilots'
const W = 1536,
  H = 846,
  floor = 784
const worlds = [
  [
    [0, 590, 243],
    [345, 535, 237],
    [650, 639, 236],
    [955, 535, 237],
    [1293, 590, 243],
    [133, 350, 290],
    [583, 340, 370],
    [1113, 350, 290],
  ],
  [
    [0, 420, 260],
    [280, 618, 248],
    [594, 485, 348],
    [1008, 618, 248],
    [1276, 420, 260],
    [378, 288, 193],
    [965, 288, 193],
    [686, 688, 161],
  ],
  [
    [0, 615, 189],
    [220, 450, 243],
    [465, 606, 273],
    [824, 535, 211],
    [1093, 637, 217],
    [1262, 399, 274],
    [629, 325, 300],
    [66, 264, 163],
  ],
  [
    [0, 515, 279],
    [145, 308, 220],
    [363, 667, 239],
    [499, 433, 190],
    [689, 570, 160],
    [847, 433, 190],
    [934, 667, 239],
    [1171, 308, 220],
    [1257, 515, 279],
    [665, 258, 206],
  ],
]
const colors = ['#68e5ff', '#ff8129', '#46ffb5', '#ee6aff']
const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  rnd = (a, b) => a + Math.random() * (b - a),
  hyp = Math.hypot
const $ = (id) => document.getElementById(id)
export function arena(sprites, settings, sound, end, pause) {
  const canvas = $('field'),
    c = canvas.getContext('2d'),
    sticks = $('sticks'),
    sky = $('sky')
  const keys = new Set(),
    inputs = { left: null, right: null },
    pointer = { x: 0, y: 0, down: false },
    touch = matchMedia('(pointer:coarse)').matches
  let live,
    frameAtlas,
    actors,
    me,
    map,
    accent,
    plats,
    packs,
    bullets,
    bombs,
    particles,
    feed,
    skyBits,
    decals
  let run = false,
    clock = 0,
    elapsed = 0,
    last = 0,
    timer,
    scale,
    sw,
    sh,
    viewW,
    viewH,
    dpr,
    shake,
    camX,
    camY,
    hit = 0,
    flash = 0,
    msg = '',
    msgTime = 0,
    matchId = 0
  let moveX = 0,
    moveY = 0,
    touchAim = null,
    aimMode = touch
  // Track the fighter closely in the middle. Blend in travel across the full
  // arena so scrolling continues even when the fighter approaches a wall.
  function followAxis(position, first, last, view, size, anchor) {
    const travel = size - view
    const progress = clamp((position - first) / (last - first), 0, 1)
    const centered = position - view * anchor
    const margin = Math.min(view * 0.17, travel / 2)
    let target = centered
    if (centered < margin) {
      target = Math.max(0, centered + margin) ** 2 / (4 * margin)
    } else if (centered > travel - margin) {
      target = travel - Math.max(0, travel - centered + margin) ** 2 / (4 * margin)
    }
    return target * 0.64 + travel * progress * 0.36
  }
  function followPlayer(dt) {
    const x = followAxis(me.x, 24, W - 24, viewW, W, 0.5)
    const y = followAxis(me.y, 142, floor - 33, viewH, H, 0.53)
    if (dt === undefined) {
      camX = x
      camY = y
      return
    }
    const blend = 1 - Math.exp(-12 * dt)
    camX += (x - camX) * blend
    camY += (y - camY) * blend
  }
  function resize() {
    sw = innerWidth
    sh = innerHeight
    dpr = Math.min(devicePixelRatio, 1.65)
    canvas.width = sw * dpr
    canvas.height = sh * dpr
    // Reserve room for camera movement on both axes, including wide screens.
    scale = Math.max(sw / 1050, sh / (sw < sh ? 690 : 630), Math.min(sw / 885, sh / 525))
    viewW = sw / scale
    viewH = sh / scale
    if (me) followPlayer()
  }
  window.addEventListener('resize', () => {
    if (run) resize()
  })
  function input(e, on) {
    if (!run) return
    if (on) {
      keys.add(e.code)
      if (!e.repeat) {
        if (e.code === 'KeyG') grenade()
        if (e.code === 'KeyR') reload(me)
      }
    } else keys.delete(e.code)
    if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.code))
      e.preventDefault()
  }
  window.addEventListener('keydown', (e) => input(e, true))
  window.addEventListener('keyup', (e) => input(e, false))
  canvas.oncontextmenu = (e) => e.preventDefault()
  function point(e) {
    if (e.pointerType === 'mouse') {
      pointer.x = e.clientX
      pointer.y = e.clientY
      aimMode = false
      return
    }
    for (const [key, v] of Object.entries(inputs)) {
      if (!v || v.id !== e.pointerId) continue
      let dx = e.clientX - v.x,
        dy = e.clientY - v.y,
        len = hyp(dx, dy),
        r = Math.min(sw, sh) * 0.068,
        m = Math.min(1, r / (len || 1))
      v.knob.style.transform = 'translate(' + dx * m + 'px,' + dy * m + 'px)'
      if (key === 'left') {
        moveX = (dx * m) / r
        moveY = (dy * m) / r
      } else {
        touchAim = len > r * 0.17 ? Math.atan2(dy, dx) : null
        pointer.down = touchAim !== null
      }
    }
  }
  canvas.onpointerdown = (e) => {
    if (!run) return
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType === 'mouse') {
      point(e)
      if (e.button === 2) grenade()
      else if (e.button === 0) pointer.down = true
      return
    }
    aimMode = true
    sticks.hidden = false
    const key = e.clientX < sw / 2 ? 'left' : 'right',
      stick = $(key === 'left' ? 'move' : 'aim')
    stick.style.left = e.clientX + 'px'
    stick.style.top = e.clientY + 'px'
    stick.style.transform = 'translate(-50%,-50%)'
    inputs[key] = { id: e.pointerId, knob: stick.firstElementChild, x: e.clientX, y: e.clientY }
    point(e)
  }
  canvas.onpointermove = point
  function release(id) {
    for (const [key, v] of Object.entries(inputs))
      if (v && (id === undefined || v.id === id)) {
        v.knob.parentElement.removeAttribute('style')
        v.knob.removeAttribute('style')
        inputs[key] = null
        if (key === 'left') {
          moveX = moveY = 0
        } else {
          touchAim = null
          pointer.down = false
        }
      }
  }
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      (e) => {
        if (e.pointerType === 'mouse') pointer.down = false
        else release(e.pointerId)
      }
  $('grenade').onpointerdown = grenade
  function stop() {
    run = false
    matchId++
    keys.clear()
    release()
    pointer.down = false
  }
  function resume() {
    run = true
    resize()
    last = performance.now()
    let id = ++matchId
    const frame = (t) => {
      if (id !== matchId || !run) return
      const dt = clamp((t - last) / 1000, 0, 0.09)
      last = t
      clock += dt
      while (clock > 1 / 120 && run) {
        update(1 / 120)
        clock -= 1 / 120
      }
      draw()
      if (run) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  function start(chosen, level, combat) {
    live = combat
    stop()
    resize()
    map = level
    accent = colors[level]
    elapsed = -2.25
    timer = 180
    clock = shake = flash = hit = msgTime = 0
    bullets = []
    particles = []
    bombs = []
    feed = []
    pointer.x = sw * 0.67
    pointer.y = sh * 0.46
    plats = [...worlds[level], [0, floor, W]].map(([x, y, w]) => ({ x, y, w }))
    packs = [plats[1], plats[plats.length - 3]].map((p) => ({ x: p.x + p.w / 2, y: p.y - 29, time: 0 }))
    for (const b of packs) b.x -= 57
    actors = roster.map((a, i) => ({ ...a, i, score: 0, deaths: 0, max: [110, 100, 125, 93][i] }))
    me = actors[chosen]
    let count = 1
    for (const a of actors) spawn(a, a === me ? 0 : count++)
    skyBits = Array.from({ length: 68 }, () => ({
      x: rnd(0, W),
      y: rnd(0, H),
      size: rnd(0.6, 3),
      v: rnd(10, 49),
    }))
    sticks.hidden = !aimMode
    canvas.style.cursor = 'none'
    decals = terrain()
    resume()
  }
  function spawn(a, initial) {
    let p
    if (initial !== undefined) {
      const choices = [
        [1, 3, 5, 7],
        [1, 3, 5, 6],
        [1, 4, 6, 5],
        [2, 6, 3, 5],
      ]
      p = plats[choices[map][initial]]
    } else {
      const enemies = actors.filter((b) => b !== a && !b.dead)
      p = plats
        .slice(0, -1)
        .map((q) => [
          q,
          Math.min(900, ...enemies.map((b) => hyp(q.x + q.w / 2 - b.x, q.y - 35 - b.y))) + rnd(0, 155),
        ])
        .sort((a, b) => b[1] - a[1])[0][0]
    }
    Object.assign(a, {
      x: p.x + p.w * 0.5,
      y: p.y - 33,
      vx: 0,
      vy: 0,
      hp: a.max,
      dead: 0,
      ammo: a.clip,
      cd: 0,
      reload: 0,
      fuel: 1,
      ground: true,
      jet: false,
      drop: 0,
      angle: p.x > W / 2 ? Math.PI : 0,
      blink: 0,
      shield: initial === undefined ? 1.32 : 0,
      think: rnd(0.3, 0.83),
      target: null,
      wander: 0,
      fire: 0,
      grenades: 2,
      regen: 0,
      throw: 0,
      recoil: 0,
    })
    if (a === me) followPlayer()
  }
  function reload(a) {
    if (a.dead || a.reload || a.ammo === a.clip) return
    a.reload = a.i === 1 ? 1 : 1.42
    if (a === me) sound('reload')
  }
  function grenade() {
    if (!run || elapsed < 0 || me.dead || !me.grenades || me.throw) return
    me.grenades--
    me.throw = 0.65
    me.shield = 0
    bombs.push({
      x: me.x,
      y: me.y,
      vx: Math.cos(me.angle) * 500 + me.vx * 0.41,
      vy: Math.sin(me.angle) * 500 - 145,
      time: 1.35,
    })
    sound('reload')
  }
  function burst(x, y, color, count, speed = 170) {
    for (let i = 0; i < count; i++) {
      let ang = rnd(0, 6.29),
        s = rnd(20, speed)
      particles.push({
        x,
        y,
        vx: s * Math.cos(ang),
        vy: s * Math.sin(ang),
        color,
        life: rnd(0.12, 0.48),
        r: rnd(1, 4),
      })
    }
  }
  function hurt(a, by, dmg) {
    if (a.dead || a.shield) return
    a.hp -= dmg
    a.blink = 0.1
    if (by === me) {
      hit = 0.1
      sound('hit')
    }
    if (a === me) {
      flash = 0.24
      shake = Math.max(shake, 3)
    }
    if (a.hp > 0) return
    by.score++
    a.deaths++
    a.dead = 2.4
    a.hp = 0
    burst(a.x, a.y, a.color, 28, 330)
    burst(a.x, a.y, '#fff3b0', 17, 210)
    sound('boom')
    feed.unshift({ a: by, b: a, time: 3.6 })
    feed.length = Math.min(3, feed.length)
    if (by === me) {
      msg = 'ELIMINATED  ' + a.name.toUpperCase()
      msgTime = 1.2
    }
    if (a === me) {
      msg = 'TAKEN OUT BY  ' + by.name.toUpperCase()
      msgTime = 2.35
    }
  }
  function fire(a) {
    if (a.cd || a.reload || a.dead) return
    if (a.ammo <= 0) {
      reload(a)
      return
    }
    a.cd = a.rate
    a.ammo--
    a.shield = 0
    a.recoil = 1
    sound(a === me ? 'gun' : 'bot')
    const bot = a !== me
    const spread = bot
      ? { Easy: 0.243, Normal: 0.142, Hard: 0.068 }[settings.Difficulty]
      : [0.027, 0.074, 0.045, 0.003][a.i]
    const angle = a.angle + rnd(-spread, spread)
    for (let n = 0; n < (a.i === 2 ? (bot ? 6 : 7) : 1); n++) {
      const ang = angle + (a.i === 2 ? (n - (bot ? 2.5 : 3)) * 0.078 : 0),
        x = Math.cos(ang),
        y = Math.sin(ang)
      bullets.push({
        x: a.x + x * 21,
        y: a.y + 4 + y * 21,
        vx: x * a.speed,
        vy: y * a.speed,
        by: a,
        time: a.i === 2 ? 0.563 : 1.65,
      })
    }
    if (!a.ammo) reload(a)
  }
  function clearLine(a, b) {
    for (const p of plats) {
      if ((a.y - p.y) * (b.y - p.y) >= 0) continue
      const x = a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y)
      if (x >= p.x && x <= p.x + p.w) return false
    }
    return true
  }
  function bot(a, dt) {
    const difficulty = { Easy: 0.72, Normal: 1, Hard: 1.24 }[settings.Difficulty]
    a.think -= dt
    a.fire -= dt
    if (a.think < 0 || a.target?.dead) {
      const options = actors.filter((b) => a !== b && !b.dead)
      const cost = (b) =>
        hyp(a.x - b.x, a.y - b.y) + (clearLine(a, b) ? 0 : 310) + (b.shield > 0 ? 262 : 0)
      options.sort((u, v) => cost(u) - cost(v))
      if (a.target !== options[0]) a.fire = rnd(0.21, 0.56) / difficulty
      a.target = options[0]
      a.think = rnd(0.25, 0.48) / difficulty
      a.wander = rnd(-1, 1)
      a.flying = Math.random() < 0.17
    }
    const b = a.target
    if (!b || b.dead) return [0, false, false]
    let dx = b.x - a.x,
      dy = b.y - a.y,
      dist = hyp(dx, dy),
      visible = clearLine(a, b),
      lead = (dist / a.speed) * 0.54 * difficulty
    a.angle = Math.atan2(dy - 4 + b.vy * lead, dx + b.vx * lead)
    if (visible && a.fire <= 0 && dist < (a.i === 2 ? 405 : 870) && !b.shield) {
      fire(a)
      if (Math.random() < 0.018) a.fire = rnd(0.21, 0.48) / difficulty
    }
    let go =
      Math.sign(dx) *
      (Math.abs(dx) > (a.i === 2 ? 140 : 266) ? 1 : Math.abs(dx) < 90 ? -0.68 : a.wander)
    if (a.x < 90) go = 0.94
    if (a.x > W - 90) go = -0.94
    const jet = (dy < -52 || a.flying || (!visible && dy < 25)) && a.vy > -188 && a.fuel > 0.09
    return [go * 0.76 * difficulty, jet, !visible && dy > 60]
  }
  function player() {
    let dx = pointer.x / scale + camX - me.x,
      dy = pointer.y / scale + camY - me.y - 4
    let angle = aimMode ? (touchAim ?? me.angle) : Math.atan2(dy, dx)
    if (settings['Aim assist'] && pointer.down) {
      let best = aimMode ? 0.42 : 0.109
      for (const b of actors)
        if (b !== me && !b.dead && !b.shield && clearLine(me, b)) {
          const q = Math.atan2(b.y - me.y - 4, b.x - me.x),
            gap = Math.abs(Math.atan2(Math.sin(q - angle), Math.cos(q - angle)))
          if (gap < best) {
            best = gap
            angle = q
          }
        }
    }
    me.angle = angle
    if (pointer.down) fire(me)
    const has = (...codes) => codes.some((code) => keys.has(code))
    return [
      clamp(moveX + Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft')), -1, 1),
      moveY < -0.28 || has('KeyW', 'Space', 'ArrowUp'),
      moveY > 0.56 || has('KeyS', 'ArrowDown'),
    ]
  }
  function stepActor(a, dt) {
    if (a.dead) {
      a.dead = Math.max(0, a.dead - dt)
      if (!a.dead) spawn(a)
      return
    }
    if (a.reload) {
      a.reload = Math.max(0, a.reload - dt)
      if (!a.reload) a.ammo = a.clip
    }
    for (const k of ['cd', 'drop', 'shield', 'blink', 'throw']) a[k] = Math.max(0, a[k] - dt)
    a.recoil = Math.max(0, a.recoil - dt * 9)
    if (a.grenades < 2 && (a.regen += dt) > 8) {
      a.regen = 0
      a.grenades++
    }
    const [move, fly, drop] = a === me ? player() : bot(a, dt)
    if (drop && a.ground && a.y < floor - 34) a.drop = 0.18
    a.vx += (move * [272, 323, 230, 257][a.i] - a.vx) * dt * 13
    a.jet = fly && a.fuel > 0
    if (a.jet) {
      a.vy = Math.max(-342, a.vy - 1510 * dt)
      a.fuel = Math.max(0, a.fuel - 0.41 * dt)
      if (Math.random() < 0.52)
        particles.push({
          x: a.x - Math.sign(Math.cos(a.angle)) * 17,
          y: a.y + 13,
          vx: rnd(-30, 30),
          vy: rnd(94, 247),
          r: rnd(1, 4),
          color: a.color,
          life: 0.18,
        })
    } else {
      a.vy = Math.min(528, a.vy + 1010 * dt)
      if (!fly) a.fuel = Math.min(1, a.fuel + dt * (a.ground ? 0.74 : 0.14))
    }
    let prev = a.y + 33
    a.x = clamp(a.x + a.vx * dt, 24, W - 24)
    a.y += a.vy * dt
    if (a.y < 142) {
      a.y = 142
      a.vy = Math.max(0, a.vy)
    }
    a.ground = false
    if (a.vy >= 0)
      for (const p of plats) {
        if (p.y !== floor && a.drop > 0) continue
        if (a.x >= p.x - 9 && a.x <= p.x + p.w + 9 && prev <= p.y + 0.01 && a.y + 33 >= p.y) {
          a.y = p.y - 33
          a.vy = 0
          a.ground = true
          break
        }
      }
    for (const pack of packs)
      if (!pack.time && a.hp < a.max && hyp(pack.x - a.x, pack.y - a.y) < 36) {
        a.hp = Math.min(a.max, a.hp + 49)
        pack.time = 10
        burst(a.x, a.y, '#64ff96', 14)
        if (a === me) sound('heal')
      }
  }
  function collide(b, dt) {
    const old = b.y
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.time -= dt
    return plats.some((p) => b.x >= p.x && b.x <= p.x + p.w && (old - p.y) * (b.y - p.y) <= 0)
  }
  function update(dt) {
    elapsed += dt
    if (elapsed < 0) return
    timer -= dt
    flash = Math.max(0, flash - dt)
    hit = Math.max(0, hit - dt)
    shake = Math.max(0, shake - 18 * dt)
    msgTime -= dt
    for (let f of feed) f.time -= dt
    for (let p of packs) p.time = Math.max(0, p.time - dt)
    actors.forEach((a) => stepActor(a, dt))
    bombs = bombs.filter((b) => {
      b.vy += 735 * dt
      if (collide(b, dt)) {
        b.y -= b.vy * dt
        b.vy *= -0.58
        b.vx *= 0.8
      }
      if (b.x < 5 || b.x > W - 5) b.vx *= -1
      if (b.time > 0 && !actors.some((a) => a !== me && !a.dead && hyp(b.x - a.x, b.y - a.y) < 31))
        return true
      sound('boom')
      shake = 10
      burst(b.x, b.y, '#ffa32d', 48, 476)
      burst(b.x, b.y, '#fff', 24, 316)
      for (const a of actors)
        if (a !== me && hyp(a.x - b.x, a.y - b.y) < 152)
          hurt(a, me, 119 - 0.48 * hyp(a.x - b.x, a.y - b.y))
      return false
    })
    bullets = bullets.filter((b) => {
      if (collide(b, dt)) {
        burst(b.x, b.y, '#ffe4ae', 3, 75)
        return false
      }
      if (b.time < 0 || b.y < 0 || b.x < 0 || b.x > W) return false
      for (const a of actors) {
        if (a === b.by || a.dead || a.shield || Math.abs(a.x - b.x) > 21 || Math.abs(a.y - b.y) > 31)
          continue
        hurt(
          a,
          b.by,
          b.by.dmg * (b.by === me ? 1 : { Easy: 0.52, Normal: 0.74, Hard: 0.95 }[settings.Difficulty]),
        )
        burst(b.x, b.y, a.color, 5)
        return false
      }
      return true
    })
    particles = particles.filter((p) => {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += 310 * dt
      p.life -= dt
      return p.life > 0
    })
    if (!me.dead) followPlayer(dt)
    if (timer <= 0 || actors.some((a) => a.score >= 10))
      end([...actors].sort((a, b) => b.score - a.score))
  }
  function rect(x, y, w, h, color, ctx = c) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function line(x, y, x2, y2, color, w = 2, ctx = c) {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  function poly(pts, color, ctx = c) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1])
    ctx.closePath()
    ctx.fill()
  }
  function text(str, x, y, size, col = '#fff', align = 'center', font = 'Display') {
    c.fillStyle = col
    c.textAlign = align
    c.font = (font === 'Display' ? 'italic 800 ' : '700 ') + size + 'px ' + font
    c.fillText(str, x, y)
  }
  function glow(x, y, size, col, ctx = c) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, size)
    fill.addColorStop(0, col + 'b9')
    fill.addColorStop(0.4, col + '3a')
    fill.addColorStop(1, col + '00')
    rect(x - size, y - size, size * 2, size * 2, fill, ctx)
  }
  // Build platforms once per match from repeatable panel, crystal and ivy motifs.
  function terrain() {
    const layer = document.createElement('canvas')
    layer.width = W
    layer.height = H
    const g = layer.getContext('2d'),
      plate = ['#293d56', '#502e31', '#17443f', '#2a2451'][map]
    for (const p of plats) {
      let { x, y, w } = p,
        r = x + w,
        h = y === floor ? 94 : 38
      if (map !== 3)
        for (let j = 0; j < w / 11; j++) {
          let px = rnd(x + 15, r - 15),
            b = rnd(6, 17),
            k = rnd(12, 63)
          poly(
            [px - b, y + 17, px + b, y + 16, px + b * 0.84, y + k * 0.79, px - b * 0.57, y + k + 19],
            '#091427',
            g,
          )
          poly([px - b, y + 22, px, y + 19, px - b * 0.57, y + k + 19], plate, g)
          if (map === 2) {
            line(px, y + 24, px + 2, y + k + 21, '#158578', 2, g)
            for (let t = 0; t < k; t += 9)
              poly([px, y + 20 + t, px + rnd(-14, 14), y + 29 + t, px, y + 32 + t], '#24786c', g)
          }
        }
      poly([x, y, r, y, r, y + h * 0.49, r - 14, y + h, x + 14, y + h, x, y + h * 0.49], '#060c19', g)
      const count = Math.floor(w / 59),
        span = w / count
      for (let i = 0; i < count; i++) {
        let l = x + i * span,
          rr = l + span,
          m = (l + rr) / 2
        poly(
          [l + 1, y + 3, rr - 1, y + 3, rr - 1, y + 19, rr - 10, y + 30, l + 10, y + 30, l + 1, y + 19],
          plate,
          g,
        )
        poly([l + 4, y + 11, rr - 4, y + 11, rr - 13, y + 26, l + 14, y + 26], '#0a1321', g)
        rect(l + 2, y + 4, span - 4, 3, '#72839a', g)
        rect(l + 3, y + 7, span - 6, 1, '#bccbe0', g)
        rect(m - 7, y + 17, 14, 3, i % 3 === 0 ? accent : '#263b55', g)
        if (i % 3 === 0) glow(m, y + 18, 19, accent, g)
        line(l + 4, y + 10, l + 11, y + 22, '#64728d', 1, g)
        if (map === 3) line(m - 14, y + 34, m + 14, y + 34, accent, 2, g)
      }
      g.shadowBlur = 10
      g.shadowColor = accent
      rect(x, y, w, 4, accent, g)
      rect(x + 1, y, w - 2, 1, '#fff', g)
      g.shadowBlur = 0
      if (map === 1 || map === 2)
        for (let j = 0; j < w / 14; j++) {
          let px = rnd(x + 6, r - 7),
            h = rnd(1, 16)
          poly([px - 4, y, px + 4, y, px + 8, y - h], j % 3 ? plate : accent, g)
        }
    }
    return layer
  }
  function bar(x, y, w, h, pct, color) {
    rect(x, y, w, h, '#020711dc')
    rect(x + 1, y + 1, (w - 2) * clamp(pct, 0, 1), h - 2, color)
  }
  function actor(a) {
    if (a.dead) return
    const flip = Math.cos(a.angle) < 0 ? -1 : 1,
      dir = flip === 1 ? a.angle : Math.PI - a.angle
    const walk = Math.abs(a.vx) > 44 ? Math.floor(elapsed * 11) % 4 : 0
    let y = a.y + (a.ground && walk % 2 ? 1 : 0)
    c.save()
    c.translate(a.x, y)
    c.scale(flip, 1)
    if (a.shield > 0) {
      c.strokeStyle = '#b1edff'
      c.lineWidth = 1.7
      c.beginPath()
      c.arc(0, 0, 44, 0, Math.PI * 2)
      c.stroke()
      c.fillStyle = '#71eaff3c'
      c.fill()
    }
    if (a.jet) {
      let len = rnd(21, 45)
      glow(-17, 23, 31, a.color)
      poly([-24, 6, -11, 6, -20, len + 12], a.color)
      poly([-21, 7, -14, 7, -19, len * 0.74], '#ffffd2')
    }
    let id = a.ground ? [0, 1, 0, 2][walk] || 0 : 3
    if (a === me) {
      c.shadowColor = '#ff9e27'
      c.shadowBlur = 6
    } else {
      c.shadowColor = '#0009'
      c.shadowBlur = 5
    }
    if (frameAtlas) c.drawImage(frameAtlas, a.i * 160, 0, 160, 160, -62, -60, 121, 121)
    else c.drawImage(sprites[a.i][id], -41, -42, 79, 79)
    c.shadowBlur = 0
    if (a.blink > 0.04) {
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = 0.73
      if (frameAtlas) c.drawImage(frameAtlas, a.i * 160, 0, 160, 160, -62, -60, 121, 121)
      else c.drawImage(sprites[a.i][id], -41, -42, 79, 79)
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = 1
    }
    c.translate(0, 4)
    c.rotate(dir)
    c.translate(-a.recoil * 5, 0)
    if (!frameAtlas) c.drawImage(sprites[a.i][4], -18, -32, 65, 65)
    if (a.recoil > 0.51) {
      glow(44, 0, 25, '#ffae21')
      poly([38, -5, 65, 0, 38, 5], '#fff9bc')
    }
    c.restore()
    const col = a === me ? '#ffb03b' : '#ff5468'
    bar(a.x - 25, y - 54, 50, 6, a.hp / a.max, col)
    c.shadowColor = '#010816'
    c.shadowBlur = 4
    text(a === me ? 'YOU' : a.name.toUpperCase(), a.x, y - 58, 15, a === me ? '#ffcd61' : '#fff')
    c.shadowBlur = 0
    if (a === me) poly([a.x - 5, y - 46, a.x + 5, y - 46, a.x, y - 40], col)
  }
  function hud() {
    const unit = Math.min(sh / 644, sw / 1000)
    const u = sw / sh < 1 ? sw / 820 : unit,
      w = sw / u,
      h = sh / u
    c.save()
    c.scale(u, u)
    const panel = '#040d1fe6',
      sub = '#b8cde0',
      gold = '#ffab36'
    poly([14, 14, 247, 14, 231, 84, 14, 84], panel)
    text(me.name.toUpperCase(), 28, 38, 22, me.color, 'left')
    text(Math.ceil(me.hp) + ' HP', 223, 37, 17, '#fff', 'right', 'Text')
    bar(28, 46, 192, 12, me.hp / me.max, me.hp < 30 ? '#ff4b54' : '#57f6a1')
    bar(62, 65, 154, 8, me.fuel, '#38dfff')
    text('JET', 28, 74, 14, '#55d9ff', 'left', 'Text')
    poly([w / 2 - 107, 12, w / 2 + 107, 12, w / 2 + 96, 76, w / 2 - 96, 76], panel)
    let time = Math.max(0, Math.ceil(timer))
    text(Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0'), w / 2, 44, 32)
    text('FIRST TO 10', w / 2, 65, 15, sub, 'center', 'Text')
    text(me.score, w / 2 - 71, 47, 34, gold)
    text('YOU', w / 2 - 71, 63, 12, gold, 'center', 'Text')
    text(Math.max(...actors.filter((a) => a !== me).map((a) => a.score)), w / 2 + 71, 47, 34, '#ff6570')
    text('BEST BOT', w / 2 + 71, 63, 12, '#ff8790', 'center', 'Text')
    if (w < 910) c.translate(57, 92)
    poly([w - 264, 14, w - 77, 14, w - 77, 84, w - 280, 84], panel)
    text(me.gun.toUpperCase(), w - 243, 39, 19, '#fff', 'left')
    text(
      me.reload ? 'RELOADING' : me.ammo + ' / ' + me.clip,
      w - 246,
      68,
      me.reload ? 18 : 24,
      gold,
      'left',
    )
    text('G × ' + me.grenades, w - 93, 67, 17, sub, 'right', 'Text')
    if (w < 910) c.translate(-57, -92)
    if (!aimMode && w >= 750 && sw > sh) {
      const help =
        elapsed < 10 ? 'A D  MOVE     SPACE  JETPACK     CLICK  FIRE     G  GRENADE     R  RELOAD' : ''
      if (help) {
        rect(w / 2 - 254, h - 37, 508, 30, '#041020df')
        text(help, w / 2, h - 16, 15, '#dae6ef', 'center', 'Text')
      }
    }
    c.shadowBlur = 4
    c.shadowColor = 'black'
    feed
      .filter((f) => f.time > 0)
      .forEach((f, j) =>
        text(
          f.a.name.toUpperCase() + '   ›   ' + f.b.name.toUpperCase(),
          w - 24,
          (w < 910 ? 192 : 113) + j * 22,
          17,
          f.a.color,
          'right',
        ),
      )
    for (const a of actors)
      if (!a.dead && a !== me) {
        const pos = ((a.x - camX) * scale) / u,
          height = ((a.y - camY) * scale) / u,
          y = clamp(height, 112, h - 55),
          x = clamp(pos, 28, w - 28)
        if (pos < -16) poly([8, y, 23, y - 10, 23, y + 10], a.color)
        else if (pos > w + 16) poly([w - 8, y, w - 23, y - 10, w - 23, y + 10], a.color)
        else if (height < -16) poly([x, 94, x - 9, 108, x + 9, 108], a.color)
        else if (height > h + 16) poly([x, h - 42, x - 9, h - 56, x + 9, h - 56], a.color)
      }
    if (elapsed < 0.52) {
      const count = elapsed < 0 ? Math.ceil(-elapsed / 0.75) : 'GO!'
      text(count, w / 2, h * 0.32, 78, gold)
      text('FREE FOR ALL', w / 2, h * 0.32 + 30, 26)
    }
    if (msgTime > 0) text(msg, w / 2, h * 0.28, 25, gold)
    if (me.dead) text('RESPAWN IN ' + Math.ceil(me.dead), w / 2, h * 0.5, 38)
    c.restore()
    if (!aimMode) {
      const x = pointer.x,
        y = pointer.y
      c.shadowColor = '#000'
      c.shadowBlur = 4
      for (let i = 0; i < 4; i++) {
        let a = (i * Math.PI) / 2 + (hit ? Math.PI / 4 : 0),
          dx = Math.cos(a),
          dy = Math.sin(a)
        line(x + dx * 5, y + dy * 5, x + dx * 13, y + dy * 13, hit ? gold : 'white', 2.6)
      }
      rect(x - 1, y - 1, 2, 2, gold)
      c.shadowBlur = 0
    }
  }
  function draw() {
    // Move the already-cropped sky independently of shake and the fixed HUD.
    // Overscan keeps the atlas edges outside the screen throughout the pan.
    const panX = (0.5 - camX / (W - viewW)) * Math.min(23, (32 * (W - viewW)) / viewW)
    const panY = (0.5 - camY / (H - viewH)) * Math.min(18, (32 * (H - viewH)) / viewH)
    sky.style.transform = `translate3d(${panX}%,${panY}%,0) scale(1.25)`
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, sw, sh)
    rect(0, 0, sw, sh, '#0512293a')
    const offset = settings['Screen shake'] ? shake : 0
    c.save()
    c.scale(scale, scale)
    c.translate(-camX + rnd(-offset, offset), -camY + rnd(-offset, offset))
    for (const b of skyBits)
      rect(b.x, (b.y - elapsed * b.v + H * 8) % H, b.size, b.size * 1.45, accent + 'a8')
    c.drawImage(decals, 0, 0)
    for (const pack of packs)
      if (!pack.time) {
        let { x, y } = pack
        y += Math.sin(elapsed * 3) * 4
        glow(x, y, 35, '#2dff95')
        rect(x - 16, y - 14, 32, 28, '#51ffa6')
        rect(x - 14, y - 12, 28, 24, '#0a553c')
        rect(x - 3, y - 9, 6, 18, 'white')
        rect(x - 9, y - 3, 18, 6, 'white')
      }
    frameAtlas = live?.(actors, elapsed, map)
    for (const a of actors) if (a !== me) actor(a)
    actor(me)
    c.globalCompositeOperation = 'lighter'
    for (const b of bullets) {
      let dx = b.vx * 0.027,
        dy = b.vy * 0.027
      line(b.x, b.y, b.x - dx, b.y - dy, b.by.color + 'c9', 6)
      line(b.x, b.y, b.x - dx, b.y - dy, '#fffcdd', 2)
      glow(b.x, b.y, 16, b.by.color)
    }
    for (const b of bombs) {
      glow(b.x, b.y, 21, '#ff5d13')
      rect(b.x - 6, b.y - 6, 12, 12, '#ffd13f')
    }
    for (const p of particles) {
      c.globalAlpha = Math.min(1, p.life * 6)
      line(p.x, p.y, p.x - p.vx * 0.032, p.y - p.vy * 0.032, p.color, p.r)
    }
    c.restore()
    if (flash) {
      c.strokeStyle = 'rgba(255,47,61,' + flash * 2 + ')'
      c.lineWidth = 34
      c.strokeRect(0, 0, sw, sh)
    }
    hud()
  }
  return { start, stop, resume }
}
