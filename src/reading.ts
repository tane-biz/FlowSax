// Positions are relative to the selected passage. The measure numbers on
// screen and the accompaniment stay relative to the full piece.
export function readingRows(
  total: number,
  bar: number,
  width: number,
  loop: boolean,
) {
  const current = Math.floor(bar / width);
  const count = Math.ceil(total / width);
  function row(line: number) {
    const start = line * width;
    return Array.from(
      { length: Math.min(width, total - start) },
      (_, i) => start + i,
    );
  }
  const now = row(current);
  if (count === 1) return [now];
  const next = current + 1 < count ? row(current + 1) : loop ? row(0) : [];
  return current % 2 === 0 ? [now, next] : [next, now];
}

// Keep the existing positive IDs for two-bar sections in saved history.
export function sections(total: number) {
  const result = [
    { id: 0, start: 0, end: total, label: "全" + total + "小節" },
  ];
  for (const length of [4, 2]) {
    if (total <= length) continue;
    for (let start = 0; start + length <= total; start += length) {
      const end = start + length;
      result.push({
        id: (length === 4 ? -1 : 1) * (start / length + 1),
        start,
        end,
        label: start + 1 + "〜" + end + "小節",
      });
    }
  }
  return result;
}

// Allocate a stable ID for each inclusive interval, including single bars.
export function passages(total: number) {
  const ranges = sections(total);
  for (let i = 0; i < total; i++)
    for (let j = i + 1; j <= total; j++) {
      if (ranges.some((r) => r.start === i && r.end === j)) continue;
      ranges.push({
        id: 1000 + i * 100 + j,
        start: i,
        end: j,
        label: i + 1 === j ? j + "小節目" : i + 1 + "〜" + j + "小節",
      });
    }
  return ranges;
}
