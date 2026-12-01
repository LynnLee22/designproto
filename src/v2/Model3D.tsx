// 도감용 3D 천체 (canvas). 점마다 실제 x, y, z 좌표가 있어서 드래그하면 어느 방향으로든 돌려 볼 수 있다
// - 가만히 두면 천천히 자전, 드래그하면 손을 따라 돌고, 놓으면 관성으로 조금 더 돌다 멈춘다
// - 색: 메인 화면과 같은 규칙 (흰색 바탕에 주황, 모스, 살구 점). 뒤쪽 점은 작고 흐리고, 단단한 천체 뒤로 넘어간 점은 가려진다
import { useEffect, useRef } from "react"
import type { PlanetKind } from "../planets"
import { COLORS } from "../lib/particles"

type Model = { n: number; xyz: Float32Array; col: Uint8Array; a: Float32Array; core: number }

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const nz = (x: number, y: number, z: number) => Math.sin(3.1 * x + 1.7 * y) + Math.sin(2.3 * y - 1.3 * z + 0.7) + Math.sin(1.9 * z + 2.6 * x)

// 색 번호: 0 크림, 1 주황, 2 모스, 3 진주황, 4 살구
function build(kind: PlanetKind, density: number): Model {
  const R = rng(kind.length * 977 + 13)
  const P: number[] = [], C: number[] = [], A: number[] = []
  const add = (x: number, y: number, z: number, c: number, a: number) => { P.push(x, y, z); C.push(c); A.push(a) }
  const tint = (fr: number) => { const r = R(); return r < fr * 0.45 ? 1 : r < fr * 0.7 ? 2 : r < fr * 0.85 ? 3 : r < fr ? 4 : 0 }
  const sphere = (n: number, r: number, fr: number, fn?: (x: number, y: number, z: number) => number | null) => {
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - y * y), th = i * 2.39996
      const x = Math.cos(th) * rr, z = Math.sin(th) * rr
      const c = fn ? fn(x, y, z) : tint(fr)
      if (c === null) continue
      add(x * r, y * r, z * r, c, 0.55 + 0.45 * R())
    }
  }
  // 고리: 반지름 r0 ~ r1, x 축으로 tilt 만큼 기운 평면
  const ring = (n: number, r0: number, r1: number, tilt: number, fr: number, bands = 5) => {
    const ct = Math.cos(tilt), st = Math.sin(tilt)
    for (let i = 0; i < n; i++) {
      const u = R()
      const band = 0.55 + 0.45 * Math.sin(u * bands * Math.PI * 2)
      if (R() > band) continue
      const r = r0 + (r1 - r0) * u, t = R() * Math.PI * 2
      const x = Math.cos(t) * r, z = Math.sin(t) * r, y = (R() - 0.5) * 0.015
      add(x, y * ct - z * st, y * st + z * ct, tint(fr), 0.4 + 0.5 * R())
    }
  }
  const N = (k: number) => Math.round(k * density)
  let core = 0
  switch (kind) {
    case "earth":
      core = 0.82
      sphere(N(5200), 0.82, 0.35, (x, y, z) => (nz(x * 2, y * 2, z * 2) > 0.6 ? 2 : Math.abs(y) < 0.18 ? (R() < 0.5 ? 4 : 0) : R() < 0.12 ? 1 : 0))
      sphere(N(900), 0.9, 0.5) // 모래폭풍 대기
      break
    case "saturn":
      core = 0.56
      sphere(N(3200), 0.56, 0.4, (_x, y) => (Math.sin(y * 18) > 0.4 ? 4 : R() < 0.15 ? 1 : 0))
      ring(N(6500), 0.78, 1.45, 0.42, 0.45, 7)
      break
    case "wormhole":
      core = 0
      sphere(N(4200), 0.72, 0.3)
      sphere(N(1600), 0.98, 0.5, () => (R() < 0.6 ? 0 : 4))
      ring(N(1400), 0.74, 0.82, 1.2, 0.7, 2)
      break
    case "miller":
      core = 0.58
      sphere(N(4200), 0.58, 0.3, (x, y, z) => (Math.sin(y * 22 + nz(x, y, z)) > 0.55 ? 0 : R() < 0.35 ? 2 : R() < 0.2 ? 1 : 0))
      ring(N(4000), 0.8, 1.35, -0.3, 0.55, 4)
      break
    case "mann":
      core = 0.86
      sphere(N(6500), 0.86, 0.2, (x, y, z) => (nz(x * 3, y * 3, z * 3) > 1.1 ? 0 : R() < 0.3 ? 2 : R() < 0.5 ? 0 : null))
      sphere(N(1200), 0.95, 0.1, (x, y, z) => (nz(x * 4, y * 4, z * 4) > 1.4 ? 0 : null)) // 얼어붙은 구름
      break
    case "gargantua":
      core = 0.42
      ring(N(7500), 0.62, 1.55, 0.2, 0.45, 6) // 강착 원반
      ring(N(2200), 0.46, 0.52, 1.5708, 0.25, 1) // 광자 고리
      break
    case "tesseract": {
      core = 0
      // 크기가 다른 정육면체 3개의 모서리
      for (const s of [0.4, 0.7, 1.0]) {
        const per = N(140)
        for (let ax = 0; ax < 3; ax++)
          for (const s1 of [-1, 1])
            for (const s2 of [-1, 1])
              for (let i = 0; i < per; i++) {
                const v = [0, 0, 0]
                v[ax] = (i / per) * 2 - 1; v[(ax + 1) % 3] = s1; v[(ax + 2) % 3] = s2
                add(v[0] * s, v[1] * s, v[2] * s, s === 1 ? 0 : tint(0.6), 0.5 + 0.5 * R())
              }
      }
      // 안쪽 격자선 (책장)
      for (let i = 0; i < N(2200); i++) {
        const ax = Math.floor(R() * 3), a = Math.round((R() * 2 - 1) * 3) / 3, b = Math.round((R() * 2 - 1) * 3) / 3
        const v = [0, 0, 0]
        v[ax] = R() * 2 - 1; v[(ax + 1) % 3] = a; v[(ax + 2) % 3] = b
        add(v[0], v[1], v[2], tint(0.3), 0.2 + 0.3 * R())
      }
      break
    }
    case "edmunds":
      core = 0.8
      sphere(N(5600), 0.8, 0.5, (x, y, z) => (Math.sin(y * 9 + nz(x, y, z) * 0.8) > 0.3 ? (R() < 0.5 ? 4 : 1) : R() < 0.15 ? 2 : 0))
      break
  }
  return { n: C.length, xyz: new Float32Array(P), col: new Uint8Array(C), a: new Float32Array(A), core }
}

