# styles/globals.css 디자인 기준

`tokens.md`의 값을 CSS 변수로 옮긴 것이다. 실제 `styles/globals.css`는 이 내용을 그대로 쓴다. 천체 스펙트럼 색은 CSS가 아니라 `src/planets.ts` 데이터에 둔다.

```css
@import url("https://fonts.googleapis.com/css2?family=Doto:wght@700&family=Michroma&display=swap");

@font-face { font-family: "Pretendard"; src: url("/fonts/Pretendard-Regular.woff2") format("woff2"); font-weight: 400; font-display: swap; }
@font-face { font-family: "Pretendard"; src: url("/fonts/Pretendard-Medium.woff2") format("woff2"); font-weight: 500; font-display: swap; }
@font-face { font-family: "Pretendard"; src: url("/fonts/Pretendard-Bold.woff2") format("woff2"); font-weight: 700; font-display: swap; }

:root {
  /* UI palette: Moss, Hot Orange, Black */
  --void: #0a0a0a;
  --smoky: #100c0b;
  --night: #171614;
  --eerie: #1c1b17;
  --eerie-light: #282723;
  --ink: #f2efe8;
  --moss: #99a57d;
  --moss-dim: #6b735a;
  --signal: #eb4604;
  --on-signal: #000000;
  --glow: #f77e0d;
  --status-on: #4cc38a;
  --danger: #f97066;

  /* UI gradient: 차가움(꺼짐) → 따뜻함(켜짐). 다이얼, 텔레메트리 그래프 전용 */
  --gradient-ui: linear-gradient(90deg, var(--moss-dim), var(--moss) 35%, var(--glow) 75%, var(--signal));

  /* Font */
  --font-sans: Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
  --font-dot: "Doto", monospace;
  --font-wide: "Michroma", sans-serif;

  /* Spacing */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px;

  /* Motion */
  --motion-fast: 150ms ease-out;
  --motion-swap: 400ms ease-in-out;
  --motion-reveal: 800ms ease-in-out;
  --motion-loop: 4000ms ease-in-out;
  --hold-time: 1500ms;

  /* Semantic */
  --dial-tick-off: var(--eerie);
  --dial-needle: var(--ink);
  --target-marker: var(--signal);
  --orb-point: var(--ink);
  --orb-glow: var(--glow);
  --orbit-line: var(--eerie-light);
  --shelf-line-old: var(--moss-dim);
  --shelf-line-new: var(--signal);
  --panel: var(--night);

  color-scheme: dark;
}

body { margin: 0; background: var(--void); color: var(--ink); font-family: var(--font-sans); }
:focus-visible { outline: 2px solid var(--signal); outline-offset: 2px; }
button { border: 0; border-radius: 0; font: inherit; }

/* Type */
.t-display-num { font-family: var(--font-dot); font-size: 72px; font-weight: 700; font-variant-numeric: tabular-nums; }
.t-title-wide  { font-family: var(--font-wide); font-size: 20px; font-weight: 400; text-transform: uppercase; letter-spacing: 0.3em; }
.t-title       { font-size: 24px; font-weight: 700; }
.t-body        { font-size: 16px; font-weight: 400; }
.t-label       { font-size: 13px; font-weight: 500; color: var(--moss); }   /* 한글: Pretendard */
.t-caption     { font-size: 11px; font-weight: 400; color: var(--moss); }   /* 한글: Pretendard */
.t-label-en    { font-family: var(--font-wide); font-size: 11px; letter-spacing: 0.08em; color: var(--moss); }   /* 영문 라벨, 눈금 숫자 */
.t-label-ko    { font-family: var(--font-sans); font-weight: 500; font-size: 12px; color: var(--moss); }   /* 데이터 라벨 (기울기 / 입자 개수 / 고리 밀도 / 떨어진 거리) */
.t-value       { font-family: var(--font-wide); font-size: 18px; color: var(--ink); font-variant-numeric: tabular-nums; }   /* 데이터 값 */
@media (max-width: 767px) { .t-display-num { font-size: 56px; } }

/* Glass: 담백한 반투명 유리 패널 (배경 빛 덩어리 없음) */
.panel {
  background: linear-gradient(135deg, rgb(255 255 255 / 0.075), rgb(255 255 255 / 0.025));
  border: 1px solid rgb(255 255 255 / 0.12);
  border-radius: 14px;   /* 웹 모바일 공통 */
  backdrop-filter: blur(30px);
  -webkit-backdrop-filter: blur(30px);
}

/* Buttons: 알약형 */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 12px;
  min-height: 60px; padding: 0 28px 0 24px; border-radius: 999px; font-size: 17px; font-weight: 500;
}
.btn-primary {
  background: linear-gradient(90deg, #3a1a08 0%, var(--signal) 45%, #ffd9a8 100%);
  color: #140803;
  box-shadow: 0 8px 28px rgb(235 70 4 / 0.45), inset 0 1px 0 rgb(255 255 255 / 0.25);
}
.btn-secondary {
  background: linear-gradient(180deg, rgb(42 41 37 / 0.9), rgb(18 17 16 / 0.9));
  color: var(--ink);
  border: 1px solid rgb(255 255 255 / 0.12);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.08);
}
.btn-utility {
  width: 60px; min-height: 60px; padding: 0; border-radius: 50%;
  background: linear-gradient(180deg, #e9e5dd, #b9b4aa);
  color: var(--void);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.5);
}
.btn:disabled { opacity: 0.5; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```
