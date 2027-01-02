import { finishedBreath } from "./review";
import { Strip, Today } from "./Today";
import {
  adjust,
  dayKey,
  gradeOf,
  grades,
  makePlan,
  mark,
  migrate,
  rate,
  recordReview,
  roll,
  support,
  type Journal,
} from "./review";
import { SongBook } from "./SongBook";
import { chapterOf, starts, chapters } from "./advanced";
import { passages } from "./reading";
import { Breath } from "./Breath";
import { courses, coursePhase, stageNames, tasks, tips } from "./practice";
import { fingering } from "./lessons";
import { Fragment } from "react";
import { readingRows, sections } from "./reading";
import { Mark, Clef } from "./Notation";
import { useMemo, useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  Music2,
  BookOpen,
  ChartNoAxesColumn,
  Settings2,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Play,
  Pause,
  Repeat2,
  RotateCcw,
  Minus,
  Plus,
  Volume2,
  Heart,
  Wind,
  Hand,
  SlidersHorizontal,
  Check,
  X,
  ArrowRight,
  Shuffle,
  Headphones,
  Timer,
  Music,
  EyeOff,
} from "lucide-react";
import {
  lessons,
  names,
  keys,
  pitches,
  offset,
  styles,
  instruments,
  scoreFor,
} from "./lessons";
import { playbackEngine as engine } from "./engine/playback";
import { usePlaybackPosition } from "./engine/usePlaybackPosition";
import "@fontsource-variable/manrope";
import "./style.css";
const defaults = {
  id: 0,
  v: 0,
  bpm: 60,
  inst: 0,
  style: 0,
  guide: true,
  band: true,
  metro: false,
  repeat: false,
  count: true,
  short: false,
  labels: true,
  fingers: true,
  staff: false,
  part: 0,
  auto: true,
  step: 0,
  memo: "",
  course: 1,
  soloStaff: false,
  goal: "Jasmine Flower",
  last: "",
  fav: [] as string[],
};
type Pref = typeof defaults;
type Log = { p: Pref; time: number; result: string };
function load<T>(k: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") ?? d;
  } catch {
    return d;
  }
}
const pad = (n: number) => String(n).padStart(2, "0");
const help = [
  [
    "楽に構える",
    "音量を小さくして、A.01（アルト）を選びます。顔を下げずに口元に届くようストラップを調整し、左手を上、右手を下に置きましょう。",
  ],
  [
    "軽くくわえる",
    "マウスピースの先端から約1cmに上の歯を当て、下の歯を下唇で覆います。口の両端を閉じ、強くかまないようにします。",
  ],
  [
    "シを出してみる",
    "左手の人差し指で図の光ったキーを押します。親指でオクターブキーを押さず、自然に息を入れてみましょう。音が出ないときは、音量、ヘッドホンの接続、音色を確認してください。",
  ],
  [
    "伴奏と合わせる",
    "再生ボタンで４拍を数えたら、まずお手本を聴きます。「あなたの番」で同じように吹いてみましょう。苦しくなる前に休んでください。",
  ],
  [
    "練習が終わったら",
    "「練習を記録」で今日できたことを選びます。最後に電源を切り、取扱説明書に沿ってマウスピースのお手入れと水分の除去をしましょう。",
  ],
];
function Diagram({ n, octave = false }: { n: number; octave?: boolean }) {
  const fingeringInfo = fingering[n];
  return (
    <svg
      viewBox="0 0 145 250"
      className="diagram"
      role="img"
      aria-label={"標準運指 " + names[n]}
    >
      <defs>
        <linearGradient id="metal">
          <stop stopColor="#34394f" />
          <stop offset=".5" stopColor="#202435" />
          <stop offset="1" stopColor="#34394f" />
        </linearGradient>
      </defs>
      {octave && (
        <g className="thumb" data-pressed={fingeringInfo.thumb}>
          <rect
            x="105"
            y="10"
            width="39"
            height="47"
            rx="9"
            fill={fingeringInfo.thumb ? "#c5aeff" : "#262a40"}
            stroke={fingeringInfo.thumb ? "#e4d9ff" : "#707694"}
          />
          <g
            fill={fingeringInfo.thumb ? "#201634" : "#c6cbe0"}
            textAnchor="middle"
            fontSize="11"
          >
            <text x="124" y="29">
              左親指
            </text>
            <text x="124" y="46">
              {fingeringInfo.thumb ? "押す" : "離す"}
            </text>
          </g>
        </g>
      )}
      <g fill="url(#metal)" stroke="#62697e" strokeWidth="1.4">
        <rect x="53" y="3" width="41" height="244" rx="19" />
        <path d="M47 30V220M100 28V222M41 125H106" />
        {[27, 62, 97, 151, 186, 221].map((y, i) => (
          <g key={y}>
            <path d={i < 3 ? "M47 " + y + "h30" : "M100 " + y + "H70"} />
            <circle
              cx="73"
              cy={y}
              r="14"
              fill={fingeringInfo.main[i] === "1" ? "#beacff" : "#303549"}
              stroke={fingeringInfo.main[i] === "1" ? "#e3daff" : "#8790a8"}
              strokeWidth="1.8"
            />
            <circle
              cx="73"
              cy={y}
              r="10"
              fill={fingeringInfo.main[i] === "1" ? "#ad92ff" : "#3a4055"}
              stroke="none"
            />
          </g>
        ))}
        <circle cx="92" cy="44" r="5" />
        <path d="M39 31v27q-12 0-10-18Z M39 66v20q-14-2-10-14Z M107 68l10-4v28h-10z M107 97h13v15h-13z M39 167v32H28v-25z M39 205v18H27v-18z" />
      </g>
      <g stroke="#656b81" fill="none">
        <path d="M22 17h-6v89h6M22 142h-6v90h6" />
      </g>
      {[62, 187].map((y, i) => (
        <text
          key={y}
          x="16"
          y={y}
          fill="#abb1c8"
          stroke="#191c2c"
          strokeWidth="8"
          paintOrder="stroke"
          fontSize="12"
          textAnchor="middle"
        >
          {i ? "右手" : "左手"}
        </text>
      ))}
    </svg>
  );
}
function App() {
  const [p, set] = useState(() => ({ ...defaults, ...load("fs1", defaults) })),
    [log, logs] = useState(() => load<Log[]>("history1", []));
  const [breathing, setBreathing] = useState(false);
  const [modal, show] = useState(""),
    [playing, run] = useState(false),
    [beat, at] = useState(0),
    [turn, reply] = useState(false),
    [error, warn] = useState("");
  const [journal, saveJournal] = useState<Journal>(() => {
    const previous = load<Journal | null>("flow-daily-1", null);
    if (previous) return roll(previous, dayKey(), lessons.length, p.fav);
    const reviews = migrate(log);
    return {
      through: 0,
      reviews,
      plan: makePlan(dayKey(), 15, reviews, 0, lessons.length, p.fav),
    };
  });
  const [slot, setSlot] = useState(-1);
  const selected = journal.plan.items[slot];
  const activeTask =
    selected && (breathing ? selected.kind === "breath" : selected.id === p.id)
      ? selected
      : undefined;
  const dailySeconds = useRef(0);
  useEffect(() => {
    try {
      localStorage.setItem("flow-daily-1", JSON.stringify(journal));
    } catch {
      warn("今日の練習を保存できません。ブラウザの設定をご確認ください。");
    }
  }, [journal]);
  useEffect(() => {
    function refresh() {
      if (dayKey() !== journal.plan.day) {
        setSlot(-1);
        saveJournal((old) => roll(old, dayKey(), lessons.length, p.fav));
      }
    }
    const handle = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(handle);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [journal.plan.day, p.fav]);
  function beginTask(i: number) {
    const t = journal.plan.items[i];
    setSlot(i);
    setBreathing(t.kind === "breath");
    if (t.kind === "breath") pause(true);
    else
      change({
        id: t.id,
        v: t.v,
        part: 0,
        last: "",
        repeat: false,
        ...(t.kind === "free"
          ? { guide: false, auto: false, band: true }
          : { ...support(t.stage), auto: true }),
      });
    show("");
    window.scrollTo(0, 0);
  }
  function dailyPhase(remaining: number) {
    if (!dailySeconds.current) return coursePhase(p.course, remaining);
    if (!p.guide) return 2;
    return remaining > dailySeconds.current * 0.8
      ? 0
      : remaining > dailySeconds.current * 0.3
        ? 1
        : 2;
  }
  const timer = useRef(0);
  const plan = courses[p.course];
  const [phase, setPhase] = useState(0);
  const hasTasks = p.id >= 11;
  const task = tasks[p.id - 11];
  const soloOnly = !!timer.current && phase === 2 && p.soloStaff;
  const staff = soloOnly || p.staff,
    labels = !soloOnly && p.labels,
    fingers = !soloOnly && p.fingers;
  const ear = p.id === 20 && playing && turn;
  const bare = ear || (staff && !labels && !fingers);
  const [secs, seconds] = useState(0);
  useEffect(() => {
    if (!playing || !secs) return;
    const handle = setInterval(() => {
      if (timer.current > 1) seconds(--timer.current);
    }, 1000);
    return () => clearInterval(handle);
  }, [playing, !!secs]);

  const { id, v, inst, bpm } = p,
    [, title, hint] = lessons[id],
    key = id + "-" + v,
    favorite = p.fav.includes(key);
  const patch = (d: Partial<Pref>) => set((a) => ({ ...a, ...d }));
  const live = useRef(p);
  live.current = p;
  useEffect(() => {
    try {
      localStorage.setItem("fs1", JSON.stringify(p));
      localStorage.setItem("history1", JSON.stringify(log));
    } catch {
      warn("保存できません。ブラウザの保存設定をご確認ください。");
    }
  }, [p, log]);
  usePlaybackPosition(playing, at);
  const [small, resize] = useState(
    () => matchMedia("(max-width: 620px)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(max-width: 620px)");
    const update = () => resize(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const countStart = useRef(0);
  const full = useMemo(
    () => scoreFor(id, v, bpm, inst, p.short),
    [id, v, bpm, inst, p.short],
  );
  const total = full.measures.length;
  const ranges = useMemo(
    () => (id >= 29 ? passages(total) : sections(total)),
    [total, id],
  );
  const range = ranges.find((r) => r.id === p.part) ?? ranges[0];
  const gridStep = full.measures
    .slice(range.start, range.end)
    .some((m) => m.notes.some((o) => o.durationTick === 480))
    ? 0.5
    : 1;
  const score = {
    ...full,
    measures: full.measures.slice(range.start, range.end),
  };
  const size = score.measures.length * 4,
    pos = Math.min(size - gridStep, beat < 0 ? countStart.current : beat),
    bar = Math.floor(pos / 4);
  const rows = readingRows(
    score.measures.length,
    bar,
    small ? 1 : 2,
    p.repeat && !secs,
  );
  const paired = rows.length === 2;
  const notes = score.measures.flatMap((m) => m.notes),
    active =
      notes.find(
        (n) =>
          n.measureIndex === score.measures[bar]?.index &&
          pos % 4 >= n.beat - 1 &&
          pos % 4 < n.beat - 1 + n.durationTick / 960,
      ) ?? notes[0];
  const n = active.finger,
    next = notes.slice(notes.indexOf(active) + 1).find((o) => o.finger)?.finger;
  function pause(reset = false) {
    engine.stop();
    run(false);
    if (reset) {
      dailySeconds.current = 0;
      timer.current = 0;
      seconds(0);
      at(0);
      reply(false);
    }
  }
  function change(d: Partial<Pref>) {
    pause(true);
    patch(d);
  }
  function select(i: number, variant = 0) {
    setSlot(-1);
    setBreathing(false);
    change({ id: i, v: variant, part: 0, last: "" });
    show("");
  }
  function open(m: string) {
    if (m === "今日の練習")
      saveJournal((j) => roll(j, dayKey(), lessons.length, p.fav));
    if (m !== "ミキサー") pause();
    show(m);
  }
  function fail() {
    pause(true);
    warn("音を再生できません。ブラウザの音声設定をご確認ください。");
  }
  function listen(f: number) {
    pause();
    engine.listen(pitches[f] + offset[inst]).catch(fail);
  }
  function start(answer = turn, from = pos) {
    const timed = timer.current > 0;
    if (timed && dailySeconds.current && !p.guide) answer = true;
    if (timed) setPhase(dailyPhase(timer.current));
    reply(answer);
    run(true);
    countStart.current = from;
    at(timed || p.count ? -4 : from);
    engine
      .play(
        score,
        from,
        timed || p.count,
        () => ({
          ...live.current,
          guide: !answer && (timed || live.current.guide),
          repeat:
            !timed &&
            live.current.repeat &&
            (!p.auto || answer || !live.current.guide),
        }),
        () => {
          if (timed) {
            const remaining = timer.current;
            if (remaining > 1) {
              start(
                dailyPhase(remaining) === 0
                  ? false
                  : dailyPhase(remaining) === 2
                    ? true
                    : !answer,
                0,
              );
              return;
            }
          } else if (p.auto && !answer && live.current.guide) {
            start(true, 0);
            return;
          }
          if (activeTask?.kind === "free") return finishExtra();
          pause(true);
          show("練習を記録");
        },
      )
      .catch(fail);
  }
  function finishExtra() {
    pause(true);
    saveJournal((j) =>
      j.plan.day === journal.plan.day ? mark(j, slot, true) : j,
    );
    setBreathing(false);
    setSlot(-1);
    show("今日の練習");
  }
  function record(result: string) {
    const today = dayKey();
    saveJournal((j) =>
      recordReview(
        roll(j, today, lessons.length, p.fav),
        id,
        v,
        today,
        gradeOf(result),
        slot,
      ),
    );
    logs(
      [
        { p: { ...p, fav: [], memo: "" }, time: Date.now(), result },
        ...log,
      ].slice(0, 300),
    );
    change({ last: result });
    show("記録しました");
  }
  const toggle = (
    k:
      | "guide"
      | "band"
      | "metro"
      | "count"
      | "soloStaff"
      | "labels"
      | "staff"
      | "fingers"
      | "short"
      | "auto",
    label: string,
  ) => (
    <button
      className="toggle"
      disabled={!!secs && ["guide", "auto", "count"].includes(k)}
      aria-pressed={p[k]}
      onClick={() => {
        if (["short", "auto", "count"].includes(k)) pause(true);
        patch({ [k]: !p[k] });
      }}
    >
      {label}
      <i />
    </button>
  );
  const play = () => (playing ? pause() : start());
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (
        e.code === "Space" &&
        !modal &&
        !breathing &&
        !e.repeat &&
        e.target === document.body
      ) {
        e.preventDefault();
        play();
      }
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  });
  const home = () => {
    setBreathing(false);
    pause(true);
    show("");
  };
  const status =
    beat < 0
      ? "あと " + -beat + " 拍"
      : playing
        ? !n
          ? "休む"
          : turn || !p.guide
            ? "あなたの番"
            : secs && phase === 0
              ? "一緒に吹く"
              : p.auto
                ? "お手本"
                : "一緒に吹く"
        : gradeOf(p.last) === 0
          ? "復習"
          : size / 4 + " 小節";
  return (
    <>
      <header>
        <div className="wrap row">
          <button className="logo" onClick={home}>
            <AudioLines size={32} strokeWidth={2.7} />
            FlowSax
          </button>
          <nav>
            {["練習室", "レッスン", "練習記録"].map((m, i) => {
              const Icon = [Music2, BookOpen, ChartNoAxesColumn][i];
              return (
                <button
                  key={m}
                  className={i === 0 && !breathing ? "chosen" : ""}
                  onClick={() => (i ? open(m) : setBreathing(false))}
                >
                  <Icon />
                  {m}
                </button>
              );
            })}
            <button
              className={breathing ? "chosen" : ""}
              onClick={() => {
                pause(true);
                setBreathing(true);
              }}
            >
              <Wind />
              息の練習
            </button>
          </nav>
          <div className="row device">
            <button onClick={() => open("楽器と表示")}>
              <span className="light" />
              YDS-122
              <ChevronDown size={14} />
            </button>
            <button title="設定" onClick={() => open("楽器と表示")}>
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <Strip
        journal={journal}
        active={activeTask}
        onOpen={() => open("今日の練習")}
        finish={finishExtra}
        timed={
          activeTask && !breathing && !secs && !playing
            ? () => {
                dailySeconds.current = activeTask.minutes * 60;
                timer.current = dailySeconds.current;
                seconds(timer.current);
                start(!p.guide, 0);
              }
            : undefined
        }
      />

      {breathing ? (
        <Breath onComplete={() => saveJournal((j) => finishedBreath(j))} />
      ) : (
        <main className="wrap">
          <section className="hero">
            <div className="eyebrow">
              <span />
              LESSON {pad(id + 1)} <b /> 第{chapterOf(id)}章
            </div>
            <h1>{title}</h1>
            <p>
              {ear
                ? "音の高さとリズムを思い出してみましょう。"
                : bare
                  ? "音符の高さと休符を見て、次の入りを先読みしましょう。"
                  : hint}
            </p>
            <div className="heroActions">
              <button className="outline" onClick={() => open("吹き方ガイド")}>
                <BookOpen size={17} />
                吹き方ガイド
                <ChevronRight size={15} />
              </button>
              <button
                className="outline"
                onClick={() => open("時間を選んで練習")}
              >
                <Timer />
                {plan.minutes}分練習
              </button>
            </div>
          </section>
          {hasTasks && (
            <div className="study">
              <div className="assignment" role="group" aria-label="練習課題">
                {task.map((t, i) => (
                  <button
                    key={i}
                    aria-pressed={v === i}
                    onClick={() => {
                      if (v !== i) change({ v: i, part: 0, last: "" });
                    }}
                  >
                    <b>{i ? "B" : "A"}</b>
                    {t}
                    <small>{lessons[id][3][i].length / 4}小節</small>
                  </button>
                ))}
              </div>
              <button className="tip" onClick={() => open("練習のコツ")}>
                <BookOpen />
                練習のコツ
              </button>
            </div>
          )}
          {id >= 29 && (
            <SongBook
              song={p.goal}
              rename={(goal) => patch({ goal })}
              lesson={key}
              ranges={ranges}
              range={range}
              choose={(part) => change({ part })}
            />
          )}
          <div className={"grid" + (bare ? " scoreOnly" : "")}>
            <section className="panel player">
              <div className="row">
                <h2>
                  <AudioLines />
                  フレーズ練習
                </h2>
                <div className="switch">
                  {["カード", "五線譜"].map((a, i) => (
                    <button
                      key={a}
                      className={staff === !!i ? "on" : ""}
                      disabled={soloOnly}
                      onClick={() =>
                        patch(
                          i ? { staff: true } : { staff: false, labels: true },
                        )
                      }
                    >
                      {a}
                    </button>
                  ))}
                </div>
                <button
                  className="heart"
                  aria-pressed={favorite}
                  title="お気に入り"
                  onClick={() =>
                    patch({
                      fav: favorite
                        ? p.fav.filter((f) => f !== key)
                        : [...p.fav, key],
                    })
                  }
                >
                  <Heart fill={favorite ? "currentColor" : "none"} />
                </button>
              </div>
              {staff && (
                <div className="assist" role="group" aria-label="譜読みの補助">
                  {["音名＋運指", "運指のみ", "五線譜のみ"].map((t, i) => (
                    <button
                      key={t}
                      disabled={soloOnly}
                      aria-pressed={
                        labels === (i === 0) && fingers === (i !== 2)
                      }
                      onClick={() =>
                        patch({ labels: i === 0, fingers: i !== 2 })
                      }
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {!!secs && (
                <div className="row course">
                  <span>
                    {Math.floor(secs / 60)}:{pad(secs % 60)}　
                    {stageNames[phase]}
                  </span>
                  <button
                    onClick={() =>
                      activeTask?.kind === "free"
                        ? finishExtra()
                        : open("練習を記録")
                    }
                  >
                    ここまで
                  </button>
                </div>
              )}
              <div className="row sub">
                <span className="badge">{status}</span>
                <span>
                  {p.auto ? "聴く → 吹く" : "合奏"}　·　{instruments[inst]}
                </span>
                {(total > 2 || id >= 29) && (
                  <select
                    aria-label="反復区間"
                    value={range.id}
                    onChange={(e) => change({ part: +e.target.value })}
                  >
                    {ranges
                      .filter((r) => r.id < 1000 || r.id === range.id)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                  </select>
                )}
                {!hasTasks && (
                  <button onClick={() => change({ v: 1 - v })}>
                    <Shuffle size={15} />
                    別のフレーズ
                  </button>
                )}
              </div>
              {ear ? (
                <div className="ear">
                  <Music />
                  聴いた音を返してみましょう
                </div>
              ) : (
                <div className={paired ? "reader paired" : "reader"}>
                  {rows.map((indices, slot) => {
                    const current = indices.includes(bar);
                    return (
                      <section
                        key={slot}
                        className={
                          "system " + (current ? "current" : "upcoming")
                        }
                        aria-current={current ? "step" : undefined}
                      >
                        {paired && (
                          <div className="rowLabel">
                            <b>
                              {indices.length
                                ? current
                                  ? playing && beat >= 0
                                    ? "演奏中"
                                    : "現在"
                                  : "次の段"
                                : "終わり"}
                            </b>
                            {indices.length > 0 && (
                              <span>
                                {pad(indices[0] + range.start + 1)}
                                {indices.length > 1
                                  ? " – " +
                                    pad(
                                      indices[indices.length - 1] +
                                        range.start +
                                        1,
                                    )
                                  : ""}{" "}
                                小節
                              </span>
                            )}
                            {current && (
                              <span className="track">
                                {Math.floor(bar / (small ? 1 : 2)) + 1} /{" "}
                                {Math.ceil(
                                  score.measures.length / (small ? 1 : 2),
                                )}{" "}
                                段
                              </span>
                            )}
                          </div>
                        )}
                        <div className={"bars " + (staff ? "staff" : "")}>
                          {!indices.length && (
                            <div className="ending">
                              <Music /> 最後の段です
                            </div>
                          )}
                          {indices.map((idx) => {
                            const m = score.measures[idx];
                            return (
                              <div
                                key={m.index}
                                data-measure={m.number}
                                className={
                                  "bar" + (m.notes.length > 4 ? " dense" : "")
                                }
                              >
                                {staff && <Clef />}
                                {m.notes.map((o) => (
                                  <button
                                    key={o.id}
                                    style={{
                                      flex:
                                        m.notes.length > 4
                                          ? 1
                                          : o.durationTick / 960,
                                    }}
                                    className={
                                      "note " +
                                      (active === o ? "active " : "") +
                                      (o.isRest ? "rest" : "") +
                                      (o.finger === 9 ? " sharp" : "")
                                    }
                                    onClick={() => {
                                      pause();
                                      at(idx * 4 + o.beat - 1);
                                      if (o.finger) listen(o.finger);
                                    }}
                                    title={
                                      o.isRest
                                        ? "休む"
                                        : labels
                                          ? names[o.finger] + "を聴く"
                                          : "音を聴く"
                                    }
                                  >
                                    {o.link && (
                                      <i
                                        className={"arc " + o.link}
                                        aria-label={
                                          o.link === "tie" ? "タイ" : "スラー"
                                        }
                                      />
                                    )}
                                    {o.dynamics && (
                                      <b className="expression">{o.dynamics}</b>
                                    )}
                                    {!staff && o.durationTick === 480 && (
                                      <b className="expression half">½</b>
                                    )}
                                    {staff ? (
                                      <>
                                        <Mark note={o} />
                                        <small>
                                          {labels && names[o.finger]}
                                        </small>
                                      </>
                                    ) : (
                                      <>
                                        {o.isRest ? (
                                          <>
                                            <Wind size={25} />
                                            <small>休み</small>
                                          </>
                                        ) : (
                                          <>
                                            <strong>
                                              {labels ? (
                                                names[o.finger]
                                              ) : (
                                                <Music />
                                              )}
                                            </strong>
                                            <small>
                                              {labels ? keys[o.finger] : "吹く"}
                                            </small>
                                          </>
                                        )}
                                      </>
                                    )}
                                    <div className="beats">
                                      {Array.from(
                                        {
                                          length: Math.ceil(
                                            o.durationTick / 960,
                                          ),
                                        },
                                        (_, i) => (
                                          <i
                                            key={i}
                                            className={
                                              active === o &&
                                              Math.floor(
                                                (pos % 4) - (o.beat - 1),
                                              ) === i
                                                ? "now"
                                                : ""
                                            }
                                          />
                                        ),
                                      )}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
              <div className="row time">
                <span>
                  {pad(range.start + bar + 1)} / {pad(total)} 小節
                </span>
                <input
                  aria-label="再生位置"
                  type="range"
                  min="0"
                  step={gridStep}
                  max={size - gridStep}
                  value={pos}
                  style={{
                    background:
                      "linear-gradient(to right,var(--purple) " +
                      (pos / (size - gridStep)) * 100 +
                      "%,#35394e 0)",
                  }}
                  onChange={(e) => {
                    pause();
                    at(+e.target.value);
                  }}
                />
                <span>{(pos % 4) + 1} / 4 拍</span>
              </div>
              <div className="transport">
                <div className="tempo">
                  <button
                    title="テンポを下げる"
                    disabled={bpm <= 40}
                    onClick={() => change({ bpm: bpm - 5 })}
                  >
                    <Minus />
                  </button>
                  <b>
                    {bpm}
                    <small>BPM</small>
                  </b>
                  <button
                    title="テンポを上げる"
                    disabled={bpm >= 140}
                    onClick={() => change({ bpm: bpm + 5 })}
                  >
                    <Plus />
                  </button>
                </div>
                <div className="central">
                  <button title="最初に戻る" onClick={() => pause(true)}>
                    <RotateCcw />
                  </button>
                  <button
                    className="play"
                    title={playing ? "一時停止" : "再生"}
                    onClick={play}
                  >
                    {playing ? (
                      <Pause fill="currentColor" />
                    ) : (
                      <Play fill="currentColor" />
                    )}
                  </button>
                  <button
                    disabled={!!secs}
                    title="リピート"
                    aria-pressed={p.repeat}
                    onClick={() => patch({ repeat: !p.repeat })}
                  >
                    <Repeat2 />
                  </button>
                </div>
                <button className="mix" onClick={() => open("ミキサー")}>
                  <SlidersHorizontal />
                  <span>音の設定</span>
                </button>
              </div>
              <div className="bottom row">
                <label>
                  <Headphones size={18} />
                  <select
                    aria-label="伴奏スタイル"
                    value={p.style}
                    onChange={(e) => patch({ style: +e.target.value })}
                  >
                    {styles.map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                {toggle("guide", "見本")}
                {toggle("band", "伴奏")}
              </div>
            </section>
            {!bare && (
              <section className="panel side">
                <div className="row">
                  <h2>
                    <Hand />
                    運指ガイド
                  </h2>
                  <button
                    title="運指の表示設定"
                    onClick={() => open("楽器と表示")}
                  >
                    <Settings2 />
                  </button>
                </div>
                <div className="diagramArea">
                  {p.fingers ? (
                    <Diagram n={n} octave={id >= 13} />
                  ) : (
                    <button onClick={() => patch({ fingers: true })}>
                      <EyeOff />
                      表示する
                    </button>
                  )}
                  <div className="pitch">
                    {labels || !n ? (
                      <>
                        <strong>{n ? names[n] : <Wind size={40} />}</strong>
                        <b>{n ? keys[n] : "休み"}</b>
                      </>
                    ) : (
                      <Music />
                    )}
                    <button
                      disabled={!n}
                      title="見本音を聴く"
                      onClick={() => listen(n)}
                    >
                      <Volume2 size={19} />
                    </button>
                    <span>
                      次の音　{labels && next ? names[next] : next ? "♪" : "—"}
                    </span>
                  </div>
                </div>
                <div className="instruction">
                  <span />
                  <div>
                    {!n
                      ? active.durationTick === 480
                        ? "半拍休んで裏から入る"
                        : "指を休めて息継ぎ"
                      : !p.fingers
                        ? "標準運指"
                        : fingering[n].text}
                  </div>
                </div>
              </section>
            )}
          </div>
          <footer className="row">
            <button disabled={!id} onClick={() => select(id - 1)}>
              <ChevronLeft />
              前のレッスン
            </button>
            <button
              className="save"
              onClick={() =>
                activeTask?.kind === "free" ? finishExtra() : open("練習を記録")
              }
            >
              <Check />
              {activeTask?.kind === "free" ? "自由演奏を完了" : "練習を記録"}
            </button>
            <button
              disabled={id === lessons.length - 1}
              onClick={() => select(id + 1)}
            >
              次のレッスン
              <ChevronRight />
            </button>
          </footer>
          {error && <p>{error}</p>}
        </main>
      )}
      {modal && (
        <dialog
          open
          ref={(el) => {
            if (el && !el.matches(":modal")) {
              el.close();
              el.showModal();
            }
          }}
          onCancel={() => show("")}
          onClick={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <article>
            <div className="row">
              <h2>{modal}</h2>
              <button title="閉じる" onClick={() => show("")}>
                <X />
              </button>
            </div>
            {modal === "今日の練習" && (
              <Today
                journal={journal}
                begin={beginTask}
                check={(i) =>
                  saveJournal((j) => mark(j, i, !j.plan.items[i].done))
                }
                configure={(minutes, through) => {
                  pause(true);
                  setSlot(-1);
                  saveJournal((j) =>
                    adjust(j, minutes, through, lessons.length, p.fav),
                  );
                }}
              />
            )}
            {modal === "練習のコツ" && hasTasks && (
              <>
                <h3>{title}</h3>
                <p>{tips[id - 11]}</p>
                <div className="tryNotes">
                  {[
                    ...new Set(
                      notes.filter((o) => o.finger).map((o) => o.finger),
                    ),
                  ].map((f) => (
                    <button key={f} onClick={() => listen(f)}>
                      <Volume2 />
                      {names[f]} {keys[f]}
                    </button>
                  ))}
                </div>
                <p>
                  まずＡで運指を確認し、Ｂで伴奏に合わせます。五線譜に切り替えたら音名を隠し、慣れたら「五線譜のみ」で試してみましょう。
                </p>
                {id === 16 && (
                  <p>
                    この課題はオリジナル曲です。目標曲の好きな一節を思い浮かべて、言葉の切れ目で息を吸ってみましょう。
                  </p>
                )}
                <button className="primary" onClick={() => show("")}>
                  練習に戻る
                </button>
              </>
            )}
            {modal === "時間を選んで練習" && (
              <>
                <p>
                  {title}
                  {hasTasks ? " · " + task[v] : ""}　{range.label}
                </p>
                <div className="durations">
                  {courses.map(({ minutes }, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (i !== p.course) change({ course: i });
                      }}
                      aria-pressed={i === p.course}
                    >
                      {minutes}分
                    </button>
                  ))}
                </div>
                <ol className="phases">
                  {[
                    plan.warm,
                    plan.minutes * 60 - plan.warm - plan.solo,
                    plan.solo,
                  ].map((duration, i) => (
                    <li key={i}>
                      {stageNames[i]}
                      <b>
                        {Math.floor(duration / 60)}分{duration % 60 ? "半" : ""}
                      </b>
                    </li>
                  ))}
                </ol>
                {toggle("soloStaff", "最後は五線譜だけで挑戦")}
                <p>
                  選んだ区間を繰り返します。各段階はフレーズの終わりに切り替わります。息が足りない時は一時停止で休みましょう。
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    show("");
                    dailySeconds.current = 0;
                    timer.current = plan.minutes * 60;
                    seconds(timer.current);
                    patch({
                      guide: true,
                      repeat: false,
                      auto: true,
                      count: true,
                    });
                    start(false, 0);
                  }}
                >
                  <Play />
                  最初から始める
                </button>
              </>
            )}
            {modal === "楽器と表示" && (
              <>
                <p>YAMAHA YDS-122　·　標準運指</p>
                <select
                  value={inst}
                  onChange={(e) => change({ inst: +e.target.value })}
                >
                  {instruments.map((a, i) => (
                    <option key={a} value={i}>
                      {a}
                    </option>
                  ))}
                </select>
                <button className="line" onClick={() => listen(1)}>
                  <Volume2 />
                  シの音を確認
                </button>
                {toggle("fingers", "運指図")}
                {toggle("labels", "音名を表示")}
                <p>
                  本体も同じ音色に設定してください。伴奏を本体の AUX IN
                  に入れるときは、本体のヘッドホン端子で聴きます。MIDI
                  接続は不要です。
                </p>
                <label>
                  息の設定メモ
                  <input
                    value={p.memo}
                    placeholder="抵抗感 3 ／ 反応 5"
                    onChange={(e) => patch({ memo: e.target.value })}
                  />
                </label>
              </>
            )}
            {modal === "ミキサー" && (
              <>
                {toggle("guide", "見本のメロディ")}
                {toggle("band", "伴奏")}
                {toggle("metro", "メトロノーム")}
                {toggle("count", "最初に４拍カウント")}
                {toggle("short", "伸ばす音を１拍に短縮")}
                {toggle("auto", "お手本のあとに自分の番")}
                <p>
                  自分の番では見本音が消えます。リピートをオンにすると、自分の番を繰り返せます。
                </p>
              </>
            )}
            {modal === "吹き方ガイド" && (
              <>
                <div className="steps">
                  {help.map((a, i) => (
                    <button
                      key={i}
                      className={i === p.step ? "here" : ""}
                      onClick={() => patch({ step: i })}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <h3>{help[p.step][0]}</h3>
                <p>{help[p.step][1]}</p>
                {p.step === 2 && (
                  <div className="row">
                    <Diagram n={1} />
                    <button onClick={() => listen(1)}>
                      <Volume2 />
                      シを聴く
                    </button>
                  </div>
                )}
                <a
                  href="https://jp.yamaha.com/download/files/3229398"
                  target="_blank"
                  rel="noreferrer"
                >
                  YDS-122 取扱説明書 ↗
                </a>
                <button
                  className="primary"
                  onClick={() => {
                    if (p.step === 3) {
                      select(0);
                      patch({ step: 4, guide: true, count: true, auto: true });
                      return;
                    }
                    if (p.step === 4) {
                      show("");
                      patch({ step: 0 });
                      return;
                    }
                    patch({ step: p.step + 1 });
                  }}
                >
                  {p.step === 4
                    ? "閉じる"
                    : p.step === 3
                      ? "最初の練習へ"
                      : "次へ"}
                  <ArrowRight />
                </button>
              </>
            )}
            {modal === "レッスン" && (
              <>
                <p>全{lessons.length}レッスン　·　各２フレーズ</p>
                <div className="chapters">
                  {starts.map((k, i) => (
                    <button
                      key={k}
                      onClick={() =>
                        document
                          .getElementById("chapter" + k)
                          ?.scrollIntoView({ block: "start" })
                      }
                    >
                      第{i + 1}章
                    </button>
                  ))}
                </div>
                {lessons.map(([, t, , variants], i) => (
                  <Fragment key={i}>
                    {starts.includes(i) && (
                      <h3 id={"chapter" + i}>
                        第{chapterOf(i)}章　{chapters[chapterOf(i) - 1]}
                      </h3>
                    )}
                    <button className="line" key={i} onClick={() => select(i)}>
                      <b>{pad(i + 1)}</b>
                      {t}
                      <small className="length">
                        {[
                          ...new Set(variants.map((line) => line.length / 4)),
                        ].join("・")}
                        小節
                      </small>
                      {log.some(
                        (a) => a.p.id === i && gradeOf(a.result) !== 0,
                      ) ? (
                        <Check />
                      ) : (
                        <ChevronRight />
                      )}
                    </button>
                  </Fragment>
                ))}
                <h3>お気に入り</h3>
                {!p.fav.length && <p>ハートでフレーズを保存できます。</p>}
                {p.fav.map((k) => {
                  const [i, j] = k.split("-").map(Number);
                  return (
                    <button
                      className="line"
                      key={k}
                      onClick={() => select(i, j)}
                    >
                      <Heart />
                      {lessons[i][1]} · {j + 1}
                    </button>
                  );
                })}
              </>
            )}
            {modal === "練習記録" && (
              <>
                <p>このブラウザの記録　·　{log.length} 回</p>
                <label>
                  吹きたい曲・練習したいところ
                  <input
                    value={p.goal}
                    onChange={(e) => patch({ goal: e.target.value })}
                  />
                </label>
                {!log.length && (
                  <p>練習室の「練習を記録」で、できたことを残しましょう。</p>
                )}
                {log.map(({ time, p: q, result }) => (
                  <button
                    key={time}
                    className="line history"
                    onClick={() => {
                      setBreathing(false);
                      setSlot(-1);
                      change({
                        ...q,
                        goal: p.goal,
                        memo: p.memo,
                        fav: p.fav,
                        last: result,
                      });
                      show("");
                    }}
                  >
                    <span>
                      {new Date(time).toLocaleDateString("ja-JP")}　
                      {lessons[q.id][1]}
                      <br />
                      {q.id >= 11 ? (q.v ? "B · " : "A · ") : ""}
                      {q.bpm} BPM · {styles[q.style]} · {result}
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </>
            )}
            {modal === "練習を記録" && (
              <>
                <p>
                  {title}　·　{bpm} BPM
                </p>
                {grades.map((r, g) => (
                  <button
                    key={r}
                    className="line grade"
                    onClick={() => record(r)}
                  >
                    <span>
                      {r}
                      <small>
                        {!id
                          ? ["もう一度", "音が出た", "伴奏に入れた"][g]
                          : ["もう一度", "ちょうどいい", "見本なしで吹けた"][g]}
                      </small>
                    </span>
                    <b>
                      次回{" "}
                      {rate(journal.reviews[id], id, v, dayKey(), g)
                        .due.slice(5)
                        .replace("-", "/")}
                    </b>
                  </button>
                ))}
              </>
            )}
            {modal === "記録しました" && (
              <>
                <h3>
                  次の復習　{journal.reviews[id]?.due.replaceAll("-", "/")}
                </h3>
                <button className="primary" onClick={() => show("今日の練習")}>
                  今日の練習に戻る
                  <ChevronRight />
                </button>
                <p>
                  {gradeOf(p.last) === 0
                    ? "明日もう一度復習しましょう。音の設定で伸ばす音を短くできます。"
                    : "今日の一歩を保存しました。もう一度吹くときは、見本を消して試してみましょう。"}
                </p>
                <button
                  className="line"
                  onClick={() => {
                    patch({ step: 4 });
                    show("吹き方ガイド");
                  }}
                >
                  お手入れの確認
                  <ChevronRight />
                </button>
                <button
                  className="line"
                  onClick={() => {
                    if (id < lessons.length - 1 && gradeOf(p.last) !== 0)
                      select(id + 1);
                    else home();
                  }}
                >
                  {id < lessons.length - 1 && gradeOf(p.last) !== 0
                    ? "次のレッスンへ"
                    : "練習に戻る"}
                </button>
              </>
            )}
          </article>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
