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
    let previousTime = 0
    let quality = 1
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
      const delta = Math.min(50, previousTime ? time - previousTime : 16.67)
      previousTime = time
      if (delta > 25) quality = 0.5
      else quality += (1 - quality) * 0.08
      // form 을 부드럽게 따라가기 (모임과 흩어짐 전환)
      L.shown += (L.form - L.shown) * (reduce ? 1 : 1 - Math.exp(-delta / 130))
      const f = L.shown
      const ease = f * f * (3 - 2 * f)
      const cloud = getCloud(L.planet)
      const W = cv.width, H = cv.height
      const cx = W / 2, cy = H / 2
      const unit = (Math.min(W, H) / 2) * 0.95 * L.scale
      const cssUnit = Math.min(W, H) / dpr
      const px = Math.max(1, Math.round(dpr * Math.min(1.1, (cssUnit / 300) * 1.3)))
      const seconds = time / 1000

      ctx.clearRect(0, 0, W, H)
      const loop = reduce ? 0 : 0.5 - 0.5 * Math.cos((time / 4000) * Math.PI * 2)
      dustAngle += reduce ? 0 : delta * (0.000036 + L.swirl * 0.0006)
      const bright = 0.35 + 0.65 * L.level
      const pointBudget = cssUnit < 500 ? Math.min(cloud.n, 8000) : cloud.n
      const count = Math.floor(pointBudget * (0.27 + 0.73 * ease) * quality)

      for (let k = 0; k < count; k++) {
        const i = cloud.order[k]
        let fx = cloud.a[i * 2] + (cloud.b[i * 2] - cloud.a[i * 2]) * loop
        let fy = cloud.a[i * 2 + 1] + (cloud.b[i * 2 + 1] - cloud.a[i * 2 + 1]) * loop
        let fa = cloud.alphaA[i] + (cloud.alphaB[i] - cloud.alphaA[i]) * loop
        const m = i * 12
        const motionType = cloud.motionType[i]

        if (!reduce && motionType === 1) {
          const x = cloud.motion[m], y = cloud.motion[m + 1], z = cloud.motion[m + 2]
          const radius = cloud.motion[m + 3], sx = cloud.motion[m + 4], sy = cloud.motion[m + 5]
          const tilt = cloud.motion[m + 6], phase = cloud.motion[m + 7] + (seconds * Math.PI * 2) / 20
          const cp = Math.cos(phase), sp = Math.sin(phase)
          const X = x * cp + z * sp, Z = -x * sp + z * cp
          const ct = Math.cos(tilt), st = Math.sin(tilt)
          const Y = y * ct - Z * st, depth = y * st + Z * ct
          const light = Math.max(0, X * -0.5 + Y * -0.6 + depth * 0.62)
          fx = (X * radius * sx) / 150
          fy = (Y * radius * sy) / 150
          fa = depth < 0 || cloud.motion[m + 10] === 0
            ? 0
            : Math.min(1, (0.18 + 0.82 * light + cloud.motion[m + 9]) * cloud.motion[m + 8])
        } else if (!reduce && motionType === 2) {
          const t0 = cloud.motion[m], thickness = cloud.motion[m + 1], yNoise = cloud.motion[m + 2]
          const rx = cloud.motion[m + 3], ry = cloud.motion[m + 4], rot = cloud.motion[m + 5]
          const ox = cloud.motion[m + 6], oy = cloud.motion[m + 7], seed = cloud.motion[m + 8]
          const phase = cloud.motion[m + 9], occ = cloud.motion[m + 10], occx = cloud.motion[m + 11]
          const t = t0 + seconds * Math.PI * 2 / (30 + Math.abs(seed % 31))
          const wobble = 1 + 0.03 * Math.sin(5 * t + seed)
          const ex = Math.cos(t) * rx * wobble * (1 + thickness)
          const ey = Math.sin(t) * ry * wobble + yNoise
          const cr = Math.cos(rot), sr = Math.sin(rot)
          const X = ex * cr - ey * sr + ox, Y = ex * sr + ey * cr + oy
          const hidden = Math.sin(t) < 0 && occ >= 0 && Math.hypot(X / occx, Y) < occ
          fx = X / 150
          fy = Y / 150
          fa *= hidden ? 0 : 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3 + phase + seconds * 0.22))
        } else if (!reduce && motionType === 0) {
          const baseX = fx, baseY = fy
          const radius = Math.hypot(baseX, baseY)
          const angle = seconds * (0.018 + (1 - Math.min(1, radius)) * 0.045)
          const breathing = 1 + Math.sin(seconds * 0.8 + i * 0.037) * 0.008
          const flowCos = Math.cos(angle), flowSin = Math.sin(angle)
          fx = (baseX * flowCos - baseY * flowSin) * breathing
          fy = (baseX * flowSin + baseY * flowCos) * breathing
        }

        const shimmer = reduce ? 1 : 0.85 + 0.15 * Math.sin(seconds * (0.7 + (i % 13) * 0.035) + i * 0.13)
        const bx = cloud.dust[i * 2], by = cloud.dust[i * 2 + 1]
        const dustRadius = Math.hypot(bx, by)
        const dustSpeed = 0.35 + (1 - dustRadius) * 1.4 + L.swirl * 6
        const dustPhase = dustAngle * dustSpeed
        const dca = Math.cos(dustPhase), dsa = Math.sin(dustPhase)
        const breathing = reduce ? 1 : 1 + Math.sin(seconds * 1.1 + i * 0.07) * 0.035
        const noiseX = reduce ? 0 : Math.sin(seconds * 0.7 + i * 1.91) * 0.012
        const noiseY = reduce ? 0 : Math.cos(seconds * 0.63 + i * 1.37) * 0.012
        const dx = (bx * dca - by * dsa) * breathing + noiseX
        const dy = (bx * dsa + by * dca) * breathing + noiseY
        const x = dx + (fx - dx) * ease
        const y = dy + (fy - dy) * ease
        const a = (cloud.dustAlpha[i] + (fa - cloud.dustAlpha[i]) * ease) * bright * shimmer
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
