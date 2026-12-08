// v3 번호 숫자 (SVG). 천체 번호, 도감 카드 번호에 쓴다
// 레퍼런스(기체 옆면 07) 그대로: 둥근 모서리 직사각형 뼈대의 한 줄 굵기 숫자, 0 은 사선이 들어간 0
// 한 글자 칸 52 × 72, 획 굵기 8, 모서리 반지름 8
const W = 52, H = 72, S = 8

const GLYPH: Record<string, string> = {
  "0": "M12 4 H40 A8 8 0 0 1 48 12 V60 A8 8 0 0 1 40 68 H12 A8 8 0 0 1 4 60 V12 A8 8 0 0 1 12 4 Z M7 8 L45 64",
  "1": "M12 14 L26 4 V68",
  "2": "M4 12 A8 8 0 0 1 12 4 H40 A8 8 0 0 1 48 12 V28 A8 8 0 0 1 40 36 H12 A8 8 0 0 0 4 44 V68 H48",
  "3": "M4 4 H40 A8 8 0 0 1 48 12 V28 A8 8 0 0 1 40 36 H16 M40 36 A8 8 0 0 1 48 44 V60 A8 8 0 0 1 40 68 H4",
  "4": "M4 4 V36 A8 8 0 0 0 12 44 H48 M38 4 V68",
  "5": "M48 4 H4 V36 H40 A8 8 0 0 1 48 44 V60 A8 8 0 0 1 40 68 H4",
  "6": "M46 4 H12 A8 8 0 0 0 4 12 V60 A8 8 0 0 0 12 68 H40 A8 8 0 0 0 48 60 V44 A8 8 0 0 0 40 36 H4",
  "7": "M4 4 H40 A8 8 0 0 1 48 12 V18 L24 44 V68",
  "8": "M12 4 H40 A8 8 0 0 1 48 12 V60 A8 8 0 0 1 40 68 H12 A8 8 0 0 1 4 60 V12 A8 8 0 0 1 12 4 Z M4 36 H48",
  "9": "M48 36 H12 A8 8 0 0 1 4 28 V12 A8 8 0 0 1 12 4 H40 A8 8 0 0 1 48 12 V60 A8 8 0 0 1 40 68 H6",
}

export function Stencil({ text, height = 72, color = "currentColor", gap = 10 }: { text: string; height?: number; color?: string; gap?: number }) {
  const chars = text.split("").filter((c) => GLYPH[c])
  const vw = chars.length * W + (chars.length - 1) * gap
  return (
    <svg viewBox={`0 0 ${vw} ${H}`} height={height} width={(height * vw) / H} aria-label={text} role="img" style={{ display: "block", overflow: "visible" }}>
      <g fill="none" stroke={color} strokeWidth={S} strokeLinejoin="round">
        {chars.map((c, i) => <path key={i} d={GLYPH[c]} transform={`translate(${i * (W + gap)} 0)`} />)}
      </g>
    </svg>
  )
}

// 숫자 위 사선 줄무늬 블록 (레퍼런스처럼 굵은 사선, 숫자와 같은 폭)
export function Hatch({ w, h = 10, color = "var(--ink)", opacity = 0.9, line = 2.4, pitch = 6.5 }: { w: number | string; h?: number; color?: string; opacity?: number; line?: number; pitch?: number }) {
  return <div aria-hidden="true" style={{ width: w, height: h, opacity, background: `repeating-linear-gradient(45deg, ${color} 0 ${line}px, transparent ${line}px ${pitch}px)` }} />
}

// 줄무늬 블록 + 번호를 한 묶음으로. 오른쪽 정렬, 줄무늬 폭은 번호 폭과 같다
export function NumBlock({ text, height, hatch = 0.2, gap = 10, color = "currentColor" }: { text: string; height: number; hatch?: number; gap?: number; color?: string }) {
  const n = text.length
  const w = (height * (n * W + (n - 1) * gap)) / H
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: Math.round(height * 0.16), color }}>
      <Hatch w={w} h={Math.round(height * hatch)} color="currentColor" opacity={1} />
      <Stencil text={text} height={height} gap={gap} />
    </div>
  )
}
