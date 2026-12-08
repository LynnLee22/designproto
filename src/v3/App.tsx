// Tilt MONO v3 화면 전체 (/designproto/v3/): 전자잉크와 레트로 퓨처리즘
// 배치와 비율은 기존 사이트, v2 와 같다: 웹 1440 × 1080, 모바일 390 × 844 무대를 화면에 맞춰 통째로 scale
// 바뀐 것: 유리 대신 단단한 계기판 판, 스텐실 번호와 줄무늬 띠, 점 미터, 선으로만 그린 행성 지평선,
//          판 아래쪽에 램프 상태(센서, 밝기 PWM, 찾은 개수) 기록 줄
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { Orb } from "./Orb"
import { ArcDial } from "./ArcDial"
import { Telemetry } from "./Telemetry"
import { Dex } from "./Dex"
import { Deg, Meter } from "./ui"
import { Hatch, NumBlock } from "./Stencil"
import { Qr } from "./Qr"
import { DexIcon, ParticleIcon, ZeroIcon } from "../components/Header"
import { connectSensor, disconnectSensor, type Reading, type Status } from "../lib/device"
import { PLANETS, getPlanet, nearestPlanet, type PlanetKind } from "../planets"
import { ANGLE_MAX, ANGLE_MIN, FOUND_RANGE, GATHER_RANGE, HOLD_MS, MAX_POINTS, POLL_MS, PRODUCT, clamp, smoothstep } from "../product"

const V3_TARGET: PlanetKind = "gargantua"
const SETTLE_MS = 350 // 천체 각도에 이만큼 머물러야 찾은 것으로
const PROMPT_DELAY = 2000 // 각도가 멈춘 뒤 안내 문구가 올라오기까지
const pad2 = (n: number) => String(n).padStart(2, "0")
const getScreenLevel = (angle: number) => clamp((Math.abs(angle) - 3) / (45 - 3), 0, 1)

