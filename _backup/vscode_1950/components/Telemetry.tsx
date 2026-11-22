// 텔레메트리: 센서 기록을 책장 빛줄기처럼 계속 흐르게 그린다.
import { useEffect, useRef } from "react"

type Props = {
  values: number[] // 최근 기울기 기록 (오래된 것 → 최신)
  found: boolean
  level: number
  vertical?: boolean // 웹: 세로 패널 (아래 -60s, 위 now)
}

const PALETTE: [string, number][] = [
  ["#EB4604", 30], ["#F77E0D", 20], ["#99A57D", 18], ["#FFD9A8", 9], ["#8A2A04", 9], ["#6B735A", 7], ["#F2EFE8", 7],
]
const HOT = new Set(["#EB4604", "#F77E0D", "#8A2A04"])

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
function pick(r: number) {
  const total = PALETTE.reduce((s, p) => s + p[1], 0)
  let acc = 0
  for (const [c, w] of PALETTE) {
    acc += w / total
    if (r < acc) return c
  }
  return PALETTE[0][0]
}

export function Telemetry({ values, found, level, vertical = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef({ values, found, level, shown: found ? 1 : 0 })
  stateRef.current.values = values
  stateRef.current.found = found
  stateRef.current.level = level

  useEffect(() => {
    const canvas = canvasRef.current!
    const context = canvas.getContext("2d")!
    let frame = 0
    let width = 0
    let height = 0
    let dpr = 1
    let previousTime = 0
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const draw = (time: number) => {
      const state = stateRef.current
      const target = state.found ? 1 : 0
      const delta = Math.min(50, previousTime ? time - previousTime : 16.67)
      previousTime = time
      state.shown += (target - state.shown) * (reduced ? 1 : 1 - Math.exp(-delta / 260))
      const reveal = state.shown
      const amp = 0.45 + 0.55 * reveal
      const length = vertical ? height : width
      const cross = vertical ? width : height
      const count = Math.max(12, Math.floor(length / 5))
      const values = state.values
      const n = values.length
      const glowOpacity = (0.6 + 0.25 * reveal) * (0.6 + 0.4 * state.level)

      context.clearRect(0, 0, width, height)
      const renderLines = (glow: boolean) => {
        if (glow) {
          context.filter = "blur(5px)"
          context.globalAlpha = glowOpacity
        } else {
          context.filter = "none"
          context.globalAlpha = 0.6 + 0.4 * state.level
        }
        for (let i = 0; i < count; i++) {
          const r1 = seeded(i * 3.7), r2 = seeded(i * 3.7 + 0.37), r3 = seeded(i * 3.7 + 0.71)
          const flow = reduced ? 0 : (time / (reveal > 0.5 ? 4800 : 12000)) % 1
          const p = (i / count + flow) % 1
          const sample = n ? values[Math.min(n - 1, Math.floor(p * n))] : 0
          const prev = n > 1 ? values[Math.max(0, Math.floor(p * n) - 1)] : sample
          const energy = Math.min(1, Math.abs(sample) / 45 * 0.6 + Math.abs(sample - prev) / 3)
          const wobble = reduced ? 0 : Math.sin(time / (reveal > 0.5 ? 260 : 900) + i * 1.71) * 0.12
          const span = (0.25 + 0.55 * energy + 0.2 * r1 + wobble) * amp
          const offset = (r2 - 0.5) * 0.18 * amp
          let color = pick(r3)
          if (reveal < 0.5 && HOT.has(color) && seeded(i * 3.7 + 0.13) < 0.55) color = r3 < 0.25 ? "#6B735A" : "#99A57D"
          const thickness = (0.8 + 2.8 * seeded(i * 3.7 + 0.91)) * (0.85 + 0.15 * reveal)
          const along = p * length
          const middle = cross / 2 + offset * cross
          const half = Math.max(3, (0.18 + span * 0.42) * cross / 2)
          context.strokeStyle = color
          context.lineWidth = thickness
          context.beginPath()
          if (vertical) {
            context.moveTo(middle - half, height - along)
            context.lineTo(middle + half, height - along)
          } else {
            context.moveTo(along, middle - half)
            context.lineTo(along, middle + half)
          }
          context.stroke()
        }
      }

      renderLines(true)
      renderLines(false)
      context.filter = "none"
      context.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [vertical])

  const current = values.at(-1)
  return (
    <canvas
      ref={canvasRef}
      className="telemetry-canvas"
      role="img"
      aria-label={`기울기 기록${current === undefined ? "" : `, 현재 ${current.toFixed(1)}도`}`}
    />
  )
}
