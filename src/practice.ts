import { advanced } from "./advanced.ts";
// Durations in seconds. Change phases only at a phrase boundary.
export const courses = [
  { minutes: 5, warm: 60, solo: 90 },
  { minutes: 10, warm: 120, solo: 180 },
  { minutes: 15, warm: 180, solo: 300 },
];
export function coursePhase(index: number, remaining: number) {
  const plan = courses[index];
  return remaining > plan.minutes * 60 - plan.warm
    ? 0
    : remaining > plan.solo
      ? 1
      : 2;
}
export const stageNames = ["見本と一緒に", "聴いて返す", "自分で吹く"];
export const tasks = [
  ["ラとド", "歌う４小節"],
  ["交互に押す", "１回だけ交代"],
  ["上下のレ", "やまびこ"],
  ["休符を挟む", "続けて吹く"],
  ["上りと下り", "音階で合奏"],
  ["上のレなし", "上のレあり"],
  ...advanced.map((l) => l.task),
];
export const tips = [
  "ラを押さえ、左手の中指を残して人差し指だけ離します。ドは五線の上から２つ目の間です。",
  "シは人差し指、ドは中指。まず息を入れずに２本を交代し、次に休みながら吹いてみましょう。",
  "両手３本ずつでレ。左親指で背面のオクターブキーを押すと、同じ６本で１オクターブ高いレになります。",
  "ドでは左中指だけを残します。上のレでは残りの５本と左親指を一緒に押します。難しければ17のAに進んでも大丈夫です。",
  "五線のすぐ下のレから、上から２本目の線のレまで。休みの間に、次の段の最初の音を探しましょう。",
  "「昭和歌謡」の伴奏で、まず４小節ずつ口ずさみます。休符で息を整え、最後の音をそっと弱めてみましょう。",
  ...advanced.map((l) => l.tip),
];
