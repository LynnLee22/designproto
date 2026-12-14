// TILT MONO 제품 소개 메인
// 첫 화면: 렌더 5장이 8초마다 서서히 바뀜
// 키워드 3개, 기록 열기(v3 제어 화면), 아래쪽 GitHub 링크
import "./product.css"
import control from "./assets/control.jpg"
import r01 from "./assets/render-01.jpg"
import r02 from "./assets/render-02.jpg"
import r03 from "./assets/render-03.jpg"
import r04 from "./assets/render-04.jpg"
import r05 from "./assets/render-05.jpg"
import { codebook, bindCodebook } from "./codebook"
import { phrase } from "../lib/phrase"
import { musicButton, lowerForSite } from "../lib/music"

// 첫 화면 렌더 5장 (16:9 로 잘라 둔 것). 아직 없는 자리는 null
const RENDERS: (string | null)[] = [r01, r02, r03, r04, r05]
const RECORDS_URL = "../v3/" + location.search

const KEYWORDS = [
  ["01", "LEAN", "기울여 새로운 신호를 탐색합니다"],
  ["02", "FIND", "목표 각도에서 TARS의 기록이 열립니다"],
  ["03", "RETURN", "세워 두면 다음 신호를 기다립니다"],
]

// ORIGIN: 제품 이야기 (사진 없이 글만)
const ORIGIN = [
  ["신호", "TILT MONO는 영화 인터스텔라의 로봇 TARS에서 출발했습니다.\nTARS는 블랙홀 안에서 데이터를 모았고, 그 데이터는 모스 부호가 되어 지구에 닿았습니다.\n그 뒤 TARS가 구조되기까지의 내용은 | 영화에 나오지 않습니다."],
  ["기록", "그 시간 동안 TARS가 본 것을 | 기록해 두었다면 어떨까 생각했습니다.\nTILT MONO는 그 기록을 여는 장치입니다."],
  ["각도", "램프를 기울이면 빛이 밝아지고, 정해진 각도에 닿으면 | 화면에 천체 하나가 열립니다.\n다시 세우면 빛이 꺼지고 | 다음 신호를 기다립니다."],
]

// 스텐실 번호 (v3 과 같은 글자, 위 줄무늬 포함)
const G: Record<string, string> = {
  "0": "M12 4 H40 A8 8 0 0 1 48 12 V60 A8 8 0 0 1 40 68 H12 A8 8 0 0 1 4 60 V12 A8 8 0 0 1 12 4 Z M7 8 L45 64",
  "1": "M12 14 L26 4 V68",
  "2": "M4 12 A8 8 0 0 1 12 4 H40 A8 8 0 0 1 48 12 V28 A8 8 0 0 1 40 36 H12 A8 8 0 0 0 4 44 V68 H48",
  "3": "M4 4 H40 A8 8 0 0 1 48 12 V28 A8 8 0 0 1 40 36 H16 M40 36 A8 8 0 0 1 48 44 V60 A8 8 0 0 1 40 68 H4",
  "4": "M4 4 V36 A8 8 0 0 0 12 44 H48 M38 4 V68",
  "5": "M48 4 H4 V36 H40 A8 8 0 0 1 48 44 V60 A8 8 0 0 1 40 68 H4",
  "6": "M46 4 H12 A8 8 0 0 0 4 12 V60 A8 8 0 0 0 12 68 H40 A8 8 0 0 0 48 60 V44 A8 8 0 0 0 40 36 H4",
  "7": "M4 4 H40 A8 8 0 0 1 48 12 V18 L24 44 V68",
  "8": "M12 4 H40 A8 8 0 0 1 48 12 V60 A8 8 0 0 1 40 68 H12 A8 8 0 0 1 4 60 V12 A8 8 0 0 1 12 4 Z M4 36 H48",
}
function num(t: string, h: number, c = "#f4efe8") {
  const W = 52, H = 72, gap = 10, vw = t.length * W + (t.length - 1) * gap, w = (h * vw) / H
  const hh = Math.round(h * 0.2), g = Math.round(h * 0.16), s = h / H, id = `n${t}${h}`
  let L = ""
  for (let k = -hh; k < w; k += 6.5 * Math.SQRT2) L += `<path d="M${k} 0L${k + hh} ${hh}"/>`
  const P = [...t].map((d, i) => `<path d="${G[d]}" transform="translate(${i * (W + gap)} 0)"/>`).join("")
  return `<svg width="${w}" height="${hh + g + h}" viewBox="0 0 ${w} ${hh + g + h}" aria-hidden="true"><defs><clipPath id="${id}"><rect width="${w}" height="${hh}"/></clipPath></defs><g clip-path="url(#${id})" stroke="${c}" stroke-width="2.4">${L}</g><g transform="translate(0 ${hh + g}) scale(${s})" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round">${P}</g></svg>`
}

