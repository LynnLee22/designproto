// 천체 입자 (실제로 움직이는 버전)
// 점마다 최종 좌표가 아니라 "원본 파라미터"를 저장하고, 매 프레임 time 으로 위치를 다시 계산한다.
// 구체는 자전하고, 고리 점은 고리를 따라 돌고, 웜홀 테두리와 원반은 흐르고, 테서랙트는 깊이 방향으로 다가온다.
// 좌표 단위: 피그마 "Objects / 8 × 3" 보드의 300px 칸 기준, 가운데에서 150px = 1
import type { PlanetKind } from "../planets"

export const COLORS = ["#F2EFE8", "#F77E0D", "#99A57D", "#EB4604", "#FFD9A8"]

const SPH = 0, SURF = 1, RING = 2, POLAR = 3, DISK = 4, TFRAME = 5, TLINE = 6, RAY = 7
const K = 12 // 점 하나당 파라미터 수

type RingSpec = {
  rx: number; ry: number; ryAmp: number; ryFreq: number
  cr: number; sr: number; th: number; ox: number; oy: number
  occ: number; occx: number; speed: number; phaseSpeed: number
  clumps: number[][]; seed: number
}

export type Cloud = {
  kind: PlanetKind
  n: number
  type: Uint8Array
  colRim: Uint8Array // 가장자리에서 보이는 색
  colIn: Uint8Array // 안쪽에서 보이는 색
  p: Float32Array // n × K 파라미터
  rings: RingSpec[]
  dust: Float32Array // n × 4 : 각도, 반지름, 투명도, 회전 속도
  tw: Float32Array // n × 2 : 반짝임 속도, 위상
  order: Uint32Array
}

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

const LV = (() => {
  const v = [-0.5, -0.6, 0.62]
  const m = Math.hypot(v[0], v[1], v[2])
  return v.map((a) => a / m)
})()
const shade = (X: number, Y: number, Z: number) => 0.18 + 0.82 * Math.max(0, X * LV[0] + Y * LV[1] + Z * LV[2])

// ---------- 만들기 ----------

class Builder {
  type: number[] = []
  colRim: number[] = []
  colIn: number[] = []
  p: number[] = []
  rings: RingSpec[] = []
  R: () => number
  g: () => number
  constructor(seed: number) {
    this.R = rng(seed)
    this.g = () => {
      let u = 0
      while (!u) u = this.R()
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.R())
    }
  }
  push(type: number, rim: number, inner: number, params: number[]) {
    this.type.push(type)
    this.colRim.push(rim)
    this.colIn.push(inner)
    for (let i = 0; i < K; i++) this.p.push(params[i] ?? 0)
  }
  // 색: fr 확률로 주황, 모스, 크림 계열. 구체는 가장자리에서만 색이 보이게 rim / inner 를 나눈다
  pick(fr: number) {
    const r = this.R()
    if (r < fr * 0.45) return 1
    if (r < fr * 0.7) return 2
    if (r < fr * 0.85) return 3
    if (r < fr) return 4
    return 0
  }
}

function sphere(b: Builder, o: { r: number; n: number; holes?: number; tilt: number; spin: number; sx?: number; sy?: number; fringe?: number; tint?: number; am?: number; lift?: number; ph0?: number }) {
  const ct = Math.cos(o.tilt), st = Math.sin(o.tilt)
  for (let i = 0; i < o.n; i++) {
    const u = 2 * b.R() - 1, t = 2 * Math.PI * b.R(), s = Math.sqrt(1 - u * u)
    const x = s * Math.cos(t), y = u, z = s * Math.sin(t)
    const hole = o.holes !== undefined && noise(x * 1.3, y * 1.3, z * 1.3) < o.holes && b.R() < 0.85
    const tinted = o.tint !== undefined && b.R() < o.tint
    const c = tinted ? 4 : b.pick((o.fringe ?? 0.05) * 4)
    const inner = tinted ? 4 : b.R() < 0.15 ? c : 0
    b.push(SPH, c, inner, [x, y, z, o.r, o.sx ?? 1, o.sy ?? 1, ct, st, o.spin, o.ph0 ?? 0, hole ? 0 : o.am ?? 1, o.lift ?? 0])
  }
}

