// Tilt MONO 화면 전체
// 피그마 화면 비율 그대로: 웹 1440 × 1080, 모바일 390 × 844 고정 무대(stage)에 피그마 좌표대로 배치하고,
// 무대를 화면 크기에 맞춰 통째로 scale 한다. (768px 미만은 모바일 무대)
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { CelestialOrb } from "./components/CelestialOrb"
import { ArcDial } from "./components/ArcDial"
import { Telemetry } from "./components/Telemetry"
import { Meter } from "./components/DataColumn"
import { DexIcon, ParticleIcon, ZeroIcon } from "./components/Header"
import { connectSensor, disconnectSensor, type Reading, type Status } from "./lib/device"
import { PLANETS, TODAY_TARGET_ID, getPlanet, nearestPlanet, type PlanetKind } from "./planets"
import { ANGLE_MAX, ANGLE_MIN, FOUND_RANGE, GATHER_RANGE, HOLD_MS, MAX_POINTS, POLL_MS, PRODUCT, clamp, smoothstep } from "./product"

const pad2 = (n: number) => String(n).padStart(2, "0")

// 화면 밝기: 램프는 제곱 곡선(getLightLevel)이지만, 화면은 직선 곡선을 써서 조금만 기울여도 밝아지는 게 보이게 한다
// 0°~3°(데드존)는 0, 45°에서 1
const getScreenLevel = (angle: number) => clamp((Math.abs(angle) - 3) / (45 - 3), 0, 1)

// Michroma 에는 ° 기호가 없어서 ° 만 Pretendard 로
function Deg({ v, sign = false }: { v: number; sign?: boolean }) {
  const s = (sign && v > 0 ? "+" : "") + v.toFixed(1)
  return <>{s}<span className="deg">°</span></>
}

