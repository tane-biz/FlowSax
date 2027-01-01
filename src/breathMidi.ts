// Values are MIDI controller units, not physical pressure or lung capacity.
export const exercises = [
  {
    name: "ロングトーン",
    tip: "シを楽に伸ばし、音の真ん中をまっすぐ保ちます。",
    points: [1, 1],
  },
  {
    name: "クレッシェンド",
    tip: "小さく始め、息を少しずつ増やします。",
    points: [0.5, 1.25],
  },
  {
    name: "デクレッシェンド",
    tip: "楽に出る音から、途切れないように弱めます。",
    points: [1.2, 0.45],
  },
  {
    name: "山型",
    tip: "真ん中で一番大きく、そこから静かに戻ります。",
    points: [0.5, 1.25, 0.5],
  },
  {
    name: "バラード",
    tip: "一音で歌うように、少し早めにふくらませて語尾をそっと収めます。",
    points: [0.65, 1.15, 1, 0.85, 0.35],
  },
];
export function goal(index: number, t: number, base: number) {
  const a = exercises[index].points,
    x = Math.min(1, Math.max(0, t)) * (a.length - 1),
    i = Math.min(a.length - 2, Math.floor(x));
  return Math.round(Math.min(127, base * (a[i] + (a[i + 1] - a[i]) * (x - i))));
}
export const pressure = "チャンネル圧";
export const sources = ["CC2", "CC11", pressure];
export class BreathInput {
  source = "";
  value = 0;
  last = "";
  seen = new Set<string>();
  note = -1;
  // Do not turn note-on velocity into a sustained breath reading.
  read(data: Uint8Array, choice: string) {
    const [status, key, v] = data,
      kind = status & 240;
    if (kind === 144 && v > 0) {
      this.note = key;
      this.last = "音符 " + key;
      return;
    }
    if (kind === 128 || kind === 144) {
      if (this.note === key || this.note === -1) {
        this.value = 0;
        this.note = -1;
      }
      return;
    }
    if (kind === 176 && [120, 121, 123].includes(key)) {
      this.note = -1;
      this.value = 0;
      return;
    }
    const name =
      kind === 208 ? pressure : kind === 176 && key < 120 ? "CC" + key : "";
    if (!name) return;
    const value = kind === 208 ? key : v;
    this.last = name + " · " + value;
    this.seen.add(name);
    if (
      choice
        ? choice === name
        : sources.includes(name) &&
          (!this.source || name === this.source || (!this.value && value > 0))
    ) {
      this.source = name;
      this.value = value;
    }
  }
}
