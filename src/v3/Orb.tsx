// v2 입자 천체 (canvas). 움직임은 기존과 같고(lib/particles.ts), 보이는 방식만 바꿈
// - 색: 기존과 같이 흰색 바탕에 주황, 모스, 살구 점이 섞임. 앞쪽(밝은) 점은 크고, 뒤쪽 점은 작고 흐리다
// - 둥근 점. 큰 점은 원, 작은 점은 사각형으로 그려서 빠르게
// - 표면이 천천히 일렁인다 (반지름을 각도마다 조금씩 늘였다 줄였다)
// - 밝기: 기울일수록(level) 점이 밝아지고 커진다. 화면 전체 색은 바꾸지 않는다
import { useEffect, useRef } from "react"
import type { PlanetKind } from "../planets"
import { COLORS, OUT, evalPoint, getCloud, setView } from "../lib/particles"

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
  sample?: number // 점 일부만 그리기 (도감 카드처럼 작게 여러 개 그릴 때 0.3 등)
  interactive?: boolean // 드래그로 돌려 보기 (도감)
  swing?: boolean // 천체 전체가 천천히 좌우로 흔들리며 돌기 (도감)
}

const STEPS = 4 // 밝기 단계
const NB = COLORS.length * STEPS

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
    // 드래그 회전: 손을 따라 돌고, 놓으면 관성으로 조금 더 돌다가 멈춘다
    let yaw = 0, pitch = 0, vy = 0, vp = 0, drag = false, px = 0, py = 0
    const down = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; cv.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - px, dy = e.clientY - py
      px = e.clientX; py = e.clientY
      yaw += dx * 0.01; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * 0.01))
      vy = dx * 0.6; vp = -dy * 0.6
    }
    const up = () => { drag = false }
    const inter = !!live.current.interactive
    if (inter) {
      cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move)
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up)
    }

    const draw = (now: number) => {
      const L = live.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = reduce ? 0 : now / 1000

      const rect = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 3) // 휴대폰(3배 화면)에서도 또렷하게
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
      const warp = L.planet === "tesseract" ? 0 : (0.028 + 0.02 * L.level) * ease // 테서랙트는 곧은 선이 살도록 일렁임 없음
      if (!drag) {
        vy *= Math.max(0, 1 - dt * 2.5); vp *= Math.max(0, 1 - dt * 2.5)
        yaw += vy * dt; pitch = Math.max(-1.45, Math.min(1.45, pitch + vp * dt))
      }
      // 흔들림: 천체 전체가 천천히 좌우, 위아래로 기울어진다 (드래그한 각도 위에 더해짐)
      const sw = L.swing && !reduce ? 1 : 0
      if (L.planet === "tesseract") {
        // 테서랙트는 끝없이 깊은 통로라 조금만 돌려도 크게 바뀐다. 통로 안을 둘러보는 정도로만
        const lim = 0.3
        yaw = Math.max(-lim, Math.min(lim, yaw)); pitch = Math.max(-lim, Math.min(lim, pitch))
        setView(yaw * 0.7 + sw * 0.12 * Math.sin(time * 0.45), pitch * 0.7 + sw * 0.08 * Math.sin(time * 0.31 + 1))
      } else {
        setView(yaw + sw * 0.55 * Math.sin(time * 0.45), pitch + sw * 0.22 * Math.sin(time * 0.31 + 1))
      }
      const stride = L.sample && L.sample < 1 ? Math.max(1, Math.round(1 / L.sample)) : 1

      ctx.clearRect(0, 0, bw, bh)
      for (let j = 0; j < count; j += stride) {
        const i = cloud.order[j]
        const d4 = i * 4
        const ang = cloud.dust[d4] + dustT * cloud.dust[d4 + 3]
        const rr = cloud.dust[d4 + 1] * (1 + 0.07 * Math.sin(dustT * 0.8 + cloud.dust[d4] * 3))
        const dx = Math.cos(ang) * rr + 0.018 * Math.sin(time * 1.3 + i)
        const dy = Math.sin(ang) * rr * 0.9 + 0.018 * Math.cos(time * 1.1 + i * 1.7)
        let x = dx, y = dy, a = cloud.dust[d4 + 2], col = 0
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
          if (ease > 0.35) col = OUT.rim > 0.6 ? cloud.colRim[i] : cloud.colIn[i]
        }
        const tw = 0.84 + 0.16 * Math.sin(time * cloud.tw[i * 2] + cloud.tw[i * 2 + 1])
        a = Math.min(1, a * bright * tw)
        if (a < 0.07) continue
        const bi = col * STEPS + Math.min(STEPS - 1, Math.floor(a * STEPS))
        const q = cnt[bi]++ * 2
        buf[bi][q] = cx + x * unit
        buf[bi][q + 1] = cy + y * unit
      }
      for (let bi = 0; bi < NB; bi++) {
        const m = cnt[bi]
        if (!m) continue
        const lv = (bi % STEPS) / (STEPS - 1)
        const s = base * (0.75 + 0.8 * lv)
        ctx.fillStyle = COLORS[Math.floor(bi / STEPS)]
        ctx.globalAlpha = 0.3 + 0.7 * lv
        ctx.beginPath()
        const B = buf[bi]
        if (s >= 1.6) {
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
    return () => {
      cancelAnimationFrame(raf)
      setView(0, 0)
      if (inter) {
        cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move)
        cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up)
      }
    }
  }, [])

  return (
    <canvas ref={ref} className="orb-canvas" aria-hidden="true"
      style={{ width: props.width, height: props.height, cursor: props.interactive ? "grab" : undefined, touchAction: props.interactive ? "none" : undefined }} />
  )
}
