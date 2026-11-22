# TodayTarget

오늘의 천체와 목표 각도. 역방향 인터랙션의 시작점.

- 한 줄: 왼쪽 `t-label-en` "TODAY", 그 옆 천체 영문 이름 `t-title-wide`(예: MILLER), 오른쪽 목표 각도 `t-value` (예: 23.4°)
- 아래 `t-caption`: 한글 이름과 짧은 설명 (예: 밀러 행성, 1시간이 7년)
- 현재 각도와의 차이를 글자로: "목표까지 +3.2°" / "거의 다 왔어요" (±1° 안) / "찾았어요" (found)
- 찾았을 때: 목표 각도 숫자 색 `--signal`, 한 번만 `--motion-reveal`로 빛 번짐
- 데이터: `PLANETS.find(p => p.id === TODAY_TARGET_ID)`
- 바탕 위에 바로 놓는다(패널 없음)
