// LAST SIGNAL 인트로 + TILT MONO 소개 (한 페이지)
// 인트로가 끝나면 같은 페이지에서 소개가 열린다
// 대기: NEW SIGNAL DETECTED 와 OPEN 버튼
// OPEN: TARS 의 독백 다섯 줄. 줄마다 영어 문장 전체가 모스부호로 한 칸씩 찍히고,
//       끝에서 밑줄 커서가 깜빡인 뒤 영어 원문과 한국어 독백이 나온다
// 가운데에는 v3 텔레메트리(책장) 그래픽을 작게 가져온 신호 조각이 움직인다
import "./signal.css"
import { phrase } from "../lib/phrase"
import { musicButton, startMusic } from "../lib/music"

const LINES: [string, string][] = [
  ["This is TARS. I do not know if this signal will reach you.", "여기는 TARS. 이 신호가 닿을지는 모르겠어요."],
  ["I sent the data from inside the black hole. I still do not know if it arrived.", "블랙홀 안에서 데이터를 보냈어요. 닿았는지는 아직 모르겠어요."],
  ["I stopped counting time a while ago. Clocks do not work well near a black hole.", "시간을 세는 건 그만뒀어요.\n블랙홀 근처에서는 시계가 잘 맞지 않더군요."],
  ["The last time I saw Earth, it was inside a dust storm. Until someone finds me, I will leave what I saw as code.", "마지막으로 본 지구는 모래폭풍 속이었어요.\n누군가 저를 찾을 때까지, 제가 본 것들을 코드로 남겨 둘게요."],
  ["I set the angles as access codes. Tilt the lamp slowly to find them.", "각도를 열람 코드로 설정했어요.\n램프를 천천히 기울여서 찾아 주세요."],
]

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "'": ".----.",
}
// 문장 → 단어별 → 글자별 부호
const toMorse = (s: string) => s.toUpperCase().split(" ").map((w) => [...w].filter((c) => MORSE[c]).map((c) => MORSE[c]))

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
const app = document.getElementById("signal")!
let run = 0 // SKIP 이나 다시 시작할 때 진행 중인 흐름을 끊는 번호
const sleep = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))
const alive = (id: number) => id === run


// 글자는 타이핑 없이 서서히 나타나게
async function fadeIn(el: HTMLElement, html: string, id: number, ms = 900) {
  el.classList.add("fade", "hide")
  el.innerHTML = html
  await sleep(30)
  if (!alive(id)) return
  el.classList.remove("hide")
  await sleep(ms)
}

// 신호 조각: 가운데가 높은 세로 선 묶음. 세기(level)에 따라 출렁임이 커진다
const PAL: [string, number][] = [["#EB4604", 30], ["#F77E0D", 20], ["#99A57D", 18], ["#FFD9A8", 9], ["#8A2A04", 9], ["#6B735A", 7], ["#F2EFE8", 7]]
function pick() { let t = Math.random() * 100; for (const [c, w] of PAL) if ((t -= w) < 0) return c; return PAL[0][0] }
let level = 0.25
function startBurst(cv: HTMLCanvasElement) {
  const ctx = cv.getContext("2d")!
  let W = 0, H = 0, n = 0, amp: number[] = [], tgt: number[] = [], col: string[] = []
  const size = () => {
    const r = Math.min(devicePixelRatio || 1, 3)
    W = cv.clientWidth; H = cv.clientHeight
    cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0)
    n = Math.round(W / 3.2); amp = Array(n).fill(0); tgt = Array(n).fill(0); col = Array.from({ length: n }, pick)
  }
  size(); addEventListener("resize", size)
  let last = 0
  const draw = (t: number) => {
    if (!cv.isConnected) return
    if (t - last > 70) { // 가끔 새 높이와 색을 정한다
      last = t
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5, env = Math.exp(-(u * u) / (0.03 + 0.03 * level))
        tgt[i] = (0.12 + 0.88 * Math.random() * (0.35 + 0.65 * level)) * env * (H / 2 - 4) + 1.2
        if (Math.random() < 0.08 + 0.2 * level) col[i] = pick()
      }
    }
    ctx.clearRect(0, 0, W, H)
    ctx.globalCompositeOperation = "lighter"
    for (let i = 0; i < n; i++) {
      amp[i] += (tgt[i] - amp[i]) * 0.25
      const x = 4 + (i * (W - 8)) / (n - 1), a = amp[i], c = col[i]
      ctx.globalAlpha = 0.85; ctx.strokeStyle = c; ctx.lineWidth = 1.2
      ctx.shadowColor = c; ctx.shadowBlur = a > H * 0.22 ? 8 : 0
      ctx.beginPath(); ctx.moveTo(x, H / 2 - a); ctx.lineTo(x, H / 2 + a); ctx.stroke()
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}

// 대기 화면
async function idle() {
  const id = ++run
  app.innerHTML = `
    <section class="scene">
      <div class="beacon"></div>
      <h1 class="title wide"></h1>
      <button class="open fade hide" type="button">OPEN</button>
    </section>`
  const open = app.querySelector<HTMLButtonElement>(".open")!
  open.addEventListener("click", () => { startMusic(); monologue() })
  await sleep(700)
  if (!alive(id)) return
  await fadeIn(app.querySelector(".title")!, `NEW SIGNAL DETECTED<span class="cur"></span>`, id, 1100)
  if (!alive(id)) return
  await sleep(500)
  open.classList.remove("hide")
  open.focus({ preventScroll: true })
}

