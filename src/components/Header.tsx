// 버튼 아이콘 (센서 연결, 0° 맞추기, 도감)

export function ParticleIcon({ size = 18 }: { size?: number }) {
  const dots = []
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 46) * (size / 2 - 1)
    dots.push(<circle key={i} cx={size / 2 + Math.cos(a) * r} cy={size / 2 + Math.sin(a) * r} r={size / 30} fill="currentColor" opacity={0.4 + 0.6 * (1 - r / (size / 2))} />)
  }
  return <svg width={size} height={size} aria-hidden="true">{dots}</svg>
}

export function ZeroIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <line x1="3" y1="9" x2="15" y2="9" stroke="#EB4604" strokeWidth="1.4" />
    </svg>
  )
}

export function DexIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
      {[[5, 5], [13, 5], [5, 13], [13, 13]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" />)}
    </svg>
  )
}