function ring(b: Builder, o: { rx: number; ry: number; rot: number; th: number; n: number; speed: number; ox?: number; oy?: number; occ?: number; occx?: number; seed: number; fr?: number; ryAmp?: number; ryFreq?: number }) {
  const Rs = rng(o.seed)
  const clumps: number[][] = []
  for (let k = 0; k < 4; k++) clumps.push([Rs() * 6.283, 0.25 + Rs() * 0.4, 0.6 + Rs() * 0.9])
  const rot = (o.rot * Math.PI) / 180
  let idx = b.rings.findIndex((r) => r.seed === o.seed && r.rx === o.rx)
  if (idx < 0) b.rings.push({
    rx: o.rx, ry: o.ry, ryAmp: o.ryAmp ?? 0, ryFreq: o.ryFreq ?? 0, cr: Math.cos(rot), sr: Math.sin(rot), th: o.th,
    ox: o.ox ?? 0, oy: o.oy ?? 0, occ: o.occ ?? 0, occx: o.occx ?? 1, speed: o.speed, phaseSpeed: o.speed * 0.35, clumps, seed: o.seed,
  })
  if (idx < 0) idx = b.rings.length - 1
  for (let i = 0; i < o.n; i++) {
    const t = b.R() * 6.283
    let w = b.g()
    if (b.R() < 0.05) w *= 2.6
    const g2 = b.g(), rr = b.R()
    const c = b.R() < (o.fr ?? 0.09) ? 1 + Math.floor(b.R() * 4) : 0
    b.push(RING, c, c, [t, w, g2, idx, rr])
  }
}

function surfPoint(b: Builder, o: { r: number; tilt: number; spin: number }, lat: number, lon: number, rad: number, a: number, c: number, wob = 0, wf = 0, bph = 0) {
  b.push(SURF, c, c, [lat, lon, rad, o.r, Math.cos(o.tilt), Math.sin(o.tilt), o.spin, 0, a, wob, wf, bph])
}

function polar(b: Builder, f: number, rr: number, sy: number, a: number, rot: number, mode: number, c: number) {
  b.push(POLAR, c, c, [f, rr, sy, a, rot, mode])
}

