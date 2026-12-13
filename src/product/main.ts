// TILT MONO 제품 소개 메인
// 첫 화면: 렌더 5장이 5초마다 서서히 바뀜 (렌더가 오기 전까지는 빈 자리)
// 키워드 3개, 기록 열기(v3 제어 화면), 아래쪽 GitHub 링크와 QR
import "./product.css"
import control from "./assets/control.jpg"
import { QR_ROWS } from "./qr"
import r01 from "./assets/render-01.jpg"
import r02 from "./assets/render-02.jpg"
import r03 from "./assets/render-03.jpg"
import r04 from "./assets/render-04.jpg"
import r05 from "./assets/render-05.jpg"

// 첫 화면 렌더 5장 (16:9 로 잘라 둔 것). 아직 없는 자리는 null
const RENDERS: (string | null)[] = [r01, r02, r03, r04, r05]
const RECORDS_URL = "../v3/" + location.search

const KEYWORDS = [
  ["01", "LEAN", "기울여서 조명을 밝힙니다"],
  ["02", "HOLD", "원하는 밝기를 유지합니다"],
  ["03", "RETURN", "다시 세워서 처음으로"],
]

// 스텐실 번호 (v3 과 같은 글자, 위 줄무늬 포함)
const G: Record<string, string> = {
  "0": "M12 4 H40 A8 8 0 0 1 48 12 V60 A8 8 0 0 1 40 68 H12 A8 8 0 0 1 4 60 V12 A8 8 0 0 1 12 4 Z M7 8 L45 64",
  "1": "M12 14 L26 4 V68",
  "2": "M4 12 A8 8 0 0 1 12 4 H40 A8 8 0 0 1 48 12 V28 A8 8 0 0 1 40 36 H12 A8 8 0 0 0 4 44 V68 H48",
  "3": "M4 4 H40 A8 8 0 0 1 48 12 V28 A8 8 0 0 1 40 36 H16 M40 36 A8 8 0 0 1 48 44 V60 A8 8 0 0 1 40 68 H4",
}
function num(t: string, h: number, c = "#f4efe8") {
  const W = 52, H = 72, gap = 10, vw = t.length * W + (t.length - 1) * gap, w = (h * vw) / H
  const hh = Math.round(h * 0.2), g = Math.round(h * 0.16), s = h / H, id = `n${t}${h}`
  let L = ""
  for (let k = -hh; k < w; k += 6.5 * Math.SQRT2) L += `<path d="M${k} 0L${k + hh} ${hh}"/>`
  const P = [...t].map((d, i) => `<path d="${G[d]}" transform="translate(${i * (W + gap)} 0)"/>`).join("")
  return `<svg width="${w}" height="${hh + g + h}" viewBox="0 0 ${w} ${hh + g + h}" aria-hidden="true"><defs><clipPath id="${id}"><rect width="${w}" height="${hh}"/></clipPath></defs><g clip-path="url(#${id})" stroke="${c}" stroke-width="2.4">${L}</g><g transform="translate(0 ${hh + g}) scale(${s})" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round">${P}</g></svg>`
}

// QR: v3 과 같은 모양 (점, 각진 모서리 눈, moss)
function qr(size: number) {
  const N = QR_ROWS.length
  const eye = (x: number, y: number) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7)
  let d = ""
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (QR_ROWS[y][x] === "1" && !eye(x, y)) d += `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.3"/>`
  for (const [ex, ey] of [[0, 0], [N - 7, 0], [0, N - 7]]) d += `<rect x="${ex + 0.6}" y="${ey + 0.6}" width="5.8" height="5.8" fill="none" stroke="#99a57d" stroke-width="0.8"/><rect x="${ex + 2.2}" y="${ey + 2.2}" width="2.6" height="2.6"/>`
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${N} ${N}" fill="#99a57d" role="img" aria-label="휴대폰으로 열기 QR">${d}</svg>`
}

const app = document.getElementById("app")!
app.innerHTML = `
  <header class="top"><div class="wrap">
    <a class="logo wide" href="./">TILT MONO</a>
    <nav>
      <a class="menu" href="#codebook">CODEBOOK</a>
      <a class="menu" href="#origin">ORIGIN</a>
      <a class="btn" href="${RECORDS_URL}">기록 열기</a>
    </nav>
  </div></header>

  <section class="hero">
    ${RENDERS.map((src, i) => src
      ? `<div class="slide" style="background-image:url(${src})"></div>`
      : `<div class="slide empty"><span>RENDER 0${i + 1}</span></div>`).join("")}
    <div class="copy"><div class="wrap">
      <div>
        <h1 class="wide">TILT MONO</h1>
        <p class="lead">우주를 떠도는 TARS의 기록을<br>램프를 기울여 하나씩 들여다보는 조명</p>
      </div>
      <div class="count"><div class="n wide"></div><div class="bars">${RENDERS.map((_, i) => `<button type="button" aria-label="렌더 0${i + 1} 보기"><i></i></button>`).join("")}</div></div>
    </div></div>
  </section>

  <div class="wrap">
    <div class="kw">
      ${KEYWORDS.map(([n, w, d]) => `<div><div class="head">${num(n, 18)}<span class="word wide">${w}</span></div><p>${d}</p></div>`).join("")}
    </div>
  </div>

  <div class="wrap next">
    <div class="glass panel">
      <div style="padding-bottom:48px">
        <div class="tag">RECORDS</div>
        <h2>기록 열기</h2>
        <p>램프와 연결된 화면이에요. 램프를 기울이면 화면의 천체와 다이얼이 함께 움직여요.</p>
        <a class="btn" href="${RECORDS_URL}">기록 열기</a>
      </div>
      <div class="shot" style="background-image:url(${control})"></div>
    </div>
  </div>

  <footer><div class="wrap">
    <span>TILT MONO  디자인프로토타입핑 2026</span>
    <a class="gh" href="https://github.com/LynnLee22/designproto" target="_blank" rel="noopener">github.com/LynnLee22/designproto</a>
    <div class="qr">${qr(88)}<span>휴대폰으로 열기</span></div>
  </div></footer>`

// 슬라이드: 5초마다 다음 장으로. 지나간 장은 살짝 왼쪽으로 밀리며 사라짐
// 아래 막대를 누르면 그 장으로 바로 넘어가고, 타이머는 처음부터 다시 셈
const slides = [...app.querySelectorAll<HTMLElement>(".slide")]
const bars = [...app.querySelectorAll<HTMLButtonElement>(".count .bars button")]
const counter = app.querySelector<HTMLElement>(".count .n")!
let cur = 0
let timer = 0
const show = (i: number) => {
  slides.forEach((s, k) => {
    s.classList.toggle("out", k === cur && k !== i)
    s.classList.toggle("on", k === i)
  })
  bars.forEach((b, k) => b.classList.toggle("on", k === i))
  counter.textContent = `0${i + 1} / 0${slides.length}`
  cur = i
}
const restart = () => {
  clearInterval(timer)
  timer = window.setInterval(() => show((cur + 1) % slides.length), 5000)
}
bars.forEach((b, k) => b.addEventListener("click", () => { if (k !== cur) show(k); restart() }))
show(0)
restart()
