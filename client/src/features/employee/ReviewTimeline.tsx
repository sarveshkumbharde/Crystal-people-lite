import { useState } from "react";
import { keys, categories } from "../../constants";
import type { Review } from "../../types";
import { formatMonth } from "../../utils/formatMonth";

export default function ReviewTimeline({ rows }: { rows: Review[] }) {
  const [month, filter] = useState("");
  return (
    <>
      {" "}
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
              {formatMonth(r.month)}
            </option>
          ))}
        </select>
      </div>
      {rows
        .filter((r) => !month || month === r.month)
        .map((r) => (
          <article key={r.id} className="panel mt-4">
            <div className="spread">
              <h3>{formatMonth(r.month)}</h3>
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
