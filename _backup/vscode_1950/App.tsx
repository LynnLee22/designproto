// Tilt MONO 화면 전체 (AppShell + 상태)
import { useEffect, useMemo, useRef, useState } from "react"
import { Header } from "./components/Header"
import { CelestialOrb } from "./components/CelestialOrb"
import { ArcDial } from "./components/ArcDial"
import { Telemetry } from "./components/Telemetry"
import { DataColumn, type DataItem } from "./components/DataColumn"
import { connectSensor, disconnectSensor, type Reading, type Status } from "./lib/device"
import { PLANETS, TODAY_TARGET_ID, getPlanet, nearestPlanet, type PlanetKind } from "./planets"
import { ANGLE_MAX, ANGLE_MIN, FOUND_RANGE, GATHER_RANGE, HOLD_MS, MAX_POINTS, POLL_MS, clamp, getLightLevel, smoothstep } from "./product"

function useIsWide() {
  const q = "(min-width: 768px)"
  const [wide, setWide] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const update = () => setWide(document.documentElement.clientWidth >= 768)
    const observer = new ResizeObserver(update)
    observer.observe(document.documentElement)
    window.addEventListener("resize", update)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [])
  return wide
}

const fmt = (v: number) => `${v.toFixed(1)}°`
const DEMO_START_ANGLE = -12.4

function DegreeValue({ value }: { value: number }) {
  return <>{value.toFixed(1)}<span className="degree-mark">°</span></>
}

function initialDemoHistory() {
  return Array.from({ length: MAX_POINTS }, (_, i) => DEMO_START_ANGLE + Math.sin(i * 0.41) * 0.18 + Math.sin(i * 0.11) * 0.08)
}

