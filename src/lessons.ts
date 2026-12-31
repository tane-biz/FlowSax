import { TICKS_PER_QUARTER as Q, type Score } from "./model/types.ts";
import { applyTimings } from "./model/timing.ts";
export const names = ["休み", "シ", "ラ", "ソ", "ファ", "ミ", "レ"];
export const pitches = [0, 71, 69, 67, 65, 64, 62];
export const keys = ["", "B4", "A4", "G4", "F4", "E4", "D4"];
export const instruments = [
  "A.01 アルト",
  "S.01 ソプラノ",
  "T.01 テナー",
  "C 調（移調なし）",
];
export const offset = [-9, -2, -14, 0];
export const styles = ["サックス・バラード", "昭和歌謡", "洋楽ポップス"];
// One symbol per beat. A dash extends the preceding note or rest.
export const lessons: [string, string, string, string[]][] = [
  [
    "0",
    "はじめての「シ」",
    "左手の人差し指で、最初のひと音を吹いてみましょう。",
    ["1-0-1-0-", "10001--0"],
  ],
  [
    "0",
    "息をそろえて",
    "肩の力を抜いて、音の終わりまでやさしく息を送ります。",
    ["1--01--0", "1-001--0"],
  ],
  [
    "1",
    "シとラをつなぐ",
    "息を流したまま、左手の中指だけを動かしましょう。",
    ["12002100", "1-202-10"],
  ],
  [
    "1",
    "ソまでの散歩",
    "左手の薬指を加えて、なめらかに３音をつなぎます。",
    ["12303210", "2-303210"],
  ],
  [
    "2",
    "リズムで返そう",
    "「トゥ」と軽く舌を使って、同じ音を区切ります。",
    ["11202230", "33201210"],
  ],
  [
    "2",
    "休みのあとの一音",
    "休んでいる間も、伴奏の拍を感じてみましょう。",
    ["10230120", "20100320"],
  ],
  [
    "3",
    "右手でファへ",
    "左手の３本はそのまま、右手の人差し指を加えます。",
    ["343023403-402310", "2340432034303-00"],
  ],
  [
    "3",
    "ミまでの道",
    "右手の中指を加えて、ファからミへ移ります。",
    ["3450543045403210", "454034505-403-00"],
  ],
  [
    "3",
    "レまでの合奏",
    "右手の薬指を加えましょう。休符で息を整えます。",
    ["4560654034504320", "6540543034506-00"],
  ],
  [
    "3",
    "８小節の散歩",
    "シ・ラ・ソで、次の段を先読みする練習です。休符で次の入りを見てみましょう。",
    ["1-20231032102-00123032102-101--0", "32101-2021203-002310123032103--0"],
  ],
  [
    "3",
    "夕暮れの１６小節",
    "６つの音を使う小さな合奏です。難しいところは２小節ずつ試してみましょう。",
    [
      "32101-2023103-003450654054303-00" + "12302-1032102-005430432023103--0",
      "1-30121032102-003450456054303-00" + "3-20231012303-00454032102-101--0",
    ],
  ],
];
export function scoreFor(
  id: number,
  v: number,
  bpm: number,
  inst: number,
  short: boolean,
) {
  const [level, title, , variants] = lessons[id];
  const line = variants[v];
  const s: Score = {
    id: level + "-" + id + "-" + v,
    title,
    timeSignatures: [{ beats: 4, beatType: 4, measureIndex: 0 }],
    tempoMap: [{ tick: 0, bpm }],
    measures: [],
  };
  for (let m = 0; m < line.length / 4; m++) {
    const notes = [];
    const bar = line.slice(4 * m, 4 * m + 4);
    for (let i = 0; i < 4;) {
      let finger = +bar[i],
        n = 1;
      while (bar[i + n] === "-") n++;
      if (short && finger && n > 1) {
        n = 1;
      }
      const startTick = (4 * m + i) * Q;
      notes.push({
        id: String(startTick),
        measureIndex: m,
        beat: i + 1,
        startTick,
        durationTick: n * Q,
        endTick: startTick + n * Q,
        startTime: 0,
        endTime: 0,
        isRest: !finger,
        midi: finger ? pitches[finger] + offset[inst] : undefined,
        finger,
      });
      i += n;
      if (bar[i] === "-") {
        let r = 1;
        while (bar[i + r] === "-") r++;
        const t = (4 * m + i) * Q;
        notes.push({
          id: String(t),
          measureIndex: m,
          beat: i + 1,
          startTick: t,
          durationTick: r * Q,
          endTick: t + r * Q,
          startTime: 0,
          endTime: 0,
          isRest: true,
          finger: 0,
        });
        i += r;
      }
    }
    s.measures.push({
      index: m,
      number: m + 1,
      label: title,
      startTick: m * 4 * Q,
      endTick: (m + 1) * 4 * Q,
      notes,
    });
  }
  applyTimings(s);
  return s;
}
