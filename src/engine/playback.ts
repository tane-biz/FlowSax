import * as Tone from "tone";
import { TICKS_PER_QUARTER, type Score } from "../model/types";
import { beatTicks, measureTicks, timeSignatureAt } from "../model/timing";
export interface PlaybackState {
  /** 楽譜上の tick（カウントイン分を引いた値。カウントイン中は負） */
  scoreTick: number;
  measureIndex: number;
  beat: number;
  isCountingIn: boolean;
  /** カウントインの残り拍数（4,3,2,1）。カウントイン中でなければ 0 */
  countInBeat: number;
}
// Adapted from FlowFret PlaybackEngine. One clock drives notes, band and cursor.
import { offset } from "../lessons";
export type Mixer = {
  guide: boolean;
  band: boolean;
  metro: boolean;
  style: number;
  inst: number;
};
export class PlaybackEngine {
  private score: Score | null = null;
  private preroll = 4 * TICKS_PER_QUARTER;
  private beatsPerMeasure = 4;
  private beatUnit = TICKS_PER_QUARTER;
  private lead?: Tone.Synth;
  private keys?: Tone.PolySynth;
  private bass?: Tone.Synth;
  private hat?: Tone.NoiseSynth;
  private clickHigh?: Tone.MembraneSynth;
  private clickLow?: Tone.MembraneSynth;
  private bus?: Tone.Gain;
  private version = 0;
  private clock = 0;
  private position = 0;
  private async ensureAudio() {
    await Tone.start();
    if (this.lead) return;
    this.bus = new Tone.Gain(0.7).toDestination();
    this.lead = new Tone.Synth({
      oscillator: {
        type: "custom",
        partials: [1, 0.51, 0.26, 0.14, 0.11, 0.05, 0.04],
      },
      envelope: { attack: 0.042, decay: 0.2, sustain: 0.82, release: 0.1 },
      volume: -12,
    }).connect(this.bus);
    this.keys = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: { attack: 0.018, decay: 0.5, sustain: 0.28, release: 0.46 },
      volume: -23,
    }).connect(this.bus);
    this.bass = new Tone.Synth({
      volume: -16,
      envelope: { attack: 0.015, decay: 0.3, sustain: 0.3, release: 0.2 },
    }).connect(this.bus);
    this.hat = new Tone.NoiseSynth({
      volume: -37,
      envelope: { attack: 0.003, decay: 0.065, sustain: 0 },
    }).connect(this.bus);
    this.clickHigh = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.14, sustain: 0 },
      volume: -10,
    }).connect(this.bus);

    this.clickLow = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.1, sustain: 0 },
      volume: -16,
    }).connect(this.bus);
  }
  async listen(midi: number) {
    await this.ensureAudio();
    if (!this.clock) {
      this.bus!.gain.value = 0.7;
      this.lead!.triggerAttackRelease(
        Tone.Frequency(midi, "midi").toFrequency(),
        1,
        Tone.now(),
      );
    }
  }
  // All patterns are in written pitch. Transpose the entire ensemble together.
  private band(
    beat: number,
    time: number,
    d: number,
    { style, inst }: Mixer,
    writtenBass?: number,
  ) {
    const bar = Math.floor(beat / 4) % 4,
      b = beat % 4;
    const roots = [
      [48, 43, 48, 43],
      [43, 48, 45, 43],
      [45, 43, 48, 43],
    ][style];
    const root = writtenBass ?? roots[bar];
    const hz = (v: number) =>
      Tone.Frequency(v + offset[inst], "midi").toFrequency();
    const chord = (
      root === 50
        ? [57, 62, 66, 69]
        : root === 38
          ? [57, 60, 62, 65]
          : root === 41
            ? [57, 60, 65, 67]
            : writtenBass === 48
              ? [55, 60, 64, 67]
              : writtenBass === 45
                ? [57, 60, 64]
                : root === 43
                  ? [59, 62, 67]
                  : root === 45
                    ? [57, 60, 64, 71]
                    : [60, 64, 67, 71]
    ).map(hz);
    if (b === 0 || b === 2)
      this.bass!.triggerAttackRelease(
        hz(root + (b === 2 && style ? 7 : 0)),
        d * 0.83,
        time,
      );
    if (style === 0) {
      this.keys!.triggerAttackRelease(chord[b % chord.length], d * 1.65, time);
      if (!b) this.keys!.triggerAttackRelease(chord[2], d * 2, time, 0.6);
    }
    if (style === 1 && b % 2)
      this.keys!.triggerAttackRelease(chord, d * 0.73, time);
    if (style === 2)
      this.keys!.triggerAttackRelease(
        chord,
        d * 0.33,
        time + (b % 2 ? 0.5 * d : 0),
        0.7,
      );
    if (style || b % 2)
      this.hat!.triggerAttackRelease(0.025, time, b % 2 ? 0.78 : 0.4);
  }
  async play(
    s: Score,
    from: number,
    count: boolean,
    options: () => Mixer & { repeat: boolean },
    done: () => void,
  ) {
    this.stop();
    const v = this.version;
    await this.ensureAudio();
    if (v !== this.version) return;
    this.score = s;
    const ts = timeSignatureAt(s, 0);
    this.beatsPerMeasure = ts.beats;
    this.beatUnit = beatTicks(ts.beatType);
    this.preroll = measureTicks(ts.beats, ts.beatType);
    const t = Tone.getTransport();
    t.PPQ = TICKS_PER_QUARTER;
    t.bpm.value = s.tempoMap[0].bpm;
    const total = s.measures.length * 4;
    const step = s.measures.some((m) =>
      m.notes.some((n) => n.durationTick < this.beatUnit),
    )
      ? 0.5
      : 1;
    let firstPass = true;
    let beat = count ? -4 : from;
    this.position = beat;
    this.bus!.gain.value = 0.7;
    t.scheduleRepeat(
      (time) => {
        if (v !== this.version) return;
        const opt = options();
        if (beat >= total) {
          if (!opt.repeat) {
            Tone.getDraw().schedule(() => {
              if (v === this.version) {
                this.stop();
                done();
              }
            }, time);
            return;
          }
          beat = 0;
        }
        const current = beat;
        Tone.getDraw().schedule(() => {
          if (v === this.version) this.position = current;
        }, time);
        if (Number.isInteger(current) && (current < 0 || opt.metro)) {
          const isDownbeat = current % 4 === 0;
          if (isDownbeat)
            this.clickHigh!.triggerAttackRelease("C5", "32n", time);
          else this.clickLow!.triggerAttackRelease("G4", "32n", time);
        }
        if (current >= 0) {
          const measure = s.measures[Math.floor(current / 4)];
          const tick = measure.startTick + (current % 4) * this.beatUnit;
          const note = measure.notes.find(
            (n) =>
              n.startTick <= tick &&
              tick < n.endTick &&
              (n.startTick === tick || firstPass),
          );
          const resume = firstPass;
          firstPass = false;
          if (note?.midi && opt.guide) {
            const i = measure.notes.indexOf(note);
            const next = measure.notes[i + 1];
            const previous = measure.notes[i - 1];
            if (resume || !previous?.link) {
              const lead = this.lead!;
              const seconds = 60 / s.tempoMap[0].bpm;
              const length = ((note.endTick - tick) / this.beatUnit) * seconds;
              const linked = !!(note.link && next?.midi);
              const duration = linked
                ? length + (next.durationTick / this.beatUnit) * seconds * 0.94
                : length * 0.94;
              const gain = lead.volume;
              const mark = note.dynamics;
              gain.cancelScheduledValues(time);
              gain.setValueAtTime(
                mark === "p" || mark === "＜" || mark === "＜ ＞"
                  ? -21
                  : mark === "f"
                    ? -8
                    : -12,
                time,
              );
              if (mark === "＜ ＞")
                gain.linearRampToValueAtTime(-8, time + duration / 2);
              if (mark === "＞" || mark === "＜ ＞" || mark === "＜")
                gain.linearRampToValueAtTime(
                  mark === "＜" ? -8 : -31,
                  time + duration,
                );
              lead.triggerAttackRelease(
                Tone.Frequency(note.midi, "midi").toFrequency(),
                duration,
                time,
              );
              if (linked && note.link === "slur")
                lead.frequency.setValueAtTime(
                  Tone.Frequency(next.midi!, "midi").toFrequency(),
                  time + length,
                );
            }
          }
          if (opt.band && Number.isInteger(current))
            this.band(
              measure.index * 4 + (current % 4),
              time,
              60 / s.tempoMap[0].bpm,
              opt,
              measure.bass,
            );
        }
        beat = current === -step ? from : current + step;
      },
      step === 1 ? "4n" : "8n",
    );
    this.clock = 1;
    t.start("+0.1", 0);
  }
  stop() {
    this.version++;
    if (!this.clock) return;
    this.clock = 0;
    const t = Tone.getTransport();
    t.stop();
    t.cancel();
    this.bus!.gain.value = 0;
    this.lead!.frequency.cancelScheduledValues(Tone.now());
    this.lead!.volume.cancelScheduledValues(Tone.now());
    this.lead!.volume.value = -12;
    this.lead!.triggerRelease();
    this.keys!.releaseAll();
    this.bass!.triggerRelease();
  }
  read(): PlaybackState {
    const scoreTick =
      this.position * this.beatUnit +
      (this.position < 0 ? 0 : (this.score?.measures[0]?.startTick ?? 0));
    if (scoreTick < 0) {
      const remaining = Math.ceil(-scoreTick / this.beatUnit);
      return {
        scoreTick,
        measureIndex: 0,
        beat: 1,
        isCountingIn: true,
        countInBeat: Math.max(1, Math.min(this.beatsPerMeasure, remaining)),
      };
    }

    const measureIndex = this.findMeasureIndex(scoreTick);
    const measure = this.score?.measures[measureIndex];
    const beat = measure
      ? (scoreTick - measure.startTick) / this.beatUnit + 1
      : 1;

    return {
      scoreTick,
      measureIndex,
      beat,
      isCountingIn: false,
      countInBeat: 0,
    };
  }

  private findMeasureIndex(scoreTick: number): number {
    const measures = this.score?.measures;
    if (!measures || measures.length === 0) return 0;

    let low = 0;
    let high = measures.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (measures[mid].startTick <= scoreTick) low = mid;
      else high = mid - 1;
    }
    return low;
  }
}
export const playbackEngine = new PlaybackEngine();
