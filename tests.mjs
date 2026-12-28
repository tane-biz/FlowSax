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
            assert.equal(s.measures.length, id < 6 ? 2 : 4);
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
