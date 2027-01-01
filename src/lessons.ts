import { advanced, split } from "./advanced.ts";
import { TICKS_PER_QUARTER as Q, type Score } from "./model/types.ts";
import { applyTimings } from "./model/timing.ts";
export const names = [
  "休み",
  "シ",
  "ラ",
  "ソ",
  "ファ",
  "ミ",
  "レ",
  "ド",
  "レ↑",
  "ファ♯",
  "ミ↑",
];
export const pitches = [0, 71, 69, 67, 65, 64, 62, 72, 74, 66, 76];
export const keys = [
  "",
  "B4",
  "A4",
  "G4",
  "F4",
  "E4",
  "D4",
  "C5",
  "D5",
  "F♯4",
  "E5",
];
// Digit codes in the lesson strings are stable note IDs, not finger counts.
// Main keys ordered L1 L2 L3 R1 R2 R3, with a separate left thumb.
export const fingering = [
  { main: "000000", thumb: false, text: "指を休めて息継ぎ", y: 40 },
  { main: "100000", thumb: false, text: "左手の人差し指", y: 40 },
  { main: "110000", thumb: false, text: "左手の人差し指・中指", y: 45 },
  { main: "111000", thumb: false, text: "左手の人差し指・中指・薬指", y: 50 },
  { main: "111100", thumb: false, text: "左手３本 ＋ 右手１本", y: 55 },
  { main: "111110", thumb: false, text: "左手３本 ＋ 右手２本", y: 60 },
  { main: "111111", thumb: false, text: "両手３本ずつ・親指は離す", y: 65 },
  { main: "010000", thumb: false, text: "左手の中指だけ", y: 35 },
  { main: "111111", thumb: true, text: "両手３本ずつ ＋ 左親指", y: 30 },
  { main: "111010", thumb: false, text: "左手３本 ＋ 右中指だけ", y: 55 },
  {
    main: "111110",
    thumb: true,
    text: "左手３本 ＋ 右手２本 ＋ 左親指",
    y: 25,
  },
];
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
  [
    "4",
    "はじめての「ド」",
    "ラから人差し指を離し、左手の中指だけでドを吹きます。",
    ["2-707-20", "32707-2027203--0"],
  ],
  [
    "4",
    "シとドの指替え",
    "左手の人差し指と中指を、力を抜いて入れ替えましょう。",
    ["10707010", "32101-707-202--0"],
  ],
  [
    "4",
    "親指で上のレへ",
    "両手の６本はそのまま。左親指で背面のオクターブキーを押します。",
    ["6-008-00", "6-008-006-608-80"],
  ],
  [
    "4",
    "ドから上のレへ",
    "左中指を残し、ほかの５本と左親指を一緒に動かします。",
    ["70808070", "78-087-0"],
  ],
  [
    "4",
    "レからレまで",
    "１オクターブを小さく区切り、休みを挟んで上り下りしましょう。",
    ["65403-0021708-0087102-0034506-00", "6540321078-08710123034506-508--0"],
  ],
  [
    "4",
    "初めての歌謡バラード",
    "休符で息を整え、語尾をやさしく。まずは上のレを使わないＡから。",
    ["5-3032102-707--072304-5054305--0", "5-3032102-708--087103-2054305--0"],
  ],
  ...advanced.map((u): [string, string, string, string[]] => [
    String(u.chapter),
    u.title,
    u.hint,
    u.lines,
  ]),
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
    const notes: Score["measures"][number]["notes"] = [];
    const bar = line.slice(4 * m, 4 * m + 4);
    function add(symbol: string, i: number, n: number) {
      const finger = symbol === "E" ? 10 : Number(symbol);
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
    }
    for (let i = 0; i < 4;) {
      const pair = split[bar[i]];
      if (pair) {
        add(pair[0], i, 0.5);
        add(pair[1], i + 0.5, 0.5);
        i++;
        continue;
      }
      let n = 1;
      while (bar[i + n] === "-") n++;
      if (short && bar[i] !== "0" && n > 1) {
        add(bar[i], i, 1);
        add("0", i + 1, n - 1);
      } else add(bar[i], i, n);
      i += n;
    }
    const lesson = id + 1;
    if ((lesson === 18 && (!v || m >= 2)) || (lesson === 35 && v && m < 2))
      notes[0].link = "slur";
    if (
      lesson === 26 &&
      notes[1]?.finger &&
      notes[1].finger === notes[2]?.finger
    )
      notes[1].link = "tie";
    const last = notes.filter((n) => n.finger).at(-1);
    if (
      last &&
      ((lesson === 19 && m === (v ? 3 : 1)) ||
        ([23, 35, 36].includes(lesson) && v && m === line.length / 4 - 1))
    )
      last.dynamics = "＞";
    if (lesson === 20)
      notes[0].dynamics = !v ? "＜ ＞" : (["p", "＜", "f", "＞"] as const)[m];
    s.measures.push({
      index: m,
      number: m + 1,
      label: title,
      startTick: m * 4 * Q,
      endTick: (m + 1) * 4 * Q,
      notes,
    });
  }
  // Keep the original bar harmony when the player loops a passage.
  const bassLines: Record<number, number[]> = {
    11: [45, 48, 41, 48],
    12: [43, 48, 45, 45],
    13: [38, 43, 38, 43],
    14: [38, 38],
    15: [38, 43, 48, 43, 43, 45, 41, 38],
    16: [48, 43, 45, v === 0 ? 41 : 38, v === 0 ? 41 : 43, 38, 43, 48],
  };
  const lineBass = bassLines[id];
  if (lineBass) for (const m of s.measures) m.bass = lineBass[m.index];
  if (id >= 17)
    for (const m of s.measures) {
      const tones = m.notes
        .filter((n) => n.midi)
        .map((n) => n.midi! - offset[inst]);
      const roots = [48, 43, 45, 38, 41, 50];
      const chords = [
        [64, 67, 72],
        [67, 71, 74],
        [64, 69, 72],
        [62, 65, 69],
        [65, 69, 72],
        [62, 66, 69, 74],
      ];
      const fit = chords.map((chord) =>
        tones.reduce(
          (sum, n, j) =>
            sum +
            (chord.some((p) => p % 12 === n % 12) ? (j === 0 ? 2 : 1) : 0),
          0,
        ),
      );
      m.bass = tones.includes(66) ? 50 : roots[fit.indexOf(Math.max(...fit))];
    }
  applyTimings(s);
  return s;
}
