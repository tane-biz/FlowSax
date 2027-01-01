import { fingering } from "./lessons";
import type { NoteEvent } from "./model/types";
export function Mark({ note }: { note: NoteEvent }) {
  const y = fingering[note.finger].y;
  const d = note.durationTick / 960;
  return (
    <svg
      width="32"
      height="80"
      viewBox="0 0 32 80"
      aria-hidden="true"
      fill="currentColor"
    >
      {note.isRest ? (
        d > 1 ? (
          <rect x="9" y="35" width="14" height="5" />
        ) : (
          <path d="M12 24l10 12-6 7 6 7q-13-4-6 6-14-10 1-10l-7-8 6-7z" />
        )
      ) : (
        <g>
          <ellipse
            cx="15"
            cy={y}
            rx="5.8"
            ry="3.9"
            transform={"rotate(-22 15 " + y + ")"}
            stroke="currentColor"
            strokeWidth="2"
            fill={d === 1 ? "currentColor" : "#1a1b2c"}
          />
          <path
            d={y <= 40 ? "M9 " + y + "v30" : "M21 " + y + "v-30"}
            stroke="currentColor"
            strokeWidth="1.7"
          />
        </g>
      )}
      {d === 3 && (
        <circle
          cx="27"
          cy={note.isRest ? 35 : y % 10 === 0 ? y - 5 : y}
          r="1.8"
        />
      )}
    </svg>
  );
}
export function Clef() {
  return (
    <svg width="31" height="80" viewBox="0 0 31 80" className="clef">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M21 3C10 10 12 22 14 30C-7 48 4 63 20 60L21 66Q21 76 12 71A4 4 0 1 0 8 66C5 78 25 80 23 65L22 59C35 54 30 34 18 37L16 29Q33 14 21 3M15 25Q13 15 22 10Q25 16 15 25M15 33L16 38Q5 45 15 53Q10 44 17 43L20 58Q-4 59 15 33M19 43Q32 46 22 57Z"
      />
    </svg>
  );
}
