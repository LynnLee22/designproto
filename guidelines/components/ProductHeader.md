# ProductHeader

화면 최상단. `PRODUCT`에서 제품 이름과 컨셉을 읽는다.

- 이름: Michroma, 모바일 22 / 웹 28, 대문자, 자간 0.08em, `--ink` (예: TILT MONO)
- 컨셉: `t-label`(Pretendard 500 13) `--moss`, 이름 아래 `--space-1`
- 설명은 첫 화면에 보여 주지 않고 `aria-describedby`나 페이지 아래쪽 소개에만 쓴다(첫 화면은 천체에 집중)
- LIVE 같은 연결 상태 라벨은 두지 않는다. 연결 상태는 센서 버튼이 보여 준다
- 바탕 위에 바로 놓는다(패널 없음). `document.title = PRODUCT.name`
