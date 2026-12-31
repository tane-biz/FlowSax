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
function Diagram({ n }: { n: number }) {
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
              fill={n > i ? "#beacff" : "#303549"}
              stroke={n > i ? "#e3daff" : "#8790a8"}
              strokeWidth="1.8"
            />
            <circle
              cx="73"
              cy={y}
              r="10"
              fill={n > i ? "#ad92ff" : "#3a4055"}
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
  const [modal, show] = useState(""),
    [playing, run] = useState(false),
    [beat, at] = useState(0),
    [turn, reply] = useState(false),
    [error, warn] = useState("");
  const timer = useRef(0);
  const [secs, seconds] = useState(0);
  useEffect(() => {
    if (!playing || !secs) return;
    const handle = setInterval(() => {
      if (timer.current > 1) seconds(--timer.current);
    }, 1000);
    return () => clearInterval(handle);
  }, [playing, !!secs]);

  const { id, v, inst, bpm } = p,
    [level, title, hint] = lessons[id],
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
  const ranges = sections(total);
  const range = ranges.find((r) => r.id === p.part) ?? ranges[0];
  const score = {
    ...full,
    measures: full.measures.slice(range.start, range.end),
  };
  const size = score.measures.length * 4,
    pos = Math.min(size - 1, beat < 0 ? countStart.current : beat),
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
    change({ id: i, v: variant, part: 0, last: "" });
    show("");
  }
  function open(m: string) {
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
                remaining > 240 ? false : remaining <= 90 ? true : !answer,
                0,
              );
              return;
            }
          } else if (p.auto && !answer && live.current.guide) {
            start(true, 0);
            return;
          }
          pause(true);
          show("練習を記録");
        },
      )
      .catch(fail);
  }
  function record(result: string) {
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
            : secs > 240
              ? "一緒に吹く"
              : p.auto
                ? "お手本"
                : "一緒に吹く"
        : p.last === "もう一度"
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
                  className={i === 0 ? "chosen" : ""}
                  onClick={() => (i ? open(m) : show(""))}
                >
                  <Icon />
                  {m}
                </button>
              );
            })}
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
      <main className="wrap">
        <section className="hero">
          <div className="eyebrow">
            <span />
            LESSON {pad(id + 1)} <b /> STEP {level}
          </div>
          <h1>{title}</h1>
          <p>{hint}</p>
          <div className="heroActions">
            <button className="outline" onClick={() => open("吹き方ガイド")}>
              <BookOpen size={17} />
              吹き方ガイド
              <ChevronRight size={15} />
            </button>
            <button className="outline" onClick={() => open("5分練習")}>
              <Timer />
              5分練習
            </button>
          </div>
        </section>
        <div className="grid">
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
                    className={p.staff === !!i ? "on" : ""}
                    onClick={() => patch({ staff: !!i })}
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
            {!!secs && (
              <div className="row course">
                <span>
                  {Math.floor(secs / 60)}:{pad(secs % 60)}　
                  {secs > 240
                    ? "見本と一緒に"
                    : secs > 90
                      ? "聴いて返す"
                      : "自分で吹く"}
                </span>
                <button onClick={() => open("練習を記録")}>ここまで</button>
              </div>
            )}
            <div className="row sub">
              <span className="badge">{status}</span>
              <span>
                {p.auto ? "聴く → 吹く" : "合奏"}　·　{instruments[inst]}
              </span>
              {total > 2 && (
                <select
                  aria-label="反復区間"
                  value={p.part}
                  onChange={(e) => change({ part: +e.target.value })}
                >
                  {ranges.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              )}
              <button onClick={() => change({ v: 1 - v })}>
                <Shuffle size={15} />
                別のフレーズ
              </button>
            </div>
            <div className={paired ? "reader paired" : "reader"}>
              {rows.map((indices, slot) => {
                const current = indices.includes(bar);
                return (
                  <section
                    key={slot}
                    className={"system " + (current ? "current" : "upcoming")}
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
                                  indices[indices.length - 1] + range.start + 1,
                                )
                              : ""}{" "}
                            小節
                          </span>
                        )}
                        {current && (
                          <span className="track">
                            {Math.floor(bar / (small ? 1 : 2)) + 1} /{" "}
                            {Math.ceil(score.measures.length / (small ? 1 : 2))}{" "}
                            段
                          </span>
                        )}
                      </div>
                    )}
                    <div className={"bars " + (p.staff ? "staff" : "")}>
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
                            className="bar"
                          >
                            {p.staff && <Clef />}
                            {m.notes.map((o) => (
                              <button
                                key={o.id}
                                style={{ flex: o.durationTick / 960 }}
                                className={
                                  "note " +
                                  (active === o ? "active " : "") +
                                  (o.isRest ? "rest" : "")
                                }
                                onClick={() => {
                                  pause();
                                  at(idx * 4 + o.beat - 1);
                                  if (o.finger) listen(o.finger);
                                }}
                                title={
                                  o.isRest ? "休む" : names[o.finger] + "を聴く"
                                }
                              >
                                {p.staff ? (
                                  <>
                                    <Mark note={o} />
                                    <small>{p.labels && names[o.finger]}</small>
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
                                          {p.labels ? (
                                            names[o.finger]
                                          ) : (
                                            <Music />
                                          )}
                                        </strong>
                                        <small>
                                          {p.labels ? keys[o.finger] : "吹く"}
                                        </small>
                                      </>
                                    )}
                                  </>
                                )}
                                <div className="beats">
                                  {Array.from(
                                    { length: o.durationTick / 960 },
                                    (_, i) => (
                                      <i
                                        key={i}
                                        className={
                                          active === o &&
                                          pos % 4 === o.beat - 1 + i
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
            <div className="row time">
              <span>
                {pad(range.start + bar + 1)} / {pad(total)} 小節
              </span>
              <input
                aria-label="再生位置"
                type="range"
                min="0"
                max={size - 1}
                value={pos}
                style={{
                  background:
                    "linear-gradient(to right,var(--purple) " +
                    (pos / (size - 1)) * 100 +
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
          <section className="panel side">
            <div className="row">
              <h2>
                <Hand />
                運指ガイド
              </h2>
              <button title="運指の表示設定" onClick={() => open("楽器と表示")}>
                <Settings2 />
              </button>
            </div>
            <div className="diagramArea">
              {p.fingers ? (
                <Diagram n={n} />
              ) : (
                <button onClick={() => patch({ fingers: true })}>
                  <EyeOff />
                  表示する
                </button>
              )}
              <div className="pitch">
                {p.labels || !n ? (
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
                  次の音　{p.labels && next ? names[next] : next ? "♪" : "—"}
                </span>
              </div>
            </div>
            <div className="instruction">
              <span />
              <div>
                {!n
                  ? "指を休めて息継ぎ"
                  : !p.fingers
                    ? "標準運指"
                    : n <= 3
                      ? "左手の" +
                        [
                          "",
                          "人差し指",
                          "人差し指・中指",
                          "人差し指・中指・薬指",
                        ][n]
                      : "左手３本 ＋ 右手" + (n - 3) + "本"}
              </div>
            </div>
          </section>
        </div>
        <footer className="row">
          <button disabled={!id} onClick={() => select(id - 1)}>
            <ChevronLeft />
            前のレッスン
          </button>
          <button className="save" onClick={() => open("練習を記録")}>
            <Check />
            練習を記録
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
            {modal === "5分練習" && (
              <>
                <p>
                  「{title}
                  」で、短いフレーズを繰り返します。各回の前に４拍の準備があります。
                </p>
                <p>
                  １分　見本と一緒に音を出す
                  <br />
                  ２分半　聴く番と吹く番を交代
                  <br />
                  １分半　見本を消して自分で吹く
                </p>
                <p>
                  区切りはフレーズの終わりに合わせます。いつでも一時停止して休めます。
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    show("");
                    timer.current = 300;
                    seconds(300);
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
                {lessons.map(([l, t], i) => (
                  <button className="line" key={i} onClick={() => select(i)}>
                    <b>{pad(i + 1)}</b>
                    {t}
                    <small className="length">
                      {lessons[i][3][0].length / 4}小節
                    </small>
                    {log.some(
                      (a) => a.p.id === i && a.result !== "もう一度",
                    ) ? (
                      <Check />
                    ) : (
                      <ChevronRight />
                    )}
                  </button>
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
                {[
                  "もう一度",
                  ...(!id
                    ? ["音が出た", "伴奏に入れた"]
                    : ["ちょうどいい", "見本なしで吹けた"]),
                ].map((r) => (
                  <button key={r} className="line" onClick={() => record(r)}>
                    {r}
                    <Check />
                  </button>
                ))}
              </>
            )}
            {modal === "記録しました" && (
              <>
                <p>
                  {p.last === "もう一度"
                    ? "次も同じフレーズから始めます。音の設定で伸ばす音を短くできます。"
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
                  className="primary"
                  onClick={() => {
                    if (id < lessons.length - 1 && p.last !== "もう一度")
                      select(id + 1);
                    else home();
                  }}
                >
                  {id < lessons.length - 1 && p.last !== "もう一度"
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
