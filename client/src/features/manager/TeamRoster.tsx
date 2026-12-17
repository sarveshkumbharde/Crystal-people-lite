import { useState } from "react";
import { Search, ChevronRight, Users, Clock3, CircleCheck } from "lucide-react";
import { Avatar } from "../../components/Avatar";
import RequestState from "../../components/RequestState";
import { useData } from "../../hooks/useData";
import type { Employee, Roster } from "../../types";
import ReviewEditor from "./ReviewEditor";
import { formatMonth } from "../../utils/formatMonth";

export default function TeamRoster({ month }: { month: string }) {
  const { data, error, retry } = useData<Roster>(
    "manager/employees?month=" + month,
  );
  const [selected, open] = useState<Employee>();
  const [filter, choose] = useState("All");
  const [search, find] = useState("");
  const [message, notice] = useState("");
  if (!data) return <RequestState error={error} retry={retry} />;
  const shown = data.employees.filter(
    (e) =>
      e.displayName.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "All" || Boolean(e.review) === (filter === "Completed")),
  );
  return (
    <>
      {error && <RequestState error={error} retry={retry} />}
      <div className="stats">
        {[<Users />, <CircleCheck />, <Clock3 />].map((icon, i) => (
          <div key={i}>
            {icon}
            {["Total", "Completed", "Pending"][i]}
            <strong>{[data.total, data.completed, data.pending][i]}</strong>
          </div>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
      <section className="panel">
        <div className="spread tools">
          <label className="relative">
            <Search className="absolute left-3 top-3" />
            <input
              aria-label="Search by name"
              placeholder="Search by name"
              type="search"
              style={{ paddingLeft: 42 }}
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <div className="tabs">
            {["All", "Completed", "Pending"].map((s) => (
              <button
                key={s}
                aria-pressed={s === filter}
                onClick={() => choose(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        {shown.map((e) => (
          <div key={e.id} className="person">
            <div className="flex items-center gap-3">
              <Avatar name={e.displayName} />
              {e.displayName}
            </div>
            <span className={e.review ? "done" : "pending"}>
              {e.review ? "Completed" : "Pending"}
            </span>
            <span className="hidden sm:block">
              {e.review ? e.review.average.toFixed(1) + " / 5" : "—"}
            </span>
            <button
              aria-label={(e.review ? "Edit" : "Review") + " " + e.displayName}
              onClick={() => {
                notice("");
                open(e);
              }}
            >
              {e.review ? "Edit" : "Review"}
              <ChevronRight />
            </button>
          </div>
        ))}
        {!shown.length && <p>No matching employees.</p>}
      </section>
      {selected && (
        <ReviewEditor
          employee={selected}
          month={month}
          close={() => open(undefined)}
          saved={() => {
            open(undefined);
            notice(
              "Saved " + selected.displayName + " · " + formatMonth(month),
            );
            retry();
          }}
        />
      )}
    </>
  );
}
