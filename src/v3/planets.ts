// v3 (LAST SIGNAL) 전용 천체 문구: TARS 가 남긴 기록처럼. 기존 사이트와 v2 는 ../planets 의 문구를 그대로 쓴다
import { PLANETS as BASE, type Planet, type PlanetKind } from "../planets"
export * from "../planets"

const TEXT: Record<PlanetKind, Pick<Planet, "note" | "description">> = {
  earth: { note: "departure", description: ["모래폭풍이 하늘을 덮은 행성", "우리가 떠나온 곳"] },
  saturn: { note: "ring count: many", description: ["아름답다는 말은 기록에 없음", "대신 사진을 남김"] },
  wormhole: { note: "do not panic", description: ["통과 중 흔들림은 정상 범위", "아마도"] },
  miller: { note: "time runs slow here", description: ["이곳의 한 시간은 지구의 7년", "신호가 늦게 도착하는 곳"] },
  mann: { note: "a false signal", description: ["희망적인 데이터가 계속 왔다", "모두 거짓으로 보낸 신호"] },
  gargantua: { note: "100 million suns", description: ["태양 1억 개 질량의 블랙홀", "빛마저 휘어 도는 곳"] },
  tesseract: { note: "quantum data sent", description: ["모스 부호로 변환 완료", "받았기를 바람"] },
  edmunds: { note: "atmosphere: breathable", description: ["생존 확률 갱신", "착륙을 추천함"] },
}

export const PLANETS: Planet[] = BASE.map((p) => ({ ...p, ...TEXT[p.id] }))
export const getPlanet = (id: PlanetKind) => PLANETS.find((p) => p.id === id)!
export function nearestPlanet(angle: number) {
  let best = PLANETS[0]
  for (const p of PLANETS) if (Math.abs(p.angle - angle) < Math.abs(best.angle - angle)) best = p
  return best
}
