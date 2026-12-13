// 배경음: 인트로와 소개 페이지가 같은 오디오 하나를 이어서 쓴다
// 버튼 글자는 누를 때마다 MUTE 와 MUSIC 이 번갈아 바뀐다 (재생 중이면 MUTE, 꺼져 있으면 MUSIC)
// 음악을 빼려면 이 파일의 ENABLED 를 false 로 바꾸면 버튼도 함께 사라진다
import src from "../product/assets/music.mp3"

export const ENABLED = true
const VOLUME = 0.5 // 인트로 볼륨 (원음의 50%)
const SITE = 0.6  // 소개 화면으로 넘어가면 인트로 볼륨의 60% 로 줄임
let level = VOLUME
const KEY = "tm-muted"

let audio: HTMLAudioElement | null = null
let fadeTimer = 0
const buttons = new Set<HTMLButtonElement>()

const isMuted = () => { try { return sessionStorage.getItem(KEY) === "1" } catch { return false } }
const setMuted = (v: boolean) => { try { sessionStorage.setItem(KEY, v ? "1" : "0") } catch {} }
const playing = () => !!audio && !audio.paused

function render() {
  for (const b of buttons) {
    b.textContent = playing() ? "MUTE" : "MUSIC"
    b.setAttribute("aria-label", playing() ? "배경음 끄기" : "배경음 켜기")
  }
}

// 소리를 서서히 올리거나 내린다
function fadeTo(target: number, ms: number, done?: () => void) {
  if (!audio) return
  clearInterval(fadeTimer)
  const a = audio, from = a.volume, t0 = performance.now()
  fadeTimer = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms)
    a.volume = from + (target - from) * k
    if (k >= 1) { clearInterval(fadeTimer); done?.() }
  }, 30)
}

function play() {
  if (!audio) { audio = new Audio(src); audio.loop = true; /* 곡이 끝나면 처음부터 반복 */ audio.preload = "auto" }
  audio.volume = 0
  audio.play().then(() => { fadeTo(level, 2000); render() }).catch(() => render())
  render()
}
function stop() {
  if (!audio) return
  const a = audio
  fadeTo(0, 500, () => { a.pause(); render() })
  setTimeout(render, 520)
}

// 소개 화면으로 넘어갈 때 볼륨을 서서히 낮춘다 (꺼져 있어도 다음에 켤 때 이 볼륨으로)
export function lowerForSite() {
  level = VOLUME * SITE
  if (playing()) fadeTo(level, 1500)
}

// 사용자가 끈 적이 없으면 재생 (OPEN 클릭처럼 사용자가 누른 순간에 불러야 브라우저가 소리를 허락함)
export function startMusic() {
  if (!ENABLED || isMuted() || playing()) return
  play()
}

// 끄기 버튼 만들기
export function musicButton(className: string) {
  const b = document.createElement("button")
  b.type = "button"
  b.className = className
  b.hidden = !ENABLED
  b.addEventListener("click", (e) => {
    e.stopPropagation() // 인트로에서 화면 클릭(다음 줄)으로 넘어가지 않게
    if (playing()) { setMuted(true); stop() } else { setMuted(false); play() }
  })
  buttons.add(b)
  render()
  return b
}
