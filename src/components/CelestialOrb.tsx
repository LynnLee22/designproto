// 입자 천체 (canvas). form 0 = 먼지, 1 = 천체 완성
// - 천체: 매 프레임 실제로 자전하고 고리 점이 돌고 점마다 반짝인다 (lib/particles.ts evalPoint)
// - 먼지: 가만히 있어도 소용돌이치고, 기울이는 중(swirl)에는 최대 7배 빠르게 휘몰아친다
// - 밝기: 기울일수록(level) 점이 밝아지고 조금 커진다. 화면 전체 색은 바꾸지 않는다
import { useEffect, useRef } from "react"
import type { PlanetKind } from "../planets"
import { COLORS, OUT, evalPoint, getCloud } from "../lib/particles"

type Props = {
  planet: PlanetKind
  form: number // 0 ~ 1
  level: number // 밝기 0 ~ 1 (램프와 같은 곡선)
  swirl: number // 먼지 휘몰아침 0 ~ 1 (각속도)
  width: number // 캔버스 크기 (디자인 px)
  height: number
  cx: number // 천체 중심 (디자인 px)
  cy: number
  unit: number // 입자 좌표 1 = 몇 디자인 px
  copies?: number // 점 밀도 배수 (웹처럼 크게 그릴 때 2)
}

const ALPHA_STEPS = [0.22, 0.42, 0.66, 0.9, 1]
const STYLE = COLORS.map((c) => ALPHA_STEPS.map((a) => hexA(c, a)))
function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

export function CelestialOrb(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const live = useRef({ ...props, shown: props.form, swirlS: 0 })
  Object.assign(live.current, props)

  useEffect(() => {
    const cv = canvasRef.current!
    const ctx = cv.getContext("2d")!
    let raf = 0
    let last = performance.now()
    let dustT = 0
    // 같은 색과 밝기끼리 모아 한 번에 그리기 (빠르게)
    const NB = 5 * ALPHA_STEPS.length
    let buf: Float32Array[] = []
    let cnt = new Int32Array(NB)
    let cap = 0
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const draw = (now: number) => {
      const L = live.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = reduce ? 0 : now / 1000

      // 화면에 실제로 보이는 크기에 맞춰 캔버스 해상도 맞추기 (무대가 scale 되어도 선명하게)
      const rect = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const bw = Math.max(1, Math.round(rect.width * dpr)), bh = Math.max(1, Math.round(rect.height * dpr))
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh }
      const k = bw / L.width // 디자인 px → 캔버스 px

      L.shown += (L.form - L.shown) * (reduce ? 1 : Math.min(1, dt * 3.2))
      L.swirlS += (L.swirl - L.swirlS) * Math.min(1, dt * 4)
      dustT += dt * (1 + 6 * L.swirlS)
      const f = L.shown
      const ease = f * f * (3 - 2 * f)
      const cloud = getCloud(L.planet, L.copies ?? 1)
      if (cap < cloud.n) {
        cap = cloud.n
        buf = Array.from({ length: NB }, () => new Float32Array(cap * 2))
      }
      cnt.fill(0)
      const cx = L.cx * k, cy = L.cy * k, unit = L.unit * k
      const breathe = 1 + 0.012 * Math.sin(time * 1.57)
      const bright = 0.55 + 0.45 * L.level + (f > 0.98 ? 0.1 : 0)
      const base = Math.max(1, Math.sqrt(L.unit / 150) * 1.35 * k * (1 + 0.35 * L.level) * ((L.copies ?? 1) > 1 ? 0.78 : 1))
      const count = Math.floor(cloud.n * (0.27 + 0.73 * ease))

      ctx.clearRect(0, 0, bw, bh)
      for (let j = 0; j < count; j++) {
        const i = cloud.order[j]
        // 먼지 위치: 안쪽이 빨리 도는 소용돌이 + 숨쉬는 반지름 + 흔들림
        const d4 = i * 4
        const ang = cloud.dust[d4] + dustT * cloud.dust[d4 + 3]
        const rr = cloud.dust[d4 + 1] * (1 + 0.07 * Math.sin(dustT * 0.8 + cloud.dust[d4] * 3))
        const dx = Math.cos(ang) * rr + 0.018 * Math.sin(time * 1.3 + i)
        const dy = Math.sin(ang) * rr * 0.9 + 0.018 * Math.cos(time * 1.1 + i * 1.7)
        let x = dx, y = dy, a = cloud.dust[d4 + 2], col = 0
        if (ease > 0.001) {
          evalPoint(cloud, i, time)
          x = dx + (OUT.x * breathe - dx) * ease
          y = dy + (OUT.y * breathe - dy) * ease
          a = a + (OUT.a - a) * ease
          if (ease > 0.35) col = OUT.rim > 0.6 ? cloud.colRim[i] : cloud.colIn[i]
        }
        const tw = 0.82 + 0.18 * Math.sin(time * cloud.tw[i * 2] + cloud.tw[i * 2 + 1])
        a *= bright * tw
        if (a < 0.06) continue
        const step = a < 0.3 ? 0 : a < 0.5 ? 1 : a < 0.72 ? 2 : a < 0.9 ? 3 : 4
        const bi = col * ALPHA_STEPS.length + step
        const q = cnt[bi]++ * 2
        buf[bi][q] = cx + x * unit
        buf[bi][q + 1] = cy + y * unit
      }
      for (let bi = 0; bi < NB; bi++) {
        const m = cnt[bi]
        if (!m) continue
        const step = bi % ALPHA_STEPS.length
        const s = step > 2 ? base * 1.25 : base
        ctx.fillStyle = STYLE[Math.floor(bi / ALPHA_STEPS.length)][step]
        ctx.beginPath()
        const B = buf[bi]
        for (let q = 0; q < m * 2; q += 2) ctx.rect(B[q], B[q + 1], s, s)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={canvasRef} className="orb-canvas" style={{ width: props.width, height: props.height }} aria-hidden="true" />
}
