import { useState } from "react";
import type { sections } from "./reading";
type Ranges = ReturnType<typeof sections>;
type Book = Record<string, { memo: string; parts: Record<string, number> }>;
function read(): Book {
  try {
    return JSON.parse(localStorage.getItem("song-book") || "{}") ?? {};
  } catch {
    return {};
  }
}
export function SongBook({
  song,
  rename,
  lesson,
  ranges,
  range,
  choose,
}: {
  song: string;
  rename: (title: string) => void;
  lesson: string;
  ranges: Ranges;
  range: Ranges[number];
  choose: (id: number) => void;
}) {
  const [book, set] = useState(read),
    [error, warn] = useState(false);
  const k = "song:" + song.trim(),
    entry = book[k] ?? { memo: "", parts: {} };
  const saved = ranges.find((r) => r.id === entry.parts[lesson]);
  function update(value: Book[string]) {
    const next = { ...book, [k]: value };
    set(next);
    try {
      localStorage.setItem("song-book", JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  const bars = Array.from({ length: ranges[0].end }, (_, i) => i + 1);
  function apply(a: number, b: number) {
    choose(ranges.find((r) => r.start === a - 1 && r.end === b)!.id);
  }
  return (
    <details className="songbook">
      <summary>目標曲ノート・区間の保存</summary>
      <p>
        手持ちの楽譜のメモは曲ごとにこのブラウザに保存します。下の譜面と伴奏はFlowSaxのオリジナル課題です。
      </p>
      <label>
        目標曲
        <input
          list="titles"
          value={song}
          placeholder="曲名を入力"
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <datalist id="titles">
        {Object.keys(book).map((t) => (
          <option key={t} value={t.slice(5)} />
        ))}
      </datalist>
      <textarea
        aria-label="曲のメモ"
        disabled={!song.trim()}
        value={entry.memo}
        onChange={(e) => update({ ...entry, memo: e.target.value })}
        placeholder="練習する小節、最低音・最高音、苦手な指、息継ぎの場所など"
      />
      <div className="passage">
        課題の区間
        <select
          aria-label="開始小節"
          value={range.start + 1}
          onChange={(e) =>
            apply(+e.target.value, Math.max(+e.target.value, range.end))
          }
        >
          {bars.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        〜
        <select
          aria-label="終了小節"
          value={range.end}
          onChange={(e) =>
            apply(Math.min(+e.target.value, range.start + 1), +e.target.value)
          }
        >
          {bars.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        小節
        <button
          disabled={!song.trim()}
          onClick={() =>
            update({ ...entry, parts: { ...entry.parts, [lesson]: range.id } })
          }
        >
          区間を保存
        </button>
        {saved && (
          <button onClick={() => choose(saved.id)}>
            呼び出す　{saved.label}
          </button>
        )}
      </div>
      {error && <p role="alert">このブラウザには保存できませんでした。</p>}
    </details>
  );
}
