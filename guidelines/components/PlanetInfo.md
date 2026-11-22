# PlanetInfo (모바일 탭 상태)

모바일에서 천체 패널을 누르면 같은 패널 안의 내용이 천체 대신 정보로 바뀐다. 다시 누르면 천체로 돌아온다. 웹은 데이터가 항상 보이므로 쓰지 않는다.

- 전환: 천체 입자가 흩어지며(`--motion-swap` 400ms) 정보가 나타난다. 돌아갈 때는 반대로
- 오른쪽 위: 작은 천체 썸네일(지름 약 70, 같은 입자 그림)
- 왼쪽 위: 영문 이름 `title-wide` 26 (예: MILLER), 아래 한글 이름 Pretendard Bold 16 (예: 밀러 행성)
- 설명 2줄, 한 줄에 한 문장, 쉼표 없이: Pretendard 13 `--moss` (예: 가르강튀아를 도는 바다 행성 / 이곳의 1시간은 지구의 7년)
- 구분선 1px 흰색 8%
- 데이터 2 × 2: 기울기 / 입자 개수 / 고리 밀도 / 떨어진 거리. 각 칸은 라벨(`t-label-ko`, Pretendard Medium), 눈금형 미터(20칸), 값(Michroma 20)
- 아래 가운데 `t-label-en` "TAP TO RETURN"
- 데이터 출처: `planets.ts`의 `name`, `nameKo`, `note`(설명 두 줄은 `description: [string, string]`로 추가)
