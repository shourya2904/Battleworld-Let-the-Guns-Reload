import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const roster = [
  {
    name: 'Carry',
    role: 'Assault',
    gun: 'Pulse rifle',
    color: '#ff730b',
    paint: 0xff5300,
    light: 0x00cfff,
    rate: 0.132,
    dmg: 17,
    clip: 24,
    speed: 795,
  },
  {
    name: 'Mythpat',
    role: 'Scout',
    gun: 'Arc SMG',
    color: '#11e2ff',
    paint: 0x008fcd,
    light: 0x07edff,
    rate: 0.078,
    dmg: 10,
    clip: 38,
    speed: 735,
  },
  {
    name: 'Techno',
    role: 'Heavy',
    gun: 'Scattergun',
    color: '#adf143',
    paint: 0x85bc14,
    light: 0xb3ff23,
    rate: 0.62,
    dmg: 15,
    clip: 7,
    speed: 660,
  },
  {
    name: 'Total Gaming',
    role: 'Sniper',
    gun: 'Railgun',
    color: '#c48aff',
    paint: 0x863cef,
    light: 0xff40df,
    rate: 0.78,
    dmg: 69,
    clip: 6,
    speed: 1330,
  },
]
const mesh = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const m = new T.Mesh(geo, mat)
  parent.add(m)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  return m
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const shapes = new Map()
function shape(id, fn) {
  if (!shapes.has(id)) shapes.set(id, fn())
  return shapes.get(id)
}
export function box(g, m, x, y, z, w, h, d, r = 0.04, ...rot) {
  return mesh(
    g,
    shape([w, h, d, r].join(), () =>
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    ),
    m,
    x,
    y,
    z,
    ...rot,
  )
}
export function cyl(g, m, x, y, z, a, b, h, n = 32, ...rot) {
  return mesh(
    g,
    shape('c' + [a, b, h, n].join(), () => new T.CylinderGeometry(a, b, h, n)),
    m,
    x,
    y,
    z,
    ...rot,
  )
}
function ell(g, m, x, y, z, w, h, d) {
  const o = mesh(
    g,
    shape('ball', () => new T.SphereGeometry(1, 36, 24)),
    m,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
// Layer of fine pitting, brushing and scratches shared by the metal finishes.
let surface
function grain() {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  let seed = 19077
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < size; y++) {
    const band = rand() * 14
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        v = rand() * 32 + band
      data.set([220 + v * 0.78, 177 + v, 230 + v * 0.55, 255], i)
    }
  }
  for (let k = 0; k < 110; k++) {
    let x = rand() * 256,
      y = rand() * 256
    for (let j = 0; j < rand() * 52; j++)
      data.set(
        [130, 134, 156, 255],
        4 * ((Math.floor(y + j * 0.34) % 256) * 256 + (Math.floor(x + j) % 256)),
      )
  }
  const t = new T.DataTexture(data, size, size)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
export function metal(color, metalness = 0.55, roughness = 0.52) {
  surface ??= grain()
  return new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    map: surface,
    bumpMap: surface,
    bumpScale: 0.014,
    roughnessMap: surface,
  })
}
export function lit(color, strength = 2) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: strength,
    metalness: 0.18,
    roughness: 0.24,
  })
}
const half = Math.PI / 2
export function makePilot(i) {
  const info = roster[i],
    root = new T.Group(),
    torso = group(root, 0, 2.01),
    head = group(torso, 0, 2.55)
  const armor = metal(info.paint, 0.35, 0.48),
    black = metal(0x101622, 0.32, 0.6),
    rubber = metal(0x080a10, 0.1, 0.9),
    steel = metal(0x53667c, 0.78, 0.39),
    edge = metal(0x94acbd, 0.78, 0.34),
    bone = metal(0xf0f4ed, 0.38, 0.5),
    glow = lit(info.light, 2.0),
    dim = lit(info.light, 1.3)
  const visor = new T.MeshStandardMaterial({ color: 0x061221, metalness: 0.83, roughness: 0.17 })
  const trim = i === 1 ? bone : i === 2 ? steel : black
  const legs = []
  box(torso, black, 0, 0.58, 0, 1.34, 1.15, 0.86, 0.23)
  cyl(torso, rubber, 0, 0.12, 0, 0.61, 0.53, 0.75, 10)
  cyl(torso, steel, 0, 1.38, 0, 0.63, 0.65, 0.39, 12)
  box(torso, steel, 0, 0.95, 0.08, 1.58, 0.79, 1.06, 0.22)
  box(torso, black, 0, 0.85, 0.23, 1.47, 0.68, 0.98, 0.17)
  for (let j = 0; j < 3; j++) box(torso, steel, 0, 0.07 + j * 0.17, 0.49, 0.64, 0.14, 0.19, 0.02)
  box(torso, rubber, 0, -0.08, 0, 1.49, 0.36, 1.01, 0.08)
  box(torso, edge, 0, -0.08, 0.55, 0.41, 0.28, 0.09)
  box(torso, black, 0, -0.08, 0.6, 0.3, 0.18, 0.05)
  box(torso, glow, 0, -0.07, 0.63, 0.16, 0.055, 0.025)
  for (const s of [-1, 1]) {
    let leg = group(root, s * 0.47, 1.88, 0)
    legs.push(leg)
    leg.rotation.z = s * (s < 0 ? 0.22 : 0.29)
    leg.rotation.y = s * 0.23
    box(leg, rubber, 0, -0.43, 0, 0.65, 0.88, 0.73, 0.23)
    box(leg, steel, 0, -0.45, 0.08, 0.69, 0.53, 0.74, 0.1)
    box(leg, black, 0, -0.43, 0.18, 0.62, 0.57, 0.62, 0.12)
    box(leg, trim, s * 0.32, -0.48, 0.02, 0.17, 0.51, 0.61, 0.06)
    box(leg, rubber, 0, -0.88, 0.02, 0.62, 0.45, 0.72, 0.14)
    box(leg, armor, 0, -0.91, 0.32, 0.59, 0.46, 0.34, 0.12, -0.22)
    box(leg, steel, 0, -0.99, 0.494, 0.31, 0.055, 0.03)
    box(leg, black, 0, -1.29, 0.01, 0.72, 0.65, 0.77, 0.11)
    box(leg, steel, 0, -1.32, 0.32, 0.5, 0.42, 0.23, 0.06, 0.11)
    box(leg, armor, s * 0.29, -1.32, 0.12, 0.19, 0.46, 0.68, 0.065)
    box(leg, black, 0, -1.63, 0.13, 0.8, 0.43, 1.12, 0.13, 0, 0, -leg.rotation.z)
    box(leg, rubber, 0, -1.81, 0.14, 0.84, 0.17, 1.15, 0.04, 0, 0, -leg.rotation.z)
    box(leg, steel, 0, -1.59, 0.49, 0.75, 0.3, 0.48, 0.09, 0, 0, -leg.rotation.z)
    for (let j = -2; j <= 2; j++) box(leg, rubber, j * 0.133, -1.73, 0.714, 0.062, 0.098, 0.034, 0.01)
    box(torso, black, s * 0.655, -0.09, 0.32, 0.45, 0.52, 0.55, 0.074, 0, s * 0.21)
    box(torso, steel, s * 0.65, -0.05, 0.607, 0.37, 0.32, 0.09)
    box(torso, rubber, s * 0.65, -0.1, 0.662, 0.088, 0.2, 0.042)
    box(torso, armor, s * 0.399, 1.025, 0.573, 0.83, 0.46, 0.36, 0.083, 0, s * 0.22, s * 0.28)
    box(torso, edge, s * 0.32, 0.73, 0.722, 0.58, 0.056, 0.07, 0.02, 0, s * 0.17, s * 0.32)
    box(torso, glow, s * 0.112, 1, 0.812, 0.267, 0.091, 0.038, 0.017, 0, 0, s * 0.48)
    // Dual booster pack
    cyl(torso, black, s * 0.78, 0.96, -0.64, 0.31, 0.31, 1.78, 10)
    cyl(torso, steel, s * 0.78, 1.86, -0.64, 0.22, 0.31, 0.21, 10)
    cyl(torso, armor, s * 0.78, 1.31, -0.64, 0.334, 0.334, 0.8, 10)
    cyl(torso, dim, s * 0.78, 0.81, -0.64, 0.318, 0.318, 0.085, 10)
    cyl(torso, steel, s * 0.78, 0.02, -0.64, 0.245, 0.35, 0.32, 10)
    // Shoulder shells
    ell(torso, rubber, s * 0.92, 1.01, 0, 0.46, 0.49, 0.46)
    box(torso, trim, s * 1.03, 0.97, 0.02, 0.72, 0.7, 0.95, 0.21, 0, 0, -s * 0.29)
    box(torso, armor, s * 1.086, 1.108, 0.02, 0.726, 0.53, 1, 0.16, 0, 0, -s * 0.29)
    box(torso, bone, s * 1.178, 1.115, 0.52, 0.095, 0.31, 0.025, 0.01, 0, 0, -s * 0.39)
    box(torso, bone, s * 1.06, 1.162, 0.52, 0.043, 0.31, 0.026, 0.01, 0, 0, -s * 0.39)
    box(torso, black, s * 1.154, 0.567, 0.17, 0.55, 0.59, 0.64, 0.16, 0, 0, s * 0.21)
    box(torso, steel, s * 1.16, 0.52, 0.18, 0.585, 0.12, 0.647, 0.05)
    box(torso, black, s * 1.12, 0.265, 0.45, 0.59, 0.6, 0.72, 0.18)
    box(torso, armor, s * 1.09, 0.36, 0.585, 0.55, 0.44, 0.7, 0.094, -0.48, 0, -s * 0.3)
  }
  // helmet, side comms and face
  box(head, black, 0, -0.03, 0, 1.93, 1.77, 1.67, 0.62)
  box(head, armor, 0, 0.14, -0.045, 2, 1.69, 1.74, 0.59)
  box(head, trim, 0, -0.38, 0.15, 1.85, 0.855, 1.53, 0.36)
  box(head, black, 0, 0.048, 0.354, 1.99, 1.18, 1.53, 0.47)
  box(head, visor, 0, 0.051, 0.413, 1.946, 1.023, 1.537, 0.445)
  for (const s of [-1, 1]) {
    box(head, armor, s * 0.759, -0.461, 0.687, 0.33, 0.52, 0.56, 0.099, 0, s * 0.42, -s * 0.4)
    box(head, steel, s * 0.644, -0.447, 0.99, 0.078, 0.255, 0.05, 0.018, 0, s * 0.32, -s * 0.4)
    cyl(head, rubber, s * 0.982, 0, 0.012, 0.392, 0.392, 0.22, 16, 0, 0, half)
    cyl(head, steel, s * 1.095, 0, 0.012, 0.31, 0.31, 0.092, 12, 0, 0, half)
    cyl(head, trim, s * 1.153, 0, 0.012, 0.24, 0.24, 0.089, 12, 0, 0, half)
    cyl(head, glow, s * 1.202, 0, 0.012, 0.122, 0.122, 0.025, 12, 0, 0, half)
    box(head, armor, s * 0.434, 0.608, 0.734, 1.04, 0.219, 0.645, 0.09, 0.16, s * 0.19, s * 0.106)
    if (i !== 3) {
      box(
        head,
        glow,
        s * 0.282,
        0.047,
        1.184,
        0.555,
        i === 2 ? 0.149 : 0.102,
        0.036,
        0.017,
        0,
        s * 0.038,
        s * (i === 1 ? 0.26 : 0.139),
      )
      box(head, dim, s * 0.634, 0.112, 1.135, 0.225, 0.088, 0.044, 0.01, 0, s * 0.435, s * 0.105)
    }
    if (i === 1 || i === 3)
      box(head, armor, s * 0.992, 0.757, -0.13, 0.21, 0.926, 0.44, 0.045, 0.38, 0, -s * 0.34)
    for (let j = 0; j < 3; j++)
      box(
        head,
        steel,
        s * (0.182 + j * 0.1),
        -0.573,
        0.983 - j * 0.021,
        0.045,
        0.245,
        0.051,
        0.012,
        0,
        s * 0.27,
        -s * 0.27,
      )
  }
  if (i === 3) {
    for (let k = 0; k < 3; k++)
      cyl(
        head,
        k === 1 ? glow : black,
        0,
        0.05,
        1.18 + k * 0.053,
        0.28 - k * 0.096,
        0.28 - k * 0.096,
        0.08,
        24,
        half,
      )
  } else {
    box(head, glow, 0, 0.004, 1.2, 0.158, 0.085, 0.023)
  }
  box(head, black, 0, -0.61, 0.771, 1.05, 0.524, 0.47, 0.142, -0.21)
  box(head, armor, 0, -0.732, 0.923, 0.734, 0.25, 0.25, 0.079, -0.25)
  box(head, trim, 0, -0.54, 1.023, 0.41, 0.313, 0.138, 0.05, -0.34)
  for (let j = 0; j < 3; j++)
    box(head, rubber, 0, -0.597 + j * 0.08, 1.095 + j * 0.025, 0.29, 0.042, 0.035, 0.01)
  for (let s of [-1, 1]) {
    cyl(head, steel, s * 0.478, -0.567, 0.975, 0.11, 0.11, 0.085, 8, half)
    cyl(head, rubber, s * 0.478, -0.567, 1.024, 0.069, 0.069, 0.03, 8, half)
  }
  // Crown racing stripes
  for (const [x, w] of [
    [-0.37, 0.158],
    [-0.2, 0.061],
  ]) {
    box(head, bone, x, 0.984, -0.006, w, 0.019, 0.631, 0.006)
    for (let j = 0; j < 8; j++) {
      let a = (j + 0.5) * 0.154
      box(
        head,
        bone,
        x,
        0.396 + Math.cos(a) * 0.595,
        0.234 + Math.sin(a) * 0.595,
        w,
        0.016,
        0.107,
        0.006,
        a,
      )
    }
    box(head, bone, x, 0.68, 0.906, w, 0.162, 0.399, 0.014, 0.158, -0.19, -0.106)
  }
  box(head, black, -1, 0.53, -0.17, 0.12, 1.13, 0.138)
  box(head, steel, -1, 1.217, -0.17, 0.059, 0.403, 0.058)
  box(head, glow, -1, 1.437, -0.17, 0.062, 0.063, 0.066)
  if (i === 2) {
    box(head, steel, 0, 0.734, 0.815, 1.77, 0.317, 0.64, 0.065)
    for (const s of [-1, 1])
      box(head, armor, s * 0.87, -0.288, 0.673, 0.405, 0.866, 0.67, 0.09, 0, s * 0.372)
  }
  const scarf = metal(i === 0 ? 0xb92108 : info.paint, 0.09, 0.88)
  for (let j = 0; j < 3; j++)
    cyl(torso, scarf, 0, 1.401 + j * 0.086, 0, 0.77, 0.768, 0.178, 18, 0, 0, 0.07 - j * 0.075)
  const ribbon = group(torso, -0.58, 1.47, -0.48)
  for (let j = 0; j < 2; j++) {
    const geo = new T.PlaneGeometry(2.63 - j * 0.44, 0.33 - j * 0.087, 10, 1),
      pos = geo.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const u = pos.getX(k) - (2.63 - j * 0.44) * 0.5
      pos.setXYZ(
        k,
        u + pos.getY(k) * 0.62,
        pos.getY(k) + 0.158 * Math.sin(3.6 * u) + u * (0.116 + j * 0.176) - j * 0.247,
        u * 0.25,
      )
    }
    geo.computeVertexNormals()
    scarf.side = T.DoubleSide
    mesh(ribbon, geo, scarf, 0, 0, 0)
  }
  // Weapons with grip, magazine, top rail, heat vents and muzzle brakes
  const gun = group(torso, 0, 0.524, 1.043)
  gun.rotation.z = -0.31
  gun.rotation.y = -0.075
  const L = [1.29, 0.953, 1.135, 1.63][i]
  box(gun, black, -1.034, 0.034, 0, 1.31, 0.361, 0.405, 0.071)
  box(gun, steel, -1.412, 0.078, 0, 0.393, 0.455, 0.43, 0.06)
  box(gun, rubber, -1.61, 0.06, 0, 0.126, 0.56, 0.452)
  box(gun, steel, -0.577, -0.405, 0, 0.263, 0.684, 0.28, 0.055, 0, 0, -0.145)
  box(gun, black, 0.087, -0.443, 0, 0.384, 0.8, 0.378, 0.034, 0, 0, 0.162)
  for (let k = 0; k < 3; k++)
    box(gun, steel, 0.101 * k - 0.04, -0.609, 0.201, 0.047, 0.405, 0.035, 0.008, 0, 0, 0.162)
  box(gun, rubber, 0.13, 0, 0, 1.715, 0.649, 0.568, 0.065)
  box(gun, steel, 0.066, 0.041, 0, 1.51, 0.457, 0.596, 0.038)
  box(gun, black, -0.037, 0.021, 0.307, 1.082, 0.389, 0.06, 0.024)
  box(gun, armor, -0.384, 0.044, 0.349, 0.34, 0.35, 0.03)
  box(gun, glow, 0.117, 0.062, 0.353, 0.485, 0.077, 0.026)
  box(gun, black, 0.543, 0.349, 0, 1.735, 0.132, 0.32)
  for (let k = 0; k < 12; k++) box(gun, steel, -0.415 + k * 0.148, 0.441, 0, 0.081, 0.067, 0.272, 0.009)
  if (i === 3 || i === 0) {
    box(gun, black, -0.103, 0.524, 0, 0.48, 0.196, 0.264)
    cyl(gun, black, -0.103, 0.686, 0, 0.166, 0.166, i === 3 ? 1.28 : 0.778, 12, 0, 0, half)
    cyl(gun, steel, 0.274, 0.686, 0, 0.198, 0.198, 0.218, 12, 0, 0, half)
    cyl(gun, glow, i === 3 ? 0.55 : 0.39, 0.686, 0, 0.139, 0.139, 0.06, 12, 0, 0, half)
  }
  for (let j = 0; j < (i === 2 ? 2 : 1); j++) {
    cyl(gun, steel, L + 0.423, -j * 0.316, 0, 0.147, 0.147, 1.395, 12, 0, 0, half)
    cyl(gun, black, L + 1.002, -j * 0.316, 0, 0.208, 0.208, 0.604, 12, 0, 0, half)
    cyl(gun, dim, L + 0.797, -j * 0.316, 0, 0.21, 0.21, 0.06, 12, 0, 0, half)
    cyl(gun, rubber, L + 1.31, -j * 0.316, 0, 0.14, 0.14, 0.045, 12, 0, 0, half)
    for (let k = 0; k < 3; k++)
      box(gun, steel, L + 0.893 + 0.136 * k, -j * 0.316, 0.205, 0.052, 0.178, 0.023, 0.006, 0, 0, 0.19)
  }
  box(gun, black, 0.578 + L / 2, 0, 0, L, 0.63, 0.58, 0.06)
  box(gun, armor, 0.578 + L / 2, 0.097, 0, L, 0.447, 0.609, 0.047)
  for (let j = 0; j < Math.floor(L / 0.164) - 1; j++)
    box(gun, black, 0.771 + j * 0.16, 0.141, 0.305, 0.09, 0.196, 0.052, 0.021, 0, 0, -0.36)
  for (const s of [-1, 1]) {
    const x = s < 0 ? -0.664 : 1.03
    box(gun, rubber, x, -0.35, -0.05, 0.546, 0.455, 0.696, 0.124)
    for (let k = 0; k < 4; k++)
      box(gun, black, x + (k - 1.5) * 0.12, -0.265, 0.303, 0.115, 0.324, 0.213, 0.051, -0.33)
    box(gun, trim, x, -0.451, 0.24, 0.476, 0.203, 0.18, 0.047)
  }
  for (let s of [-1, 1]) halo(head, info.light, s * 0.295, 0.071, 1.265, 1.39, 0.685, 0.79)
  halo(gun, info.light, 0.118, 0.055, 0.439, 1.26, 0.48, 0.66)
  return { root, head, torso, legs, ribbon, gun }
}

// Emissive surfaces scatter their own color through additive billboard kernels.
let haloMap
export function halo(parent, col, x, y, z, w, h, power = 0.62) {
  if (!haloMap) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d'),
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    ;[1, 0.71, 0.39, 0.18, 0.081, 0.032, 0.01, 0].forEach((a, k) =>
      g.addColorStop(k / 7, 'rgba(255,255,255,' + a + ')'),
    )
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    haloMap = new T.CanvasTexture(c)
  }
  const light = new T.Sprite(
    new T.SpriteMaterial({
      map: haloMap,
      color: col,
      opacity: power,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  light.scale.set(w, h, 1)
  light.position.set(x, y, z)
  parent.add(light)
  return light
}
