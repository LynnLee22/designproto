// Tilt MONO v2 화면 전체 (/designproto/v2/)
// 배치와 비율은 기존 사이트와 같다: 웹 1440 × 1080, 모바일 390 × 844 무대를 화면에 맞춰 통째로 scale
// 바뀐 것: 유리 상자와 버튼, 다이얼 아래 행성 지평선 빛, 새 다이얼, 새 천체 점, 새 텔레메트리
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { Orb } from "./Orb"
import { ArcDial } from "./ArcDial"
import { Telemetry } from "./Telemetry"
import { DexIcon, ParticleIcon, ZeroIcon } from "../components/Header"
import { connectSensor, disconnectSensor, type Reading, type Status } from "../lib/device"
import { PLANETS, TODAY_TARGET_ID, getPlanet, nearestPlanet, type PlanetKind } from "../planets"
import { ANGLE_MAX, ANGLE_MIN, FOUND_RANGE, GATHER_RANGE, HOLD_MS, MAX_POINTS, POLL_MS, PRODUCT, clamp, smoothstep } from "../product"

const pad2 = (n: number) => String(n).padStart(2, "0")
const getScreenLevel = (angle: number) => clamp((Math.abs(angle) - 3) / (45 - 3), 0, 1)

function Deg({ v, sign = false }: { v: number; sign?: boolean }) {
  const s = (sign && v > 0 ? "+" : "") + v.toFixed(1)
  return <>{s}<span className="deg">°</span></>
}
function At({ x, y, w, h, style, className, children, onClick }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; className?: string; children?: ReactNode; onClick?: () => void }) {
  return <div className={className} onClick={onClick} style={{ position: "absolute", left: x, top: y, width: w, height: h, ...style }}>{children}</div>
}
function Center({ cx, y, children, className, style }: { cx: number; y: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={className} style={{ position: "absolute", left: cx, top: y, transform: "translateX(-50%)", whiteSpace: "nowrap", ...style }}>{children}</div>
}
function Mid({ x, y, children, className }: { x: number; y: number; children: ReactNode; className?: string }) {
  return <div className={className} style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", whiteSpace: "nowrap" }}>{children}</div>
}

const METER = ["#5c1f1a", "#a8320a", "#eb4604", "#f77e0d", "#ffd2a6"]
function Meter({ ratio, bars = 25 }: { ratio: number; bars?: number }) {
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

// 배경: 다이얼 아래 어두운 행성과 그 가장자리 빛, 그리고 희미한 안개 빛
function Sky({ cx, cy, r, haze }: { cx: number; cy: number; r: number; haze: { x: number; y: number; s: number; o: number }[] }) {
  return (
    <div className="sky" aria-hidden="true">
      {haze.map((h, i) => (
        <div key={i} className="haze" style={{ left: h.x - h.s / 2, top: h.y - h.s / 2, width: h.s, height: h.s, background: `rgb(235 70 4 / ${h.o})` }} />
      ))}
      <div className="horizon" style={{ left: cx - r * 1.5, top: cy - r * 1.5, width: r * 3, height: r * 3, background: "radial-gradient(closest-side, rgb(247 126 13 / 0.22), rgb(235 70 4 / 0.08) 60%, transparent)" }} />
      <div className="horizon" style={{
        left: cx - r, top: cy - r, width: r * 2, height: r * 2,
        background: "radial-gradient(120% 60% at 50% 0%, #2a130b 0%, #120b08 35%, #0b0908 70%)",
        boxShadow: `0 -1px 0 rgb(255 210 166 / 0.35), 0 ${-r * 0.06}px ${r * 0.16}px ${-r * 0.02}px rgb(235 70 4 / 0.35)`,
      }} />
    </div>
  )
}

function useViewport() {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener("resize", on)
    return () => window.removeEventListener("resize", on)
  }, [])
  return vp
}