const GEN: Record<PlanetKind, (b: Builder) => void> = {
  earth: (b) => {
    const o = { r: 80, tilt: 0.35, spin: 0.22 }
    sphere(b, { ...o, n: 6500, holes: -1.2 })
    const bands = [-0.5, 0.08, 0.6]
    for (let i = 0; i < 3000; i++) {
      const lon = b.R() * 6.283, bb = bands[i % 3]
      const lat = bb + b.g() * 0.035
      const r2 = b.R()
      surfPoint(b, o, lat, lon, 1.035, 0.75 + 0.25 * b.R(), r2 < 0.4 ? 4 : r2 < 0.46 ? 1 : 0, 0.09, 1.1, bb * 4)
    }
  },
  saturn: (b) => {
    sphere(b, { r: 52, sy: 0.9, n: 4800, holes: -1.4, tilt: 0.25, spin: 0.2, tint: 0.12 })
    ;[1.45, 1.58, 1.7, 1.82, 2.06, 2.2, 2.36].forEach((f, i) =>
      ring(b, { rx: f * 52, ry: f * 52 * 0.26, rot: -12, th: 0.014, n: 1300, speed: 0.22 / f, occ: 47, seed: 11 + i, fr: 0.06 }),
    )
  },
  wormhole: (b) => {
    for (let i = 0; i < 7000; i++) {
      const f = b.R() * 6.283, rr = 92 * (1 - Math.abs(b.g()) * 0.12)
      polar(b, f, rr, 1, 0.45 + 0.55 * b.R(), 0.08, 1, b.pick(0.1))
    }
    ring(b, { rx: 44, ry: 44 * 0.68, rot: 12, th: 0.06, n: 1600, speed: -0.35, seed: 5, fr: 0.15, ryAmp: 0.22, ryFreq: 0.5 })
    for (let i = 0; i < 450; i++) {
      const f = b.R() * 6.283, rr = 80 * Math.sqrt(b.R())
      polar(b, f, rr, 1, 0.2 + 0.3 * b.R(), 0.03, 0, 0)
    }
    for (let i = 0; i < 900; i++) {
      const f = b.R() * 6.283, rr = 96 + 26 * Math.pow(b.R(), 2)
      polar(b, f, rr, 1, 0.15 + 0.25 * b.R(), 0.05, 0, b.R() < 0.2 ? 2 : 0)
    }
  },
  miller: (b) => {
    const r = 60
    sphere(b, { r, sx: 1.06, n: 6200, holes: -0.6, tilt: 0.3, spin: 0.22, fringe: 0.06 })
    const RG = [
      [1.85, 0.3, -17, 0.075, 3800, 0, 0, 0.12],
      [1.45, 0.72, 58, 0.04, 1500, 0.06, -0.04, -0.09],
      [2.0, 0.14, -7, 0.035, 1300, -0.05, 0.05, 0.16],
    ]
    RG.forEach((q, i) =>
      ring(b, { rx: q[0] * r, ry: q[0] * r * q[1], rot: q[2], th: q[3], n: q[4], ox: q[5] * r, oy: q[6] * r, occ: r, occx: 1.06, speed: q[7], seed: 21 + i }),
    )
  },
  mann: (b) => {
    sphere(b, { r: 62, n: 6000, holes: -0.4, tilt: 0.2, spin: 0.16, lift: 0.12 })
    sphere(b, { r: 76, n: 5200, holes: 0.45, tilt: 0.2, spin: 0.1, ph0: 0.6, am: 0.85, lift: 0.15, fringe: 0.08 })
    sphere(b, { r: 90, n: 4200, holes: 0.95, tilt: 0.2, spin: -0.06, ph0: 1.3, am: 0.7, lift: 0.15, fringe: 0.1 })
    const Rs = rng(91)
    const o = { r: 62, tilt: 0.2, spin: 0.16 }
    for (let k = 0; k < 11; k++) {
      const lat = (Rs() - 0.5) * 2.6, lon = Rs() * 6.283, len = 1.5 + Rs() * 0.5
      for (let i = 0; i < 240; i++) {
        const t = Math.pow(b.R(), 0.7), w = 0.08 * (1 - t), r1 = b.R()
        surfPoint(b, o, lat + b.g() * w, lon + b.g() * w, 1 + (len - 1) * t, 1.3, r1 < 0.22 ? 2 : r1 < 0.3 ? 4 : 0)
      }
    }
  },
  gargantua: (b) => {
    const H = 42
    for (let i = 0; i < 1100; i++) {
      const f = b.R() * 6.283, rr = H + 3 + Math.abs(b.g()) * 1.6
      polar(b, f, rr, 1, 0.85 + 0.15 * b.R(), 0.5, 0, b.R() < 0.3 ? 4 : 0)
    }
    for (let i = 0; i < 6500; i++) {
      const f = b.R() * 6.283, keep = Math.pow(Math.abs(Math.sin(f)), 0.6) >= b.R() * 0.9
      const rr = H + 8 + 34 * Math.pow(b.R(), 1.6), a = 0.5 + 0.5 * b.R(), r2 = b.R()
      if (!keep) continue
      polar(b, f, rr, 0.92, a, 0.12, 2, r2 < 0.35 ? (b.R() < 0.5 ? 4 : 1) : 0)
    }
    for (let i = 0; i < 8000; i++) {
      const x = (b.R() * 2 - 1) * 138, gg = b.g(), a = 0.55 + 0.45 * b.R(), r2 = b.R()
      const c = r2 < 0.4 ? (b.R() < 0.55 ? 4 : 1) : r2 < 0.45 ? 3 : 0
      b.push(DISK, c, c, [x, gg, a])
    }
  },
  tesseract: (b) => {
    for (let k = 0; k < 7; k++) {
      const d0 = 0.12 + (k / 7) * 0.88
      const n = Math.floor(420 * d0) + 40
      for (let i = 0; i < n; i++) {
        const t = b.R() * 4
        b.push(TFRAME, b.R() < 0.1 ? 1 : 0, 0, [k, Math.floor(t), (t % 1) * 2 - 1, b.g(), b.g(), b.R()])
      }
      for (let j = -3; j <= 3; j++) {
        if (j === 0) continue
        const m = Math.floor(70 * d0)
        for (let i = 0; i < m; i++) {
          const r2 = b.R()
          const c = r2 < 0.3 ? 1 : r2 < 0.33 ? 3 : 0
          b.push(TLINE, c, c, [k, j, b.R() * 2 - 1, b.g(), b.R()])
        }
      }
    }
    const dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]
    for (const [cx, cy] of dirs)
      for (let i = 0; i < 280; i++) {
        const c = b.R() < 0.15 ? 2 : 0
        b.push(RAY, c, c, [cx, cy, Math.pow(b.R(), 0.8)])
      }
  },
  edmunds: (b) => {
    const o = { r: 72, tilt: 0.2, spin: 0.2 }
    sphere(b, { ...o, n: 7600, holes: 0.25, tint: 0.18, fringe: 0.04 })
    for (let i = 0; i < 800; i++) {
      const f = b.R() * 6.283, rr = 72 * (1.04 + 0.09 * Math.pow(b.R(), 1.5))
      polar(b, f, rr, 1, 0.15 + 0.25 * b.R(), 0.04, 0, b.R() < 0.3 ? 2 : 0)
    }
    for (const [la, lo] of [[0.25, 0.4], [-0.15, 0.9], [0.5, 1.5]])
      for (let i = 0; i < 70; i++) surfPoint(b, o, la + b.g() * 0.035, lo + b.g() * 0.035, 1.005, 1.2, b.R() < 0.6 ? 1 : 3)
  },
}

