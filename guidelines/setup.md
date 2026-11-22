# Setup

## 스택

- React 19 + TypeScript + Vite + Tailwind CSS v4 (Figma Make 기본 구조). shadcn 등 UI 라이브러리는 쓰지 않는다.
- `@supabase/supabase-js` v2.
- 다이얼, 그래프는 SVG, 입자 천체는 `<canvas>` 2D로 직접 그린다(라이브러리 없음). 점 수가 많으므로 매 프레임 `requestAnimationFrame` 한 번에 그린다.

## 스타일 파일

- 전역 스타일은 `styles/globals.css`(`src/main.tsx`에서 import). 내용은 `styles.md`의 CSS를 그대로 쓴다.
- `src/index.css`는 Tailwind import만 둔다.
- 폰트: Pretendard는 `public/fonts/`의 woff2, Doto, Michroma는 Google Fonts.

## 파일 구조

```
src/
  product.ts            // PRODUCT 슬롯, DEVICE_ID, 각도, 밝기 상수와 함수
  planets.ts            // 천체 30개 데이터 + 오늘의 천체
  lib/supabase.ts       // createClient
  lib/device.ts         // connectSensor, disconnectSensor (시그니처 유지)
  lib/particles.ts      // 입자 생성(구체, 먼지 고리, 먼지, 흩어짐)과 상태 보간
  components/
    ProductHeader.tsx
    TodayTarget.tsx
    CelestialOrb.tsx    // canvas, Dust ↔ Star
    PlanetHUD.tsx       // 찾은 상태 디테일
    Telemetry.tsx      // 텔레메트리 그래프 (SVG)
    ArcDial.tsx         // 원호 다이얼 (SVG)
    ConnectionControl.tsx
  App.tsx               // AppShell + 상태
styles/globals.css
```

기존 `SensorMoon`, `SensorChart`, `PowerToggle` 컴포넌트는 새 컴포넌트로 대체한다(문서는 `_backup/components_old/`로 옮겨 둠).

## product.ts

```ts
export const PRODUCT = {
  name: "Tilt MONO",
  concept: "인터스텔라 TARS에서 온, 기울이면 켜지는 조명",
  description:
    "램프를 기울이면 먼지가 모여 천체가 되고, 지나치면 다시 먼지로 흩어집니다. 기울일수록 램프와 화면이 함께 밝아집니다.",
}
export const DEVICE_ID = "lamp-01"

// 아두이노 tilt_lamp_final.ino와 같은 값
export const DEAD_DEG = 3
export const FULL_DEG = 45
export const ANGLE_MIN = -45
export const ANGLE_MAX = 45
export const MAX_POINTS = 240 // 약 60초 (0.25초 간격)
export const POLL_MS = 250

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

// 램프 PWM 255, t² 와 같은 곡선. 음수 각도도 크기로 계산
export function getLightLevel(angle: number) {
  const t = clamp((Math.abs(angle) - DEAD_DEG) / (FULL_DEG - DEAD_DEG), 0, 1)
  return t * t
}
```

## planets.ts

천체는 색이 아니라 입자 형태로 구분한다. 색은 모두 같은 스펙트럼(잉크 점 + 핫 오렌지, 모스 색 번짐).

```ts
export type RingSpec = {
  rx: number      // 가로 반지름 (천체 반지름 배수, 예 1.78)
  ry: number      // 세로 반지름 배수 (예 0.34)
  rotate: number  // 기울기 (도)
  thickness: number // 기본 두께 (예 0.07), 위치마다 들쭉날쭉
  density: number   // 점 개수 비율 (0~1)
}

export type Planet = {
  id: string
  name: string        // 영문 이름 (title-wide), 예 "MILLER"
  nameKo: string      // 한글 이름
  note: string        // 짧은 설명, 예 "1 hour = 7 years"
  description: [string, string] // 모바일 정보 화면 설명 두 줄
  angle: number       // 나타나는 중심 각도 (-42, -30, -18, -6, 6, 18, 30, 42)
  particles: number   // 점 개수 (모바일 기준 3000~8000)
  holes: number       // 표면 구멍 정도 (-0.4 빽빽 ~ 0.1 듬성)
  shape: "sphere" | "oblate" | "shard" | "dust"  // 기본 형태
  rings: RingSpec[]   // 0~3개
  spin: number        // 한 바퀴 초 (예 20)
}

export const PLANETS: Planet[] = [
  {
    id: "miller", name: "MILLER", nameKo: "밀러 행성", note: "1 hour = 7 years",
    description: ["가르강튀아를 도는 바다 행성", "이곳의 1시간은 지구의 7년"],
    angle: 23.4, particles: 7000, holes: -0.15, shape: "sphere",
    rings: [
      { rx: 1.78, ry: 0.34, rotate: -22, thickness: 0.07, density: 1 },
      { rx: 1.56, ry: 0.6, rotate: 38, thickness: 0.04, density: 0.5 },
      { rx: 1.7, ry: 0.2, rotate: 74, thickness: 0.035, density: 0.38 },
    ],
    spin: 20,
  },
  // 나머지 7개는 같은 형식으로 추가 (EARTH, SATURN, WORMHOLE, MANN, GARGANTUA, TESSERACT, EDMUNDS)
]

export const TODAY_TARGET_ID = "miller"
export const PLANET_HALF_WINDOW = 0.1 // 중심 ±0.1°에서 완전히 나타남
export const PLANET_GATHER_RANGE = 3 // 중심 ±3°부터 먼지가 모이기 시작
```

