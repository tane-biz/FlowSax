import test from "node:test";
import assert from "node:assert/strict";
import { lessons, scoreFor, offset } from "./src/lessons.ts";
test("All lessons maintain written fingering and allow breathing", () => {
  for (const [id, l] of lessons.entries())
    for (const v of [0, 1])
      for (const short of [true, false])
        for (const inst of [0, 1, 2, 3])
          for (const tempo of [40, 60, 140]) {
            const s = scoreFor(id, v, tempo, inst, short);
            assert.equal(
              s.measures.length,
              id < 6 ? 2 : id < 9 ? 4 : id === 9 ? 8 : 16,
            );
            for (const m of s.measures) {
              let tick = m.startTick;
              assert(m.notes.some((n) => n.isRest));
              for (const n of m.notes) {
                assert.equal(n.startTick, tick);
                assert.equal(n.isRest, !n.midi);
                assert(
                  Math.abs(n.startTime - ((tick / 960) * 60) / tempo) < 0.001,
                );
                if (short && !n.isRest) assert.equal(n.durationTick, 960);
                if (n.midi)
                  assert.equal(
                    n.midi - offset[inst],
                    [0, 71, 69, 67, 65, 64, 62][n.finger],
                  );
                tick = n.endTick;
              }
              assert.equal(tick, m.endTick);
            }
          }
});
test("YDS transposition", () => {
  assert.deepEqual(
    offset.map((i) => 72 + i),
    [63, 70, 58, 72],
  );
  assert.equal(scoreFor(0, 0, 60, 0, false).measures[0].notes[0].midi, 62);
});
import { readingRows, sections } from "./src/reading.ts";
test("active line stays in its slot and only the finished line changes", () => {
  for (const width of [1, 2])
    for (const total of [2, 4, 8, 16, 64, 127])
      for (const loop of [true, false]) {
        for (let bar = 0; bar < total; bar++) {
          const rows = readingRows(total, bar, width, loop),
            slot = Math.floor(bar / width) % 2;
          assert(rows[slot].includes(bar));
          assert(rows.flat().every((i) => i >= 0 && i < total));
          if (bar % width === 0 && bar > 0)
            assert.deepEqual(
              rows[slot],
              readingRows(total, bar - 1, width, loop)[slot],
            );
          if (bar === total - 1 && total > width)
            assert.equal(rows[1 - slot][0], loop ? 0 : undefined);
        }
      }
});
test("2 and 4 bar sections preserve saved IDs and original measure numbers", () => {
  assert.deepEqual(
    sections(4).map((r) => [r.id, r.start, r.end]),
    [
      [0, 0, 4],
      [1, 0, 2],
      [2, 2, 4],
    ],
  );
  assert.equal(sections(16).length, 13);
  for (const r of sections(16)) {
    const selected = scoreFor(10, 0, 60, 0, false).measures.slice(
      r.start,
      r.end,
    );
    assert.equal(selected[0].number, r.start + 1);
    assert.equal(selected.at(-1).number, r.end);
  }
});