export function buildCloud(kind: PlanetKind, seed: number, copies = 1): Cloud {
  const b = new Builder(seed)
  for (let c = 0; c < copies; c++) {
    if (c > 0) {
      const R2 = rng(seed + c * 7919)
      b.R = R2
    }
    GEN[kind](b) // 두 번째부터는 같은 고리 정의를 다시 씀 (ring 함수가 seed 로 찾아 재사용)
  }
  const n = b.type.length
  const Rd = rng(seed + 999)
  const dust = new Float32Array(n * 4), tw = new Float32Array(n * 2), order = new Uint32Array(n)
  for (let i = 0; i < n; i++) {
    const rr = 0.62 * Math.sqrt(Rd())
    dust[i * 4] = Rd() * 6.283
    dust[i * 4 + 1] = rr
    dust[i * 4 + 2] = 0.15 + 0.4 * Rd()
    dust[i * 4 + 3] = (0.1 + 0.35 * (1 - rr)) * (Rd() < 0.5 ? 1 : 1.25) // 안쪽이 더 빨리 돈다
    tw[i * 2] = 1 + 3 * Rd()
    tw[i * 2 + 1] = Rd() * 6.283
    order[i] = i
  }
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Rd() * (i + 1))
    const t = order[i]; order[i] = order[j]; order[j] = t
  }
  return {
    kind, n, type: Uint8Array.from(b.type), colRim: Uint8Array.from(b.colRim), colIn: Uint8Array.from(b.colIn),
    p: Float32Array.from(b.p), rings: b.rings, dust, tw, order,
  }
}

const cache = new Map<string, Cloud>()
export function getCloud(kind: PlanetKind, copies = 1) {
  const key = kind + copies
  let c = cache.get(key)
  if (!c) {
    c = buildCloud(kind, 100 + kind.length * 7, copies)
    cache.set(key, c)
  }
  return c
}

// ---------- 매 프레임 계산 ----------

export const OUT = { x: 0, y: 0, a: 0, rim: 0 }

