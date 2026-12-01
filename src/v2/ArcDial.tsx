// v2 원호 다이얼 (SVG). 기존 다이얼 그대로 + 잔상 한 겹
// - 기존: 눈금 73개, 1.25° 간격, 현재 각도 주변이 길어지고 굵어지고 색이 모스 → 주황으로 바뀜
//   t = exp(-(a - tilt)² / (2 × 11²)), 길이 19.5 + 48.5t, 굵기 4.165 + 0.9t, -45°, 0°, +45° 는 8 더 김
// - 추가: 모든 눈금이 가장 길어졌을 때의 모양이 아주 흐리게 깔려 있어서, 줄어든 부분 위에도 윤곽이 남는다
import { clamp } from "../product"

const STOPS = ["#24231F", "#6B735A", "#99A57D", "#F77E0D", "#EB4604"]
function mix(t: number) {
  const x = clamp(t, 0, 1) * (STOPS.length - 1)
  const i = Math.min(STOPS.length - 2, Math.floor(x)), f = x - i
  const a = parseInt(STOPS[i].slice(1), 16), b = parseInt(STOPS[i + 1].slice(1), 16)
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

const FW = 1428, FH = 336
const CX = 833, CY = 669.6
const R_LINE = 544.6
const R_TICK = 565.4

type Props = { angle: number; x: number; y: number; width: number }

export function ArcDial({ angle, x, y, width }: Props) {
  const ticks = []
  let ghost = ""
  for (let k = 0; k < 73; k++) {
    const a = -45 + k * 1.25
    const t = Math.exp(-((a - angle) ** 2) / (2 * 11 * 11))
    const major = k === 0 || k === 36 || k === 72 ? 8 : 0
    const len = 19.5 + major + 48.5 * t
    const th = (a * Math.PI) / 180
    const sx = Math.sin(th), cy = Math.cos(th)
    const x1 = CX + sx * R_TICK, y1 = CY - cy * R_TICK
    const gl = 19.5 + major + 48.5
    ghost += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${(CX + sx * (R_TICK + gl)).toFixed(1)} ${(CY - cy * (R_TICK + gl)).toFixed(1)}`
    ticks.push(
      <line key={k} x1={x1} y1={y1} x2={CX + sx * (R_TICK + len)} y2={CY - cy * (R_TICK + len)}
        stroke={mix(t)} strokeWidth={4.165 + 0.9 * t} strokeLinecap="round" />,
    )
  }
  const arc0 = (-46 * Math.PI) / 180, arc1 = (46 * Math.PI) / 180
  const ax0 = CX + Math.sin(arc0) * R_LINE, ay0 = CY - Math.cos(arc0) * R_LINE
  const ax1 = CX + Math.sin(arc1) * R_LINE, ay1 = CY - Math.cos(arc1) * R_LINE
  return (
    <svg className="arc-dial" viewBox={`0 0 ${FW} ${FH}`} style={{ left: x, top: y, width, height: (width * FH) / FW }} aria-hidden="true">
      <path d={`M ${ax0} ${ay0} A ${R_LINE} ${R_LINE} 0 0 1 ${ax1} ${ay1}`} fill="none" stroke="#282723" strokeWidth={1.785} />
      <path d={ghost} fill="none" stroke="#99A57D" strokeOpacity={0.1} strokeWidth={4.165} strokeLinecap="round" />
      {ticks}
    </svg>
  )
}
