// CODEBOOK: TILT MONO 디자인 시스템
// 토큰(색, 글자, 간격, 모서리, 표면), 컴포넌트, 동작 값. 값은 v3 화면 코드와 같은 값
// 다이얼은 아래 막대로 직접 돌려 볼 수 있음
import cardFound from "./assets/card-found.jpg"
import cardLocked from "./assets/card-locked.jpg"

type Num = (t: string, h: number, c?: string) => string

const COLORS: [string, string][] = [
  ["#0B0908", "#0b0908"], ["#F4EFE8", "#f4efe8"], ["#F4EFE8 62%", "rgb(244 239 232 / 0.62)"], ["#F4EFE8 38%", "rgb(244 239 232 / 0.38)"], ["#FFFFFF 8%", "rgb(255 255 255 / 0.08)"],
  ["#99A57D", "#99a57d"], ["#6B735A", "#6b735a"], ["#EB4604", "#eb4604"], ["#F77E0D", "#f77e0d"], ["#FFD2A6", "#ffd2a6"],
  ["#F97066", "#f97066"],
]
const METER = ["#5C1F1A", "#A8320A", "#EB4604", "#F77E0D", "#FFD2A6"]
const ARC = ["#24231F", "#6B735A", "#99A57D", "#F77E0D", "#EB4604"]
const TELE: [string, number][] = [["#EB4604", 30], ["#F77E0D", 20], ["#99A57D", 18], ["#FFD9A8", 9], ["#8A2A04", 9], ["#6B735A", 7], ["#F2EFE8", 7]]

// 글꼴별로 묶고 큰 것부터
const TYPE: [string, string, number, string][] = [
  ["DIAL", "wide", 64, "18.0"],
  ["PLANET", "wide", 34, "GARGANTUA"],
  ["VALUE", "wide", 30, "14,000"],
  ["TITLE", "wide", 26, "TILT MONO"],
  ["TAG", "wide", 9, "FOUND 4 / 8"],
  ["BODY", "", 16, "램프를 기울여 천체를 찾아보세요"],
  ["BUTTON", "", 14, "센서 연결"],
  ["LABEL", "", 12, "입자 개수"],
]
const SPACE = [4, 8, 14, 22, 28, 48, 80]

