export const grades = ["まだ難しい", "だいたい吹けた", "余裕で吹けた"];
export const intervals = [1, 2, 3, 5, 7, 14, 30];
export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
// Dates are calendar days in the player's timezone, including DST changes.
export function after(day: string, n: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export type Review = {
  id: number;
  v: number;
  first: string;
  day: string;
  due: string;
  grade: number;
  stage: number;
  before: number;
};
export type Reviews = Record<number, Review>;
export function rate(
  old: Review | undefined,
  id: number,
  v: number,
  day: string,
  grade: number,
): Review {
  const before = old ? (old.day === day ? old.before : old.stage) : 0;
  // Early practice can confirm an interval, but only one advancement per day.
  const stage =
    grade === 0 ? 0 : Math.min(intervals.length - 1, before + grade);
  return {
    id,
    v,
    first: old?.first ?? day,
    day,
    due: after(day, intervals[stage]),
    grade,
    stage,
    before,
  };
}
export function gradeOf(result: string) {
  if (["もう一度", grades[0]].includes(result)) return 0;
  if (["見本なしで吹けた", "伴奏に入れた", grades[2]].includes(result))
    return 2;
  return 1;
}
export function migrate(
  log: { time: number; result: string; p: { id: number; v: number } }[],
) {
  const reviews: Reviews = {};
  for (const {
    time,
    result,
    p: { id, v },
  } of [...log].reverse()) {
    reviews[id] = rate(
      reviews[id],
      id,
      v,
      dayKey(new Date(time)),
      gradeOf(result),
    );
  }
  return reviews;
}
export type Task = {
  kind: "breath" | "review" | "new" | "free";
  id: number;
  v: number;
  minutes: number;
  done: boolean;
  stage: number;
};
export type Plan = {
  breathRounds?: number;
  day: string;
  minutes: number;
  items: Task[];
};
export type Journal = { reviews: Reviews; through: number; plan: Plan };
export function makePlan(
  day: string,
  minutes: number,
  reviews: Reviews,
  through: number,
  total: number,
  fav: string[],
): Plan {
  const history = Object.values(reviews);
  const items: Task[] = [
    { kind: "breath", id: -1, v: 0, minutes: 2, done: false, stage: 0 },
  ];
  const due = history
    .filter((r) => r.due <= day)
    .sort(
      (a, b) =>
        Number(b.grade === 0) - Number(a.grade === 0) ||
        a.due.localeCompare(b.due) ||
        a.grade - b.grade ||
        a.id - b.id,
    );
  const next = Math.max(through, ...history.map((r) => r.id + 1));
  const recent = history.filter(
    (r) => r.id >= through && r.first >= after(day, -6),
  );
  const allowNew =
    next < total &&
    recent.length < 3 &&
    !recent.some((r) => r.first >= after(day, -1)) &&
    !due.some((r) => r.grade === 0) &&
    due.length < 4;
  const slots = 4;
  const limit = slots - Number(allowNew);
  for (const r of due.slice(0, limit)) {
    items.push({
      kind: "review",
      id: r.id,
      v: r.v,
      stage: r.stage,
      minutes: 0,
      done: false,
    });
  }
  // Rotate previously practised lessons that were never rated, without fabricating grades.
  for (let id = through - 1; id >= 0 && items.length <= limit; id--) {
    if (!reviews[id])
      items.push({
        kind: "review",
        id,
        v: 0,
        stage: 0,
        minutes: 0,
        done: false,
      });
  }
  if (allowNew)
    items.push({
      kind: "new",
      id: next,
      v: 0,
      stage: 0,
      minutes: 0,
      done: false,
    });

  const familiar = history
    .filter((r) => r.grade !== 0 && !items.some((t) => t.id === r.id))
    .sort((a, b) => b.grade - a.grade || b.day.localeCompare(a.day))[0];
  const fallback = familiar
    ? familiar.id + "-" + familiar.v
    : Math.max(0, next - 1) + "-0";
  const [id, v] = (fav[0] || fallback).split("-").map(Number);
  items.push({ kind: "free", id, v, minutes: 2, done: false, stage: 0 });
  return { day, minutes, items: allocate(items, minutes) };
}
function allocate(items: Task[], minutes: number) {
  const count = items.length - 2;
  let budget = minutes - 4;
  // Cap a single session so that new material never consumes the whole day.
  for (let i = count; i >= 1; i--) {
    const t = items[i];
    t.minutes = Math.min(t.kind === "new" ? 3 : 5, Math.ceil(budget / i));
    budget -= t.minutes;
  }
  items[items.length - 1].minutes = 2 + budget;
  return items;
}
export function mark(j: Journal, index: number, done: boolean): Journal {
  return {
    ...j,
    plan: {
      ...j.plan,
      items: j.plan.items.map((t, i) => (i === index ? { ...t, done } : t)),
    },
  };
}
export function recordReview(
  j: Journal,
  id: number,
  v: number,
  day: string,
  grade: number,
  active: number,
) {
  const reviews = {
    ...j.reviews,
    [id]: rate(j.reviews[id], id, v, day, grade),
  };
  const items = j.plan.items.map((t, i) =>
    t.id === id && (t.kind !== "free" || active === i)
      ? { ...t, done: true }
      : t,
  );
  return { ...j, reviews, plan: { ...j.plan, items } };
}
export function support(stage: number) {
  return {
    staff: stage > 0,
    labels: stage < 2,
    fingers: stage < 3,
    guide: stage < 5,
  };
}
export const aids = [
  "カード＋運指",
  "五線譜＋音名",
  "運指のみ",
  "五線譜のみ",
  "五線譜のみ",
  "見本なし",
  "見本なし",
];
export const kinds = {
  breath: "息の練習",
  review: "復習",
  new: "新しい課題",
  free: "自由演奏",
};
export function roll(j: Journal, day: string, total: number, fav: string[]) {
  if (j.plan.day === day) return j;
  return {
    ...j,
    plan: makePlan(day, j.plan.minutes, j.reviews, j.through, total, fav),
  };
}
export function adjust(
  j: Journal,
  minutes: number,
  through: number,
  total: number,
  fav: string[],
) {
  const { plan, reviews } = j;
  const updated = makePlan(plan.day, minutes, reviews, through, total, fav);
  const old = plan.items;
  // Keep completed work and today's due list when changing only the budget.
  const pool = through === j.through ? old : updated.items;
  const items = pool.map((t) => ({
    ...t,
    done: old.some(
      (o) =>
        o.done && o.kind === t.kind && (t.kind === "free" || o.id === t.id),
    ),
  }));
  return {
    ...j,
    through,
    plan: {
      ...updated,
      breathRounds: plan.breathRounds,
      items: allocate(items, minutes),
    },
  };
}

export function finishedBreath(j: Journal) {
  if (j.plan.items[0].done) return j;
  const breathRounds = Math.min(2, (j.plan.breathRounds ?? 0) + 1);
  return mark(
    { ...j, plan: { ...j.plan, breathRounds } },
    0,
    breathRounds === 2,
  );
}
