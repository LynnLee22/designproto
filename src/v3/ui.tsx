// v3 공용 조각 (v2 와 같음): 각도 표기, 눈금형 미터
import { clamp } from "../product"

// Michroma 에는 ° 기호가 없어서 ° 만 Pretendard 로
export function Deg({ v, sign = false }: { v: number; sign?: boolean }) {
  const s = (sign && v > 0 ? "+" : "") + v.toFixed(1)
  return <>{s}<span className="deg">°</span></>
}

const METER = ["#5c1f1a", "#a8320a", "#eb4604", "#f77e0d", "#ffd2a6"]
export function Meter({ ratio, bars = 25 }: { ratio: number; bars?: number }) {
  const on = Math.round(clamp(ratio, 0, 1) * bars)
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        const c = METER[Math.min(METER.length - 1, Math.floor((i / bars) * METER.length))]
        return <span key={i} className={i < on ? "on" : ""} style={i < on ? { background: c, color: c, height: 8 + 6 * (i / bars) } : { height: 8 + 6 * (i / bars) }} />
      })}
    </div>
  )
}