const cache = new Map<string, Model>()
function getModel(kind: PlanetKind, density: number) {
  const key = kind + density
  let m = cache.get(key)
  if (!m) { m = build(kind, density); cache.set(key, m) }
  return m
}

type Props = {
  planet: PlanetKind
  size: number // 캔버스 한 변 (px)
  scale?: number // 천체 크기 (한 변 대비)
  density?: number // 점 개수 배수
  interactive?: boolean // 드래그로 돌리기
  dim?: boolean // 아직 못 찾은 천체: 흐리고 모스색
}

const STEPS = 4

export function Model3D({ planet, size, scale = 0.36, density = 1, interactive = false, dim = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef({ planet, dim })
  live.current.planet = planet
  live.current.dim = dim

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext("2d")!
    let raf = 0
    let last = performance.now()
    let yaw = 0.6, pitch = -0.25, vy = 0.25, vp = 0
    let drag = false, px = 0, py = 0
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const NB = COLORS.length * STEPS
    let buf = Array.from({ length: NB }, () => new Float32Array(2))
    const cnt = new Int32Array(NB)

    const down = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; cv.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - px, dy = e.clientY - py
      px = e.clientX; py = e.clientY
      yaw += dx * 0.01; pitch = Math.max(-1.4, Math.min(1.4, pitch + dy * 0.01))
      vy = dx * 0.6; vp = dy * 0.6
    }
    const up = () => { drag = false }
    if (interactive) {
      cv.addEventListener("pointerdown", down)
      cv.addEventListener("pointermove", move)
      cv.addEventListener("pointerup", up)
      cv.addEventListener("pointercancel", up)
    }

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const L = live.current
      const m = getModel(L.planet, density)
      if (buf[0].length < m.n * 2) buf = Array.from({ length: NB }, () => new Float32Array(m.n * 2))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = cv.getBoundingClientRect()
      const bw = Math.max(1, Math.round(rect.width * dpr))
      if (cv.width !== bw || cv.height !== bw) { cv.width = bw; cv.height = bw }

      if (!drag && !reduce) {
        // 관성은 천천히 줄고, 기본 자전 속도로 돌아온다
        vy += (0.25 - vy) * Math.min(1, dt * 1.5)
        vp += (0 - vp) * Math.min(1, dt * 2)
        yaw += vy * dt
        pitch = Math.max(-1.4, Math.min(1.4, pitch + vp * dt * 0.5))
      }
      const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
      const half = bw / 2, unit = bw * scale
      const base = Math.max(1, bw / 300) * (density < 0.5 ? 1.1 : 1.3)
      cnt.fill(0)
      const X = m.xyz
      const core2 = m.core * m.core
      for (let i = 0; i < m.n; i++) {
        const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]
        const x1 = x * cy_ + z * sy_, z1 = -x * sy_ + z * cy_
        const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp
        if (z2 < 0 && core2 > 0 && x1 * x1 + y2 * y2 < core2 * 0.98) continue // 천체 뒤로 넘어간 점
        const depth = 0.5 + 0.5 * Math.max(-1, Math.min(1, z2 / 1.2))
        let a = m.a[i] * (0.25 + 0.75 * depth)
        if (L.dim) a *= 0.35
        if (a < 0.06) continue
        const col = L.dim ? 2 : m.col[i]
        const bi = col * STEPS + Math.min(STEPS - 1, Math.floor(a * STEPS))
        const q = cnt[bi]++ * 2
        buf[bi][q] = half + x1 * unit
        buf[bi][q + 1] = half + y2 * unit
      }
      ctx.clearRect(0, 0, bw, bw)
      for (let bi = 0; bi < NB; bi++) {
        const k = cnt[bi]
        if (!k) continue
        const lv = (bi % STEPS) / (STEPS - 1)
        const s = base * (0.7 + 0.9 * lv)
        ctx.fillStyle = COLORS[Math.floor(bi / STEPS)]
        ctx.globalAlpha = 0.3 + 0.7 * lv
        ctx.beginPath()
        const B = buf[bi]
        if (s >= 2.2) {
          const r = s / 2
          for (let q = 0; q < k * 2; q += 2) { ctx.moveTo(B[q] + r, B[q + 1]); ctx.arc(B[q], B[q + 1], r, 0, 6.2832) }
        } else {
          for (let q = 0; q < k * 2; q += 2) ctx.rect(B[q] - s / 2, B[q + 1] - s / 2, s, s)
        }
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      if (interactive) {
        cv.removeEventListener("pointerdown", down)
        cv.removeEventListener("pointermove", move)
        cv.removeEventListener("pointerup", up)
        cv.removeEventListener("pointercancel", up)
      }
    }
  }, [density, scale, interactive])

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size, display: "block", cursor: interactive ? "grab" : undefined, touchAction: interactive ? "none" : undefined }}
      aria-hidden="true"
    />
  )
}
