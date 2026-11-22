// 천체 입자 데이터 만들기 (피그마 "Objects / 8 × 3" 보드와 같은 생성 방식)
// 좌표는 -1 ~ 1 (피그마 300px 칸 기준 가운데 150px = 1)
// FORM A(v=0), FORM B(v=1) 두 자세를 같은 점 순서로 만들어서 그 사이를 계속 오간다.
import type { PlanetKind } from "../planets"

export type PlanetCloud = {
  n: number
  a: Float32Array // FORM A 좌표 (x, y)
  b: Float32Array // FORM B 좌표
  alphaA: Float32Array
  alphaB: Float32Array
  color: Uint8Array // 0 ink, 1 glow, 2 moss, 3 signal, 4 cream
  dust: Float32Array // 먼지 상태 좌표
  dustAlpha: Float32Array
  order: Uint32Array // 섞인 순서 (점 수를 줄일 때 앞에서부터 그림)
  motionType: Uint8Array // 0 flow, 1 sphere, 2 ring
  motion: Float32Array // 12 values per point, interpreted by motionType
}

export const COLORS = ["#F2EFE8", "#F77E0D", "#99A57D", "#EB4604", "#FFD9A8"]

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const noise = (x: number, y: number, z: number) =>
  Math.sin(3.1 * x + 1.7 * y) + Math.sin(2.3 * y - 1.3 * z + 0.7) + Math.sin(1.9 * z + 2.6 * x) + 0.5 * Math.sin(6.1 * x - 4.2 * z + 1.3)

const L = (() => {
  const v = [-0.5, -0.6, 0.62]
  const m = Math.hypot(v[0], v[1], v[2])
  return v.map((a) => a / m)
})()

type MotionSpec = { type: number; values: number[] }
type Push = (x: number, y: number, a: number, c: number, motion?: MotionSpec) => void
type Ctx = { R: () => number; g: () => number; push: Push; v: number }

const shade = (X: number, Y: number, Z: number) => 0.18 + 0.82 * Math.max(0, X * L[0] + Y * L[1] + Z * L[2])

function proj(x: number, y: number, z: number, phase: number, tilt: number) {
  const cp = Math.cos(phase), sp = Math.sin(phase)
  const X = x * cp + z * sp, Z = -x * sp + z * cp
  const ct = Math.cos(tilt), st = Math.sin(tilt)
  return [X, y * ct - Z * st, y * st + Z * ct]
}

function pickC(R: () => number, fr: number) {
  const r = R()
  if (r < fr * 0.45) return 1
  if (r < fr * 0.7) return 2
  if (r < fr * 0.85) return 3
  if (r < fr) return 4
  return 0
}

// 구체: 점 수가 FORM A, B 모두 같도록 뒤쪽 점은 투명도 0으로 남긴다
function sphere(c: Ctx, o: { r: number; n: number; holes?: number; phase: number; tilt: number; sx?: number; sy?: number; fringe?: number; tint?: number; am?: number; lift?: number }) {
  const { R, push } = c
  for (let i = 0; i < o.n; i++) {
    const u = 2 * R() - 1, t = 2 * Math.PI * R(), s = Math.sqrt(1 - u * u)
    const x = s * Math.cos(t), y = u, z = s * Math.sin(t)
    const hole = o.holes !== undefined && noise(x * 1.3, y * 1.3, z * 1.3) < o.holes && R() < 0.85
    const [X, Y, Z] = proj(x, y, z, o.phase, o.tilt)
    const rim = 1 - Z
    const tinted = o.tint !== undefined && R() < o.tint
    const col = tinted ? 4 : pickC(R, (o.fringe ?? 0.05) * (rim > 0.6 ? 4 : 0.6))
    const a = hole || Z < 0 ? 0 : Math.min(1, (shade(X, Y, Z) + (o.lift ?? 0)) * (o.am ?? 1))
    push((X * o.r * (o.sx ?? 1)) / 150, (Y * o.r * (o.sy ?? 1)) / 150, a, col, {
      type: 1,
      values: [x, y, z, o.r, o.sx ?? 1, o.sy ?? 1, o.tilt, o.phase, o.am ?? 1, o.lift ?? 0, hole ? 0 : 1],
    })
  }
}

