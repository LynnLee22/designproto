// 텔레메트리 (canvas, 매 프레임). 인터스텔라 테서랙트 책장의 빛줄기
// - 선은 패널 길이 ÷ 5px 개수. 기록은 매 프레임 부드럽게 흘러가고(now 쪽에서 새 선이 들어옴)
// - 모든 선의 길이가 노이즈로 계속 흔들린다
//   찾는 중: 진폭 45%, 느리게, 주황 절반을 모스 색으로 / 찾음: 진폭 100%, 빠르게 요동
// - 굵고 옅은 선 두 겹을 아래에 깔아 빛 번짐
import { useEffect, useRef } from "react"

type Props = {
  values: number[] // 최근 기울기 기록 (오래된 것 → 최신)
  found: boolean
  level: number
  width: number // 선이 그려지는 영역 (디자인 px)
  height: number
  vertical?: boolean // 웹: 아래가 -60s, 위가 now (선은 가로)
}

const PALETTE: [string, number][] = [
  ["#EB4604", 30], ["#F77E0D", 20], ["#99A57D", 18], ["#FFD9A8", 9], ["#8A2A04", 9], ["#6B735A", 7], ["#F2EFE8", 7],
]
const HOT = new Set(["#EB4604", "#F77E0D", "#8A2A04"])
const TOTAL = PALETTE.reduce((s, p) => s + p[1], 0)

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
function pick(r: number) {
  let acc = 0
  for (const [c, w] of PALETTE) {
    acc += w / TOTAL
    if (r < acc) return c
  }
  return PALETTE[0][0]
}
// 부드러운 1차원 노이즈 (-1 ~ 1)
const wave = (x: number) => 0.5 * Math.sin(x * 1.7) + 0.3 * Math.sin(x * 3.1 + 1.3) + 0.2 * Math.sin(x * 7.3 + 2.1)

export function Telemetry(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef({ ...props, amp: props.found ? 1 : 0.45, speed: props.found ? 1 : 0 })
  Object.assign(live.current, props)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext("2d")!
    let raf = 0
    let last = performance.now()
    let scroll = 0
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const draw = (now: number) => {
      const L = live.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = reduce ? 0 : now / 1000
      const rect = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const bw = Math.max(1, Math.round(rect.width * dpr)), bh = Math.max(1, Math.round(rect.height * dpr))
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh }
      const k = bw / L.width

      // 찾음 / 찾는 중 사이를 0.8초 동안 이어지게
      const targetAmp = L.found ? 1 : 0.45
      L.amp += (targetAmp - L.amp) * Math.min(1, dt * 1.25)
      L.speed += ((L.found ? 1 : 0) - L.speed) * Math.min(1, dt * 1.25)

      const along = L.vertical ? L.height : L.width // 흐르는 방향 길이
      const across = L.vertical ? L.width : L.height // 선이 뻗는 방향 길이
      const gap = 6
      const n = Math.floor(along / gap)
      scroll += dt * (6 + 10 * L.speed) // 초당 몇 px 흐를지
      const shift = scroll % gap
      const base = Math.floor(scroll / gap) // 선 고유 번호가 흐름에 따라 바뀜
      const vals = L.values
      const freq = 0.6 + 3.4 * L.speed // 흔들림 속도
      const bright = 0.6 + 0.4 * L.level

      ctx.clearRect(0, 0, bw, bh)
      const lines: { pos: number; len: number; off: number; c: string; w: number }[] = []
      for (let j = 0; j <= n; j++) {
        const id = base + j
        const d = j * gap + shift
        const pos = L.vertical ? d : along - d // now 쪽에서 새 선이 들어와서 흘러감 (웹: 위, 모바일: 오른쪽)
        if (d > along) continue
        const vi = vals.length ? vals[Math.max(0, vals.length - 1 - Math.floor((j / n) * vals.length))] : 0
        const energy = Math.min(1, (Math.abs(vi) / 45) * 0.7 + 0.3)
        const r1 = hash(id), r2 = hash(id + 0.37), r3 = hash(id + 0.71), r4 = hash(id + 0.13)
        let c = pick(r1)
        if (L.amp < 0.9 && HOT.has(c) && r4 < 0.55 * (1 - L.speed)) c = r4 < 0.25 ? "#6B735A" : "#99A57D"
        const jitter = 0.5 + 0.5 * wave(time * freq + id * 0.73)
        const len = across * L.amp * (0.15 + 0.85 * (0.35 * energy + 0.25 * r2 + 0.4 * jitter))
        const off = across * (r3 - 0.5) * 0.22 * L.amp + across * 0.05 * wave(time * freq * 0.7 + id) * L.amp
        lines.push({ pos, len, off, c, w: 0.8 + 3.6 * r3 })
      }
      // 빛 번짐: blur 필터는 느리고 Safari 미지원이라, 굵고 옅은 선을 먼저 깔아서 번짐을 낸다
      const paint = (widen: number) => {
        for (const l of lines) {
          ctx.strokeStyle = l.c
          ctx.lineWidth = l.w * k * widen
          ctx.beginPath()
          if (L.vertical) {
            const y = l.pos * k, mid = (across / 2 + l.off) * k
            ctx.moveTo(mid - (l.len / 2) * k, y); ctx.lineTo(mid + (l.len / 2) * k, y)
          } else {
            const x = l.pos * k, mid = (across / 2 + l.off) * k
            ctx.moveTo(x, mid - (l.len / 2) * k); ctx.lineTo(x, mid + (l.len / 2) * k)
          }
          ctx.stroke()
        }
      }
      ctx.lineCap = "butt"
      ctx.globalAlpha = (0.1 + 0.06 * L.speed) * bright
      paint(3.2)
      ctx.globalAlpha = (0.16 + 0.08 * L.speed) * bright
      paint(1.9)
      ctx.globalAlpha = bright
      paint(1)
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="telemetry-canvas" style={{ width: props.width, height: props.height }} aria-hidden="true" />
}
