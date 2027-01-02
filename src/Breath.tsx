import { useEffect, useRef, useState } from "react";
import { Wind, Usb, Play, Square, Volume2, Target } from "lucide-react";
import { BreathInput, exercises, goal, sources } from "./breathMidi";
import "./breath.css";

const repeats = 6;
function monitor() {
  const context = new AudioContext(),
    osc = context.createOscillator(),
    gain = context.createGain();
  gain.gain.value = 0;
  osc.frequency.value = 330;
  osc.connect(gain).connect(context.destination);
  osc.start();
  return {
    context,
    update: (value: number) =>
      gain.gain.setTargetAtTime(
        (value / 127) * 0.09,
        context.currentTime,
        0.025,
      ),
  };
}
export function Breath({ onComplete }: { onComplete: () => void }) {
  const [access, setAccess] = useState<MIDIAccess>(),
    [ports, setPorts] = useState<MIDIInput[]>([]),
    [port, setPort] = useState<MIDIInput>();
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false),
    [choice, setChoice] = useState("");
  const [index, select] = useState(0),
    [base, setBase] = useState(60),
    [start, setStart] = useState<number | null>(null);
  const [sound, setSound] = useState(false),
    [audioError, setAudioError] = useState(false);
  const input = useRef(new BreathInput()),
    audio = useRef<ReturnType<typeof monitor> | null>(null);
  const [time, tick] = useState(0),
    samples = useRef<number[]>([]),
    counts = useRef([0, 0]);
  const supported = window.isSecureContext && !!navigator.requestMIDIAccess;
  function reset() {
    setStart(null);
    samples.current = [];
    counts.current = [0, 0];
    tick(performance.now());
  }
  function clear() {
    input.current = new BreathInput();
    audio.current?.update(0);
    reset();
  }
  async function connect() {
    setPending(true);
    setError("");
    try {
      setAccess(await navigator.requestMIDIAccess());
    } catch {
      setError(
        "MIDIを開けません。サイトの設定でMIDIを許可し、再度接続してください。",
      );
    } finally {
      setPending(false);
    }
  }
  useEffect(() => {
    if (!access) return;
    function refresh() {
      const list = Array.from(access!.inputs.values()).filter(
        (p) => p.state === "connected",
      );
      setPorts(list);
      setPort((old) =>
        old && list.includes(old)
          ? old
          : (list.find((p) => /YDS/i.test(p.name || "")) ??
            (list.length === 1 ? list[0] : undefined)),
      );
    }
    refresh();
    access.addEventListener("statechange", refresh);
    return () => access.removeEventListener("statechange", refresh);
  }, [access]);
  useEffect(() => {
    if (!port) return;
    let active = true;
    setError("");
    port.open().catch(() => {
      if (active)
        setError(
          "入力を開けません。他のMIDIアプリを閉じてから再接続してください。",
        );
    });
    return () => {
      active = false;
      void port.close().catch(() => {});
    };
  }, [port]);
  useEffect(() => {
    clear();
    if (!port) return;
    const receive = (e: MIDIMessageEvent) => {
      if (e.data) {
        input.current.read(e.data, choice);
        audio.current?.update(input.current.value);
      }
    };
    port.addEventListener("midimessage", receive);
    return () => {
      port.removeEventListener("midimessage", receive);
      audio.current?.update(0);
    };
  }, [port, choice]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        clear();
        audio.current?.context.close();
        audio.current = null;
        setSound(false);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      audio.current?.context.close();
    };
  }, []);
  async function toggleAudio() {
    if (audio.current) {
      audio.current.context.close();
      audio.current = null;
      setSound(false);
      return;
    }
    try {
      const a = monitor();
      audio.current = a;
      await a.context.resume();
      if (audio.current === a) {
        a.update(input.current.value);
        setSound(true);
        setAudioError(false);
      }
    } catch {
      audio.current?.context.close();
      audio.current = null;
      setAudioError(true);
    }
  }
  // 3 seconds to prepare, then six cycles of four seconds playing and six resting.
  const elapsed = start === null ? -3 : (time - start) / 1000 - 3;
  const done = elapsed >= repeats * 10,
    run = start !== null && !done;
  const completed = useRef<number | null>(null);
  useEffect(() => {
    if (done && completed.current !== start) {
      completed.current = start;
      onComplete();
    }
  }, [done, start, onComplete]);

  useEffect(() => {
    if (!port) return;
    const id = setInterval(
      () => {
        const now = performance.now();
        if (start !== null && !done) {
          const sec = (now - start) / 1000 - 3;
          if (sec >= 0 && sec < 10 * repeats && sec % 10 < 4) {
            const t = (sec % 10) / 4,
              slot = Math.floor(sec / 10) * 100 + Math.floor(t * 100);
            if (slot >= samples.current.length) {
              const value = input.current.value;
              samples.current[slot] = value;
              counts.current[1]++;
              if (value > 0 && Math.abs(value - goal(index, t, base)) <= 10)
                counts.current[0]++;
            }
          }
        }
        tick(now);
      },
      run ? 40 : 100,
    );
    return () => clearInterval(id);
  }, [port, start, index, base, run, done]);
  const data = input.current,
    exercise = exercises[index];
  const round = Math.max(0, Math.min(repeats - 1, Math.floor(elapsed / 10))),
    s = Math.max(0, elapsed % 10);
  const playing = run && elapsed >= 0 && s < 4;
  const phase = done
    ? "おつかれさまでした"
    : !run
      ? "準備"
      : elapsed < 0
        ? "構える"
        : playing
          ? "吹く"
          : "休む";
  const seconds = elapsed < 0 ? -elapsed : playing ? 4 - s : 10 - s;
  const trace = samples.current.slice(round * 100, round * 100 + 100);
  const y = (v: number) => 134 - v;
  const line = Array.from(
    { length: 101 },
    (_, i) => i * 6 + "," + y(goal(index, i / 100, base)),
  ).join(" ");
  const label = port
    ? data.source || "信号待ち"
    : access
      ? "入力待ち"
      : "未接続";
  const score = counts.current[1]
    ? Math.round((100 * counts.current[0]) / counts.current[1])
    : 0;
  return (
    <main className="wrap breath">
      <div className="row btitle">
        <div>
          <div className="eyebrow">WARM UP　 /　USB MIDI</div>
          <h1>息のトレーニング</h1>
        </div>
        <button
          className="usb"
          disabled={pending || !supported}
          onClick={() => {
            if (access) {
              setAccess(undefined);
              setPorts([]);
              setPort(undefined);
              setChoice("");
              if (sound) void toggleAudio();
            } else void connect();
          }}
        >
          <Usb />
          {pending ? "接続中" : access ? "接続を解除" : "USB接続"}
        </button>
      </div>
      <div className="bpanel connection">
        {!supported ? (
          <p>
            HTTPSで公開されたFlowSaxをPC版ChromeまたはEdgeで開いてください。
          </p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !access ? (
          <p>
            データ通信対応のUSBケーブルでYDS-122とPCをつなぎ、「USB接続」でMIDIを許可します。
          </p>
        ) : !ports.length ? (
          <p>
            入力機器が見つかりません。電源とケーブルを確認して、USBを挿し直してください。
          </p>
        ) : (
          <div className="devices">
            <label>
              入力
              <select
                value={port?.id || ""}
                onChange={(e) =>
                  setPort(ports.find((p) => p.id === e.target.value))
                }
              >
                <option disabled value="">
                  機器を選択
                </option>
                {ports.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name || p.id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              息の信号
              <select
                value={choice}
                onChange={(e) => setChoice(e.target.value)}
              >
                <option value="">自動検出</option>
                {Array.from(new Set([...sources, ...data.seen, choice]))
                  .filter(Boolean)
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </select>
            </label>
            <span>直近の受信　{data.last || "―"}</span>
          </div>
        )}
        <details>
          <summary>YDS-122の設定・反応しないとき</summary>
          <p>
            本体のVOICEで「CtL」（MIDIコントローラーモード）を選びます。このモードでは本体から音が出ません。確認音を使う場合はヘッドホンをPCにつなぎ、音量を下げてください。練習後は本体を元の音色に戻します。
          </p>
          <p>
            シを伸ばし、息をゆっくり強めたり弱めたりします。自動検出はCC2・CC11・チャンネル圧に対応。反応しない場合は「息の信号」で息に合わせて変わる番号を選択してください。音符しか届かない場合は計測できません。YDS
            ControllerのMIDI送信設定も確認してください。
          </p>
          <p>
            表示は楽器が送るMIDI値（0〜127）です。息の量や圧力の実測値ではありません。データはこの画面だけで使います。
          </p>
        </details>
      </div>
      <div className="bgrid">
        <div className="bpanel bchart">
          <div className="row">
            <h2>
              <Wind />
              {exercise.name}
            </h2>
            <span className="btag">{label}</span>
          </div>
          <p>{exercise.tip}</p>
          <div className="row bmeasure">
            <div>
              <span>いまの息　</span>
              <strong>{data.source ? data.value : "—"}</strong> / 127
            </div>
            <div className="bcue" aria-live="polite">
              {phase}
              {run && "　" + Math.ceil(seconds) + "秒"}
            </div>
          </div>
          <div className="bmeter">
            <i style={{ width: (data.value / 127) * 100 + "%" }} />
          </div>
          <div className="bkey">
            <span>━ お手本</span>
            <span>━ あなたの息</span>
            <span>
              {start !== null ? round + 1 : 0} / {repeats} 回
            </span>
          </div>
          <svg
            className="bplot"
            viewBox="0 0 600 164"
            role="img"
            aria-label="4秒間の息の強さと目標のグラフ"
          >
            {[7, 39, 71, 103, 134].map((h) => (
              <path key={h} d={"M0 " + h + "h600"} stroke="#373b52" />
            ))}
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <path d={"M" + i * 150 + " 7v127"} stroke="#373b52" />
                <text
                  x={i * 150}
                  y={159}
                  fontSize="17"
                  fill="#a5aac2"
                  textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}
                >
                  {i}秒
                </text>
              </g>
            ))}
            <polyline
              points={line}
              stroke="#b69aff"
              strokeOpacity=".17"
              strokeWidth="20"
              fill="none"
            />
            <polyline
              points={line}
              stroke="#b69aff"
              strokeWidth="3"
              fill="none"
            />
            {playing && (
              <path stroke="#ffffff70" d={"M" + s * 150 + " 6v128"} />
            )}
            <polyline
              points={trace.map((v, i) => i * 6 + "," + y(v)).join(" ")}
              stroke="#63e3cb"
              strokeWidth="4"
              fill="none"
            />
          </svg>
          <p role="status">
            {done
              ? "全６回で目標の帯に入った時間　" +
                score +
                "%　ゆっくり休みましょう。"
              : run
                ? playing
                  ? "紫の帯を目安に、無理のない強さで。"
                  : elapsed < 0
                    ? "左手の人差し指でシを準備します。"
                    : "息を整えましょう。苦しいときはここで終了。"
                : !data.source
                  ? "接続後、シを軽く吹いてメーターの動きを確認します。"
                  : "４秒吹いて６秒休む練習を６回。いつでも中止できます。"}
          </p>
          <button
            className="bstart"
            disabled={!run && !data.source}
            onClick={() => {
              reset();
              if (!run) {
                const now = performance.now();
                tick(now);
                setStart(now);
              }
            }}
          >
            {run ? <Square /> : <Play />}
            {run ? "中止する" : done ? "もう一度" : "１分練習を始める"}
          </button>
        </div>
        <div className="bpanel bmenu">
          <h2>練習メニュー</h2>
          {exercises.map((a, i) => (
            <button
              key={i}
              disabled={run}
              aria-pressed={index === i}
              onClick={() => {
                reset();
                select(i);
              }}
            >
              <svg width="40" height="24" viewBox="0 0 40 24">
                <polyline
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                  points={a.points
                    .map((v, j) =>
                      [2 + (j * 36) / (a.points.length - 1), 24 - v * 16].join(
                        ",",
                      ),
                    )
                    .join(" ")}
                />
              </svg>
              {a.name}
            </button>
          ))}
          <div className="bbase">
            <label>
              楽に吹ける強さ　{base}
              <input
                type="range"
                min="15"
                max="100"
                disabled={run}
                value={base}
                onChange={(e) => {
                  reset();
                  setBase(+e.target.value);
                }}
              />
            </label>
            <button
              disabled={run || !data.value}
              onClick={() => {
                reset();
                setBase(Math.max(15, Math.min(100, data.value)));
              }}
            >
              <Target />
              今の息を基準にする
            </button>
            <p>シを楽に伸ばしながら押します。数値は目安です。</p>
          </div>
          <button
            className="toggle"
            aria-pressed={sound}
            disabled={!port}
            onClick={toggleAudio}
          >
            <Volume2 />
            PCで確認音を鳴らす
            <i />
          </button>
          {audioError && <p>音声を開始できませんでした。</p>}
          <p>息に合わせて音量が変わる固定音です。</p>
        </div>
      </div>
    </main>
  );
}
