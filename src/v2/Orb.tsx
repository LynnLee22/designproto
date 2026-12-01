// v2 입자 천체 (canvas). 움직임은 기존과 같고(lib/particles.ts), 보이는 방식만 바꿈
// - 색: 점의 밝기(깊이)에 따라 짙은 와인색 → 주황 → 살구색 → 크림. 앞쪽 점은 크고 밝고, 뒤쪽 점은 작고 어둡다
// - 둥근 점. 큰 점은 원, 작은 점은 사각형으로 그려서 빠르게
// - 표면이 천천히 일렁인다 (반지름을 각도마다 조금씩 늘였다 줄였다)
// - 밝기: 기울일수록(level) 점이 밝아지고 커진다. 화면 전체 색은 바꾸지 않는다
import { useEffect, useRef } from "react"
import type { PlanetKind } from "../planets"
import { OUT, evalPoint, getCloud } from "../lib/particles"

type Props = {
  planet: PlanetKind
  form: number
  level: number
  swirl: number
  width: number
  height: number
  cx: number
  cy: number
  unit: number
  copies?: number
}

const RAMP = ["#4a1626", "#8a2410", "#d2430a", "#f77e0d", "#ffb27a", "#fff1e2"]
const MOSS = ["#4f5642", "#8c9672", "#c3cca6"]
const NR = RAMP.length, NB = NR + MOSS.length

export function Orb(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef({ ...props, shown: props.form, swirlS: 0 })
  Object.assign(live.current, props)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext("2d")!
    let raf = 0
    let last = performance.now()
    let dustT = 0
    let buf: Float32Array[] = []
    const cnt = new Int32Array(NB)
    let cap = 0
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const draw = (now: number) => {
      const L = live.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = reduce ? 0 : now / 1000

      const rect = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const bw = Math.max(1, Math.round(rect.width * dpr)), bh = Math.max(1, Math.round(rect.height * dpr))
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh }
      const k = bw / L.width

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
      const bright = 0.6 + 0.5 * L.level + (f > 0.98 ? 0.08 : 0)
      const base = Math.max(1, Math.sqrt(L.unit / 150) * 1.25 * k * (1 + 0.3 * L.level) * ((L.copies ?? 1) > 1 ? 0.8 : 1))
      const count = Math.floor(cloud.n * (0.27 + 0.73 * ease))
      const warp = (0.028 + 0.02 * L.level) * ease

      ctx.clearRect(0, 0, bw, bh)
      for (let j = 0; j < count; j++) {
        const i = cloud.order[j]
        const d4 = i * 4
        const ang = cloud.dust[d4] + dustT * cloud.dust[d4 + 3]
        const rr = cloud.dust[d4 + 1] * (1 + 0.07 * Math.sin(dustT * 0.8 + cloud.dust[d4] * 3))
        const dx = Math.cos(ang) * rr + 0.018 * Math.sin(time * 1.3 + i)
        const dy = Math.sin(ang) * rr * 0.9 + 0.018 * Math.cos(time * 1.1 + i * 1.7)
        let x = dx, y = dy, a = Math.min(1, cloud.dust[d4 + 2] * 1.25 + 0.12), moss = false
        if (ease > 0.001) {
          evalPoint(cloud, i, time)
          let ox = OUT.x, oy = OUT.y
          if (warp > 0) {
            const th = Math.atan2(oy, ox)
            const w = 1 + warp * (0.55 * Math.sin(3 * th + time * 0.6) + 0.3 * Math.sin(5 * th - time * 0.9 + 1.3) + 0.15 * Math.sin(8 * th + time * 1.4))
            ox *= w; oy *= w
          }
          x = dx + (ox - dx) * ease
          y = dy + (oy - dy) * ease
          a = a + (OUT.a - a) * ease
          if (ease > 0.35) moss = (OUT.rim > 0.6 ? cloud.colRim[i] : cloud.colIn[i]) === 2
        }
        const tw = 0.84 + 0.16 * Math.sin(time * cloud.tw[i * 2] + cloud.tw[i * 2 + 1])
        a = Math.min(1, a * bright * tw)
        if (a < 0.07) continue
        const bi = moss ? NR + Math.min(2, Math.floor(a * 3)) : Math.min(NR - 1, Math.floor(a * NR))
        const q = cnt[bi]++ * 2
        buf[bi][q] = cx + x * unit
        buf[bi][q + 1] = cy + y * unit
      }
      for (let bi = 0; bi < NB; bi++) {
        const m = cnt[bi]
        if (!m) continue
        const lv = bi < NR ? bi / (NR - 1) : (bi - NR) / 2
        const s = base * (0.7 + 0.95 * lv)
        ctx.fillStyle = bi < NR ? RAMP[bi] : MOSS[bi - NR]
        ctx.globalAlpha = 0.55 + 0.45 * lv
        ctx.beginPath()
        const B = buf[bi]
        if (s >= 2.2) {
          const r = s / 2
          for (let q = 0; q < m * 2; q += 2) { ctx.moveTo(B[q] + r, B[q + 1]); ctx.arc(B[q], B[q + 1], r, 0, 6.2832) }
        } else {
          for (let q = 0; q < m * 2; q += 2) ctx.rect(B[q] - s / 2, B[q + 1] - s / 2, s, s)
        }
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="orb-canvas" style={{ width: props.width, height: props.height }} aria-hidden="true" />
}