// 비정형 고리: 밀도 덩어리는 투명도로 표현해서 점 순서를 유지한다
function ring(c: Ctx, o: { rx: number; ry: number; rot: number; th: number; n: number; phase: number; ox?: number; oy?: number; occ?: number; occx?: number; seed: number; fr?: number }) {
  const { R, g, push } = c
  const rot = (o.rot * Math.PI) / 180, cr = Math.cos(rot), sr = Math.sin(rot)
  const Rs = rng(o.seed)
  const cl: number[][] = []
  for (let k = 0; k < 4; k++) cl.push([Rs() * 6.283, 0.25 + Rs() * 0.4, 0.6 + Rs() * 0.9])
  const dens = (t: number) => {
    let d = 0.55 + 0.3 * Math.sin(t * 2 + 1)
    for (const [cc, w, h] of cl) {
      const dd = Math.atan2(Math.sin(t - cc - o.phase), Math.cos(t - cc - o.phase))
      d += h * Math.exp((-dd * dd) / (2 * w * w))
    }
    if (Math.sin(3 * t + o.seed) > 0.85) d *= 0.35
    return d
  }
  for (let i = 0; i < o.n; i++) {
    const t = R() * 6.283
    const g1 = g(), g2 = g(), shard = R() < 0.05, rr = R(), colR = R()
    const harm = 0.2 + (1.7 * Math.abs(Math.sin(3 * t) + 0.6 * Math.sin(7 * t) + 0.35 * Math.sin(13 * t))) / 1.95
    let w = g1 * o.th * harm
    if (shard) w *= 2.6
    const wob = 1 + 0.03 * Math.sin(5 * t + o.seed)
    const ex = Math.cos(t) * o.rx * wob * (1 + w), ey = Math.sin(t) * o.ry * wob * (1 + w) + g2 * o.th * o.ry * 0.3
    const X = ex * cr - ey * sr + (o.ox ?? 0), Y = ex * sr + ey * cr + (o.oy ?? 0)
    const behind = Math.sin(t) < 0
    const hidden = behind && o.occ !== undefined && Math.hypot(X / (o.occx ?? 1), Y) < o.occ
    const a = hidden ? 0 : Math.min(1, (dens(t) / 2.4) * 1.6) * (behind ? 0.45 : 0.85) * (0.6 + 0.4 * rr)
    const col = colR < (o.fr ?? 0.09) ? 1 + Math.floor(colR * 40) % 4 : 0
    push(X / 150, Y / 150, a, col, {
      type: 2,
      values: [t, w, g2 * o.th * o.ry * 0.3, o.rx, o.ry, rot, o.ox ?? 0, o.oy ?? 0, o.seed, o.phase, o.occ ?? -1, o.occx ?? 1],
    })
  }
}

function surf(c: Ctx, o: { r: number; phase: number; tilt: number }, lat: number, lon: number, rad: number, a: number, col: number) {
  const x = rad * Math.cos(lat) * Math.cos(lon), y = rad * Math.sin(lat), z = rad * Math.cos(lat) * Math.sin(lon)
  const [X, Y, Z] = proj(x, y, z, o.phase, o.tilt)
  c.push((X * o.r) / 150, (Y * o.r) / 150, Z < 0 ? 0 : Math.min(1, a * shade(X / rad, Y / rad, Z / rad) * 1.2), col, {
    type: 1,
    values: [x / rad, y / rad, z / rad, o.r * rad, 1, 1, o.tilt, o.phase, a * 1.2, 0, 1],
  })
}

