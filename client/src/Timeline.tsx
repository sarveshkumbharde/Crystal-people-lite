import { useState } from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Sparkles } from "lucide-react";
import {
  api,
  categories,
  keys,
  label,
  useData,
  warning,
  type Review,
} from "./shared";
type Metric = {
  month: string;
  average: number;
  previous?: string;
  change: number | null;
  missing: number;
};
type Observation = { month: string; text: string };
type Advice = {
  strengths: Observation[];
  improvement: Observation;
  actions: string[];
};
function Coaching({ range }: { range: string }) {
  const [result, set] = useState<Advice>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  async function generate() {
    wait(true);
    fail("");
    try {
      set(await api("me/insights", "POST", {}));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel coach">
      <small>
        <Sparkles className="inline" /> Gemini coaching
      </small>
      <h3>{range}</h3>
      {result ? (
        <>
          <b>Strengths</b>
          {result.strengths.map((s, i) => (
            <p key={i}>
              {label(s.month)} · {s.text}
            </p>
          ))}
          <b>Focus area</b>
          <p>
            {label(result.improvement.month)} · {result.improvement.text}
          </p>
          <b>Proposed 30-day plan</b>
          <ol className="list-decimal pl-5">
            {result.actions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <p>Turn your recent feedback into a proposed 30-day plan.</p>
          <p className="note">
            Sends scores and comments for this range. {warning}
          </p>
          {error && <p role="alert">{error}</p>}
          <button className="primary mt-4" disabled={busy} onClick={generate}>
            {busy ? "Generating…" : "Generate insights"}
          </button>
        </>
      )}
    </section>
  );
}
export default function Timeline() {
  const { data, state } = useData<{ rows: Review[]; metrics: Metric[] }>(
    "me/reviews",
  );
  const [month, filter] = useState("");
  if (!data) return state;
  const { rows, metrics } = data;
  if (!rows.length)
    return (
      <section className="panel">
        Your timeline and insights will be available after your first review.
      </section>
    );
  const latest = metrics.at(-1)!;
  const range =
    (metrics.length > 1 ? label(metrics[0].month) + " – " : "") +
    label(latest.month);
  return (
    <>
      <small>Employee workspace</small>
      <h1>My performance</h1>
      <div className="grid md:grid-cols-[1.5fr_1fr] gap-5 my-6">
        <section className="panel min-w-0">
          <small>Latest average · {label(latest.month)}</small>
          <h2>{latest.average.toFixed(1)} / 5</h2>
          {latest.previous && (
            <p>
              {latest.change! > 0 ? "+" : ""}
              {latest.change!.toFixed(1)} points vs {label(latest.previous)}
            </p>
          )}
          <h3>
            {metrics.length > 1 ? "Score trend" : "Score"} · {range}
          </h3>
          {metrics.length > 1 && (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart
                data={metrics.map((m) => ({
                  ...m,
                  average: +m.average.toFixed(1),
                  month: label(m.month),
                }))}
                margin={{ right: 24, top: 10 }}
              >
                <CartesianGrid vertical={false} stroke="#dee6e1" />
                <XAxis dataKey="month" fontSize={11} />
                <YAxis domain={[1, 5]} width={25} ticks={[1, 2, 3, 4, 5]} />
                <Tooltip />
                <Line
                  type="linear"
                  dataKey="average"
                  stroke="#06765b"
                  strokeWidth={3}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
          {metrics.some((m) => m.missing > 0) && (
            <p>Only reviewed months are plotted. Gaps are listed below.</p>
          )}
          <details>
            <summary>Monthly scores and changes</summary>
            {metrics.map((m) => (
              <p key={m.month}>
                {label(m.month)} · {m.average.toFixed(1)}
                {m.previous
                  ? " (" +
                    (m.change! > 0 ? "+" : "") +
                    m.change!.toFixed(1) +
                    " vs " +
                    label(m.previous) +
                    ")"
                  : ""}
                {m.missing ? " · Missing months: " + m.missing : ""}
              </p>
            ))}
          </details>
        </section>
        <Coaching range={range} />
      </div>
      <div className="spread">
        <h2>Review timeline</h2>
        <select
          aria-label="Filter timeline by month"
          value={month}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All months</option>
          {rows.map((r) => (
            <option key={r.id} value={r.month}>
              {label(r.month)}
            </option>
          ))}
        </select>
      </div>
      {rows
        .filter((r) => !month || month === r.month)
        .map((r) => (
          <article key={r.id} className="panel mt-4">
            <div className="spread">
              <h3>{label(r.month)}</h3>
              <b>Average {r.average.toFixed(1)}</b>
            </div>
            <div className="flex gap-5 flex-wrap my-4">
              {keys.map((k) => (
                <span key={k}>
                  {categories[k]} <b>{r[k]}/5</b>
                </span>
              ))}
            </div>
            <small>Manager feedback</small>
            <p className="whitespace-pre-wrap">{r.comment}</p>
          </article>
        ))}
    </>
  );
}
