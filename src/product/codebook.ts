// CODEBOOK: TILT MONO 디자인 시스템 (피그마 발표 자료 Foundation, Components, Behavior 세 장을 웹으로 옮김)
// 값은 v3 화면 코드와 같은 값. 다이얼은 아래 막대로 직접 돌려 볼 수 있음

type Num = (t: string, h: number, c?: string) => string

const COLORS: [string, string][] = [
  ["#0B0908", "#0b0908"], ["#F4EFE8", "#f4efe8"], ["#F4EFE8 62%", "rgb(244 239 232 / 0.62)"], ["#F4EFE8 38%", "rgb(244 239 232 / 0.38)"], ["#FFFFFF 8%", "rgb(255 255 255 / 0.08)"],
  ["#99A57D", "#99a57d"], ["#6B735A", "#6b735a"], ["#EB4604", "#eb4604"], ["#F77E0D", "#f77e0d"], ["#FFD2A6", "#ffd2a6"],
  ["#F97066", "#f97066"],
]
const METER = ["#5C1F1A", "#A8320A", "#EB4604", "#F77E0D", "#FFD2A6"]
const ARC = ["#24231F", "#6B735A", "#99A57D", "#F77E0D", "#EB4604"]
const TELE: [string, number][] = [["#EB4604", 30], ["#F77E0D", 20], ["#99A57D", 18], ["#FFD9A8", 9], ["#8A2A04", 9], ["#6B735A", 7], ["#F2EFE8", 7]]

const TYPE: [string, string, string, number, string][] = [
  ["TITLE", "Michroma 26", "wide", 26, "TILT MONO"],
  ["DIAL", "Michroma 64", "wide", 64, "18.0"],
  ["PLANET", "Michroma 34", "wide", 34, "GARGANTUA"],
  ["VALUE", "Michroma 30", "wide", 30, "14,000"],
  ["TAG", "Michroma 9", "wide", 9, "FOUND 4 / 8"],
  ["LABEL", "Pretendard 12", "", 12, "입자 개수"],
  ["BODY", "Pretendard 16", "", 16, "램프를 기울여 천체를 찾아보세요"],
  ["BUTTON", "Pretendard 14", "", 14, "센서 연결"],
]

const DISCOVERY: [string, string][] = [
  ["DUST", "> 6°"], ["GATHERING", "± 6°"], ["LOCKED", "± 3°  0.45s"], ["FOUND", "+ 0.7s"], ["FAST", "10° / s"], ["CALM", "5° / s"], ["PROMPT", "2s"],
]
const LIVE: [string, string][] = [
  ["MPU-6050", "-45° ~ +45°"], ["ARDUINO UNO", ""], ["UPLOAD.PY", "9600"], ["SUPABASE", "Reading"], ["WEB", "250ms"],
]
const LAYOUT: [string, string, number, number][] = [["WEB", "1440 × 1080", 1440, 1080], ["IPAD", "1024 × 1366", 1024, 1366], ["MOBILE", "390 × 844", 390, 844]]

function mix(stops: string[], t: number) {
  const x = Math.min(1, Math.max(0, t)) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(x)), f = x - i
  const a = parseInt(stops[i].slice(1), 16), b = parseInt(stops[i + 1].slice(1), 16)
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

// v3 원호 다이얼과 같은 규칙: 눈금 73개, 현재 각도 주변이 길고 굵어지며 모스에서 주황으로
export function arcDial(angle: number) {
  const CX = 833, CY = 669.6, R = 565.4
  let ticks = ""
  for (let k = 0; k < 73; k++) {
    const a = -45 + k * 1.25
    const t = Math.exp(-((a - angle) ** 2) / (2 * 11 * 11))
    const len = 19.5 + (k === 0 || k === 36 || k === 72 ? 8 : 0) + 48.5 * t
    const th = (a * Math.PI) / 180, sx = Math.sin(th), cy = Math.cos(th)
    ticks += `<line x1="${(CX + sx * R).toFixed(1)}" y1="${(CY - cy * R).toFixed(1)}" x2="${(CX + sx * (R + len)).toFixed(1)}" y2="${(CY - cy * (R + len)).toFixed(1)}" stroke="${mix(ARC, t)}" stroke-width="${(4.165 + 0.9 * t).toFixed(2)}" stroke-linecap="round"/>`
  }
  return `<svg viewBox="240 30 1186 306" aria-hidden="true">${ticks}</svg>`
}

