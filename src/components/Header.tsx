// 헤더: TILT MONO + 버튼 줄
// 센서 버튼이 연결 상태를 직접 보여 준다 (idle / connecting / connected). LIVE 표시는 두지 않는다
import type { Status } from "../lib/device"
import { PRODUCT } from "../product"

function ParticleIcon({ size = 22 }: { size?: number }) {
  const dots = []
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 46) * (size / 2 - 1)
    dots.push(<circle key={i} cx={size / 2 + Math.cos(a) * r} cy={size / 2 + Math.sin(a) * r} r={0.7} fill="currentColor" opacity={0.4 + 0.6 * (1 - r / (size / 2))} />)
  }
  return <svg width={size} height={size} aria-hidden="true">{dots}</svg>
}

function ZeroIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <line x1="3" y1="9" x2="15" y2="9" stroke="#EB4604" strokeWidth="1.4" />
    </svg>
  )
}

function DexIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      {[[5, 5], [13, 5], [5, 13], [13, 13]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" />)}
    </svg>
  )
}

type Props = {
  status: Status
  onSensor: () => void
  onZero: () => void
  onDex: () => void
  compact: boolean
}

export function Header({ status, onSensor, onZero, onDex, compact }: Props) {
  const label = status === "connected" ? "연결됨" : status === "connecting" ? "연결 중" : status === "error" ? "다시 연결" : "센서 연결"
  const cls = status === "connected" ? "btn btn-primary" : status === "connecting" ? "btn btn-sensor-idle is-connecting" : "btn btn-sensor-idle"
  return (
    <header className="app-header">
      <div className="brand">
        <div className="t-title-wide brand-name">{PRODUCT.name}</div>
        {!compact && <div className="t-caption">{PRODUCT.concept}</div>}
      </div>
      <div className="btn-row">
        <button className={`${cls} ${status === "error" ? "is-error" : ""}`} onClick={onSensor} aria-pressed={status === "connected"}>
          <ParticleIcon size={compact ? 16 : 22} />
          <span>{label}</span>
        </button>
        <button className="btn btn-secondary" onClick={onZero}>
          <ZeroIcon />
          <span>{compact ? "0°" : "0° 맞추기"}</span>
        </button>
        <button className="btn btn-utility" onClick={onDex} aria-label="도감">
          <DexIcon />
        </button>
      </div>
      <span className="sr-only" role="status">{label}</span>
    </header>
  )
}
