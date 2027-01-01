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
              id >= 17
                ? [
                    [2, 4],
                    [2, 4],
                    [2, 4],
                    [2, 4],
                    [8, 8],
                    [4, 8],
                    [2, 4],
                    [2, 4],
                    [2, 4],
                    [2, 5],
                    [4, 4],
                    [2, 8],
                    [2, 4],
                    [2, 4],
                    [2, 4],
                    [2, 8],
                    [2, 8],
                    [4, 4],
                    [2, 16],
                  ][id - 17][v]
                : id < 6
                  ? 2
                  : id < 9
                    ? 4
                    : id === 9
                      ? 8
                      : id === 10
                        ? 16
                        : [
                            [2, 4],
                            [2, 4],
                            [2, 4],
                            [2, 2],
                            [8, 8],
                            [8, 8],
                          ][id - 11][v],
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
                if (short && !n.isRest)
                  assert([480, 960].includes(n.durationTick));
                if (n.midi)
                  assert.equal(
                    n.midi - offset[inst],
                    [0, 71, 69, 67, 65, 64, 62, 72, 74, 66, 76][n.finger],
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
import { fingering } from "./src/lessons.ts";
import { coursePhase, courses, tasks } from "./src/practice.ts";
test("C5 uses L2 only. D4 and D5 differ only by thumb. Staff ascends in steps.", () => {
  assert.equal(fingering[7].main, "010000");
  assert.equal(fingering[8].main, fingering[6].main);
  assert.deepEqual(
    [6, 8].map((i) => fingering[i].thumb),
    [false, true],
  );
  assert.deepEqual(
    [6, 5, 4, 3, 2, 1, 7, 8].map((i) => fingering[i].y),
    [65, 60, 55, 50, 45, 40, 35, 30],
  );
  assert.equal(lessons.length, 11 + tasks.length);
  assert(!lessons[16][3][0].includes("8"));
  assert(lessons[16][3][1].includes("8"));
  assert.equal(lessons[15][3][0].replace(/[-0]/g, ""), "6543217887123456");
});
test("timed practice uses the selected duration and switches at phrase boundaries", () => {
  for (const [i, c] of courses.entries()) {
    const endWarm = c.minutes * 60 - c.warm;
    assert.deepEqual(
      [endWarm + 1, endWarm, c.solo + 1, c.solo].map((t) => coursePhase(i, t)),
      [0, 1, 1, 2],
    );
  }
});

import { BreathInput, goal, exercises, pressure } from "./src/breathMidi.ts";
test("MIDI: separate notes, CCs, pressure and silence", () => {
  const b = new BreathInput();
  const read = (...data) => b.read(Uint8Array.from(data), "");
  read(145, 60, 125);
  read(177, 7, 100);
  assert.equal(b.source, "");
  read(177, 2, 45);
  assert.equal(b.value, 45);
  read(145, 60, 0);
  assert.equal(b.value, 0);
  read(208, 62);
  assert.equal(b.source, pressure);
  read(176, 123, 0);
  assert.equal(b.value, 0);
  read(176, 11, 86);
  assert.equal(b.value, 86);
  b.read(Uint8Array.from([176, 7, 52]), "CC7");
  assert.equal(b.value, 52);
});
test("Breath exercise shapes are bounded and follow the reference", () => {
  assert.equal(goal(0, 0.5, 49), 49);
  assert.equal(goal(1, 0, 60), 30);
  assert.equal(goal(2, 1, 60), 27);
  assert.equal(goal(3, 0.5, 60), 75);
  for (let i = 0; i < exercises.length; i++)
    for (let t = 0; t <= 100; t++) assert(goal(i, t / 100, 100) <= 127);
});
import { passages } from "./src/reading.ts";
import { chapterOf } from "./src/advanced.ts";
import { tips } from "./src/practice.ts";
test("Advanced curriculum, notation and inclusive ranges", () => {
  assert.equal(lessons.length, 36);
  assert.equal(tips.length, 25);
  assert.deepEqual(
    [18, 24, 30, 36].map((l) => chapterOf(l - 1)),
    [4, 5, 6, 6],
  );
  assert.equal(fingering[9].main, "111010");
  assert.equal(fingering[10].main, "111110");
  assert(fingering[10].thumb);
  for (let i = 17; i < 36; i++)
    for (let v = 0; v <= 1; v++) {
      const measures = scoreFor(i, v, 60, 0, false).measures;
      for (const { notes } of measures)
        for (const [j, n] of notes.entries()) {
          assert(n.durationTick > 0);
          if (n.link) {
            assert(n.midi && notes[j + 1].midi);
            assert.equal(n.link === "tie", n.midi === notes[j + 1].midi);
          }
        }
      if (i >= 23 && i <= 28 && i !== 26)
        assert(
          measures.some((m) => m.notes.some((n) => n.durationTick === 480)),
        );
      const ranges = passages(measures.length);
      assert.equal(
        new Set(ranges.map((r) => r.id)).size,
        (measures.length * (measures.length + 1)) / 2,
      );
    }
});
