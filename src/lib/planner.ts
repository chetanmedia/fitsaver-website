// Weekly workout planner: a fill-in week that prints on one page.
// Everything runs in the browser; the plan lives in the URL so a link reopens it.

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const TYPES = {
  strength: { label: "Strength", short: "STR" },
  cardio: { label: "Cardio", short: "CAR" },
  hiit: { label: "HIIT", short: "HIIT" },
  mobility: { label: "Mobility / yoga", short: "MOB" },
  sport: { label: "Sport / class", short: "CLS" },
  rest: { label: "Rest", short: "REST" },
} as const;
export type DayType = keyof typeof TYPES;

export const COLORS = {
  lime: { label: "Lime", c: "#c9e600" },
  pink: { label: "Pink", c: "#ff4f9a" },
  teal: { label: "Teal", c: "#16b8a6" },
  mono: { label: "Ink saver", c: "#111111" },
} as const;
export type Color = keyof typeof COLORS;

export type PlanDay = { type: DayType; name: string; min: number; notes: string };
export type Plan = { title: string; week: string; sunday: boolean; paper: "letter" | "a4"; color: Color; days: PlanDay[] };

const D = (type: DayType, name = "", min = 0, notes = ""): PlanDay => ({ type, name, min, notes });
const REST = (notes = "Walk or stretch") => D("rest", "Rest", 0, notes);

/** Ready-made weeks. Monday first. */
export const PRESETS: Record<string, { label: string; days: PlanDay[] }> = {
  full3: {
    label: "3 day full body",
    days: [
      D("strength", "Full body A", 45, "Squat, push, pull, hinge, core"),
      REST(),
      D("strength", "Full body B", 45, "Lunge, press, row, hinge, core"),
      REST(),
      D("strength", "Full body A", 45, "Add a rep or a little weight"),
      D("cardio", "Easy cardio", 30, "Walk, bike or swim at a chatting pace"),
      REST("Full rest"),
    ],
  },
  ul4: {
    label: "4 day upper/lower",
    days: [
      D("strength", "Upper body A", 50, "Bench, row, shoulder press, arms"),
      D("strength", "Lower body A", 50, "Squat, Romanian deadlift, calves, core"),
      REST(),
      D("strength", "Upper body B", 50, "Incline press, pull-ups, lateral raises"),
      D("strength", "Lower body B", 50, "Deadlift, split squat, hamstring curl"),
      D("cardio", "Optional cardio", 30, "Zone 2: you can still talk"),
      REST("Full rest"),
    ],
  },
  ppl5: {
    label: "5 day split",
    days: [
      D("strength", "Upper body", 50),
      D("strength", "Lower body", 50),
      REST(),
      D("strength", "Push", 45, "Chest, shoulders, triceps"),
      D("strength", "Pull", 45, "Back, biceps"),
      D("strength", "Legs", 45, "Quads, hamstrings, glutes, calves"),
      REST("Full rest"),
    ],
  },
  ppl6: {
    label: "6 day push/pull/legs",
    days: [
      D("strength", "Push", 50, "Chest, shoulders, triceps"),
      D("strength", "Pull", 50, "Back, biceps"),
      D("strength", "Legs", 50, "Quads, hamstrings, glutes, calves"),
      D("strength", "Push", 50, "Vary the exercises from Monday"),
      D("strength", "Pull", 50),
      D("strength", "Legs", 50),
      REST("Full rest"),
    ],
  },
  home: {
    label: "Home, no gym",
    days: [
      D("strength", "Full body, bodyweight", 30, "Squats, push-ups, lunges, plank"),
      D("cardio", "Brisk walk", 30),
      D("hiit", "20 minute HIIT", 20, "Low impact if you have neighbours"),
      D("mobility", "Mobility", 15),
      D("strength", "Full body, bands or dumbbells", 30),
      D("cardio", "Long walk or bike", 45),
      REST("Full rest"),
    ],
  },
  fatloss: {
    label: "Fat loss",
    days: [
      D("strength", "Full body strength", 45),
      D("cardio", "Steady cardio", 30, "Incline walk or bike"),
      D("strength", "Full body strength", 45),
      D("hiit", "Intervals", 20),
      D("strength", "Full body strength", 45),
      D("cardio", "Long walk", 60, "Step goal day"),
      REST("Full rest"),
    ],
  },
  blank: { label: "Blank week", days: WEEKDAYS.map(() => D("strength")) },
};

export const DEFAULT_PLAN: Plan = { title: "My workout week", week: "", sunday: false, paper: "letter", color: "lime", days: PRESETS.ul4.days.map((d) => ({ ...d })) };

// ------------------------------------------------------------ URL state

const clean = (s: string, n: number) => s.replace(/[~|]/g, " ").slice(0, n);

