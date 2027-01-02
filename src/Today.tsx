import { useState } from "react";
import { Check, ChevronRight, Wind, Heart, CalendarDays } from "lucide-react";
import { aids, grades, kinds, type Journal, type Task } from "./review";
import { lessons } from "./lessons";
import "./today.css";

export function label(t: Task) {
  return t.kind === "breath"
    ? "ロングトーンなど２回"
    : "L" + String(t.id + 1).padStart(2, "0") + "　" + lessons[t.id][1];
}
export function Strip({
  journal,
  active,
  onOpen,
  finish,
  timed,
}: {
  journal: Journal;
  active?: Task;
  onOpen: () => void;
  finish: () => void;
  timed?: () => void;
}) {
  const { items } = journal.plan;
  const count = items.filter((t) => t.done).length;
  const next = items.find((t) => !t.done);
  return (
    <div className="wrap todayStrip">
      <button className="dailyLink" onClick={onOpen}>
        <CalendarDays />
        今日の練習{" "}
        <b>
          {count} / {items.length}
        </b>
        <ChevronRight />
      </button>
      <div className="stripes">
        {items.map((t, i) => (
          <i className={t.done ? "done" : ""} key={i} />
        ))}
      </div>
      <span>
        {active && !active.done
          ? kinds[active.kind] + " · " + active.minutes + "分"
          : next
            ? "次は " + label(next)
            : "今日のメニューは完了です"}
      </span>
      {active &&
        !active.done &&
        (active.kind === "breath" || active.kind === "free") && (
          <button className="quick" onClick={finish}>
            <Check />
            完了
          </button>
        )}
      {timed && active && !active.done && (
        <button className="quick" onClick={timed}>
          {active.minutes}分スタート
        </button>
      )}
    </div>
  );
}

export function Today({
  journal,
  begin,
  check,
  configure,
}: {
  journal: Journal;
  begin: (i: number) => void;
  check: (i: number) => void;
  configure: (minutes: number, through: number) => void;
}) {
  const { plan, reviews, through } = journal;
  const [baseline, set] = useState(through);
  const history = Object.values(reviews).sort((a, b) =>
    a.due.localeCompare(b.due),
  );
  const done = plan.items.filter((t) => t.done).length;
  const left = plan.items
    .filter((t) => !t.done)
    .reduce((sum, t) => sum + t.minutes, 0);
  return (
    <div className="todayBody">
      <div className="todayHead">
        <span>
          {plan.day.slice(5).replace("-", "/")}　{done} / {plan.items.length}{" "}
          完了
        </span>
        <div>
          {[10, 15].map((n) => (
            <button
              key={n}
              aria-pressed={plan.minutes === n}
              onClick={() => configure(n, through)}
            >
              {n}分
            </button>
          ))}
        </div>
      </div>
      <p>
        {left
          ? "残り約" + left + "分。好きな順番でどうぞ。"
          : "おつかれさまでした。今日はここまでで十分です。"}
      </p>
      {plan.items.map((t, i) => {
        const r = reviews[t.id],
          extra = t.kind === "free" || t.kind === "breath";
        return (
          <div className={"dailyRow" + (t.done ? " complete" : "")} key={i}>
            {extra ? (
              <button
                className="dailyBox"
                aria-pressed={t.done}
                aria-label={kinds[t.kind] + "の完了"}
                onClick={() => check(i)}
              >
                {t.done ? (
                  <Check />
                ) : t.kind === "breath" ? (
                  <Wind />
                ) : (
                  <Heart />
                )}
              </button>
            ) : (
              <span className="dailyBox">{t.done ? <Check /> : i}</span>
            )}
            <button className="dailyTask" onClick={() => begin(i)}>
              <span>
                <small>
                  {kinds[t.kind]}　{t.minutes}分{" "}
                  {!extra && " · " + aids[t.stage]}
                </small>
                <strong>
                  {t.kind === "breath" && plan.breathRounds === 1 && !t.done
                    ? "あと１回"
                    : label(t)}
                </strong>
                {!extra && r && (
                  <small>
                    {t.done
                      ? grades[r.grade] +
                        " · 次回 " +
                        r.due.slice(5).replace("-", "/")
                      : r.grade === 0
                        ? "前回は難しめ。ゆっくり試しましょう"
                        : ""}
                  </small>
                )}
              </span>
              <ChevronRight />
            </button>
          </div>
        );
      })}
      <p className="tiny">
        レッスンは自己評価で完了。息の練習と自由演奏は左のアイコンでも完了にできます。
      </p>
      <details open={!history.length && !through}>
        <summary>練習済みの範囲を設定</summary>
        <p>
          記録せずに進めたレッスンを復習に含めます。自己評価の記録は残ります。
        </p>
        <div className="baseline">
          <select
            aria-label="練習済みの範囲"
            value={baseline}
            onChange={(e) => set(+e.target.value)}
          >
            <option value={0}>記録のみ使う</option>
            {lessons.map((_, i) => (
              <option key={i} value={i + 1}>
                レッスン{i + 1}まで
              </option>
            ))}
          </select>
          <button onClick={() => configure(plan.minutes, baseline)}>
            反映する
          </button>
        </div>
      </details>
      <details>
        <summary>復習予定・間隔の決め方</summary>
        <p>
          難しければ翌日、だいたい吹けたら１段階、余裕があれば２段階先へ。間隔は１・２・３・５・７・14・30日です。同じ日は最後の評価を使います。新しい課題は１日おき、直近７日で最大３つ。復習が多い日はお休みです。
        </p>
        {history.map((r) => (
          <p key={r.id}>
            L{r.id + 1}　{grades[r.grade]}　
            {r.due <= plan.day ? "復習日です" : r.due.replaceAll("-", "/")}
          </p>
        ))}
      </details>
    </div>
  );
}
