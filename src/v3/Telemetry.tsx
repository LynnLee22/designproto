// v2 텔레메트리 (canvas). 테서랙트 책장을 "우주 속 스펙트럼"처럼
// - 줄마다 아주 흐린 실선이 끝까지 깔리고, 그 위에 점이 줄지어 빛난다 (가운데 점이 크고 밝다)
// - 점 뒤로 옅은 빛 번짐, 기록 값이 큰 곳에는 큰 빛 덩어리가 천천히 떠오른다
// - 군데군데 작은 숫자 표기 (계기 느낌)
// - 찾는 중: 진폭 45%, 느리게, 주황 절반을 모스 색으로 / 찾음: 진폭 100%, 빠르게 요동
import { useEffect, useRef } from "react"

type Props = {
  values: number[]
  found: boolean
  level: number
  width: number
  height: number
  vertical?: boolean
}

// 기존 사이트와 같은 색 비율 (주황, 모스, 살구, 크림)
const PALETTE: [string, number][] = [
  ["#EB4604", 30], ["#F77E0D", 20], ["#99A57D", 18], ["#FFD9A8", 9], ["#8A2A04", 9], ["#6B735A", 7], ["#F2EFE8", 7],
]
const HOT = new Set(["#EB4604", "#F77E0D", "#8A2A04"])
const TOTAL = PALETTE.reduce((s, p) => s + p[1], 0)
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
function pick(r: number) {
  let acc = 0
  for (const [c, w] of PALETTE) {
    acc += w / TOTAL
    if (r < acc) return c
  }
  return PALETTE[0][0]
}
const wave = (x: number) => 0.5 * Math.sin(x * 1.7) + 0.3 * Math.sin(x * 3.1 + 1.3) + 0.2 * Math.sin(x * 7.3 + 2.1)

// 색마다 둥근 빛 번짐 그림을 한 번만 만들어 두고 늘려서 쓴다
const glowCache = new Map<string, HTMLCanvasElement>()
function glowSprite(color: string) {
  let c = glowCache.get(color)
  if (c) return c
  c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")!
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, color)
  gr.addColorStop(0.4, color + "88")
  gr.addColorStop(1, color + "00")
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  glowCache.set(color, c)
  return c
}