const DISCOVERY: [string, string][] = [
  ["DUST", "> 6°"], ["GATHERING", "± 6°"], ["LOCKED", "± 3°  0.45s"], ["FOUND", "+ 0.7s"], ["FAST", "10° / s"], ["CALM", "5° / s"], ["PROMPT", "2s"],
]
// 배경음 (src/lib/music.ts 와 같은 값)
const SOUND: [string, string][] = [
  ["INTRO", "50%"], ["SITE", "30%"], ["FADE IN", "2s"], ["FADE OUT", "0.5s"], ["LOOP", "1:56"], ["TRACK", "leberch  Peaceful Piano"],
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

export function codebook(num: Num) {
  let x = 0
  const teleStops = TELE.map(([c, w]) => { const s = `${c} ${x}% ${x + w}%`; x += w; return s }).join(",")
  const grad = (name: string, css: string) => `<div class="cb-gradrow"><span class="wide">${name}</span><div class="cb-grad" style="background:${css}"></div></div>`
  const color = `<div class="cb-swatches">${COLORS.map(([n, c]) => `<div><i style="background:${c}"></i><span>${n}</span></div>`).join("")}</div>
    <div class="cb-ratio"><i style="flex:60;background:#0b0908"></i><i style="flex:30;background:#99a57d"></i><i style="flex:10;background:#eb4604"></i></div>
    <div class="cb-note">60 : 30 : 10</div>
    <div class="cb-grads">
      ${grad("METER", `linear-gradient(90deg,${METER.join(",")})`)}
      ${grad("ARC DIAL", `linear-gradient(90deg,${ARC.join(",")})`)}
      ${grad("TELEMETRY", `linear-gradient(90deg,${teleStops})`)}
    </div>`

  const type = `<div class="cb-typelist">${TYPE.map(([n, f, s, sample]) =>
    `<div class="row"><div class="spec"><span class="wide">${n}</span><b>${f ? "Michroma" : "Pretendard"} ${s}</b></div><div class="sample ${f}" style="--s:${s}px">${sample}</div></div>`).join("")}</div>`

  const space = `<div class="cb-space">${SPACE.map((v) => `<div><i style="width:${v}px"></i><span>${v}</span></div>`).join("")}</div>`

  const radius = `<div class="cb-radius">${[["PANEL", "0", "0"], ["CHIP", "6", "6px"], ["BUTTON", "999", "999px"], ["ROUND", "50%", "50%"]].map(([n, v, r]) => `<div><i style="border-radius:${r}" class="${n === "ROUND" ? "sq" : ""}"></i><span class="wide">${n}</span><b>${v}</b></div>`).join("")}</div>`

  const surface = `<div class="cb-surface"><div class="glass cb-glass"></div><div class="cb-dots"></div>
    <dl class="cb-dl"><dt class="wide">GLASS</dt><dd><span class="ph">#FFFFFF 0.6%</span> <span class="ph">BLUR 6</span> <span class="ph">BORDER 1</span> <span class="ph">140°</span></dd><dt class="wide">HATCH</dt><dd>6  35%</dd><dt class="wide">DOT</dt><dd>16</dd></dl></div>`

  const btn = (t: string, extra = "") => `<button type="button" class="cb-btn ${extra}">${t}</button>`
  const buttons = `<div class="cb-btn-grid">
      ${[["DEFAULT", btn("센서 연결")], ["HOVER", btn("센서 연결", "is-hover")], ["PRESSED", btn("센서 연결", "is-press")], ["DISABLED", `<button type="button" class="cb-btn" disabled>0° 맞추기</button>`],
         ["CONNECTING", btn("연결 중", "is-connecting")], ["CONNECTED", btn("연결 해제", "primary")], ["ERROR", btn("다시 연결", "is-error")]].map(([l, b]) => `<div>${b}<span class="wide">${l}</span></div>`).join("")}
    </div>`

  const status = `<div class="cb-status"><span class="st wide">SCANNING</span><span class="st wide lock">LOCKED</span><span class="st wide">FOUND 4 / 8</span></div>
      <div class="cb-toast wide">FOUND  GARGANTUA</div>`

  const card = `<div class="cb-cards"><figure><img src="${cardFound}" alt="찾은 천체 카드, 가르강튀아" width="236" height="368" loading="lazy"><figcaption class="wide">FOUND</figcaption></figure>
      <figure><img src="${cardLocked}" alt="아직 찾지 못한 카드" width="236" height="368" loading="lazy"><figcaption class="wide">NOT FOUND</figcaption></figure></div>
      <dl class="cb-dl"><dt class="wide">CARD</dt><dd>236 × 368</dd><dt class="wide">GRID</dt><dd>4  /  2</dd></dl>`

  const dial = `<div class="cb-dial"><div class="cb-dial-svg">${arcDial(18)}</div>
      <div class="cb-dial-read"><b class="wide" data-dial-val>18.0</b><input type="range" min="-45" max="45" step="0.5" value="18" aria-label="다이얼 각도" data-dial-input></div>
      <dl class="cb-dl"><dt class="wide">TICKS</dt><dd>73</dd><dt class="wide">RANGE</dt><dd>-45° ~ +45°</dd></dl></div>`

  const numbers = `<div class="cb-nums">${["01", "02", "03", "04", "05", "06", "07", "08"].map((n) => num(n, 34)).join("")}</div>`
  const meters = `<div class="cb-meters">${[0.2, 0.6, 1].map((v) => `<div>${meter(v)}<span>${Math.round(v * 100)}%</span></div>`).join("")}</div>`

  const discovery = `<div class="cb-steps">${DISCOVERY.map(([k, v]) => `<div><span class="wide">${k}</span><b>${v}</b></div>`).join("")}</div>`
  const sound = `<div class="cb-steps cb-sound">${SOUND.map(([k, v]) => `<div><span class="wide">${k}</span><b>${v}</b></div>`).join("")}</div>`
  const menu = `<div class="cb-menu">${[["MENU", "ORIGIN", ""], ["MENU HOVER", "ORIGIN", "hover"], ["SOUND PLAYING", "MUTE", ""], ["SOUND MUTED", "MUSIC", ""], ["REPLAY", "REPLAY SIGNAL", ""]]
    .map(([l, t, c]) => `<div><b class="${c}">${t}</b><span class="wide">${l}</span></div>`).join("")}</div>`

  const layout = `<div class="cb-layout">${LAYOUT.map(([n, v, w, h]) => `<div><i style="width:${(w / 1440) * 130}px;height:${(h / 1440) * 130}px"></i><span class="wide">${n}</span><b>${v}</b></div>`).join("")}</div>`

  return `
  <section class="wrap codebook" id="codebook">
    <div class="cb-head"><div class="cb-label wide">CODEBOOK</div><h2 class="wide">TILT MONO DESIGN SYSTEM</h2></div>

    <div class="cb-group"><div class="cb-gname wide">TOKENS</div>
      <div class="cb-grid">
        ${cell("COLOR", color, "span2")}
        ${cell("RADIUS", radius)}
        ${cell("TYPOGRAPHY", type, "span3")}
        ${cell("SURFACE", surface, "span2")}
        ${cell("SPACING", space)}
      </div>
    </div>

    <div class="cb-group"><div class="cb-gname wide">COMPONENTS</div>
      <div class="cb-grid">
        ${cell("BUTTON", buttons, "span2")}
        ${cell("STATUS", status)}
        ${cell("CARD", card)}
        ${cell("ARC DIAL", dial, "span2")}
        ${cell("NUMBER", numbers, "span2")}
        ${cell("METER", meters)}
        ${cell("MENU", menu, "span3")}
      </div>
    </div>

    <div class="cb-group"><div class="cb-gname wide">BEHAVIOR</div>
      <div class="cb-grid">
        ${cell("DISCOVERY", discovery, "span2")}
        ${cell("LAYOUT", layout)}
        ${cell("SOUND", sound, "span3")}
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
