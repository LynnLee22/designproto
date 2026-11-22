# Tilt MONO Design System

이 문서는 Tilt MONO 랜딩 페이지의 디자인 언어를 정리한 문서다. 모든 값은 [styles/globals.css](../styles/globals.css)에 정의된 CSS 변수로 관리하며, UI는 이 토큰을 그대로 사용한다.

## 1. 디자인 원칙

- 검은 배경 위에 텍스트를 바로 배치한다.
- 카드형 박스, 장식용 테두리, 둥근 사각 프레임을 사용하지 않는다.
- 텍스트는 글자로 상태를 표현하고, 색만으로 의미를 전달하지 않는다.
- 섹션 제목은 반복하지 않고, 컨트롤 이름만 사용한다.
- 밝기/상태/연결 상태는 텍스트와 아이콘, 점으로 표시한다.
- 센서 오브제는 원형이며, 노출되는 채움은 기울기 값에 비례해 조절한다.
- 모든 요소는 여백으로 구분하고, 장식선이나 그라데이션은 최소화한다.

## 2. Color tokens

### Core palette

| Token | Value | Usage |
| --- | --- | --- |
| `--color-surface` | #000000 | 페이지 배경 |
| `--color-ink` | #EEF0F3 | 기본 텍스트 |
| `--color-ink-muted` | #9A9EA7 | 보조 텍스트, 축, 미니멀 상태 문구 |
| `--color-line` | #2A2D33 | 차트 격자, 게이지 눈금 |
| `--color-brand` | #C9CDD2 | 메인 브랜드 색, 차트 선, 버튼, 포커스 |
| `--color-on-brand` | #000000 | 브랜드 배경 위 텍스트 |
| `--color-off` | #5D6169 | 비활성/연결 안 됨 상태 |
| `--color-status-success` | #4CC38A | 연결 성공 상태 |
| `--color-danger` | #F97066 | 오류 상태 |
| `--color-moon-glow` | #FFE9C4 | 원형 오브제의 부드러운 glow |

### Compatibility aliases

기존 코드와의 호환을 위해 아래 값도 유지한다.

- `--brand` = `--color-brand`
- `--on-brand` = `--color-on-brand`
- `--surface` = `--color-surface`
- `--ink` = `--color-ink`
- `--ink-muted` = `--color-ink-muted`
- `--line` = `--color-line`
- `--off` = `--color-off`
- `--status-on` = `--color-status-success`
- `--danger` = `--color-danger`

## 3. Typography

### Font stack

- Sans: Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif
- Display: IBM Plex Mono, Pretendard, monospace

### Type scale

| Name | Font | Size | Weight | Usage |
| --- | --- | --- | --- | --- |
| display | Pretendard | 40px / mobile 24px | 700 | 제품 이름 |
| value | IBM Plex Mono | 48px | 600 | 센서 값 |
| body | Pretendard | 16px | 400 | 설명 문구 |
| label | Pretendard | 14px | 500 | 컨트롤 이름, 상태 |
| caption | Pretendard | 12px | 400 | 보조 텍스트, 단위 |

### Rules

- 자간과 행간은 기본 폰트값을 유지한다.
- 대문자 라벨은 사용하지 않는다.
- 숫자는 tabular-nums를 사용해 정렬을 유지한다.

## 4. Spacing and layout

Spacing tokens

- `--space-1`: 4px
- `--space-2`: 8px
- `--space-3`: 12px
- `--space-4`: 16px
- `--space-6`: 24px
- `--space-8`: 32px
- `--space-12`: 48px

### Layout rules

- 페이지는 최대 폭 1120px, 중앙 정렬
- 모바일 기준 좌우 16px, 상하 32px
- 웹 기준 좌우 32px, 상하 48px
- 섹션 간 간격은 32px~48px
- 컨트롤 행 간 간격은 24px

## 5. Shape and interaction

- 사각형 요소의 radius는 0px
- 버튼은 최소 터치 영역 44px
- 상태 점은 8x8 정사각형
- 센서 오브제는 원형이며, 흐릿한 흰색 glow를 가짐
- 연결 상태를 글자로 표시하고, 색으로만 구분하지 않는다.

## 6. States

### Sensor state

- 연결 안 됨: 텍스트로 표시, 회색 상태 점
- 연결됨: 텍스트와 초록 상태 점
- 오류: 텍스트와 빨간 상태 점

### Light state

- 0°: 꺼짐
- 0~45°: 밝기 비례로 증가
- 45° 이상: 최대 밝기

## 7. Responsive behavior

- 768px 미만: 1열 레이아웃
- 768px 이상: 컨트롤과 차트 2열 레이아웃
- 모바일에서도 세로 스크롤 없이 안정적으로 배치

## 8. Usage notes

- 실제 제품 슬롯 값은 [src/product.ts](../src/product.ts)에서 관리한다.
- 색상과 글꼴은 [styles/globals.css](../styles/globals.css)에서 일괄 수정한다.
- 재사용 가능한 UI는 CSS 변수와 레이아웃 토큰을 우선 사용한다.

이 문서는 Figma에서 디자인 시스템 문서로 옮길 때 그대로 활용할 수 있는 구조를 갖추고 있다.