// 보는 방향 (도감에서 드래그로 돌릴 때만 on). 꺼져 있으면 기존과 완전히 같다
// 구체, 표면, 고리, 원반은 3D 로 돌아가고, 테서랙트는 3D 책장 통로가 된다
// 대기, 빛 고리, 웜홀 테두리(POLAR)는 둘레를 감싸는 빛이라 항상 화면을 향한다
export const VIEW = { on: false, cy: 1, sy: 0, cp: 1, sp: 0 }
export function setView(yaw: number, pitch: number) {
  VIEW.on = yaw !== 0 || pitch !== 0
  VIEW.cy = Math.cos(yaw); VIEW.sy = Math.sin(yaw); VIEW.cp = Math.cos(pitch); VIEW.sp = Math.sin(pitch)
}
const V3 = { x: 0, y: 0, z: 0 }

// 도감의 테서랙트: 메인 화면의 "끝없이 이어지는 책장 통로"를 실제 3D 통로로 만든다
// 정면에서는 메인 화면과 똑같이 보이고(원근이 같게 맞춤), 돌리면 통로 안쪽 깊이가 드러난다
const TD = 420 // 카메라 거리 (정면 모습은 이 값과 상관없이 메인과 같다. 클수록 돌렸을 때 덜 일그러진다)
function corridor(X: number, Y: number, Z: number) {
  view(X, Y, Z)
  const k = TD / Math.max(TD * 0.08, TD - V3.z)
  OUT.x = (V3.x * k) / 150
  OUT.y = (V3.y * k) / 150
  return V3.z < TD * 0.9
}
const depthOf = (d: number) => TD * (1 - 1 / Math.max(0.02, Math.pow(d, 1.4)))

function view(x: number, y: number, z: number) {
  const x1 = x * VIEW.cy + z * VIEW.sy, z1 = -x * VIEW.sy + z * VIEW.cy
  V3.x = x1; V3.y = y * VIEW.cp - z1 * VIEW.sp; V3.z = y * VIEW.sp + z1 * VIEW.cp
}

