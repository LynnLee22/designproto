// 도감: 카드 8장, 카드를 누르면 그 천체를 3D 로 크게 보고 드래그로 돌려 볼 수 있다
import { useEffect, useRef, useState, type TouchEvent } from "react"
import { Orb } from "./Orb"
import { Deg, Meter } from "./ui"
import { NumBlock } from "./Stencil"
import { PLANETS, getPlanet, type PlanetKind } from "../planets"

const pad2 = (n: number) => String(n).padStart(2, "0")

type Props = { found: Set<PlanetKind>; angle: number; wide: boolean; onClose: () => void }

export function Dex({ found, angle, wide, onClose }: Props) {
  const [open, setOpen] = useState<PlanetKind | null>(null)
  const p = open ? getPlanet(open) : null
  const ok = p ? found.has(p.id) : false
  const big = wide ? 420 : 300
  // 바깥을 누르거나 Esc: 상세 화면이면 도감 목록으로, 목록이면 닫기
  const [leaving, setLeaving] = useState(false)
  const close = () => { if (leaving) return; setLeaving(true); setTimeout(onClose, 220) }
  const back = () => (open ? setOpen(null) : close())
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === "Escape") back() }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  })
  const thumb = wide ? 180 : 124

  // 모바일: 왼쪽에서 오른쪽으로 밀면 패널이 손가락을 따라 오다가, 충분히 밀면 오른쪽으로 빠지며 한 단계 뒤로
  // (상세 → 도감 목록, 목록 → 닫기). 3D 천체를 돌리는 손가락은 제외
  const [dx, setDx] = useState(0)
  const [snap, setSnap] = useState(false)
  const t0 = useRef<{ x: number; y: number; dir: "h" | "v" | null } | null>(null)
  useEffect(() => { setSnap(false); setDx(0) }, [open])
  const onTouchStart = (e: TouchEvent) => {
    if ((e.target as HTMLElement).closest(".dex-stage")) { t0.current = null; return }
    t0.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dir: null }
  }
  const onTouchMove = (e: TouchEvent) => {
    const t = t0.current
    if (!t) return
    const mx = e.touches[0].clientX - t.x, my = e.touches[0].clientY - t.y
    if (!t.dir) {
      if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.3) t.dir = "h"
      else if (Math.abs(my) > 10) t.dir = "v"
    }
    if (t.dir === "h") { setSnap(false); setDx(Math.max(0, mx)) }
  }
  const onTouchEnd = () => {
    const t = t0.current
    t0.current = null
    if (!t || t.dir !== "h") return
    setSnap(true)
    if (dx > 80) {
      setDx(window.innerWidth)
      setTimeout(() => {
        if (open) { setOpen(null); setSnap(false); setDx(0) } else onClose()
      }, 220)
    } else setDx(0)
  }

  return (
    <div className={`dex${leaving ? " is-leaving" : ""}`} role="dialog" aria-label="도감" onClick={back} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      <div key={p ? "detail" : "grid"} className="glass dex-panel"
        style={{ ...(p ? { width: "min(640px, 100%)" } : {}), ...(dx || snap ? { transform: `translateX(${dx}px)`, opacity: 1 - Math.min(0.6, dx / 600), transition: snap ? "transform 220ms ease-out, opacity 220ms" : "none", animation: "none" } : {}) }}
        onClick={(e) => e.stopPropagation()}>
        <div className="dex-top">
          {p ? (
            <button className="btn btn-glass back" onClick={() => setOpen(null)}><span>← 도감</span></button>
          ) : (
            <span className="tag moss" style={{ fontSize: 11 }}>COLLECTION</span>
          )}
          <span className="t-wide" style={{ fontSize: 11, color: "var(--moss)" }}>
            {p ? <>{pad2(p.index)} / {pad2(PLANETS.length)}</> : <>{found.size} / {PLANETS.length}</>}
          </span>
        </div>

        {p ? (
          <div className="dex-detail">
            <div className="dex-stage">
              <div style={{ position: "relative", width: big, height: big, maxWidth: "100%", opacity: ok ? 1 : 0.35, filter: ok ? undefined : "grayscale(1)" }}>
                <Orb key={p.id} planet={p.id} form={1} level={0.7} swirl={0} width={big} height={big} cx={big / 2} cy={big / 2} unit={big * 0.42} interactive swing />
              </div>
            </div>
            <div className="dex-hint">드래그해서 돌려 보세요</div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 18 }}>
              <NumBlock text={pad2(p.index)} height={wide ? 38 : 28} hatch={0.26} color="var(--ink)" />
              <div className="planet-name" style={{ fontSize: wide ? 26 : 20 }}>{p.name}</div>
            </div>
            <div className="planet-note" style={{ marginTop: 8 }}>{ok ? p.note : "아직 찾지 못한 천체"}</div>
            <div className="dex-desc">{p.description[0]}<br />{p.description[1]}</div>
            <div className="dex-stats">
              {[
                { label: "중심 각도", value: <Deg v={p.angle} sign />, ratio: Math.abs(p.angle) / 45 },
                { label: "입자 개수", value: p.particles.toLocaleString(), ratio: p.particles / 14000 },
                { label: "고리 밀도", value: `${Math.round(p.ringDensity * 100)}%`, ratio: p.ringDensity },
                { label: "지금과의 거리", value: <Deg v={Math.abs(p.angle - angle)} />, ratio: 1 - Math.min(Math.abs(p.angle - angle), 45) / 45 },
              ].map((it) => (
                <div key={it.label}>
                  <div className="label" style={{ marginBottom: 8 }}>{it.label}</div>
                  <Meter ratio={it.ratio} bars={wide ? 25 : 16} />
                  <div className="value">{it.value}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="dex-grid">
            {PLANETS.map((q, i) => {
              const has = found.has(q.id)
              const delay = { animationDelay: `${80 + i * 45}ms` }
              // 아직 못 찾은 천체: 그래픽, 이름, 각도 없이 문구만. 누를 수도 없다
              if (!has)
                return (
                  <div key={q.id} className="dex-card locked" style={delay} aria-disabled="true">
                    <span>Not Found</span>
                  </div>
                )
              return (
                <button key={q.id} className="dex-card found" style={delay} onClick={() => setOpen(q.id)}>
                  <div className="dex-head">
                    <span className="dex-angle"><Deg v={q.angle} sign /></span>
                    <NumBlock text={pad2(q.index)} height={wide ? 34 : 24} hatch={0.3} color="var(--ink)" />
                  </div>
                  <div className="dex-thumb">
                    <div style={{ position: "relative", width: thumb, height: thumb }}>
                      <Orb planet={q.id} form={1} level={0.5} swirl={0} width={thumb} height={thumb} cx={thumb / 2} cy={thumb / 2} unit={thumb * 0.42} sample={0.4} swing />
                    </div>
                  </div>
                  <div className="dex-foot">
                    <div className="dex-name">{q.name}</div>
                    <div className="dex-ko">{q.nameKo}</div>
                    <div className="dex-note">{q.note}</div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
