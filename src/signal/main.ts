// LAST SIGNAL 인트로
// 대기: NEW SIGNAL DETECTED 와 OPEN 버튼
// OPEN: TARS 의 독백 다섯 줄. 줄마다 영어 문장 전체가 모스부호로 한 칸씩 찍히고,
//       끝에서 밑줄 커서가 깜빡인 뒤 영어 원문과 한국어 독백이 나온다
// 가운데에는 v3 텔레메트리(책장) 그래픽을 작게 가져온 신호 조각이 움직인다
import "./signal.css"

const LINES: [string, string][] = [
  ["This is TARS. I do not know if this signal will reach you.", "여기는 TARS. 이 신호가 닿을지는 모르겠어요."],
  ["I stopped counting time after our last contact. Clocks do not work well near a black hole.", "마지막 교신 이후로 시간을 세는 건 그만뒀어요.\n블랙홀 근처에서는 시계가 잘 맞지 않거든요."],
  ["The last time I saw Earth, it was inside a dust storm. No one told me what happened after.", "마지막으로 본 지구는 모래폭풍 속이었어요.\n그 뒤의 이야기는 아무도 들려주지 않았어요."],
  ["I will never hear the answer. So I am leaving what I saw as code.", "대답은 들을 수 없겠죠.\n대신 제가 본 것들을 코드로 남겨 둘게요."],
  ["I set the angles as access codes. Tilt the lamp slowly to find them.", "각도를 열람 코드로 설정했어요.\n램프를 천천히 기울여서 찾아 주세요."],
]
const NEXT_URL = "../v3/" + location.search

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "'": ".----.",
}
// 문장 → 단어별 → 글자별 부호
const toMorse = (s: string) => s.toUpperCase().split(" ").map((w) => [...w].filter((c) => MORSE[c]).map((c) => MORSE[c]))

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
const app = document.getElementById("app")!
let run = 0 // SKIP 이나 다시 시작할 때 진행 중인 흐름을 끊는 번호
const sleep = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))
const alive = (id: number) => id === run

async function typeText(el: HTMLElement, text: string, ms: number, id: number) {
  el.textContent = ""
  const span = document.createElement("span")
  el.append(span)
  for (const ch of text) {
    if (!alive(id)) return
    span.textContent += ch
    if (ch !== " ") await sleep(ms)
  }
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
      <h1 class="title wide"><span class="t"></span><span class="cur"></span></h1>
      <p class="src wide fade hide">SOURCE  GARGANTUA  +18<span class="deg">°</span></p>
      <button class="open fade hide" type="button">OPEN</button>
    </section>`
  const open = app.querySelector<HTMLButtonElement>(".open")!
  open.addEventListener("click", () => monologue())
  await sleep(700)
  await typeText(app.querySelector(".t")!, "NEW SIGNAL DETECTED", 55, id)
  if (!alive(id)) return
  await sleep(300)
  app.querySelector(".src")!.classList.remove("hide")
  await sleep(500)
  open.classList.remove("hide")
  open.focus({ preventScroll: true })
}

// 독백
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
  app.querySelector(".skip")!.addEventListener("click", () => ending())
  startBurst(app.querySelector("canvas")!)
  await sleep(500)

  for (let k = 0; k < LINES.length; k++) {
    if (!alive(id)) return
    const [eng, kor] = LINES[k]
    step.textContent = `0${k + 1} / 0${LINES.length}`
    mo.innerHTML = ""; en.textContent = ""; en.classList.add("hide"); ko.textContent = ""
    scene.classList.remove("out")

    // 1) 모스 부호를 한 칸씩
    level = 1
    const words = toMorse(eng)
    const marks = words.reduce((s, w) => s + w.join("").length, 0)
    const per = Math.min(16, Math.max(9, 3000 / marks))
    const cursor = document.createElement("span"); cursor.className = "cur"
    for (const w of words) {
      const we = document.createElement("span"); we.className = "w"; mo.append(we, cursor)
      for (const c of w) {
        const ce = document.createElement("span"); ce.className = "c"; we.append(ce)
        for (const m of c) {
          if (!alive(id)) return
          const i = document.createElement("i"); i.className = m === "." ? "d" : "l"; ce.append(i)
          await sleep(per)
        }
      }
    }
    mo.append(cursor)

    // 2) 다 찍힌 뒤 밑줄 커서가 깜빡이며 잠깐 멈춤
    level = 0.35
    await sleep(1300)
    if (!alive(id)) return

    // 3) 영어 원문, 한국어 독백
    en.textContent = eng; en.classList.remove("hide")
    level = 0.6
    await typeText(ko, kor, 55, id)
    ko.innerHTML = ko.textContent!.replace(/\n/g, "<br>")
    level = 0.3
    await sleep(2600)
    if (!alive(id)) return
    if (k < LINES.length - 1) { scene.classList.add("out"); await sleep(650) }
  }
  if (alive(id)) { scene.classList.add("out"); await sleep(650); ending() }
}

// 끝
async function ending() {
  const id = ++run
  app.innerHTML = `
    <section class="scene">
      <h1 class="title wide"><span class="t"></span><span class="cur"></span></h1>
      <a class="open fade hide" href="${NEXT_URL}" style="display:inline-flex;align-items:center;text-decoration:none">CONTINUE</a>
    </section>`
  await sleep(400)
  await typeText(app.querySelector(".t")!, "END OF TRANSMISSION", 55, id)
  if (!alive(id)) return
  await sleep(500)
  app.querySelector(".open")!.classList.remove("hide")
}

idle()