const GEN: Record<PlanetKind, (c: Ctx) => void> = {
  earth: (c) => {
    const { R, g, v } = c
    const o = { r: 80, phase: v * 0.9, tilt: 0.35 }
    sphere(c, { ...o, n: 6500, holes: -1.2 })
    const bands = [-0.5, 0.08, 0.6]
    for (let i = 0; i < 3000; i++) {
      const lon = R() * 6.283, b = bands[i % 3], gg = g(), r1 = R(), r2 = R()
      const lat = b + 0.09 * Math.sin(3 * lon + v * 1.6 + b * 4) + gg * 0.035
      surf(c, o, lat, lon, 1.035, 0.75 + 0.25 * r1, r2 < 0.4 ? 4 : r2 < 0.46 ? 1 : 0)
    }
  },
  saturn: (c) => {
    const { v } = c
    sphere(c, { r: 52, sy: 0.9, n: 4800, holes: -1.4, phase: v, tilt: 0.25, tint: 0.12 })
    ;[1.45, 1.58, 1.7, 1.82, 2.06, 2.2, 2.36].forEach((f, i) =>
      ring(c, { rx: f * 52, ry: f * 52 * (0.24 + 0.06 * v), rot: -15 + 6 * v, th: 0.014, n: 1300, phase: v * 0.8 + i, occ: 47, seed: 11 + i, fr: 0.06 }),
    )
  },
  wormhole: (c) => {
    const { R, g, push, v } = c
    for (let i = 0; i < 7000; i++) {
      const f = R() * 6.283, rr = 92 * (1 - Math.abs(g()) * 0.12), r1 = R()
      const a = (0.45 + 0.55 * r1) * (0.5 + 0.5 * (0.5 + 0.5 * Math.sin(2 * f + v * 1.3)))
      push((Math.cos(f) * rr) / 150, (Math.sin(f) * rr) / 150, a, pickC(R, 0.1))
    }
    ring(c, { rx: 44, ry: 44 * (0.8 - 0.25 * v), rot: 30 * v, th: 0.06, n: 1600, phase: v * 1.2, seed: 5, fr: 0.15 })
    for (let i = 0; i < 450; i++) {
      const f = R() * 6.283, rr = 80 * Math.sqrt(R()), a = 0.2 + 0.3 * R()
      push((Math.cos(f) * rr) / 150, (Math.sin(f) * rr) / 150, a, 0)
    }
    for (let i = 0; i < 900; i++) {
      const f = R() * 6.283, rr = 96 + 26 * Math.pow(R(), 2), a = 0.15 + 0.25 * R(), col = R() < 0.2 ? 2 : 0
      push((Math.cos(f) * rr) / 150, (Math.sin(f) * rr) / 150, a, col)
    }
  },
  miller: (c) => {
    const { v } = c
    const r = 60
    sphere(c, { r, sx: 1.06, n: 6200, holes: -0.6, phase: v * 0.8, tilt: 0.3, fringe: 0.06 })
    const RG = [
      [1.85, 0.3, -17, 0.075, 3800, 0, 0],
      [1.45, 0.72, 58, 0.04, 1500, 0.06, -0.04],
      [2.0, 0.14, -7, 0.035, 1300, -0.05, 0.05],
    ]
    RG.forEach((q, i) =>
      ring(c, { rx: q[0] * r, ry: q[0] * r * q[1], rot: q[2] + 6 * v, th: q[3], n: q[4], ox: q[5] * r, oy: q[6] * r, occ: r, occx: 1.06, phase: v * 0.9 + i * 0.4, seed: 21 + i }),
    )
  },
  mann: (c) => {
    const { R, g, v } = c
    sphere(c, { r: 62, n: 6000, holes: -0.4, phase: v * 0.9, tilt: 0.2, lift: 0.12 })
    sphere(c, { r: 76, n: 5200, holes: 0.45, phase: v * 0.9 + 0.6, tilt: 0.2, am: 0.85, lift: 0.15, fringe: 0.08 })
    sphere(c, { r: 90, n: 4200, holes: 0.95, phase: v * 0.9 + 1.3, tilt: 0.2, am: 0.7, lift: 0.15, fringe: 0.1 })
    const Rs = rng(91)
    for (let k = 0; k < 11; k++) {
      const lat = (Rs() - 0.5) * 2.6, lon = Rs() * 6.283, len = 1.5 + Rs() * 0.5
      for (let i = 0; i < 240; i++) {
        const t = Math.pow(R(), 0.7), g1 = g(), g2 = g(), r1 = R()
        const w = 0.08 * (1 - t)
        surf(c, { r: 62, phase: v * 0.9, tilt: 0.2 }, lat + g1 * w, lon + g2 * w, 1 + (len - 1) * t, 1.3, r1 < 0.22 ? 2 : r1 < 0.3 ? 4 : 0)
      }
    }
  },
  gargantua: (c) => {
    const { R, g, push, v } = c
    const H = 42
    for (let i = 0; i < 1100; i++) {
      const f = R() * 6.283, rr = H + 3 + Math.abs(g()) * 1.6, a = 0.85 + 0.15 * R(), col = R() < 0.3 ? 4 : 0
      push((Math.cos(f) * rr) / 150, (Math.sin(f) * rr) / 150, a, col)
    }
    for (let i = 0; i < 6500; i++) {
      const f = R() * 6.283, keep = Math.pow(Math.abs(Math.sin(f)), 0.6) >= R() * 0.9
      const rr = H + 8 + 34 * Math.pow(R(), 1.6), r1 = R(), r2 = R(), r3 = R()
      const dop = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(f + v * 0.9 + Math.PI))
      push((Math.cos(f) * rr) / 150, (Math.sin(f) * rr * 0.92) / 150, keep ? dop * (0.5 + 0.5 * r1) : 0, r2 < 0.35 ? (r3 < 0.5 ? 4 : 1) : 0)
    }
    for (let i = 0; i < 8000; i++) {
      const x = (R() * 2 - 1) * 138, gg = g(), r1 = R(), r2 = R(), r3 = R()
      const ax = Math.abs(x), th = 2.2 * (1 + ax / 90), y = gg * th + x * 0.05
      const cl = 0.6 + 0.4 * Math.sin(x * 0.08 + v * 2.2), dop = x < 0 ? 1 : 0.62
      const a = dop * cl * (0.55 + 0.45 * r1) * (ax < H ? 1 : Math.max(0.35, 1 - (ax - H) / 130))
      push(x / 150, y / 150, a, r2 < 0.4 ? (r3 < 0.55 ? 4 : 1) : r2 < 0.45 ? 3 : 0)
    }
  },
  tesseract: (c) => {
    const { R, g, push, v } = c
    for (let k = 0; k < 7; k++) {
      const d0 = 0.12 + (k / 7) * 0.88
      const d = 0.12 + (((k / 7) + v * 0.07) % 1) * 0.88
      const s = 128 * Math.pow(d, 1.4), a = 0.25 + 0.75 * d
      const n = Math.floor(420 * d0) + 40
      for (let i = 0; i < n; i++) {
        const t = R() * 4, g1 = g(), g2 = g(), r1 = R(), r2 = R()
        const side = Math.floor(t), u = (t % 1) * 2 - 1
        const [x, y] = side === 0 ? [u * s, -s] : side === 1 ? [s, u * s] : side === 2 ? [u * s, s] : [-s, u * s]
        push((x + g1 * 0.6) / 150, (y + g2 * 0.6) / 150, a * (0.6 + 0.4 * r1), r2 < 0.1 ? 1 : 0)
      }
      for (let j = -3; j <= 3; j++) {
        if (j === 0) continue
        const m = Math.floor(70 * d0)
        for (let i = 0; i < m; i++) {
          const y = (R() * 2 - 1) * s, g1 = g(), r1 = R(), r2 = R()
          push(((j / 3.5) * s + g1 * 0.4) / 150, y / 150, a * 0.55 * (0.5 + 0.5 * r1), r2 < 0.3 ? 1 : r2 < 0.33 ? 3 : 0)
        }
      }
    }
    const dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]
    for (const [cx, cy] of dirs)
      for (let i = 0; i < 280; i++) {
        const t = Math.pow(R(), 0.8), r1 = R()
        push((cx * 128 * t) / 150, (cy * 128 * t) / 150, 0.2 + 0.6 * t, r1 < 0.15 ? 2 : 0)
      }
  },
  edmunds: (c) => {
    const { R, g, push, v } = c
    const o = { r: 72, phase: v * 0.9, tilt: 0.2 }
    sphere(c, { ...o, n: 7600, holes: 0.25, tint: 0.18, fringe: 0.04 })
    for (let i = 0; i < 800; i++) {
      const f = R() * 6.283, rr = 72 * (1.04 + 0.09 * Math.pow(R(), 1.5)), a = 0.15 + 0.25 * R(), col = R() < 0.3 ? 2 : 0
      push((Math.cos(f) * rr) / 150, (Math.sin(f) * rr) / 150, a, col)
    }
    for (const [la, lo] of [[0.25, 0.4], [-0.15, 0.9], [0.5, 1.5]])
      for (let i = 0; i < 70; i++) {
        const g1 = g(), g2 = g(), r1 = R()
        surf(c, o, la + g1 * 0.035, lo + g2 * 0.035, 1.005, 1.2, r1 < 0.6 ? 1 : 3)
      }
  },
}