export function Telemetry(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef({ ...props, amp: props.found ? 1 : 0.45, speed: props.found ? 1 : 0 })
  Object.assign(live.current, props)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext("2d")!
    let raf = 0
    let last = performance.now()
    let scroll = 0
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

      L.amp += ((L.found ? 1 : 0.45) - L.amp) * Math.min(1, dt * 1.25)
      L.speed += ((L.found ? 1 : 0) - L.speed) * Math.min(1, dt * 1.25)

      const V = !!L.vertical
      const along = V ? L.height : L.width
      const across = V ? L.width : L.height
      const gap = V ? 7 : 5
      const n = Math.floor(along / gap)
      scroll += dt * (6 + 10 * L.speed)
      const shift = scroll % gap
      const base = Math.floor(scroll / gap)
      const vals = L.values
      const freq = 0.6 + 3.4 * L.speed
      const bright = 0.6 + 0.4 * L.level
      const dotGap = V ? 3.4 : 2.6
      const dotR = V ? 1.15 : 0.8

      // 디자인 좌표 → 캔버스 좌표
      const P = (pos: number, a: number): [number, number] => (V ? [a * k, pos * k] : [pos * k, a * k])

      ctx.clearRect(0, 0, bw, bh)
      type Row = { pos: number; len: number; mid: number; c: string; e: number; v: number; id: number }
      const rows: Row[] = []
      for (let j = 0; j <= n; j++) {
        const id = base + j
        const d = j * gap + shift
        if (d > along) continue
        const pos = V ? d : along - d
        const vi = vals.length ? vals[Math.max(0, vals.length - 1 - Math.floor((j / n) * vals.length))] : 0
        const energy = Math.min(1, (Math.abs(vi) / 45) * 0.7 + 0.3)
        const r1 = hash(id), r2 = hash(id + 0.37), r3 = hash(id + 0.71), r4 = hash(id + 0.13)
        let c = pick(r1)
        if (L.amp < 0.9 && HOT.has(c) && r4 < 0.55 * (1 - L.speed)) c = r4 < 0.25 ? "#6B735A" : "#99A57D"
        const jitter = 0.5 + 0.5 * wave(time * freq + id * 0.73)
        const len = across * L.amp * (0.12 + 0.88 * (0.35 * energy + 0.25 * r2 + 0.4 * jitter))
        const mid = across / 2 + across * (r3 - 0.5) * 0.24 * L.amp + across * 0.05 * wave(time * freq * 0.7 + id) * L.amp
        rows.push({ pos, len, mid, c, e: energy * (0.6 + 0.4 * jitter), v: vi, id })
      }

      // 1) 흐린 실선 (줄마다 끝까지)
      ctx.strokeStyle = "#f4efe8"
      ctx.globalAlpha = 0.045
      ctx.lineWidth = Math.max(1, 0.6 * k)
      ctx.beginPath()
      for (const r of rows) {
        const [x0, y0] = P(r.pos, 0), [x1, y1] = P(r.pos, across)
        ctx.moveTo(x0, y0); ctx.lineTo(x1, y1)
      }
      ctx.stroke()

      // 2) 큰 빛 덩어리: 기록 값이 큰 줄 몇 개
      const peaks = [...rows].sort((a, b) => b.e - a.e).filter((_, i) => i % 9 === 0).slice(0, 4)
      for (const r of peaks) {
        const s = (V ? 70 : 46) * (0.6 + 0.6 * r.e) * (0.7 + 0.3 * L.amp)
        const [gx, gy] = P(r.pos, r.mid)
        ctx.globalAlpha = (0.08 + 0.1 * L.speed) * bright
        const img = glowSprite(HOT.has(r.c) ? r.c : "#99A57D")
        const sw = (V ? s * 2.2 : s) * k, sh = (V ? s : s * 2.2) * k
        ctx.drawImage(img, gx - sw / 2, gy - sh / 2, sw, sh)
      }

      // 3) 줄마다 옅은 빛 번짐 + 점
      for (const r of rows) {
        const half = r.len / 2
        const [gx, gy] = P(r.pos, r.mid)
        ctx.globalAlpha = (0.1 + 0.08 * L.speed) * bright * (0.5 + 0.5 * r.e)
        const img = glowSprite(r.c)
        const gw = (V ? r.len * 1.15 : 9) * k, gh = (V ? 9 : r.len * 1.15) * k
        ctx.drawImage(img, gx - gw / 2, gy - gh / 2, gw, gh)

        ctx.fillStyle = r.c
        const cnt = Math.max(1, Math.floor(r.len / dotGap))
        // 가운데가 크고 밝은 점들: 밝기 단계 3개로 나눠 한 번씩 칠하기
        for (let band = 0; band < 3; band++) {
          ctx.globalAlpha = bright * (0.3 + 0.35 * band) * (0.75 + 0.25 * L.amp)
          ctx.beginPath()
          for (let q = 0; q <= cnt; q++) {
            const u = cnt ? (q / cnt) * 2 - 1 : 0
            const p = 1 - u * u
            const b = p > 0.75 ? 2 : p > 0.35 ? 1 : 0
            if (b !== band) continue
            const a = r.mid - half + q * dotGap
            const [x, y] = P(r.pos, a)
            const rad = dotR * (0.6 + 0.7 * p) * (0.8 + 0.4 * r.e) * k
            ctx.moveTo(x + rad, y)
            ctx.arc(x, y, rad, 0, 6.2832)
          }
          ctx.fill()
        }
      }

      // 4) 작은 숫자 표기
      ctx.globalAlpha = 0.32
      ctx.fillStyle = "#f4efe8"
      ctx.font = `${(V ? 6.5 : 5.5) * k}px Michroma, sans-serif`
      for (const r of rows) {
        if (((r.id % 19) + 19) % 19 !== 0) continue
        const label = (r.v > 0 ? "+" : "") + r.v.toFixed(1)
        if (V) {
          const [x, y] = P(r.pos, 0)
          ctx.fillText(label, x, y - 2 * k)
          ctx.fillRect(x, y, 10 * k, Math.max(1, 0.6 * k))
        } else {
          const [x, y] = P(r.pos, across)
          ctx.fillText(label, x + 2 * k, y - 1 * k)
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="telemetry-canvas" style={{ width: props.width, height: props.height }} aria-hidden="true" />
}