## Supabase

URL과 anon 키는 프로젝트 루트 `.env`의 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`에서 읽는다.

```ts
import { createClient } from "@supabase/supabase-js"
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
export const db = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null
```

### 센서 테이블 (`upload.py`와 공유, 변경 없음)

```sql
create table "Reading" (
  id bigint generated always as identity primary key,
  value double precision not null,
  created_at timestamptz not null default now()
);
```

`value`는 기울기 각도(도). 부호가 있으면 좌(−)/우(+), 없으면 0 이상.

### lib/device.ts — 시그니처 유지

```ts
type Reading = { id: number; value: number; created_at: string }
type Status = "disconnected" | "connecting" | "connected" | "error"

// 최근 MAX_POINTS개를 불러온 뒤 POLL_MS(250ms)마다 더 큰 id의 행을 조회
connectSensor(opts: {
  onInit: (rows: Reading[]) => void
  onReading: (row: Reading) => void
  onStatus: (s: Status) => void
}): Promise<void>
disconnectSensor(): Promise<void>
setLedPower(on: boolean): Promise<boolean> // 나중에 실제 제어용, 화면에서 호출하지 않음
loadPower(): Promise<boolean>
```

조회 간격은 1초에서 250ms로 줄인다(목표 각도를 맞추는 인터랙션이라 반응이 빨라야 함).

## 앱 상태 (App.tsx)

```ts
const [status, setStatus] = useState<Status>("disconnected")
const [readings, setReadings] = useState<Reading[]>([])
const angle = readings.at(-1)?.value          // 원래 값 (부호 포함 가능)
const displayAngle                            // 지수 평활 0.3 적용, 소수 첫째 자리
const level = angle === undefined ? 0 : getLightLevel(angle)
const angularSpeed                            // 최근 두 값 차이 / 시간, 먼지 휘몰아침 세기
const nearest                                 // |angle|에 가장 가까운 Planet
const phase                                   // "dust" | "gather" | "star" | "scatter"
const found                                   // 오늘의 천체 목표 ±0.1° 안에서 1.5초 유지
```

## 아두이노 (선택: 좌우 방향 보내기)

지금 `tilt_lamp_final.ino`는 `acos`로 각도 크기만 계산해서 항상 0 이상이다. 다이얼을 좌우로 쓰려면, 기준 자세와 현재 중력 방향의 외적에서 회전축 방향 성분의 부호를 구해 각도에 곱해 보내면 된다. 램프 밝기 계산은 지금처럼 크기만 쓴다. 이 변경은 UI 디버깅 단계에서 따로 한다.

## 업로더

`python upload.py --port /dev/cu.usbmodemXXXX`로 별도 실행. 9600 baud 시리얼 한 줄을 숫자로 읽어 `Reading`에 `{ value }`로 넣는다.

주의: `upload.py`의 `parse_value`는 줄 전체가 숫자이거나, **줄 맨 끝에 있는 숫자**를 값으로 읽는다. `tilt_lamp_final.ino`는 `각도 23.4  밝기 59  읽기실패누적 0`처럼 출력해서, 이대로면 마지막 숫자(읽기 실패 횟수)가 저장된다. 웹앱과 연결할 때는 아두이노가 한 줄에 각도만 출력하도록(`Serial.println(angleF, 1);`) 바꾸거나, `parse_value`가 "각도" 뒤의 숫자를 읽도록 고친다.