// 무대 위 절대 위치 상자
function At({ x, y, w, h, style, className, children, onClick }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; className?: string; children?: ReactNode; onClick?: () => void }) {
  return <div className={className} onClick={onClick} style={{ position: "absolute", left: x, top: y, width: w, height: h, ...style }}>{children}</div>
}
// 가운데 정렬 텍스트 (cx 기준)
function Center({ cx, y, children, className }: { cx: number; y: number; children: ReactNode; className?: string }) {
  return <div className={className} style={{ position: "absolute", left: cx, top: y, transform: "translateX(-50%)", whiteSpace: "nowrap" }}>{children}</div>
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

  // 표시 각도: 지수 평활
  useEffect(() => {
    const id = setInterval(() => setSmooth((s) => (Math.abs(angle - s) < 0.05 ? angle : s + (angle - s) * 0.3)), 50)
    return () => clearInterval(id)
  }, [angle])

  // 센서가 없을 때도 기록이 흐르도록
  useEffect(() => {
    if (connected) return
    const id = setInterval(() => setDemoHistory((h) => [...h, demoAngle + (Math.random() - 0.5) * 0.4].slice(-MAX_POINTS)), POLL_MS)
    return () => clearInterval(id)
  }, [connected, demoAngle])

  // 각속도 → 먼지 휘몰아침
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
  const level = getScreenLevel(angle) // 화면용 직선 곡선 (램프 밝기 = getLightLevel)
  const distance = Math.abs(target.angle - angle)

  // 오늘의 천체: 목표 ±1° 안에서 1.5초 머물면 찾음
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

  // 키보드: ← → 0.1°, Shift 1°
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
  const sensorClass = status === "connected" ? "btn btn-primary" : `btn btn-idle${status === "connecting" ? " is-connecting" : ""}${status === "error" ? " is-error" : ""}`

  // ---------- 웹 무대 1440 × 1080 ----------
  const web = (
    <>
      <At x={80} y={42} className="t-wide" style={{ fontSize: 22, letterSpacing: "0.08em" }}>{PRODUCT.name}</At>
      <At x={80} y={78} style={{ fontSize: 13, color: "var(--moss)" }}>{PRODUCT.concept}</At>
      <At x={908} y={40} w={192} h={48}><button className={sensorClass} onClick={onSensor}><ParticleIcon size={18} /><span>{sensorLabel}</span></button></At>
      <At x={1110} y={40} w={192} h={48}><button className="btn btn-secondary" onClick={() => setOffset(raw)}><ZeroIcon size={18} /><span>0° 맞추기</span></button></At>
      <At x={1312} y={40} w={48} h={48}><button className="btn btn-utility" onClick={() => setDexOpen(true)} aria-label="도감"><DexIcon size={16} /></button></At>

      <At x={80} y={128} w={1032} h={613} className="panel">
        <CelestialOrb planet={nearest.id} form={form} level={level} swirl={swirl} width={1032} height={613} cx={614} cy={293} unit={337.5} copies={2} />
        <At x={36} y={30} className="t-wide label-9 dim">OBJECT {pad2(nearest.index)} / {pad2(PLANETS.length)}</At>
        <At x={0} y={30} w={996} className="t-wide label-9" style={{ textAlign: "right", color: "var(--signal)" }}>TARGET <Deg v={target.angle} /></At>
        {data.map((it, i) => {
          const y = [84, 204, 325, 445][i]
          return (
            <div key={it.label}>
              <At x={48} y={y} style={{ fontSize: 12, fontWeight: 500, color: "var(--moss)" }}>{it.label}</At>
              <At x={48} y={y + 20}><Meter ratio={it.ratio} /></At>
              <At x={48} y={y + 40} className="t-wide value-30">{it.value}</At>
              {i < 3 && <At x={48} y={[190, 311, 431][i]} w={220} h={1} style={{ background: "rgb(255 255 255 / 0.08)" }} />}
            </div>
          )
        })}
        {isStar ? (
          <>
            <Center cx={614} y={529} className="t-wide name-26">{nearest.name}</Center>
            <Center cx={614} y={572} className="t-wide note-11">{nearest.note}</Center>
          </>
        ) : (
          <Center cx={614} y={540} className="prompt-16">램프를 기울여 천체를 찾아보세요</Center>
        )}
      </At>

      <ArcDial angle={smooth} x={-237} y={768} width={1428} />
      <Center cx={596} y={910} className="dial-number" ><span style={{ fontSize: 100 }}>{smooth.toFixed(1)}</span></Center>
      <Center cx={596} y={1032} className="t-wide tilt-label" ><span style={{ fontSize: 11 }}><span className="deg">°</span> TILT</span></Center>
      <div className="t-wide label-9 moss" style={{ position: "absolute", left: 126, top: 967, transform: "translate(-50%, -50%)" }}>-45<span className="deg">°</span></div>
      <Center cx={596} y={752} className="t-wide label-9 moss">0<span className="deg">°</span></Center>
      <div className="t-wide label-9 moss" style={{ position: "absolute", left: 1066, top: 967, transform: "translate(-50%, -50%)" }}>+45<span className="deg">°</span></div>

      <At x={1132} y={128} w={228} h={920} className="panel">
        <At x={18} y={16} className="t-wide" style={{ fontSize: 8, letterSpacing: "0.1em", color: "var(--moss)" }}>TELEMETRY</At>
        <At x={181} y={16} className="t-wide" style={{ fontSize: 7, letterSpacing: "0.1em", color: "var(--moss)" }}>NOW</At>
        <At x={30} y={74} w={168} h={773}><Telemetry values={values} found={isStar} level={level} width={168} height={773} vertical /></At>
        <At x={18} y={894} className="t-wide" style={{ fontSize: 7, letterSpacing: "0.1em", color: "var(--moss-dim)" }}>-60S</At>
      </At>
    </>
  )

  // ---------- 모바일 무대 390 × 844 ----------
  const mobile = (
    <>
      <At x={16} y={62} className="t-wide" style={{ fontSize: 14, letterSpacing: "0.08em" }}>{PRODUCT.name}</At>
      <At x={16} y={100} h={34} style={{ display: "flex", gap: 8 }}>
        <button className={`${sensorClass} btn-sm`} onClick={onSensor}><ParticleIcon size={12} /><span>{sensorLabel}</span></button>
        <button className="btn btn-secondary btn-sm" style={{ width: 70 }} onClick={() => setOffset(raw)}><ZeroIcon size={12} /><span>0°</span></button>
      </At>
      <At x={340} y={100} w={34} h={34}><button className="btn btn-utility" onClick={() => setDexOpen(true)} aria-label="도감"><DexIcon size={11} /></button></At>
      <At x={16} y={156} className="t-wide" style={{ fontSize: 8, letterSpacing: "0.1em", color: "var(--moss-dim)" }}>TODAY</At>
      <At x={16} y={170} className="t-wide" style={{ fontSize: 13, letterSpacing: "0.2em" }}>{target.name}</At>
      <At x={0} y={166} w={374} className="t-wide" style={{ fontSize: 15, color: "var(--signal)", textAlign: "right" }}><Deg v={target.angle} /></At>

      <At x={16} y={206} w={358} h={340} className="panel" onClick={() => isStar && setInfoOpen((o) => !o)}>
        {!infoOpen && <CelestialOrb planet={nearest.id} form={form} level={level} swirl={swirl} width={358} height={340} cx={179} cy={150} unit={200} />}
        <At x={18} y={16} className="t-wide" style={{ fontSize: 8, letterSpacing: "0.1em", color: "var(--moss-dim)" }}>{pad2(nearest.index)} / {pad2(PLANETS.length)}</At>
        {infoOpen ? (
          <>
            <At x={0} y={16} w={340} className="t-wide" style={{ fontSize: 7, letterSpacing: "0.1em", color: "var(--moss-dim)", textAlign: "right" }}>TAP TO RETURN</At>
            <At x={18} y={46} className="t-wide" style={{ fontSize: 26, letterSpacing: "0.2em" }}>{nearest.name}</At>
            <At x={18} y={86} style={{ fontSize: 14, fontWeight: 500 }}>{nearest.nameKo}</At>
            <At x={18} y={114} style={{ fontSize: 12, color: "var(--moss)", lineHeight: 1.6 }}>{nearest.description[0]}<br />{nearest.description[1]}</At>
            <At x={18} y={172} w={322} h={1} style={{ background: "rgb(255 255 255 / 0.08)" }} />
            {data.map((it, i) => (
              <At key={it.label} x={i % 2 ? 190 : 18} y={i < 2 ? 190 : 266}>
                <div style={{ fontSize: 11, fontWeight: 500, color: "var(--moss)" }}>{it.label}</div>
                <div style={{ margin: "6px 0" }}><Meter ratio={it.ratio} bars={20} /></div>
                <div className="t-wide" style={{ fontSize: 20 }}>{it.value}</div>
              </At>
            ))}
          </>
        ) : isStar ? (
          <>
            <Center cx={179} y={286} className="t-wide" ><span style={{ fontSize: 18, letterSpacing: "0.2em" }}>{nearest.name}</span></Center>
            <Center cx={179} y={310} className="t-wide note-9">{nearest.note}</Center>
          </>
        ) : (
          <Center cx={179} y={296} className="prompt-14">램프를 기울여 천체를 찾아보세요</Center>
        )}
      </At>

      <At x={16} y={558} w={358} h={149} className="panel">
        <At x={16} y={12} className="t-wide" style={{ fontSize: 7, letterSpacing: "0.1em", color: "var(--moss)" }}>TELEMETRY</At>
        <At x={16} y={28} w={326} h={109}><Telemetry values={values} found={isStar} level={level} width={326} height={109} /></At>
      </At>

      <ArcDial angle={smooth} x={-175} y={703} width={634} />
      <Center cx={195} y={766} className="dial-number"><span style={{ fontSize: 50 }}>{smooth.toFixed(1)}</span></Center>
      <Center cx={195} y={826} className="t-wide tilt-label"><span style={{ fontSize: 7 }}><span className="deg">°</span> TILT</span></Center>
    </>
  )

  const SW = wide ? 1440 : 390, SH = wide ? 1080 : 844
  const scale = wide ? Math.min(vp.w / SW, (vp.h - (connected ? 0 : 44)) / SH) : vp.w / SW

  return (
    <div className="app">
      <div className="stage-wrap" style={{ width: SW * scale, height: SH * scale }}>
        <div className="stage" style={{ width: SW, height: SH, transform: `scale(${scale})` }}>{wide ? web : mobile}</div>
      </div>

      {!connected && (
        <label className="demo">
          <span className="t-wide" style={{ fontSize: 10, letterSpacing: "0.1em", color: "var(--moss)" }}>DEMO</span>
          <input type="range" min={ANGLE_MIN} max={ANGLE_MAX} step={0.1} value={demoAngle} onChange={(e) => setDemoAngle(parseFloat(e.target.value))} aria-label="기울기 데모" />
        </label>
      )}

      {dexOpen && (
        <div className="dex" role="dialog" aria-label="도감" onClick={() => setDexOpen(false)}>
          <div className="panel dex-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dex-top">
              <span className="t-wide" style={{ fontSize: 11, letterSpacing: "0.1em", color: "var(--moss)" }}>COLLECTION</span>
              <span className="t-wide" style={{ fontSize: 11, color: "var(--moss)" }}>{foundSet.size} / {PLANETS.length}</span>
            </div>
            <div className="dex-grid">
              {PLANETS.map((p) => {
                const ok = foundSet.has(p.id)
                return (
                  <div key={p.id} className={`dex-card ${ok ? "found" : ""}`}>
                    <div className="t-wide" style={{ fontSize: 9, color: "var(--moss-dim)" }}>{pad2(p.index)} / 08</div>
                    <div className="dex-name t-wide">{p.name}</div>
                    <div style={{ fontSize: 11, color: "var(--moss)" }}>{p.nameKo}</div>
                    <div className="dex-row">
                      <span className="dex-angle t-wide"><Deg v={p.angle} sign /></span>
                      <span className="chip t-wide">{ok ? "FOUND" : "LOCKED"}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
      {targetFound && <div className="found-toast t-wide">FOUND  {target.name}</div>}
    </div>
  )
}
