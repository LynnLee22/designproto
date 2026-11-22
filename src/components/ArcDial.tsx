// 원호 다이얼 (SVG). 피그마 "Arc dial" 프레임(1428 × 336)의 실제 치수 그대로
// - 안쪽: 얇은 원호 선 (반지름 544.6)
// - 눈금 73개: 원호 바깥쪽으로 뻗고, 끝이 둥글다. 1.25° 간격, 화면 각도 = 기울기 각도
// - 현재 각도 주변 눈금이 길어지고 굵어지고 빛나서 바깥쪽이 볼록하게 부푼다
//   t = exp(-(a - tilt)² / (2 × 11²)), 길이 19.5 + 48.5t, 굵기 4.165 + 0.9t
// - -45°, 0°, +45° 눈금은 8 더 길다
import { clamp } from "../product"

const STOPS = ["#24231F", "#6B735A", "#99A57D", "#F77E0D", "#EB4604"]
function mix(t: number) {
  const x = clamp(t, 0, 1) * (STOPS.length - 1)
  const i = Math.min(STOPS.length - 2, Math.floor(x)), f = x - i
  const a = parseInt(STOPS[i].slice(1), 16), b = parseInt(STOPS[i + 1].slice(1), 16)
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

const FW = 1428, FH = 336 // 피그마 프레임 크기
const CX = 833, CY = 669.6 // 원 중심
const R_LINE = 544.6 // 안쪽 원호 선
const R_TICK = 565.4 // 눈금 시작 반지름

type Props = { angle: number; x: number; y: number; width: number } // x, y, width: 무대 안 위치 (디자인 px)

export function ArcDial({ angle, x, y, width }: Props) {
  const ticks = []
  for (let k = 0; k < 73; k++) {
    const a = -45 + k * 1.25
    const t = Math.exp(-((a - angle) ** 2) / (2 * 11 * 11))
    const major = k === 0 || k === 36 || k === 72 ? 8 : 0
    const len = 19.5 + major + 48.5 * t
    const th = (a * Math.PI) / 180
    const sx = Math.sin(th), cy = Math.cos(th)
    ticks.push(
      <line key={k}
        x1={CX + sx * R_TICK} y1={CY - cy * R_TICK}
        x2={CX + sx * (R_TICK + len)} y2={CY - cy * (R_TICK + len)}
        stroke={mix(t)} strokeWidth={4.165 + 0.9 * t} strokeLinecap="round" />,
    )
  }
  const arc0 = (-46 * Math.PI) / 180, arc1 = (46 * Math.PI) / 180
  const ax0 = CX + Math.sin(arc0) * R_LINE, ay0 = CY - Math.cos(arc0) * R_LINE
  const ax1 = CX + Math.sin(arc1) * R_LINE, ay1 = CY - Math.cos(arc1) * R_LINE
  return (
    <svg className="arc-dial" viewBox={`0 0 ${FW} ${FH}`} style={{ left: x, top: y, width, height: (width * FH) / FW }} aria-hidden="true">
      <path d={`M ${ax0} ${ay0} A ${R_LINE} ${R_LINE} 0 0 1 ${ax1} ${ay1}`} fill="none" stroke="#282723" strokeWidth={1.785} />
      {ticks}
    </svg>
  )
}
