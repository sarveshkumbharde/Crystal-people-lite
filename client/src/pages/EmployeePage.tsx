import { useData } from "../hooks/useData";
import RequestState from "../components/RequestState";
import { formatMonth } from "../utils/formatMonth";
import type { Review, Metric } from "../types";
import CoachingPanel from "../features/employee/CoachingPanel";
import ScoreTrend from "../features/employee/ScoreTrend";
import ReviewTimeline from "../features/employee/ReviewTimeline";
export default function EmployeePage() {
  const { data, error, retry } = useData<{ rows: Review[]; metrics: Metric[] }>(
    "me/reviews",
  );

  if (!data) return <RequestState error={error} retry={retry} />;
  const { rows, metrics } = data;
  if (!rows.length)
    return (
      <section className="panel">
        Your timeline and insights will be available after your first review.
      </section>
    );
  const latest = metrics.at(-1)!;
  const range =
    (metrics.length > 1 ? formatMonth(metrics[0].month) + " – " : "") +
    formatMonth(latest.month);
  return (
    <>
      <small>Employee workspace</small>
      <h1>My performance</h1>
      <div className="grid md:grid-cols-[1.5fr_1fr] gap-5 my-6">
        <ScoreTrend metrics={metrics} range={range} />
        <CoachingPanel range={range} />
      </div>
      <ReviewTimeline rows={rows} />
    </>
  );
}
