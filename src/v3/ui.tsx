// v3 공용 조각: 각도 표기, 점 미터
import { clamp } from "../product"

// Michroma 에는 ° 기호가 없어서 ° 만 Pretendard 로
export function Deg({ v, sign = false }: { v: number; sign?: boolean }) {
  const s = (sign && v > 0 ? "+" : "") + v.toFixed(1)
  return <>{s}<span className="deg">°</span></>
}

// 전자잉크 화면처럼 점이 한 칸씩 채워지는 미터. 켜진 점은 크림, 마지막 점만 주황
export function Meter({ ratio, bars = 25 }: { ratio: number; bars?: number }) {
  const on = Math.round(clamp(ratio, 0, 1) * bars)
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className={i < on ? (i === on - 1 ? "on head" : "on") : ""} />
      ))}
    </div>
  )
}
