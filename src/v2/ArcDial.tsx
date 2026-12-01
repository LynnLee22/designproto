// v2 원호 다이얼 (SVG). 기존 피그마 다이얼과 같은 원 중심, 반지름, 프레임 크기
// - 눈금 145개 (0.625° 간격), 얇게
// - 잔상: 모든 눈금이 가장 길어졌을 때의 길이로 아주 흐리게 깔려 있어서, 줄어든 부분 위에도 윤곽이 남는다
// - 현재 각도 주변 눈금이 길어지고 밝아진다 (어두운 와인색 → 주황 → 살구색)
// - 바늘: 현재 각도에 가는 빛 선 하나
import type { ReactElement } from "react"
import { clamp } from "../product"

const STOPS = ["#2a201c", "#5c1f1a", "#a8320a", "#eb4604", "#f77e0d", "#ffd2a6"]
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
const N = 145 // -45° ~ +45°, 0.625° 간격
const STEP = 90 / (N - 1)
const MAX_LEN = 19.5 + 48.5

type Props = { angle: number; x: number; y: number; width: number; thin?: number }

export function ArcDial({ angle, x, y, width, thin = 1 }: Props) {
  const ghost: string[] = []
  const glow: ReactElement[] = []
  const ticks: ReactElement[] = []
  for (let k = 0; k < N; k++) {
    const a = -45 + k * STEP
    const t = Math.exp(-((a - angle) ** 2) / (2 * 11 * 11))
    const major = k === 0 || k === (N - 1) / 2 || k === N - 1
    const len = 14 + (major ? 10 : 0) + 54 * t
    const th = (a * Math.PI) / 180
    const sx = Math.sin(th), cy = Math.cos(th)
    const x1 = CX + sx * R_TICK, y1 = CY - cy * R_TICK
    // 잔상 (최대 길이)
    const gl = MAX_LEN + (major ? 10 : 0)
    ghost.push(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${(CX + sx * (R_TICK + gl)).toFixed(1)} ${(CY - cy * (R_TICK + gl)).toFixed(1)}`)
    const x2 = CX + sx * (R_TICK + len), y2 = CY - cy * (R_TICK + len)
    const c = mix(0.12 + 0.88 * t)
    if (t > 0.25) glow.push(<line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={9 * thin} strokeLinecap="round" opacity={0.1 * t} />)
    ticks.push(<line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={major && t < 0.5 ? "#6d6157" : c} strokeWidth={(2.2 + 0.9 * t) * thin} strokeLinecap="round" opacity={0.55 + 0.45 * t} />)
  }
  const arc = (r: number, d0: number, d1: number) => {
    const a0 = (d0 * Math.PI) / 180, a1 = (d1 * Math.PI) / 180
    return `M ${CX + Math.sin(a0) * r} ${CY - Math.cos(a0) * r} A ${r} ${r} 0 0 1 ${CX + Math.sin(a1) * r} ${CY - Math.cos(a1) * r}`
  }
  const na = (clamp(angle, -45, 45) * Math.PI) / 180
  const nIn = R_TICK - 6, nOut = R_TICK + MAX_LEN + 26
  const nx = Math.sin(na), ny = Math.cos(na)
  return (
    <svg className="arc-dial" viewBox={`0 0 ${FW} ${FH}`} style={{ left: x, top: y, width, height: (width * FH) / FW }} aria-hidden="true">
      <defs>
        <linearGradient id="v2-arc" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#f4efe8" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f4efe8" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f4efe8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="v2-needle" gradientUnits="userSpaceOnUse" x1={CX + nx * nIn} y1={CY - ny * nIn} x2={CX + nx * nOut} y2={CY - ny * nOut}>
          <stop offset="0" stopColor="#fff6ec" stopOpacity="0" />
          <stop offset="0.35" stopColor="#fff6ec" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff6ec" stopOpacity="1" />
        </linearGradient>
      </defs>
      <path d={arc(R_LINE, -47, 47)} fill="none" stroke="url(#v2-arc)" strokeWidth={1.4 * thin} />
      <path d={ghost.join("")} fill="none" stroke="#f4efe8" strokeOpacity={0.055} strokeWidth={2.2 * thin} strokeLinecap="round" />
      {glow}
      {ticks}
      <line x1={CX + nx * nIn} y1={CY - ny * nIn} x2={CX + nx * nOut} y2={CY - ny * nOut} stroke="#f77e0d" strokeOpacity={0.25} strokeWidth={10 * thin} strokeLinecap="round" />
      <line x1={CX + nx * nIn} y1={CY - ny * nIn} x2={CX + nx * nOut} y2={CY - ny * nOut} stroke="url(#v2-needle)" strokeWidth={2.4 * thin} strokeLinecap="round" />
      <circle cx={CX + nx * nOut} cy={CY - ny * nOut} r={4.5 * thin} fill="#fff6ec" />
    </svg>
  )
}
