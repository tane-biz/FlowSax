import { useEffect } from "react";
import { playbackEngine } from "./playback";
// FlowFret: update React only when the audible beat changes.
export function usePlaybackPosition(
  isPlaying: boolean,
  report: (beat: number) => void,
) {
  useEffect(() => {
    if (!isPlaying) return;
    let frame = 0,
      lastBeat = NaN;
    const step = () => {
      const state = playbackEngine.read();
      const beat = state.isCountingIn
        ? -state.countInBeat
        : state.measureIndex * 4 + Math.floor(state.beat) - 1;
      if (beat !== lastBeat) {
        lastBeat = beat;
        report(beat);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, report]);
}