const meter = (on: number) =>
  `<div class="cb-meter">${Array.from({ length: 12 }, (_, i) => {
    const lit = i < Math.round(on * 12)
    const c = mix(METER, i / 11)
    return `<span style="${lit ? `background:${c};color:${c}` : ""}" class="${lit ? "on" : ""}"></span>`
  }).join("")}</div>`

const cell = (label: string, body: string, cls = "") => `<div class="cb-cell ${cls}"><div class="cb-label wide">${label}</div>${body}</div>`

export function codebook(num: Num, keywords: string[][]) {
  const colors = `<div class="cb-swatches">${COLORS.map(([n, c]) => `<div><i style="background:${c}"></i><span>${n}</span></div>`).join("")}</div>
    <div class="cb-sub wide">60 : 30 : 10</div>
    <div class="cb-ratio"><i style="flex:60;background:#0b0908"></i><i style="flex:30;background:#99a57d"></i><i style="flex:10;background:#eb4604"></i></div>`

  const grad = (stops: string[]) => `<div class="cb-grad" style="background:linear-gradient(90deg,${stops.join(",")})"></div><div class="cb-stops">${stops.map((s) => `<span>${s}</span>`).join("")}</div>`
  const tele = `<div class="cb-tele">${TELE.map(([c, w]) => `<i style="flex:${w};background:${c}"></i>`).join("")}</div><div class="cb-tele-n">${TELE.map(([, w]) => `<span style="flex:${w}">${w}%</span>`).join("")}</div>`

  const type = `<div class="cb-type">${TYPE.map(([n, spec, f, s, sample]) => `<div><div class="cb-label wide">${n}</div><div class="cb-spec">${spec}</div><div class="cb-sample ${f}" style="font-size:${s}px">${sample}</div></div>`).join("")}</div>`

  const radius = `<div class="cb-radius">${[["PANEL", "0", "0"], ["CHIP", "6", "6px"], ["BUTTON", "999", "999px"], ["ROUND", "50%", "50%"]].map(([n, v, r]) => `<div><i style="border-radius:${r}" class="${n === "ROUND" ? "sq" : n === "BUTTON" ? "pill" : ""}"></i><span class="wide">${n}</span><b>${v}</b></div>`).join("")}</div>`

  const glass = `<div class="cb-glass-row"><div class="glass cb-glass"></div><dl class="cb-dl">
      <dt class="wide">FILL</dt><dd>#FFFFFF 0.6%</dd><dt class="wide">BLUR</dt><dd>6</dd><dt class="wide">BORDER</dt><dd>1  140°</dd><dt class="wide">HATCH</dt><dd>6  35%</dd></dl></div>`

  const bg = `<div class="cb-bg-row"><div class="cb-dots"></div><div class="cb-orbit"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="rgb(244 239 232 / 0.4)" stroke-width="1" stroke-dasharray="2 7"/><circle cx="60" cy="60" r="34" fill="none" stroke="rgb(244 239 232 / 0.3)" stroke-width="1" stroke-dasharray="1 4"/></svg></div>
      <dl class="cb-dl"><dt class="wide">DOT</dt><dd>16</dd><dt class="wide">ORBIT</dt><dd>2 / 7   1 / 4</dd></dl></div>`

  const numbers = `<div class="cb-nums">${["01", "02", "03", "04", "05", "06", "07", "08"].map((n) => num(n, 34)).join("")}</div>`

  const brand = `<div class="cb-brand">${keywords.map(([n, w]) => `<div><span class="wide">${n}</span><b class="wide">${w}</b></div>`).join("")}</div>`

  const btn = (t: string, extra = "") => `<button type="button" class="cb-btn ${extra}">${t}</button>`
  const buttons = `<div class="cb-btn-grid">
      ${[["DEFAULT", btn("센서 연결")], ["HOVER", btn("센서 연결", "is-hover")], ["PRESSED", btn("센서 연결", "is-press")],
         ["CONNECTING", btn("연결 중", "is-connecting")], ["CONNECTED", btn("연결 해제", "primary")], ["ERROR", btn("다시 연결", "is-error")],
         ["DISABLED", `<button type="button" class="cb-btn" disabled>0° 맞추기</button>`]].map(([l, b]) => `<div>${b}<span class="wide">${l}</span></div>`).join("")}
    </div>`

  const target = `<div class="cb-target">${[["BEFORE", "+18.0°", ""], ["TARGET", "+18.0°", "on"], ["AFTER", "+30.0°", "dim"]].map(([l, v, c]) => `<div class="${c}"><b>${v}</b><span class="wide">${l}</span></div>`).join("")}</div>`

  const meters = `<div class="cb-meters">${[0.2, 0.6, 1].map((v) => `<div>${meter(v)}<span>${Math.round(v * 100)}%</span></div>`).join("")}</div>`

  const status = `<div class="cb-status"><span class="st wide">SCANNING</span><span class="st wide lock">LOCKED</span><span class="st wide">FOUND 4 / 8</span></div>
      <div class="cb-status"><span class="st wide">TELEMETRY</span><span class="st wide moss">LIVE</span><span class="st wide">DEMO</span></div>`

  const toast = `<div class="cb-toast glass"><span class="dot"></span><span class="wide">FOUND  GARGANTUA</span></div>`

  const dial = `<div class="cb-dial"><div class="cb-dial-svg">${arcDial(18)}</div>
      <div class="cb-dial-read"><b class="wide" data-dial-val>18.0</b><input type="range" min="-45" max="45" step="0.5" value="18" aria-label="다이얼 각도" data-dial-input></div>
      <dl class="cb-dl"><dt class="wide">TICKS</dt><dd>73</dd><dt class="wide">RANGE</dt><dd>-45° ~ +45°</dd></dl></div>`

  const discovery = `<div class="cb-steps">${DISCOVERY.map(([k, v]) => `<div><span class="wide">${k}</span><b>${v}</b></div>`).join("")}</div>`

  const live = `<div class="cb-flow">${LIVE.map(([k, v]) => `<div><span class="wide">${k}</span><b>${v}</b></div>`).join("")}</div>`

  const layout = `<div class="cb-layout">${LAYOUT.map(([n, v, w, h]) => `<div><i style="width:${(w / 1440) * 150}px;height:${(h / 1440) * 150}px"></i><span class="wide">${n}</span><b>${v}</b></div>`).join("")}</div>`

  const collection = `<div class="cb-coll"><div class="cb-cards">${Array.from({ length: 8 }, (_, i) => `<i class="${i % 3 === 1 ? "" : "found"}"></i>`).join("")}</div>
      <dl class="cb-dl"><dt class="wide">GRID</dt><dd>4  /  2</dd><dt class="wide">CARD</dt><dd>236 × 368</dd></dl></div><div class="cb-legend"><span class="wide"><i class="found"></i>FOUND</span><span class="wide"><i></i>NOT FOUND</span></div>`

  return `
  <section class="wrap codebook" id="codebook">
    <div class="cb-head"><div class="cb-label wide">CODEBOOK</div><h2 class="wide">TILT MONO DESIGN SYSTEM</h2><p>자간 통일</p></div>

    <div class="cb-group"><div class="cb-gname wide">FOUNDATION</div>
      <div class="cb-grid">
        ${cell("COLOR", colors, "span2")}
        ${cell("BRAND KEYWORDS", brand)}
        ${cell("TYPOGRAPHY", type, "span3")}
        ${cell("GRADIENT", `<div class="cb-sub wide">METER</div>${grad(METER)}<div class="cb-sub wide">ARC DIAL</div>${grad(ARC)}<div class="cb-sub wide">TELEMETRY</div>${tele}`, "span2")}
        ${cell("RADIUS", radius)}
        ${cell("GLASS", glass)}
        ${cell("BACKGROUND", bg)}
        ${cell("NUMBERS", numbers)}
      </div>
    </div>

    <div class="cb-group"><div class="cb-gname wide">COMPONENTS</div>
      <div class="cb-grid">
        ${cell("BUTTONS", buttons, "span2")}
        ${cell("STATUS", status + toast)}
        ${cell("ARC DIAL", dial, "span2")}
        ${cell("TARGET NUMBER", target + `<div class="cb-sub wide">METER</div>` + meters)}
      </div>
    </div>

    <div class="cb-group"><div class="cb-gname wide">BEHAVIOR</div>
      <div class="cb-grid">
        ${cell("DISCOVERY", discovery, "span2")}
        ${cell("COLLECTION", collection)}
        ${cell("LIVE CONNECTION", live, "span2")}
        ${cell("LAYOUT", layout)}
      </div>
    </div>
  </section>`
}

// 다이얼 막대를 움직이면 다이얼과 숫자가 같이 바뀜
export function bindCodebook(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>("[data-dial-input]")
  const val = root.querySelector<HTMLElement>("[data-dial-val]")
  const svg = root.querySelector<HTMLElement>(".cb-dial-svg")
  if (!input || !val || !svg) return
  input.addEventListener("input", () => {
    const a = Number(input.value)
    svg.innerHTML = arcDial(a)
    val.textContent = a.toFixed(1)
  })
}
