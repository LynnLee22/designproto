// 입자 천체 (canvas). form 0 = 먼지, 1 = 천체 완성
// 천체 상태에서는 FORM A 와 FORM B 사이를 4초 주기로 계속 오간다 (--motion-loop)
import { useEffect, useRef } from "react"
import type { PlanetKind } from "../planets"
import { COLORS, getCloud } from "../lib/particles"

type Props = {
  planet: PlanetKind
  form: number // 0 ~ 1
  level: number // 밝기 0 ~ 1
  swirl: number // 먼지 휘몰아침 세기 0 ~ 1 (각속도)
  scale?: number // 천체 크기 배율
}

const ALPHA_STEPS = [0.25, 0.45, 0.7, 1]
const STYLE = COLORS.map((c) => ALPHA_STEPS.map((a) => hexA(c, a)))
function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

export function CelestialOrb({ planet, form, level, swirl, scale = 1 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const live = useRef({ planet, form, level, swirl, scale, shown: form })
  live.current.planet = planet
  live.current.form = form
  live.current.level = level
  live.current.swirl = swirl
  live.current.scale = scale

  useEffect(() => {
    const cv = canvasRef.current!
    const ctx = cv.getContext("2d")!
    let raf = 0
    let dustAngle = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const r = cv.getBoundingClientRect()
      cv.width = Math.round(r.width * dpr)
      cv.height = Math.round(r.height * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(cv)

    const draw = (time: number) => {
      const L = live.current
      // form 을 부드럽게 따라가기 (모임과 흩어짐 전환)
      L.shown += (L.form - L.shown) * (reduce ? 1 : 0.08)
      const f = L.shown
      const ease = f * f * (3 - 2 * f)
      const cloud = getCloud(L.planet)
      const W = cv.width, H = cv.height
      const cx = W / 2, cy = H / 2
      const unit = (Math.min(W, H) / 2) * 0.95 * L.scale
      const cssUnit = Math.min(W, H) / dpr
      const px = Math.max(1, Math.round(dpr * Math.min(1.1, (cssUnit / 300) * 1.3)))

      ctx.clearRect(0, 0, W, H)
      const loop = reduce ? 0 : 0.5 - 0.5 * Math.cos((time / 4000) * Math.PI * 2)
      dustAngle += reduce ? 0 : 0.0006 + L.swirl * 0.01
      const ca = Math.cos(dustAngle), sa = Math.sin(dustAngle)
      const bright = 0.35 + 0.65 * L.level + (f > 0.98 ? 0.15 : 0)
      const count = Math.floor(cloud.n * (0.27 + 0.73 * ease))

      for (let k = 0; k < count; k++) {
        const i = cloud.order[k]
        const fx = cloud.a[i * 2] + (cloud.b[i * 2] - cloud.a[i * 2]) * loop
        const fy = cloud.a[i * 2 + 1] + (cloud.b[i * 2 + 1] - cloud.a[i * 2 + 1]) * loop
        const fa = cloud.alphaA[i] + (cloud.alphaB[i] - cloud.alphaA[i]) * loop
        const bx = cloud.dust[i * 2], by = cloud.dust[i * 2 + 1]
        const dx = bx * ca - by * sa, dy = bx * sa + by * ca
        const x = dx + (fx - dx) * ease
        const y = dy + (fy - dy) * ease
        const a = (cloud.dustAlpha[i] + (fa - cloud.dustAlpha[i]) * ease) * bright
        if (a < 0.08) continue
        const step = a < 0.3 ? 0 : a < 0.5 ? 1 : a < 0.75 ? 2 : 3
        const col = ease < 0.3 ? 0 : cloud.color[i]
        ctx.fillStyle = STYLE[col][step]
        const s = step > 1 ? px * 1.25 : px
        ctx.fillRect(Math.round(cx + x * unit), Math.round(cy + y * unit), s, s)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="orb-canvas" aria-hidden="true" />
}
