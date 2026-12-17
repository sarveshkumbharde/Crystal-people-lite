import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import type { Metric } from "../../types";
import { formatMonth } from "../../utils/formatMonth";

export default function ScoreTrend({
  metrics,
  range,
}: {
  metrics: Metric[];
  range: string;
}) {
  const latest = metrics.at(-1)!;
  return (
    <section className="panel min-w-0">
      <small>Latest average · {formatMonth(latest.month)}</small>
      <h2>{latest.average.toFixed(1)} / 5</h2>
      {latest.previous && (
        <p>
          {latest.change! > 0 ? "+" : ""}
          {latest.change!.toFixed(1)} points vs {formatMonth(latest.previous)}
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
              month: formatMonth(m.month),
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
            {formatMonth(m.month)} · {m.average.toFixed(1)}
            {m.previous
              ? " (" +
                (m.change! > 0 ? "+" : "") +
                m.change!.toFixed(1) +
                " vs " +
                formatMonth(m.previous) +
                ")"
              : ""}
            {m.missing ? " · Missing months: " + m.missing : ""}
          </p>
        ))}
      </details>
    </section>
  );
}
