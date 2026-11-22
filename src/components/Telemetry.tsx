// 텔레메트리: 인터스텔라 테서랙트 책장의 빛줄기처럼 보이는 기울기 기록 (SVG)
// searching(찾는 중)은 미미하게, found(찾음)는 크게 요동친다
import { useMemo } from "react"

type Props = {
  values: number[] // 최근 기울기 기록 (오래된 것 → 최신)
  found: boolean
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

export function Telemetry({ values, found, vertical = false }: Props) {
  const W = vertical ? 160 : 600, H = vertical ? 720 : 140
  const lines = useMemo(() => {
    const out: { p: number; len: number; off: number; c: string; w: number }[] = []
    const n = Math.max(values.length, 2)
    const amp = found ? 1 : 0.45
    values.forEach((v, i) => {
      const prev = values[i - 1] ?? v
      const energy = Math.min(1, Math.abs(v) / 45 * 0.6 + Math.abs(v - prev) / 3)
      for (let k = 0; k < 2; k++) {
        const s = i * 2 + k
        const r1 = seeded(s), r2 = seeded(s + 0.37), r3 = seeded(s + 0.71), r4 = seeded(s + 0.13)
        let c = pick(r1)
        if (!found && HOT.has(c) && r4 < 0.55) c = r4 < 0.25 ? "#6B735A" : "#99A57D"
        const len = (0.18 + 0.82 * (0.35 * energy + 0.65 * r2)) * amp
        const off = (r3 - 0.5) * 0.25 * amp
        out.push({ p: (i + k * 0.5) / n, len, off, c, w: (0.8 + 3.6 * r3) * (found ? 1 : 0.85) })
      }
    })
    return out
  }, [values, found])

  const els = lines.map((l, i) => {
    if (vertical) {
      const y = H - l.p * H, mid = W / 2 + l.off * W, half = (l.len * W) / 2
      return <line key={i} x1={mid - half} y1={y} x2={mid + half} y2={y} stroke={l.c} strokeWidth={l.w} />
    }
    const x = l.p * W, mid = H / 2 + l.off * H, half = (l.len * H) / 2
    return <line key={i} x1={x} y1={mid - half} x2={x} y2={mid + half} stroke={l.c} strokeWidth={l.w} />
  })

  return (
    <svg className="telemetry-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="shelf-glow" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <g filter="url(#shelf-glow)" opacity={found ? 0.85 : 0.6}>{els}</g>
      <g>{els}</g>
    </svg>
  )
}
