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

type Props = { angle: number | undefined; compact?: boolean }

export function ArcDial({ angle, compact = false }: Props) {
  const W = 960, cx = 480, R = 1100, cy = 40 + R, SPAN = 24
  const tilt = angle ?? 0
  const ticks = []
  for (let k = 0; k < 73; k++) {
    const a = -45 + k * 1.25
    const t = angle === undefined ? 0 : Math.exp(-((a - tilt) ** 2) / (2 * 11 * 11))
    const th = ((a / 45) * SPAN * Math.PI) / 180
    const len = 22 + 6 * t
    const x1 = cx + Math.sin(th) * R, y1 = cy - Math.cos(th) * R
    const x2 = cx + Math.sin(th) * (R - len), y2 = cy - Math.cos(th) * (R - len)
    ticks.push(<line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={mix(t)} strokeWidth={4.2 + 0.9 * t} strokeLinecap="round" />)
  }
  const end = (a: number) => {
    const th = ((a / 45) * SPAN * Math.PI) / 180
    return { x: cx + Math.sin(th) * (R - 40), y: cy - Math.cos(th) * (R - 40) }
  }
  const L = end(-45), Rr = end(45)
  const value = tilt.toFixed(1)
  return (
    <svg className="arc-dial" viewBox={`0 0 ${W} 250`} role="img" aria-label={`현재 기울기 ${value}도`}>
      {ticks}
      <text x={cx} y={30} className="dial-label" textAnchor="middle">0<tspan className="degree-mark">°</tspan></text>
      <text x={L.x + 18} y={L.y + 20} className="dial-label" textAnchor="middle">-45<tspan className="degree-mark">°</tspan></text>
      <text x={Rr.x - 18} y={Rr.y + 20} className="dial-label" textAnchor="middle">+45<tspan className="degree-mark">°</tspan></text>
      <text x={cx} y={compact ? 214 : 222} className="dial-number" textAnchor="middle">{value}</text>
      <text x={cx} y={compact ? 244 : 246} className="dial-unit" textAnchor="middle"><tspan className="degree-mark">°</tspan> TILT</text>
    </svg>
  )
}
