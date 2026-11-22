// Tilt MONO 기본 정보와 각도, 밝기 상수 (아두이노 tilt_lamp 코드와 같은 값)

export const PRODUCT = {
  name: "TILT MONO",
  concept: "인터스텔라 TARS에서 온, 기울이면 켜지는 조명",
}

export const DEVICE_ID = "lamp-01"

export const DEAD_DEG = 3 // 이 각도까지 램프 꺼짐
export const FULL_DEG = 45 // 이 각도에서 최대 밝기
export const ANGLE_MIN = -45
export const ANGLE_MAX = 45
export const MAX_POINTS = 240 // 약 60초 (0.25초 간격)
export const POLL_MS = 250

export const FOUND_RANGE = 0.1 // 중심 각도 ±0.1° 안이면 천체 완성
export const GATHER_RANGE = 3 // 중심 각도 ±3°부터 먼지가 모이기 시작
export const HOLD_MS = 1500 // 목표 각도에 머물러야 하는 시간

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// 램프 PWM 255 × t² 와 같은 곡선. 음수 각도도 크기로 계산
export function getLightLevel(angle: number) {
  const t = clamp((Math.abs(angle) - DEAD_DEG) / (FULL_DEG - DEAD_DEG), 0, 1)
  return t * t
}