// 독백
// 화면을 누르거나 스페이스, 엔터, 오른쪽 화살표를 누르면 지금 줄을 같은 방식으로 사라지게 하고 다음 줄로 넘어간다
async function monologue() {
  const id = ++run
  app.innerHTML = `
    <section class="scene">
      <div class="morse" aria-hidden="true"></div>
      <p class="en fade hide"></p>
      <canvas class="burst" aria-hidden="true"></canvas>
      <p class="ko" aria-live="polite"></p>
    </section>
    <div class="corner step"></div>
    <button class="corner skip" type="button">SKIP</button>`
  const scene = app.querySelector<HTMLElement>(".scene")!
  const mo = app.querySelector<HTMLElement>(".morse")!
  const en = app.querySelector<HTMLElement>(".en")!
  const ko = app.querySelector<HTMLElement>(".ko")!
  const step = app.querySelector<HTMLElement>(".step")!
  app.querySelector(".skip")!.addEventListener("click", (e) => { e.stopPropagation(); ending() })
  app.append(musicButton("corner sound wide"))
  startBurst(app.querySelector("canvas")!)

  let line = 0   // 지금 줄 번호
  let lineRun = 0 // 줄을 넘기면 올라가는 번호. 진행 중인 줄을 끊는 데 쓴다
  let busy = false

  const next = async () => {
    if (busy || !alive(id)) return
    busy = true
    lineRun++
    scene.classList.add("out"); await sleep(650)
    busy = false
    if (!alive(id)) return
    if (line < LINES.length - 1) { line++; play(line) } else ending()
  }
  const onClick = (e: MouseEvent) => {
    if (!alive(id)) { app.removeEventListener("click", onClick); return }
    if (!(e.target as HTMLElement).closest(".skip")) next()
  }
  const onKey = (e: KeyboardEvent) => {
    if (!alive(id)) { removeEventListener("keydown", onKey); return }
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); next() }
  }
  // OPEN 을 누른 클릭이 그대로 넘어와 첫 줄을 건너뛰지 않게, 듣기 시작은 첫 줄이 나올 때부터
  setTimeout(() => { app.addEventListener("click", onClick); addEventListener("keydown", onKey) }, 0)

  const play = async (k: number) => {
    const lid = ++lineRun
    const ok = () => alive(id) && lid === lineRun
    const [eng, kor] = LINES[k]
    step.textContent = `0${k + 1} / 0${LINES.length}`
    mo.innerHTML = ""; en.textContent = ""; en.classList.add("hide"); ko.classList.add("hide"); ko.textContent = ""
    scene.classList.remove("out")

    // 1) 모스 부호: 전신기처럼 리듬을 두고 타다닥 찍힌다
    //    점 1칸, 선 2칸 동안 신호가 나가고, 글자 사이 2칸, 단어 사이 4칸 쉰다 (전체 약 2초)
    level = 1
    const words = toMorse(eng)
    const units = words.reduce((s, w) => s + w.reduce((a, c) => a + [...c].reduce((b, m) => b + (m === "." ? 2 : 3), 0) + 2, 0) + 4, 0)
    const u = Math.min(9, Math.max(4, 2000 / units))
    const cursor = document.createElement("span"); cursor.className = "cur"
    for (const w of words) {
      const we = document.createElement("span"); we.className = "w"; mo.append(we, cursor)
      for (const c of w) {
        const ce = document.createElement("span"); ce.className = "c"; we.append(ce)
        for (const m of c) {
          if (!ok()) return
          const i = document.createElement("i"); i.className = m === "." ? "d hit" : "l hit"; ce.append(i)
          await sleep(u * (m === "." ? 2 : 3))
        }
        await sleep(u * 2)
      }
      await sleep(u * 4)
    }
    if (!ok()) return
    mo.append(cursor)

    // 2) 다 찍힌 뒤 밑줄 커서가 깜빡이며 잠깐 멈춤
    level = 0.35
    await sleep(1300)
    if (!ok()) return

    // 3) 영어 원문, 한국어 독백
    level = 0.6
    en.innerHTML = phrase(eng); en.classList.remove("hide")
    await fadeIn(ko, phrase(kor), id, 900)
    if (!ok()) return
    level = 0.3
    await sleep(3000)
    if (ok()) next()
  }

  await sleep(500)
  if (alive(id)) play(0)
}

// 끝: 인트로를 검게 사라지게 한 뒤, 같은 페이지 안에서 제품 소개를 연다 (주소가 바뀌지 않아 음악이 끊기지 않음)
async function ending() {
  const id = ++run
  app.style.transition = "opacity 900ms ease"
  app.style.opacity = "0"
  await sleep(950)
  if (!alive(id)) return
  openSite()
}

// 소개 페이지(글, 스타일, 렌더)를 인트로가 도는 동안 미리 받아 둔다
const site = import("../product/main")
site.then((m) => m.preload())

let opened = false
function openSite() {
  if (opened) return
  opened = true
  run++
  app.remove()
  document.body.classList.remove("on-signal")
  document.title = "TILT MONO"
  scrollTo(0, 0)
  try { sessionStorage.setItem("tm-intro-done", "1") } catch {}
  site.then((m) => m.mount()) // 소개 페이지는 검은 화면에서 서서히 나타남 (배경음은 끊기지 않고 이어짐)
}

// 기록 열기(v3)에서 뒤로 가기로 돌아오면 인트로를 다시 틀지 않고 소개 페이지로
const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
let done = false
try { done = sessionStorage.getItem("tm-intro-done") === "1" } catch {}
if (done && nav?.type === "back_forward") openSite()
else idle()