export function evalPoint(c: Cloud, i: number, time: number) {
  const p = c.p, o = i * K
  switch (c.type[i]) {
    case SPH: {
      const ph = p[o + 9] + time * p[o + 8]
      const cp = Math.cos(ph), sp = Math.sin(ph)
      const ux = p[o], uy = p[o + 1], uz = p[o + 2]
      const X0 = ux * cp + uz * sp, Z = -ux * sp + uz * cp
      const ct = p[o + 6], st = p[o + 7]
      let X = X0, Y = uy * ct - Z * st, Z2 = uy * st + Z * ct
      if (VIEW.on) { view(X, Y, Z2); X = V3.x; Y = V3.y; Z2 = V3.z }
      const am = p[o + 10]
      OUT.x = (X * p[o + 3] * p[o + 4]) / 150
      OUT.y = (Y * p[o + 3] * p[o + 5]) / 150
      OUT.a = Z2 < 0 || am === 0 ? 0 : Math.min(1, (shade(X, Y, Z2) + p[o + 11]) * am)
      OUT.rim = 1 - Z2
      return
    }
    case SURF: {
      const lon = p[o + 1]
      const lat = p[o] + p[o + 9] * Math.sin(3 * lon + time * p[o + 10] + p[o + 11])
      const rad = p[o + 2]
      const x = rad * Math.cos(lat) * Math.cos(lon), y = rad * Math.sin(lat), z = rad * Math.cos(lat) * Math.sin(lon)
      const ph = p[o + 7] + time * p[o + 6]
      const cp = Math.cos(ph), sp = Math.sin(ph)
      let X = x * cp + z * sp
      const Z = -x * sp + z * cp
      const ct = p[o + 4], st = p[o + 5]
      let Y = y * ct - Z * st, Z2 = y * st + Z * ct
      if (VIEW.on) { view(X, Y, Z2); X = V3.x; Y = V3.y; Z2 = V3.z }
      OUT.x = (X * p[o + 3]) / 150
      OUT.y = (Y * p[o + 3]) / 150
      OUT.a = Z2 < 0 ? 0 : Math.min(1, p[o + 8] * shade(X / rad, Y / rad, Z2 / rad) * 1.2)
      OUT.rim = 1
      return
    }
    case RING: {
      const r = c.rings[p[o + 3]]
      const t = p[o] + time * r.speed
      const ph = time * r.phaseSpeed
      let d = 0.55 + 0.3 * Math.sin(t * 2 + 1)
      for (const [cc, w, h] of r.clumps) {
        const dd = Math.atan2(Math.sin(t - cc - ph), Math.cos(t - cc - ph))
        d += h * Math.exp((-dd * dd) / (2 * w * w))
      }
      if (Math.sin(3 * t + r.seed) > 0.85) d *= 0.35
      const harm = 0.2 + (1.7 * Math.abs(Math.sin(3 * t) + 0.6 * Math.sin(7 * t) + 0.35 * Math.sin(13 * t))) / 1.95
      const w = p[o + 1] * r.th * harm
      const wob = 1 + 0.03 * Math.sin(5 * t + r.seed)
      const ry = r.ry * (1 + r.ryAmp * Math.sin(time * r.ryFreq))
      const ex = Math.cos(t) * r.rx * wob * (1 + w), ey = Math.sin(t) * ry * wob * (1 + w) + p[o + 2] * r.th * ry * 0.3
      let X = ex * r.cr - ey * r.sr + r.ox, Y = ex * r.sr + ey * r.cr + r.oy
      let behind = Math.sin(t) < 0
      if (VIEW.on) {
        // 납작한 타원 = 기울어진 원. 기울기만큼 깊이(z)를 되살려서 돌린다
        const ez = Math.sin(t) * Math.sqrt(Math.max(0, r.rx * r.rx - ry * ry)) * wob * (1 + w)
        view(X, Y, ez); X = V3.x; Y = V3.y
        behind = V3.z < 0
      }
      const hidden = behind && r.occ > 0 && Math.hypot(X / r.occx, Y) < r.occ
      OUT.x = X / 150
      OUT.y = Y / 150
      OUT.a = hidden ? 0 : Math.min(1, (d / 2.4) * 1.6) * (behind ? 0.45 : 0.85) * (0.6 + 0.4 * p[o + 4])
      OUT.rim = 1
      return
    }
    case POLAR: {
      const f = p[o] + time * p[o + 4], rr = p[o + 1], mode = p[o + 5]
      let a = p[o + 3]
      if (mode === 1) a *= 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(2 * f + time * 0.6))
      else if (mode === 2) a *= 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(f + Math.PI))
      let r2 = rr
      if (VIEW.on) {
        // 대기, 빛 고리, 웜홀 테두리는 어느 방향에서 봐도 천체 둘레를 감싸는 빛이라 돌려도 항상 화면을 향한다
        // 대신 빛이 테두리를 따라 흐르고 숨 쉬듯 부풀어서 멈춰 보이지 않게
        if (c.kind !== "gargantua") {
          a *= 0.55 + 0.45 * Math.sin(3 * f - time * 1.3 + rr * 0.05)
          r2 = rr * (1 + 0.025 * Math.sin(time * 0.9 + f * 2))
        }
      }
      OUT.x = (Math.cos(f) * r2) / 150
      OUT.y = (Math.sin(f) * r2 * p[o + 2]) / 150
      // 가르강튀아의 빛 고리는 원반과 함께 기울어지는 편이 더 자연스러워서 판처럼 돌린다
      if (VIEW.on && c.kind === "gargantua") { view(OUT.x, OUT.y, 0); OUT.x = V3.x; OUT.y = V3.y }
      OUT.a = a
      OUT.rim = 1
      return
    }
    case DISK: {
      const H = 42
      let x = p[o] + time * 18
      x = ((((x + 138) % 276) + 276) % 276) - 138
      const ax = Math.abs(x), th = 2.2 * (1 + ax / 90)
      const cl = 0.6 + 0.4 * Math.sin(x * 0.08 - time * 0.9)
      const dop = x < 0 ? 1 : 0.62
      const edge = Math.min(1, (138 - ax) / 12)
      let X = x, Y = p[o + 1] * th + x * 0.05
      if (VIEW.on) {
        // 옆에서 본 원반: 점마다 정해진 깊이를 줘서 돌리면 원반이 펼쳐진다
        const u = Math.sin(i * 12.9898) * 43758.5453
        const zz = (u - Math.floor(u) - 0.5) * 2 * Math.sqrt(Math.max(0, 138 * 138 - x * x))
        view(X, Y, zz); X = V3.x; Y = V3.y
      }
      OUT.x = X / 150
      OUT.y = Y / 150
      OUT.a = dop * cl * p[o + 2] * (ax < H ? 1 : Math.max(0.35, 1 - (ax - H) / 130)) * edge
      OUT.rim = 1
      return
    }
    case TFRAME:
    case TLINE: {
      const k = p[o]
      const d = 0.12 + ((k / 7 + time * 0.025) % 1) * 0.88
      const s = 128 * Math.pow(d, 1.4)
      const fade = Math.min(1, (d - 0.12) / 0.12) * Math.min(1, (1 - d) / 0.08 + 0.2)
      if (VIEW.on && c.kind === "tesseract") {
        // 3D 통로: 정사각형 틀과 책장 세로선이 깊이 Z 에 놓이고 앞으로 흘러온다
        const Z = depthOf(d)
        let X: number, Y: number
        if (c.type[i] === TFRAME) {
          const side = p[o + 1], u = p[o + 2]
          X = (side === 0 ? u : side === 1 ? 1 : side === 2 ? u : -1) * 128 + p[o + 3] * 0.6
          Y = (side === 0 ? -1 : side === 1 ? u : side === 2 ? 1 : u) * 128 + p[o + 4] * 0.6
          OUT.a = (0.25 + 0.75 * d) * (0.6 + 0.4 * p[o + 5]) * fade
        } else {
          X = (p[o + 1] / 3.5) * 128 + p[o + 3] * 0.4
          Y = p[o + 2] * 128
          OUT.a = (0.25 + 0.75 * d) * 0.55 * (0.5 + 0.5 * p[o + 4]) * fade
        }
        if (!corridor(X, Y, Z)) OUT.a = 0
        OUT.rim = 1
        return
      }
      if (c.type[i] === TFRAME) {
        const side = p[o + 1], u = p[o + 2]
        const x = side === 0 ? u * s : side === 1 ? s : side === 2 ? u * s : -s
        const y = side === 0 ? -s : side === 1 ? u * s : side === 2 ? s : u * s
        OUT.x = (x + p[o + 3] * 0.6) / 150
        OUT.y = (y + p[o + 4] * 0.6) / 150
        OUT.a = (0.25 + 0.75 * d) * (0.6 + 0.4 * p[o + 5]) * fade
      } else {
        OUT.x = ((p[o + 1] / 3.5) * s + p[o + 3] * 0.4) / 150
        OUT.y = (p[o + 2] * s) / 150
        OUT.a = (0.25 + 0.75 * d) * 0.55 * (0.5 + 0.5 * p[o + 4]) * fade
      }
      if (VIEW.on) { view(OUT.x, OUT.y, 0); OUT.x = V3.x; OUT.y = V3.y }
      OUT.rim = 1
      return
    }
    case RAY: {
      const tt = p[o + 2]
      if (VIEW.on && c.kind === "tesseract") {
        // 통로 모서리를 따라 소실점으로 모이는 빛줄기
        const ok = corridor(p[o] * 128, p[o + 1] * 128, depthOf(Math.pow(Math.max(tt, 0.02), 1 / 1.4)))
        OUT.a = ok ? (0.2 + 0.6 * tt) * (0.7 + 0.3 * Math.sin(time * 1.6 - tt * 7)) : 0
        OUT.rim = 1
        return
      }
      OUT.x = (p[o] * 128 * tt) / 150
      OUT.y = (p[o + 1] * 128 * tt) / 150
      if (VIEW.on) { view(OUT.x, OUT.y, 0); OUT.x = V3.x; OUT.y = V3.y }
      OUT.a = (0.2 + 0.6 * tt) * (0.7 + 0.3 * Math.sin(time * 1.6 - tt * 7))
      OUT.rim = 1
      return
    }
  }
}