export function toParams(p: Plan) {
  const q = new URLSearchParams();
  q.set("t", clean(p.title, 60));
  if (p.week) q.set("w", p.week);
  if (p.sunday) q.set("s", "1");
  if (p.paper !== "letter") q.set("p", p.paper);
  if (p.color !== "lime") q.set("c", p.color);
  q.set("d", p.days.map((d) => [d.type, clean(d.name, 40), d.min || "", clean(d.notes, 90)].join("~")).join("|"));
  return q;
}

export function fromParams(q: URLSearchParams): Plan | null {
  const raw = q.get("d");
  if (!raw) return null;
  const parts = raw.split("|");
  if (parts.length !== 7) return null;
  const days = parts.map((s) => {
    const [type, name = "", min = "", notes = ""] = s.split("~");
    return { type: (type in TYPES ? type : "strength") as DayType, name: name.slice(0, 40), min: Math.max(0, Math.min(300, parseInt(min) || 0)), notes: notes.slice(0, 90) };
  });
  const color = q.get("c") || "lime";
  return {
    title: (q.get("t") || DEFAULT_PLAN.title).slice(0, 60),
    week: /^\d{4}-\d{2}-\d{2}$/.test(q.get("w") || "") ? q.get("w")! : "",
    sunday: q.get("s") === "1",
    paper: q.get("p") === "a4" ? "a4" : "letter",
    color: (color in COLORS ? color : "lime") as Color,
    days,
  };
}

// ------------------------------------------------------------ output

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Display order: Monday first, or Sunday first. Returns weekday indexes (0 = Monday). */
export const order = (sunday: boolean) => (sunday ? [6, 0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]);

function dateLabel(week: string, sunday: boolean, slot: number) {
  if (!week) return "";
  const d = new Date(week + "T12:00:00");
  if (isNaN(+d)) return "";
  // Snap to the first day of that week, then step forward.
  const want = sunday ? 0 : 1;
  const back = (d.getDay() - want + 7) % 7;
  d.setDate(d.getDate() - back + slot);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function weekRange(p: Plan) {
  if (!p.week) return "";
  return `${dateLabel(p.week, p.sunday, 0)} – ${dateLabel(p.week, p.sunday, 6)}`;
}

export function totals(p: Plan) {
  const train = p.days.filter((d) => d.type !== "rest");
  return { days: train.length, min: train.reduce((a, d) => a + (d.min || 0), 0) };
}

/** The printable sheet. */
export function sheetHtml(p: Plan) {
  const t = totals(p);
  const rows = order(p.sunday)
    .map((i, slot) => {
      const d = p.days[i];
      const rest = d.type === "rest";
      const date = dateLabel(p.week, p.sunday, slot);
      return `<li class="ps-day${rest ? " ps-day--rest" : ""}">
  <span class="ps-box" aria-hidden="true"></span>
  <div class="ps-when"><b>${WEEKDAYS[i].slice(0, 3)}</b>${date ? `<small>${date}</small>` : ""}</div>
  <div class="ps-what"><span class="ps-tag">${TYPES[d.type].label}</span><b>${esc(d.name || (rest ? "Rest" : " "))}</b>${d.notes ? `<small>${esc(d.notes)}</small>` : ""}</div>
  <div class="ps-min">${!rest && d.min ? `<b>${d.min}</b><small>min</small>` : ""}</div>
</li>`;
    })
    .join("");
  const range = weekRange(p);
  return `<header class="ps-head"><div><p class="ps-kicker">Weekly workout plan${range ? ` · ${range}` : ""}</p><h2 class="ps-title">${esc(p.title || "My workout week")}</h2></div>
<ul class="ps-stats"><li><b>${t.days}</b> training days</li><li><b>${7 - t.days}</b> rest</li>${t.min ? `<li><b>${t.min}</b> min</li>` : ""}</ul></header>
<ol class="ps-week">${rows}</ol>
<footer class="ps-foot"><div class="ps-lines"><p>This week's goal</p><span></span><p>Notes</p><span></span><span></span></div>
<p class="ps-brand">Tick each day when it's done · Made free at fitsaver.app/tools/weekly-workout-planner</p></footer>`;
}

export function planText(p: Plan) {
  const range = weekRange(p);
  const lines = [`${p.title || "My workout week"}${range ? ` (${range})` : ""}`, ""];
  for (const i of order(p.sunday)) {
    const d = p.days[i];
    if (d.type === "rest") { lines.push(`${WEEKDAYS[i]}: Rest${d.notes ? ` (${d.notes})` : ""}`); continue; }
    lines.push(`${WEEKDAYS[i]}: ${d.name || TYPES[d.type].label}${d.min ? `, ${d.min} min` : ""}${d.notes ? ` (${d.notes})` : ""}`);
  }
  const t = totals(p);
  lines.push("", `${t.days} training days${t.min ? `, ${t.min} minutes in total` : ""}.`, "Made with the free weekly workout planner at fitsaver.app/tools/weekly-workout-planner");
  return lines.join("\n");
}
