// 얕은 원호 다이얼 (SVG). -45° ~ +45°, 눈금 73개(1.25° 간격), 바늘 없음
// 현재 각도 주변 눈금이 빛난다: t = exp(-(a - tilt)² / (2 × 11²))
import { clamp } from "../product"

const STOPS = ["#24231F", "#6B735A", "#99A57D", "#F77E0D", "#EB4604"]

function mix(t: number) {
  const x = clamp(t, 0, 1) * (STOPS.length - 1)
  const i = Math.min(STOPS.length - 2, Math.floor(x)), f = x - i
  const a = parseInt(STOPS[i].slice(1), 16), b = parseInt(STOPS[i + 1].slice(1), 16)
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

type Props = { angle: number | undefined; level: number; compact?: boolean }

export function ArcDial({ angle, level, compact = false }: Props) {
  const W = compact ? 390 : 960, H = compact ? 160 : 226
  const cx = W / 2, R = compact ? 480 : 1100, cy = R + (compact ? 10 : 40), SPAN = 24
  const tilt = angle ?? 0
  const ticks = []
  for (let k = 0; k < 73; k++) {
    const a = -45 + k * 1.25
    const t = angle === undefined ? 0 : Math.exp(-((a - tilt) ** 2) / (2 * 11 * 11))
    const th = ((a / 45) * SPAN * Math.PI) / 180
    const len = 10 + 36 * t
    const x1 = cx + Math.sin(th) * R, y1 = cy - Math.cos(th) * R
    const x2 = cx + Math.sin(th) * (R - len), y2 = cy - Math.cos(th) * (R - len)
    ticks.push(<line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={mix(t)} strokeWidth={2.8 + 0.6 * t} strokeLinecap="round" />)
  }
  const point = (a: number, radius: number) => {
    const th = ((a / 45) * SPAN * Math.PI) / 180
    return { x: cx + Math.sin(th) * radius, y: cy - Math.cos(th) * radius }
  }
  const labelPoints = []
  const labelRadius = R + 15
  for (let a = -45; a <= 45; a += 15) {
    const p = point(a, labelRadius)
    labelPoints.push({ angle: a, x: p.x + (a === -45 ? 18 : a === 45 ? -18 : 0), y: p.y })
  }
  const innerRadius = compact ? R - 55 : R - 50
  const innerStart = point(-45, innerRadius), innerEnd = point(45, innerRadius)
  const value = tilt.toFixed(1)
  return (
    <svg className="arc-dial" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={compact ? "none" : "xMidYMid meet"} role="img" aria-label={`현재 기울기 ${value}도`}>
      {ticks}
      <path d={`M ${innerStart.x} ${innerStart.y} A ${R - 50} ${R - 50} 0 0 1 ${innerEnd.x} ${innerEnd.y}`} className="dial-inner" />
      {labelPoints.map(({ angle, x, y }) => (
        <text key={angle} x={x} y={y + 20} className="dial-label" textAnchor="middle">
          {angle > 0 ? `+${angle}` : angle}<tspan className="degree-mark">°</tspan>
        </text>
      ))}
      <text x={cx} y={compact ? 132 : 150} className="dial-number" textAnchor="middle" opacity={0.6 + 0.4 * level}>{value}</text>
      <text x={cx} y={compact ? 153 : 180} className="dial-unit" textAnchor="middle"><tspan className="degree-mark">°</tspan> TILT</text>
    </svg>
  )
}