// 렌더 이미지를 미리 받아 둔다
export function preload() {
  for (const r of RENDERS) if (r) new Image().src = r
}

// 화면에 붙이기. 인트로 페이지는 미리 불러 두었다가 인트로가 끝날 때 부른다 (흰 화면 번쩍임 방지)
export function mount() {
const app = document.getElementById("app")!
// 인트로(LAST SIGNAL)를 처음부터 다시 보기
const REPLAY_URL = "../signal/"

app.innerHTML = `
  <header class="top"><div class="wrap">
    <a class="logo wide" href="#">TILT MONO</a>
    <nav>
      <a class="menu" href="#origin">ORIGIN</a>
      <a class="menu" href="#codebook">CODEBOOK</a>
      <a class="menu" href="${REPLAY_URL}">REPLAY SIGNAL</a>
      <a class="btn" href="${RECORDS_URL}">기록 열기</a>
    </nav>
  </div></header>

  <section class="hero">
    ${RENDERS.map((src, i) => src
      ? `<div class="slide" style="background-image:url(${src})"></div>`
      : `<div class="slide empty"><span>RENDER 0${i + 1}</span></div>`).join("")}
    <div class="copy"><div class="wrap">
      <div class="count"><div class="n wide"></div><div class="bars">${RENDERS.map((_, i) => `<button type="button" aria-label="렌더 0${i + 1} 보기"><i></i></button>`).join("")}</div></div>
    </div></div>
  </section>

  <div class="wrap intro">
    <h1 class="wide">TILT MONO</h1>
    <div class="kw">
      ${KEYWORDS.map(([n, w, d]) => `<div><div class="head">${num(n, 18)}<span class="word wide">${w}</span></div><p>${phrase(d)}</p></div>`).join("")}
    </div>
  </div>

  <section class="wrap origin" id="origin">
    <h2 class="wide">ORIGIN</h2>
    <div class="og-body">
      ${ORIGIN.map(([h, t]) => `<div class="rv"><h3>${h}</h3><p>${phrase(t)}</p></div>`).join("")}
    </div>
  </section>

  ${codebook(num)}

  <div class="wrap next">
    <div class="glass panel">
      <div style="padding-bottom:48px">
        <div class="tag">RECEIVER</div>
        <h2>기록 열기</h2>
        <p>각도를 맞춰 주세요.<br>제가 본 것들을 보여 드릴게요.</p>
        <a class="btn" href="${RECORDS_URL}">기록 열기</a>
      </div>
      <div class="shot" style="background-image:url(${control})"></div>
    </div>
  </div>

  <footer><div class="wrap">
    <span>TILT MONO  디자인프로토타입핑 2026</span>
    <a class="replay wide" href="${REPLAY_URL}">REPLAY SIGNAL</a>
    <a class="gh" href="https://github.com/LynnLee22/designproto" target="_blank" rel="noopener">github.com/LynnLee22/designproto</a>
  </div></footer>`

// 슬라이드: 8초마다 다음 장으로. 지나간 장이 먼저 빠르게 사라지고, 새 장은 0.45초 뒤 서서히 나타난다
// 보이는 동안에는 살짝 확대된 상태에서 아주 천천히 원래 크기로 돌아온다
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
  timer = window.setInterval(() => show((cur + 1) % slides.length), 8000)
}
bars.forEach((b, k) => b.addEventListener("click", () => { if (k !== cur) show(k); restart() }))
show(0)
restart()
bindCodebook(app)
lowerForSite()

// ORIGIN 세 문단: 화면에 들어오면 아래에서 스르륵 올라오며 나타남 (한 번만)
const reveal = new IntersectionObserver((list) => {
  let k = 0
  for (const e of list) {
    if (!e.isIntersecting) continue
    const el = e.target as HTMLElement
    el.style.transitionDelay = `${k++ * 180}ms` // 같이 들어오면 위에서부터 차례로
    el.classList.add("in")
    reveal.unobserve(el)
  }
}, { threshold: 0.35, rootMargin: "0px 0px -8% 0px" })
app.querySelectorAll(".rv").forEach((el) => reveal.observe(el))
app.querySelector(".top nav")!.prepend(musicButton("sound"))
app.classList.add("in") // 검은 화면에서 서서히 나타남
}
