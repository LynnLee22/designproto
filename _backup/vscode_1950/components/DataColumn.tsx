// 천체 패널 왼쪽 데이터: 기울기 / 입자 개수 / 고리 밀도 / 떨어진 거리
// 각 칸: 한글 라벨, 눈금형 미터(25칸), 값

const RAMP = ["#6B735A", "#99A57D", "#F77E0D", "#EB4604"]

export function Meter({ ratio, bars = 25 }: { ratio: number; bars?: number }) {
  const on = Math.round(Math.max(0, Math.min(1, ratio)) * bars)
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} style={{ background: i < on ? RAMP[Math.min(3, Math.floor((i / bars) * 4))] : "#2A2924" }} />
      ))}
    </div>
  )
}

export type DataItem = { label: string; value: string; ratio: number }

export function DataColumn({ items, grid = false }: { items: DataItem[]; grid?: boolean }) {
  return (
    <div className={grid ? "data-grid" : "data-column"}>
      {items.map((d) => (
        <div className="data-cell" key={d.label}>
          <div className="t-label-ko">{d.label}</div>
          <Meter ratio={d.ratio} bars={grid ? 20 : 25} />
          <div className="t-value">
            {d.value.endsWith("°") ? <>{d.value.slice(0, -1)}<span className="degree-mark">°</span></> : d.value}
          </div>
        </div>
      ))}
    </div>
  )
}