export default function App() {
  const vp = useViewport()
  const wide = vp.w >= 768
  const [status, setStatus] = useState<Status>("disconnected")
  const [readings, setReadings] = useState<Reading[]>([])
  const [demoAngle, setDemoAngle] = useState(-12.4)
  const [demoHistory, setDemoHistory] = useState<number[]>(() => Array.from({ length: MAX_POINTS }, (_, i) => -12.4 + Math.sin(i * 0.41) * 0.6))
  const [offset, setOffset] = useState(0)
  const [smooth, setSmooth] = useState(-12.4)
  const [infoOpen, setInfoOpen] = useState(false)
  const [dexOpen, setDexOpen] = useState(false)
  const [foundSet, setFoundSet] = useState<Set<PlanetKind>>(new Set())
  const [targetFound, setTargetFound] = useState(false)
  const [swirl, setSwirl] = useState(0)
  const holdStart = useRef<number | null>(null)
  const prevAngle = useRef(-12.4)

  const connected = status === "connected"
  const raw = connected ? readings.at(-1)?.value ?? 0 : demoAngle
  const angle = clamp(raw - offset, ANGLE_MIN, ANGLE_MAX)

  useEffect(() => {
    const id = setInterval(() => setSmooth((s) => (Math.abs(angle - s) < 0.05 ? angle : s + (angle - s) * 0.3)), 50)
    return () => clearInterval(id)
  }, [angle])

  useEffect(() => {
    if (connected) return
    const id = setInterval(() => setDemoHistory((h) => [...h, demoAngle + (Math.random() - 0.5) * 0.4].slice(-MAX_POINTS)), POLL_MS)
    return () => clearInterval(id)
  }, [connected, demoAngle])

  useEffect(() => {
    const id = setInterval(() => {
      const d = Math.abs(angle - prevAngle.current)
      prevAngle.current = angle
      setSwirl((s) => s * 0.6 + clamp(d / 2, 0, 1) * 0.4)
    }, 100)
    return () => clearInterval(id)
  }, [angle])

  const target = getPlanet(TODAY_TARGET_ID)
  const nearest = nearestPlanet(angle)
  const d = Math.abs(angle - nearest.angle)
  const form = 1 - smoothstep(FOUND_RANGE, GATHER_RANGE, d)
  const isStar = d <= FOUND_RANGE
  const level = getScreenLevel(angle)
  const distance = Math.abs(target.angle - angle)

  useEffect(() => {
    if (distance <= FOUND_RANGE) {
      holdStart.current ??= performance.now()
      const id = setTimeout(() => setTargetFound(true), Math.max(0, HOLD_MS - (performance.now() - holdStart.current)))
      return () => clearTimeout(id)
    }
    holdStart.current = null
    if (distance > 0.5) setTargetFound(false)
  }, [distance])

  useEffect(() => {
    if (isStar) setFoundSet((s) => (s.has(nearest.id) ? s : new Set(s).add(nearest.id)))
    else setInfoOpen(false)
  }, [isStar, nearest.id])

  const values = useMemo(() => (connected ? readings.map((r) => r.value - offset) : demoHistory), [connected, readings, demoHistory, offset])

  const onSensor = async () => {
    if (connected) {
      await disconnectSensor()
      setStatus("disconnected")
      return
    }
    await connectSensor({
      onInit: (rows) => setReadings(rows),
      onReading: (row) => setReadings((rs) => [...rs, row].slice(-MAX_POINTS)),
      onStatus: setStatus,
    })
  }
  useEffect(() => () => void disconnectSensor(), [])

  useEffect(() => {
    if (connected) return
    const on = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 1 : 0.1
      if (e.key === "ArrowLeft") setDemoAngle((a) => Math.round(clamp(a - step, ANGLE_MIN, ANGLE_MAX) * 10) / 10)
      if (e.key === "ArrowRight") setDemoAngle((a) => Math.round(clamp(a + step, ANGLE_MIN, ANGLE_MAX) * 10) / 10)
    }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  }, [connected])

  const data = [
    { label: "기울기", value: <Deg v={smooth} />, ratio: Math.abs(smooth) / 45 },
    { label: "입자 개수", value: Math.round(nearest.particles * (0.27 + 0.73 * form)).toLocaleString(), ratio: 0.27 + 0.73 * form },
    { label: "고리 밀도", value: `${Math.round(nearest.ringDensity * form * 100)}%`, ratio: nearest.ringDensity * form },
    { label: "떨어진 거리", value: <Deg v={distance} />, ratio: 1 - Math.min(distance, 10) / 10 },
  ]

  const sensorLabel = status === "connected" ? "연결됨" : status === "connecting" ? "연결 중" : status === "error" ? "다시 연결" : "센서 연결"
  const sensorClass = status === "connected" ? "btn btn-lit" : `btn btn-glass${status === "connecting" ? " is-connecting" : ""}${status === "error" ? " is-error" : ""}`

  // ---------- 웹 무대 1440 × 1080 ----------
  const web = (
    <>
      <Sky cx={596} cy={1437.6} r={395} haze={[{ x: 760, y: 330, s: 560, o: 0.1 }, { x: 1250, y: 860, s: 420, o: 0.08 }]} />

      <At x={80} y={42} className="t-wide" style={{ fontSize: 22, letterSpacing: "0.08em" }}>{PRODUCT.name}</At>
      <At x={80} y={78} style={{ fontSize: 13, color: "var(--ink-3)" }}>{PRODUCT.concept}</At>
      <At x={908} y={40} w={192} h={48}><button className={sensorClass} onClick={onSensor}><ParticleIcon size={18} /><span>{sensorLabel}</span></button></At>
      <At x={1110} y={40} w={192} h={48}><button className="btn btn-glass" onClick={() => setOffset(raw)}><ZeroIcon size={18} /><span>0° 맞추기</span></button></At>
      <At x={1312} y={40} w={48} h={48}><button className="btn btn-round" onClick={() => setDexOpen(true)} aria-label="도감"><DexIcon size={16} /></button></At>

      <At x={80} y={128} w={1032} h={613} className="glass">
        <Orb planet={nearest.id} form={form} level={level} swirl={swirl} width={1032} height={613} cx={614} cy={293} unit={337.5} copies={2} />
        <At x={36} y={30} className="tag">OBJECT {pad2(nearest.index)} / {pad2(PLANETS.length)}</At>
        <At x={0} y={30} w={996} className="tag" style={{ textAlign: "right", color: "var(--glow)" }}>TARGET <Deg v={target.angle} /></At>
        {data.map((it, i) => {
          const y = [84, 204, 325, 445][i]
          return (
            <div key={it.label}>
              <At x={48} y={y} className="label">{it.label}</At>
              <At x={48} y={y + 22}><Meter ratio={it.ratio} /></At>
              <At x={48} y={y + 44} className="value">{it.value}</At>
              {i < 3 && <At x={48} y={[190, 311, 431][i]} w={220} h={1} style={{ background: "linear-gradient(90deg, rgb(255 255 255 / 0.1), transparent)" }} />}
            </div>
          )
        })}
        {isStar ? (
          <>
            <Center cx={614} y={529} className="planet-name" style={{ fontSize: 26 }}>{nearest.name}</Center>
            <Center cx={614} y={572} className="planet-note">{nearest.note}</Center>
          </>
        ) : (
          <Center cx={614} y={540} className="prompt">램프를 기울여 천체를 찾아보세요</Center>
        )}
      </At>

      <ArcDial angle={smooth} x={-237} y={768} width={1428} />
      <Center cx={596} y={904} className="dial-number"><span style={{ fontSize: 112 }}>{smooth.toFixed(1)}</span></Center>
      <Center cx={596} y={1030} className="tilt-label"><span style={{ fontSize: 11 }}><span className="deg">°</span> TILT</span></Center>
      <Mid x={126} y={967} className="tag">-45<span className="deg">°</span></Mid>
      <Center cx={596} y={748} className="tag">0<span className="deg">°</span></Center>
      <Mid x={1066} y={967} className="tag">+45<span className="deg">°</span></Mid>

      <At x={1132} y={128} w={228} h={920} className="glass">
        <At x={20} y={20} className="tag" style={{ fontSize: 8 }}>TELEMETRY</At>
        <At x={0} y={20} w={208} className="tag" style={{ fontSize: 7, textAlign: "right", color: "var(--glow)" }}>NOW</At>
        <At x={22} y={64} w={184} h={790}><Telemetry values={values} found={isStar} level={level} width={184} height={790} vertical /></At>
        <At x={20} y={888} className="tag" style={{ fontSize: 7 }}>-60S</At>
      </At>
    </>
  )

  // ---------- 모바일 무대 390 × 844 ----------
  const mobile = (
    <>
      <Sky cx={194.8} cy={1000.3} r={166} haze={[{ x: 240, y: 330, s: 300, o: 0.1 }]} />

      <At x={16} y={62} className="t-wide" style={{ fontSize: 14, letterSpacing: "0.08em" }}>{PRODUCT.name}</At>
      <At x={16} y={100} h={34} style={{ display: "flex", gap: 8 }}>
        <button className={`${sensorClass} btn-sm`} onClick={onSensor}><ParticleIcon size={12} /><span>{sensorLabel}</span></button>
        <button className="btn btn-glass btn-sm" style={{ width: 70 }} onClick={() => setOffset(raw)}><ZeroIcon size={12} /><span>0°</span></button>
      </At>
      <At x={340} y={100} w={34} h={34}><button className="btn btn-round" onClick={() => setDexOpen(true)} aria-label="도감"><DexIcon size={11} /></button></At>
      <At x={16} y={156} className="tag" style={{ fontSize: 8 }}>TODAY</At>
      <At x={16} y={170} className="planet-name" style={{ fontSize: 13 }}>{target.name}</At>
      <At x={0} y={164} w={374} style={{ fontSize: 18, fontWeight: 300, color: "var(--glow)", textAlign: "right" }}><Deg v={target.angle} /></At>

      <At x={16} y={206} w={358} h={340} className="glass sm" onClick={() => isStar && setInfoOpen((o) => !o)}>
        {!infoOpen && <Orb planet={nearest.id} form={form} level={level} swirl={swirl} width={358} height={340} cx={179} cy={150} unit={200} />}
        <At x={18} y={16} className="tag" style={{ fontSize: 8 }}>{pad2(nearest.index)} / {pad2(PLANETS.length)}</At>
        {infoOpen ? (
          <>
            <At x={0} y={16} w={340} className="tag" style={{ fontSize: 7, textAlign: "right" }}>TAP TO RETURN</At>
            <At x={18} y={46} className="planet-name" style={{ fontSize: 24 }}>{nearest.name}</At>
            <At x={18} y={86} style={{ fontSize: 14, fontWeight: 500 }}>{nearest.nameKo}</At>
            <At x={18} y={114} style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.65 }}>{nearest.description[0]}<br />{nearest.description[1]}</At>
            <At x={18} y={172} w={322} h={1} style={{ background: "linear-gradient(90deg, rgb(255 255 255 / 0.1), transparent)" }} />
            {data.map((it, i) => (
              <At key={it.label} x={i % 2 ? 190 : 18} y={i < 2 ? 190 : 266}>
                <div className="label" style={{ fontSize: 11 }}>{it.label}</div>
                <div style={{ margin: "7px 0" }}><Meter ratio={it.ratio} bars={20} /></div>
                <div className="value" style={{ fontSize: 21 }}>{it.value}</div>
              </At>
            ))}
          </>
        ) : isStar ? (
          <>
            <Center cx={179} y={284} className="planet-name" style={{ fontSize: 18 }}>{nearest.name}</Center>
            <Center cx={179} y={310} className="planet-note" style={{ fontSize: 11 }}>{nearest.note}</Center>
          </>
        ) : (
          <Center cx={179} y={296} className="prompt" style={{ fontSize: 14 }}>램프를 기울여 천체를 찾아보세요</Center>
        )}
      </At>

      <At x={16} y={558} w={358} h={149} className="glass sm">
        <At x={16} y={12} className="tag" style={{ fontSize: 7 }}>TELEMETRY</At>
        <At x={16} y={28} w={326} h={109}><Telemetry values={values} found={isStar} level={level} width={326} height={109} /></At>
      </At>

      <ArcDial angle={smooth} x={-175} y={703} width={634} thin={1.6} />
      <Center cx={195} y={762} className="dial-number"><span style={{ fontSize: 56 }}>{smooth.toFixed(1)}</span></Center>
      <Center cx={195} y={820} className="tilt-label"><span style={{ fontSize: 7 }}><span className="deg">°</span> TILT</span></Center>
    </>
  )

  const SW = wide ? 1440 : 390, SH = wide ? 1080 : 844
  const scale = wide ? Math.min(vp.w / SW, (vp.h - (connected ? 0 : 48)) / SH) : vp.w / SW

  return (
    <div className="app">
      <div className="stage-wrap" style={{ width: SW * scale, height: SH * scale }}>
        <div className="stage" style={{ width: SW, height: SH, transform: `scale(${scale})` }}>{wide ? web : mobile}</div>
      </div>

      {!connected && (
        <label className="demo">
          <span className="tag" style={{ fontSize: 10 }}>DEMO</span>
          <input type="range" min={ANGLE_MIN} max={ANGLE_MAX} step={0.1} value={demoAngle} onChange={(e) => setDemoAngle(parseFloat(e.target.value))} aria-label="기울기 데모" />
        </label>
      )}

      {dexOpen && (
        <div className="dex" role="dialog" aria-label="도감" onClick={() => setDexOpen(false)}>
          <div className="glass dex-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dex-top">
              <span className="tag" style={{ fontSize: 11 }}>COLLECTION</span>
              <span style={{ fontSize: 15, fontWeight: 300, color: "var(--ink-2)" }}>{foundSet.size} / {PLANETS.length}</span>
            </div>
            <div className="dex-grid">
              {PLANETS.map((p) => {
                const ok = foundSet.has(p.id)
                return (
                  <div key={p.id} className={`dex-card ${ok ? "found" : ""}`}>
                    <div className="tag" style={{ fontSize: 8 }}>{pad2(p.index)} / 08</div>
                    <div className="dex-name">{p.name}</div>
                    <div style={{ fontSize: 12, color: "var(--ink-2)" }}>{p.nameKo}</div>
                    <div className="dex-row">
                      <span className="dex-angle"><Deg v={p.angle} sign /></span>
                      <span className="chip">{ok ? "FOUND" : "LOCKED"}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
      {targetFound && <div className="found-toast">FOUND  {target.name}</div>}
    </div>
  )
}
