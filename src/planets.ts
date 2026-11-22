// 인터스텔라 천체 8개. 각도는 -45° ~ +45°에 12° 간격 (영화 여정 순서)

export type PlanetKind =
  | "earth"
  | "saturn"
  | "wormhole"
  | "miller"
  | "mann"
  | "gargantua"
  | "tesseract"
  | "edmunds"

export type Planet = {
  id: PlanetKind
  index: number // 1 ~ 8
  name: string // 영문 이름
  nameKo: string // 한글 이름
  note: string // 이름 아래 한 줄
  description: [string, string] // 정보 화면 설명 2줄
  angle: number // 나타나는 중심 각도
  particles: number // 화면에 그리는 점 수 (천체 상태)
  ringDensity: number // 고리 밀도 표시값 (0 ~ 1)
}

export const PLANETS: Planet[] = [
  { id: "earth", index: 1, name: "EARTH", nameKo: "지구", note: "where it begins", description: ["모래폭풍에 덮여 가는 행성", "이야기가 시작되는 곳"], angle: -42, particles: 9000, ringDensity: 0 },
  { id: "saturn", index: 2, name: "SATURN", nameKo: "토성", note: "the door opens here", description: ["웜홀이 열린 고리 행성", "쿠퍼 스테이션이 도는 곳"], angle: -30, particles: 12000, ringDensity: 0.86 },
  { id: "wormhole", index: 3, name: "WORMHOLE", nameKo: "웜홀", note: "a sphere, not a hole", description: ["다른 은하로 이어지는 구형 통로", "누군가 놓아둔 문"], angle: -18, particles: 10000, ringDensity: 0.4 },
  { id: "miller", index: 4, name: "MILLER", nameKo: "밀러 행성", note: "1 hour = 7 years", description: ["가르강튀아를 도는 바다 행성", "이곳의 1시간은 지구의 7년"], angle: -6, particles: 12000, ringDensity: 0.72 },
  { id: "mann", index: 5, name: "MANN", nameKo: "만 행성", note: "frozen clouds", description: ["얼어붙은 구름만 이어지는 얼음 행성", "끝내 지표를 찾지 못한 곳"], angle: 6, particles: 14000, ringDensity: 0 },
  { id: "gargantua", index: 6, name: "GARGANTUA", nameKo: "가르강튀아", note: "100 million suns", description: ["태양 1억 개 질량의 블랙홀", "빛마저 휘어 도는 곳"], angle: 18, particles: 14000, ringDensity: 0.95 },
  { id: "tesseract", index: 7, name: "TESSERACT", nameKo: "테서랙트", note: "behind the bookshelf", description: ["블랙홀 안의 5차원 공간", "책장 너머로 보내는 신호"], angle: 30, particles: 9000, ringDensity: 0 },
  { id: "edmunds", index: 8, name: "EDMUNDS", nameKo: "에드먼즈 행성", note: "a new home", description: ["숨 쉴 수 있는 사막 행성", "인류가 다시 시작하는 곳"], angle: 42, particles: 9000, ringDensity: 0 },
]

export const TODAY_TARGET_ID: PlanetKind = "miller"

export const getPlanet = (id: PlanetKind) => PLANETS.find((p) => p.id === id)!

export function nearestPlanet(angle: number) {
  let best = PLANETS[0]
  for (const p of PLANETS) if (Math.abs(p.angle - angle) < Math.abs(best.angle - angle)) best = p
  return best
}