function run(kind: PlanetKind, v: number, seed: number) {
  const xs: number[] = [], al: number[] = [], cs: number[] = [], types: number[] = [], motion: number[] = []
  const R = rng(seed)
  const g = () => {
    let u = 0
    while (!u) u = R()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R())
  }
  GEN[kind]({
    R, g, v,
    push: (x, y, a, c, spec) => {
      xs.push(x, y)
      al.push(a)
      cs.push(c)
      types.push(spec?.type ?? 0)
      for (let k = 0; k < 12; k++) motion.push(spec?.values[k] ?? 0)
    },
  })
  return { xs, al, cs, types, motion }
}

export function buildCloud(kind: PlanetKind, seed: number): PlanetCloud {
  const A = run(kind, 0, seed)
  const B = run(kind, 1, seed)
  const n = Math.min(A.al.length, B.al.length)
  const dust = new Float32Array(n * 2), dustAlpha = new Float32Array(n)
  const Rd = rng(seed + 999)
  for (let i = 0; i < n; i++) {
    const ph = Rd() * 6.283
    const rr = 0.9 * Math.sqrt(Rd())
    dust[i * 2] = Math.cos(ph) * rr
    dust[i * 2 + 1] = Math.sin(ph) * rr * 0.9
    dustAlpha[i] = 0.15 + 0.35 * Rd()
  }
  const order = new Uint32Array(n)
  for (let i = 0; i < n; i++) order[i] = i
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Rd() * (i + 1))
    const t = order[i]; order[i] = order[j]; order[j] = t
  }
  return {
    n,
    a: Float32Array.from(A.xs.slice(0, n * 2)),
    b: Float32Array.from(B.xs.slice(0, n * 2)),
    alphaA: Float32Array.from(A.al.slice(0, n)),
    alphaB: Float32Array.from(B.al.slice(0, n)),
    color: Uint8Array.from(A.cs.slice(0, n)),
    dust,
    dustAlpha,
    order,
    motionType: Uint8Array.from(A.types.slice(0, n)),
    motion: Float32Array.from(A.motion.slice(0, n * 12)),
  }
}

const cache = new Map<PlanetKind, PlanetCloud>()
export function getCloud(kind: PlanetKind) {
  let c = cache.get(kind)
  if (!c) {
    c = buildCloud(kind, 100 + kind.length * 7)
    cache.set(kind, c)
  }
  return c
}
