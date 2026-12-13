// 문장과 절 단위로 묶어서 줄바꿈이 단어나 절 중간에서 일어나지 않게 한다
// 각 덩어리를 inline-block 으로 감싸면 브라우저는 덩어리 사이에서만 줄을 바꾼다
//   \n : 항상 줄을 바꾸는 자리
//   |  : 화면이 좁을 때만 줄을 바꿀 수 있는 자리 (화면에는 띄어쓰기로 보임)
//   마침표, 쉼표 뒤도 줄을 바꿀 수 있는 자리
export function phrase(text: string) {
  return text
    .split("\n")
    .map((line) =>
      line
        .split(/\s*\|\s*|(?<=[.,?!])\s+/)
        .map((p) => `<span class="ph">${p}</span>`)
        .join(" "),
    )
    .join("<br>")
}