function At({ x, y, w, h, style, className, children, onClick }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; className?: string; children?: ReactNode; onClick?: () => void }) {
  return <div className={className} onClick={onClick} style={{ position: "absolute", left: x, top: y, width: w, height: h, ...style }}>{children}</div>
}
function Center({ cx, y, children, className, style }: { cx: number; y: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={className} style={{ position: "absolute", left: cx, top: y, transform: "translateX(-50%)", whiteSpace: "nowrap", ...style }}>{children}</div>
}
function Mid({ x, y, children, className }: { x: number; y: number; children: ReactNode; className?: string }) {
  return <div className={className} style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", whiteSpace: "nowrap" }}>{children}</div>
}

// 배경: v2 의 행성 지평선 빛 위에 점선 궤도 두 줄 (레트로 도판 느낌)
function Sky({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <div className="sky" aria-hidden="true">
      <div className="horizon" style={{ left: cx - r * 1.5, top: cy - r * 1.5, width: r * 3, height: r * 3, background: "radial-gradient(closest-side, rgb(247 126 13 / 0.13), rgb(153 165 125 / 0.04) 60%, transparent)" }} />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <circle cx={cx} cy={cy} r={r * 1.42} fill="none" stroke="var(--ink)" strokeOpacity={0.07} strokeDasharray="2 7" />
        <circle cx={cx} cy={cy} r={r * 1.18} fill="none" stroke="var(--ink)" strokeOpacity={0.1} strokeDasharray="1 4" />
      </svg>
      <div className="horizon" style={{
        left: cx - r, top: cy - r, width: r * 2, height: r * 2,
        background: "radial-gradient(120% 60% at 50% 0%, #1d1510 0%, #100d0b 35%, #0b0908 70%)",
        boxShadow: `0 -1px 0 rgb(242 239 232 / 0.22), 0 ${-r * 0.05}px ${r * 0.14}px ${-r * 0.02}px rgb(235 70 4 / 0.2)`,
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
  // 오늘의 천체를 한 번 찾으면 true 로 남는다. 그 뒤로는 번호와 목표 각도를 없앤다
  const [targetDone, setTargetDone] = useState(false)
  const [promptOn, setPromptOn] = useState(false)
  const promptAnchor = useRef(0)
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

  // v3 의 오늘의 천체는 06 가르강튀아 (기존 사이트와 v2 는 그대로)
  const target = getPlanet(V3_TARGET)
  const nearest = nearestPlanet(angle)
  const d = Math.abs(angle - nearest.angle)
  const form = 1 - smoothstep(FOUND_RANGE, GATHER_RANGE, d)
  const inRange = d <= FOUND_RANGE
  // 빠르게 휙 지나갈 때는 천체 이름이나 번호가 깜빡이지 않게: ±1° 안에 0.35초 이상 머물러야 "찾음"
  // 그 전에는 입자만 모였다 흩어지며 흔들린다
  const [isStar, setIsStar] = useState(false)
  useEffect(() => {
    if (!inRange) { setIsStar(false); return }
    const id = setTimeout(() => setIsStar(true), SETTLE_MS)
    return () => clearTimeout(id)
  }, [inRange, nearest.id])
  const starName = useRef(nearest.name)
  if (isStar) starName.current = nearest.name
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

  const atTarget = isStar && nearest.id === target.id
  // 목표 각도 ±1° 에 한 번이라도 들어가면 찾은 것으로 본다 (잠깐 스쳐도)
  useEffect(() => { if (atTarget) setTargetDone(true) }, [atTarget])
  // 오른쪽 위 번호 표시
  // 찾기 전: 오늘의 천체 06 을 흐리게 추천, 그 각도에 오면 켜진다
  // 찾은 뒤: 천체 각도에 있을 때만 그 천체 번호와 각도가 켜지고, 천체가 아닌 각도에서는 아예 없다
  const lastShown = useRef(target)
  if (targetDone && isStar) lastShown.current = nearest
  const shown = targetDone ? lastShown.current : target
  const showTarget = !targetDone || isStar
  const lit = targetDone || atTarget

  // 안내 문구: 천체가 아닌 각도에서 2초 동안 멈춰 있으면 올라오고, 움직이거나 천체를 찾으면 내려간다
  useEffect(() => {
    if (isStar) { setPromptOn(false); return }
    if (Math.abs(angle - promptAnchor.current) > 0.6) { promptAnchor.current = angle; setPromptOn(false) }
    const id = setTimeout(() => setPromptOn(true), PROMPT_DELAY)
    return () => clearTimeout(id)
  }, [Math.round(angle / 0.6), isStar])

  const values = useMemo(() => (connected ? readings.map((r) => r.value - offset) : demoHistory), [connected, readings, demoHistory, offset])

  // 데모 바 초기화: 연결할 때도, 해제할 때도 가운데(0°)로. 0° 맞추기 값도 지운다
  const resetDemo = () => {
    setDemoAngle(0)
    setOffset(0)
    setDemoHistory(Array.from({ length: MAX_POINTS }, () => 0))
  }
  const prevStatus = useRef<Status>("disconnected")
  useEffect(() => {
    const was = prevStatus.current
    prevStatus.current = status
    if ((was === "connected") !== (status === "connected")) resetDemo()
  }, [status])

  const onSensor = async () => {
    if (connected) {
      await disconnectSensor()
      setStatus("disconnected")
      return
    }
    resetDemo()
    await connectSensor({
      onInit: (rows) => setReadings(rows),
      onReading: (row) => setReadings((rs) => [...rs, row].slice(-MAX_POINTS)),
      onStatus: setStatus,
    })
  }
  useEffect(() => () => void disconnectSensor(), [])

  // 0° 맞추기: 센서가 있으면 지금 각도를 0으로, 데모일 때는 슬라이더를 가운데로
  const atZero = Math.abs(angle) < 0.05
  const onZero = () => {
    if (connected) setOffset(raw)
    else { setOffset(0); setDemoAngle(0) }
  }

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

  const sensorLabel = status === "connected" ? "연결 해제" : status === "connecting" ? "연결 중" : status === "error" ? "다시 연결" : "센서 연결"
  const sensorClass = status === "connected" ? "btn btn-primary" : `btn btn-glass${status === "connecting" ? " is-connecting" : ""}${status === "error" ? " is-error" : ""}`

  // ---------- 웹 무대 1440 × 1080 ----------
  const web = (
    <>
      <Sky cx={596} cy={1437.6} r={385} />

      <At x={80} y={42} className="t-wide" style={{ fontSize: 26.4, letterSpacing: "0.08em" }}>{PRODUCT.name}</At>
      <At x={908} y={40} w={192} h={48}><button className={sensorClass} onClick={onSensor}><ParticleIcon size={18} /><span>{sensorLabel}</span></button></At>
      <At x={1110} y={40} w={192} h={48}><button className="btn btn-glass" onClick={onZero} disabled={atZero}><ZeroIcon size={18} /><span>0° 맞추기</span></button></At>
      <At x={1312} y={40} w={48} h={48}><button className="btn btn-round" onClick={() => setDexOpen(true)} aria-label="도감"><DexIcon size={16} /></button></At>

      <At x={80} y={128} w={1032} h={613} className="glass">
        <Orb planet={nearest.id} form={form} level={level} swirl={swirl} width={1032} height={613} cx={614} cy={293} unit={337.5} copies={2} />
        <At x={48} y={32} style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span className={`status${isStar ? " is-lock" : ""}`}>{isStar ? "LOCKED" : "SCANNING"}</span>
          <span className="tag">FOUND {foundSet.size} / {PLANETS.length}</span>
        </At>
        <div className={`fade${showTarget ? " is-on" : ""}`}>
          <At x={0} y={32} w={996} style={{ display: "flex", justifyContent: "flex-end" }}><NumBlock text={pad2(shown.index)} height={58} color={lit ? "var(--ink)" : "var(--ink-3)"} /></At>
          <At x={0} y={126} w={996} className="tag" style={{ textAlign: "right", color: "var(--signal)" }}><Deg v={shown.angle} sign /></At>
        </div>
        {data.map((it, i) => {
          const y = [84, 204, 325, 445][i]
          return (
            <div key={it.label}>
              <At x={48} y={y} className="label">{it.label}</At>
              <At x={48} y={y + 22}><Meter ratio={it.ratio} /></At>
              <At x={48} y={y + 44} className="value">{it.value}</At>
              {i < 3 && <At x={48} y={[190, 311, 431][i]} w={220} h={1} style={{ background: "var(--line)" }} />}
            </div>
          )
        })}
        <Center cx={614} y={505} className="planet-name" style={{ fontSize: 34 }}><span className={`rise${isStar ? " is-on" : ""}`}>{starName.current}</span></Center>
        <At x={48} y={584} w={948}><Hatch w="100%" h={6} opacity={0.35} /></At>
        <Center cx={614} y={520} className="prompt"><span className={`rise${promptOn ? " is-on" : ""}`}>램프를 기울여 천체를 찾아보세요</span></Center>
      </At>

      <ArcDial angle={smooth} x={-237} y={768} width={1428} />
      <Center cx={596} y={924} className="dial-number"><span className="thin" style={{ fontSize: 64 }}>{smooth.toFixed(1)}</span></Center>
      <Mid x={126} y={967} className="tag moss">-45<span className="deg">°</span></Mid>
      <Center cx={596} y={752} className="tag moss">0<span className="deg">°</span></Center>
      <Mid x={1066} y={967} className="tag moss">+45<span className="deg">°</span></Mid>

      <At x={1132} y={128} w={228} h={680} className="glass">
        <At x={20} y={20} className="tag moss" style={{ fontSize: 8 }}>TELEMETRY</At>
        <At x={0} y={20} w={208} className="tag" style={{ fontSize: 7, textAlign: "right", color: connected ? "var(--signal)" : "var(--moss-dim)" }}>{connected ? "LIVE" : "DEMO"}</At>
        <At x={20} y={40} w={188}><Hatch w="100%" h={6} opacity={0.35} /></At>
        <At x={22} y={64} w={184} h={576}><Telemetry values={values} found={isStar} level={level} width={184} height={576} vertical /></At>
        <At x={20} y={654} w={188}><Hatch w="100%" h={6} opacity={0.35} /></At>
      </At>

      <At x={1132} y={828} w={228} h={220} className="glass">
        <At x={20} y={20} className="tag moss" style={{ fontSize: 8 }}>MOBILE</At>
        <At x={20} y={40} w={188}><Hatch w="100%" h={6} opacity={0.35} /></At>
        <At x={46} y={64}><Qr size={136} /></At>
      </At>
    </>
  )

  // ---------- 모바일 무대 390 × 844 ----------
  const mobile = (
    <>
      <Sky cx={194.8} cy={1000.3} r={166} />

      <At x={16} y={62} className="t-wide" style={{ fontSize: 16.8, letterSpacing: "0.08em" }}>{PRODUCT.name}</At>
      <At x={16} y={100} h={34} style={{ display: "flex", gap: 8 }}>
        <button className={`${sensorClass} btn-sm`} onClick={onSensor}><ParticleIcon size={12} /><span>{sensorLabel}</span></button>
        <button className="btn btn-glass btn-sm" style={{ width: 70 }} onClick={onZero} disabled={atZero}><ZeroIcon size={12} /><span>0°</span></button>
      </At>
      <At x={340} y={100} w={34} h={34}><button className="btn btn-round" onClick={() => setDexOpen(true)} aria-label="도감"><DexIcon size={11} /></button></At>
      <div className={`fade${!targetDone ? " is-on" : ""}`}>
      <At x={16} y={156} className="tag" style={{ fontSize: 8 }}>TODAY</At>
      <At x={16} y={170} className="planet-name" style={{ fontSize: 13 }}>{target.name}</At>
      <At x={0} y={166} w={374} className="t-wide" style={{ fontSize: 15, color: "var(--signal)", textAlign: "right" }}><Deg v={target.angle} /></At>
      </div>

      <At x={16} y={206} w={358} h={340} className="glass sm" onClick={() => isStar && setInfoOpen((o) => !o)}>
        {!infoOpen && <Orb planet={nearest.id} form={form} level={level} swirl={swirl} width={358} height={340} cx={179} cy={150} unit={200} />}
        {!infoOpen && <>
          <At x={18} y={18} className={`status${isStar ? " is-lock" : ""}`} style={{ fontSize: 7 }}>{isStar ? "LOCKED" : "SCANNING"}</At>
          <At x={0} y={16} w={340} className={`fade${showTarget ? " is-on" : ""}`} style={{ display: "flex", justifyContent: "flex-end" }}><NumBlock text={pad2(shown.index)} height={24} hatch={0.25} color={lit ? "var(--ink)" : "var(--ink-3)"} /></At>
        </>}
        {infoOpen && <At x={18} y={16} className="tag" style={{ fontSize: 8 }}>{pad2(nearest.index)} / {pad2(PLANETS.length)}</At>}
        {infoOpen ? (
          <>
            <At x={0} y={16} w={340} className="tag" style={{ fontSize: 7, textAlign: "right" }}>TAP TO RETURN</At>
            <At x={18} y={46} className="planet-name" style={{ fontSize: 24 }}>{nearest.name}</At>
            <At x={18} y={86} style={{ fontSize: 14, fontWeight: 500 }}>{nearest.nameKo}</At>
            <At x={18} y={114} style={{ fontSize: 12, color: "var(--moss)", lineHeight: 1.6 }}>{nearest.description[0]}<br />{nearest.description[1]}</At>
            <At x={18} y={172} w={322} h={1} style={{ background: "var(--line)" }} />
            {data.map((it, i) => (
              <At key={it.label} x={i % 2 ? 190 : 18} y={i < 2 ? 190 : 266}>
                <div className="label" style={{ fontSize: 11 }}>{it.label}</div>
                <div style={{ margin: "7px 0" }}><Meter ratio={it.ratio} bars={20} /></div>
                <div className="value" style={{ fontSize: 20 }}>{it.value}</div>
              </At>
            ))}
          </>
        ) : (
          <>
            <Center cx={179} y={288} className="planet-name" style={{ fontSize: 22 }}><span className={`rise${isStar ? " is-on" : ""}`}>{starName.current}</span></Center>
            <At x={18} y={328} w={322}><Hatch w="100%" h={4} opacity={0.35} /></At>
            <Center cx={179} y={296} className="prompt" style={{ fontSize: 14 }}><span className={`rise${promptOn ? " is-on" : ""}`}>램프를 기울여 천체를 찾아보세요</span></Center>
          </>
        )}
      </At>

      <At x={16} y={558} w={358} h={149} className="glass sm">
        <At x={16} y={12} className="tag moss" style={{ fontSize: 7 }}>TELEMETRY</At>
        <At x={16} y={28} w={326} h={109}><Telemetry values={values} found={isStar} level={level} width={326} height={109} /></At>
      </At>

      <ArcDial angle={smooth} x={-175} y={703} width={634} />
      <Center cx={195} y={772} className="dial-number"><span className="thin sm" style={{ fontSize: 30 }}>{smooth.toFixed(1)}</span></Center>
    </>
  )

  const SW = wide ? 1440 : 390, SH = wide ? 1080 : 844
  const scale = wide ? Math.min(vp.w / SW, (vp.h - 48) / SH) : vp.w / SW

  return (
    <div className="app">
      <div className="stage-wrap" style={{ width: SW * scale, height: SH * scale }}>
        <div className="stage" style={{ width: SW, height: SH, transform: `scale(${scale})` }}>{wide ? web : mobile}</div>
      </div>

      {(
        <label className={`demo${connected ? " is-hidden" : ""}`} aria-hidden={connected}>
          <span className="tag" style={{ fontSize: 10 }}>DEMO</span>
          <input type="range" min={ANGLE_MIN} max={ANGLE_MAX} step={0.1} value={demoAngle} onChange={(e) => setDemoAngle(parseFloat(e.target.value))} disabled={connected} aria-label="기울기 데모" />
        </label>
      )}

      {dexOpen && <Dex found={foundSet} angle={angle} wide={wide} onClose={() => setDexOpen(false)} />}
      {targetFound && <div className="found-toast">FOUND  {target.name}</div>}
    </div>
  )
}