export default function App() {
  const wide = useIsWide()
  const [stageScale, setStageScale] = useState(1)
  const [status, setStatus] = useState<Status>("disconnected")
  const [readings, setReadings] = useState<Reading[]>([])
  const [demoAngle, setDemoAngle] = useState(DEMO_START_ANGLE) // 센서 없을 때 슬라이더 값
  const [demoHistory, setDemoHistory] = useState<number[]>(initialDemoHistory)
  const [offset, setOffset] = useState(0) // 0° 맞추기 (화면 전용)
  const [smooth, setSmooth] = useState(0)
  const [infoOpen, setInfoOpen] = useState(false)
  const [dexOpen, setDexOpen] = useState(false)
  const [foundSet, setFoundSet] = useState<Set<PlanetKind>>(new Set())
  const [targetFound, setTargetFound] = useState(false)
  const holdStart = useRef<number | null>(null)
  const prevAngle = useRef(0)
  const [swirl, setSwirl] = useState(0)

  useEffect(() => {
    const resize = () => {
      const width = wide ? 1440 : 390
      const height = wide ? 1080 : 844
      setStageScale(Math.min(1, window.innerWidth / width, window.innerHeight / height))
    }
    resize()
    window.addEventListener("resize", resize)
    return () => window.removeEventListener("resize", resize)
  }, [wide])

  const connected = status === "connected"
  const raw = connected ? readings.at(-1)?.value ?? 0 : demoAngle
  const angle = clamp(raw - offset, ANGLE_MIN, ANGLE_MAX)

  // 표시 각도: 지수 평활 0.3
  useEffect(() => {
    setSmooth((s) => s + (angle - s) * 0.3)
    const id = setTimeout(() => setSmooth(angle), 300)
    return () => clearTimeout(id)
  }, [angle])

  // 센서가 없을 때도 텔레메트리가 흐르도록 슬라이더 값을 기록
  useEffect(() => {
    if (connected) return
    const id = setInterval(() => {
      setDemoHistory((h) => [...h, demoAngle + (Math.random() - 0.5) * 0.4].slice(-MAX_POINTS))
    }, POLL_MS)
    return () => clearInterval(id)
  }, [connected, demoAngle])

  // 먼지 휘몰아침 세기 (각속도)
  useEffect(() => {
    const id = setInterval(() => {
      const d = Math.abs(angle - prevAngle.current)
      prevAngle.current = angle
      setSwirl((s) => s * 0.7 + clamp(d / 3, 0, 1) * 0.3)
    }, POLL_MS)
    return () => clearInterval(id)
  }, [angle])

  const target = getPlanet(TODAY_TARGET_ID)
  const nearest = nearestPlanet(angle)
  const d = Math.abs(angle - nearest.angle)
  const form = 1 - smoothstep(FOUND_RANGE, GATHER_RANGE, d)
  const isStar = d <= FOUND_RANGE
  const level = getLightLevel(angle)
  const distance = Math.abs(target.angle - angle)

  // 오늘의 천체: 목표 ±0.1° 안에서 1.5초 머물면 찾음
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
    if (!isStar) setInfoOpen(false)
  }, [isStar, nearest.id])

  const values = useMemo(
    () => (connected ? readings.map((r) => r.value - offset) : demoHistory),
    [connected, readings, demoHistory, offset],
  )

  const items: DataItem[] = [
    { label: "기울기", value: fmt(smooth), ratio: Math.abs(smooth) / 45 },
    { label: "입자 개수", value: Math.round(Math.min(nearest.particles, wide ? nearest.particles : 8000) * (0.27 + 0.73 * form)).toLocaleString(), ratio: 0.27 + 0.73 * form },
    { label: "고리 밀도", value: `${Math.round(nearest.ringDensity * form * 100)}%`, ratio: nearest.ringDensity * form },
    { label: "떨어진 거리", value: fmt(distance), ratio: 1 - Math.min(distance, 10) / 10 },
  ]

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

  // 키보드로도 기울기 조절 (센서 없을 때): ← → 0.1°, Shift 누르면 1°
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

  const nameBlock = isStar ? (
    <div className="planet-name">
      <div className="t-title-wide planet-title">{nearest.name}</div>
      <div className="t-label-en">{nearest.note}</div>
    </div>
  ) : (
    <div className="planet-name">
      <div className="t-prompt">램프를 기울여 천체를 찾아보세요</div>
    </div>
  )

  const objectPanel = (
    <section
      className={`panel object-panel ${isStar ? "is-star" : ""}`}
      onClick={() => !wide && isStar && setInfoOpen((o) => !o)}
    >
      <div className="panel-top">
        <span className="t-label-en">{wide ? "OBJECT " : ""}{String(nearest.index).padStart(2, "0")} / {String(PLANETS.length).padStart(2, "0")}</span>
        {wide ? <span className="t-label-en signal">TARGET <DegreeValue value={target.angle} /></span> : isStar && <span className="t-label-en">{infoOpen ? "TAP TO RETURN" : ""}</span>}
      </div>
      {wide && <DataColumn items={items} />}
      {!wide && infoOpen ? (
        <div className="info-view">
          <div className="info-head">
            <div>
              <div className="t-title-wide info-title">{nearest.name}</div>
              <div className="t-label-ko ink">{nearest.nameKo}</div>
              <div className="info-desc">{nearest.description[0]}<br />{nearest.description[1]}</div>
            </div>
            <div className="info-thumb"><CelestialOrb planet={nearest.id} form={form} level={level} swirl={swirl} /></div>
          </div>
          <DataColumn items={items} grid />
        </div>
      ) : (
        <div className="orb-area">
          <CelestialOrb planet={nearest.id} form={form} level={level} swirl={swirl} scale={wide ? 1 : 0.95} />
          {nameBlock}
        </div>
      )}
    </section>
  )

  const telemetry = (
    <section className={`panel telemetry-panel ${wide ? "vertical" : ""}`}>
      <div className="panel-top">
        <span className="t-label-en">TELEMETRY</span>
        {wide && <span className="t-label-en">NOW</span>}
      </div>
      <Telemetry values={values} found={isStar} level={level} vertical={wide} />
      {wide && <span className="t-label-en telemetry-bottom">-60S</span>}
    </section>
  )

  const dial = (
    <div className="dial-wrap">
      <ArcDial angle={smooth} level={level} compact={!wide} />
      {!connected && (
        <label className="demo">
          <span className="t-label-en">DEMO</span>
          <input type="range" min={ANGLE_MIN} max={ANGLE_MAX} step={0.1} value={demoAngle} onChange={(e) => setDemoAngle(parseFloat(e.target.value))} aria-label="기울기 데모" />
        </label>
      )}
    </div>
  )

  return (
    <div className="app-viewport" style={{ ["--level" as string]: level }}>
      <div
        className="stage-frame"
        style={{
          ["--stage-width" as string]: `${wide ? 1440 : 390}px`,
          ["--stage-height" as string]: `${wide ? 1080 : 844}px`,
          ["--stage-scale" as string]: stageScale,
        }}
      >
      <div className={`app ${wide ? "is-wide" : "is-mobile"}`}>
      <Header status={status} onSensor={onSensor} onZero={() => setOffset(raw)} onDex={() => setDexOpen(true)} compact={!wide} />
      {wide ? (
        <main className="web-grid">
          <div className="web-left">
            {objectPanel}
            {dial}
          </div>
          {telemetry}
        </main>
      ) : (
        <main className="mobile-stack">
          <div className="today">
            <div>
              <div className="t-label-en">TODAY</div>
              <div className="t-title-wide today-name">{target.name}</div>
            </div>
            <div className="today-angle"><DegreeValue value={target.angle} /></div>
          </div>
          {objectPanel}
          {telemetry}
          {dial}
        </main>
      )}

      {dexOpen && (
        <div className="dex" role="dialog" aria-label="도감" onClick={() => setDexOpen(false)}>
          <div className="panel dex-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-top">
              <span className="t-label-en">COLLECTION</span>
              <span className="t-label-en">{foundSet.size} / {PLANETS.length}</span>
            </div>
            <div className="dex-grid">
              {PLANETS.map((p) => {
                const ok = foundSet.has(p.id)
                return (
                  <div key={p.id} className={`dex-card ${ok ? "found" : ""}`}>
                    <div className="t-label-en">{String(p.index).padStart(2, "0")} / 08</div>
                    <div className="dex-name">{p.name}</div>
                    <div className="t-label-ko">{p.nameKo}</div>
                    <div className="dex-row">
                      <span className="dex-angle"><DegreeValue value={p.angle} /></span>
                      <span className="chip">{ok ? "FOUND" : "LOCKED"}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
      {targetFound && <div className="found-toast t-label-en">FOUND  {target.name}</div>}
      </div>
      </div>
    </div>
  )
}
