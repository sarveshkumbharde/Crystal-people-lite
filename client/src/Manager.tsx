import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  X,
  Search,
  ChevronRight,
  Users,
  Clock3,
  CircleCheck,
} from "lucide-react";
import {
  api,
  Avatar,
  Failure,
  label,
  useData,
  categories,
  keys,
  warning,
  type Review,
} from "./shared";
type Employee = { id: string; displayName: string; review: Review | null };
type Roster = {
  employees: Employee[];
  completed: number;
  total: number;
  pending: number;
};
export default function Manager({ current }: { current: string }) {
  const [month, set] = useState(current);
  return (
    <>
      <div className="spread">
        <div>
          <small>Manager workspace</small>
          <h1>Team reviews</h1>
        </div>
        <label>
          Review month{" "}
          <input
            type="month"
            required
            value={month}
            max={current}
            onChange={(e) => {
              if (e.target.validity.valid) set(e.target.value);
            }}
          />
        </label>
      </div>
      <Team key={month} month={month} />
    </>
  );
}
function Team({ month }: { month: string }) {
  const { data, state, retry } = useData<Roster>(
    "manager/employees?month=" + month,
  );
  const [selected, open] = useState<Employee>();
  const [filter, choose] = useState("All");
  const [search, find] = useState("");
  const [message, notice] = useState("");
  if (!data) return state;
  const shown = data.employees.filter(
    (e) =>
      e.displayName.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "All" || Boolean(e.review) === (filter === "Completed")),
  );
  return (
    <>
      {state}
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
        <Editor
          employee={selected}
          month={month}
          close={() => open(undefined)}
          saved={() => {
            open(undefined);
            notice("Saved " + selected.displayName + " · " + label(month));
            retry();
          }}
        />
      )}
    </>
  );
}
export function Editor({
  employee,
  month,
  close,
  saved,
}: {
  employee: Employee;
  month: string;
  close: () => void;
  saved: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [review, load] = useState(employee.review);
  const [scores, rate] = useState<
    Partial<Record<(typeof keys)[number], number>>
  >(
    review
      ? {
          quality: review.quality,
          attendance: review.attendance,
          teamwork: review.teamwork,
        }
      : {},
  );
  const [comment, write] = useState(review?.comment ?? "");
  const [draft, suggest] = useState<{ suggestion: string; warning: string }>();
  const [error, fail] = useState("");
  const [conflict, show] = useState(false);
  const [busy, set] = useState("");
  const input = { ...scores, comment: comment.trim() };
  const ready = keys.every((k) => scores[k]) && !!input.comment;
  async function action(kind: string) {
    if (busy) return;
    set(kind);
    fail("");
    try {
      if (kind === "draft")
        suggest(await api("manager/feedback-draft", "POST", input));
      else if (kind === "load") {
        const row = (
          await api<Roster>("manager/employees?month=" + month)
        ).employees.find((e) => e.id === employee.id)?.review;
        if (!row) throw Error("Review unavailable.");
        load(row);
        write(row.comment);
        rate({
          quality: row.quality,
          teamwork: row.teamwork,
          attendance: row.attendance,
        });
        show(false);
        suggest(undefined);
      } else {
        if (review) await api("manager/reviews/" + review.id, "PATCH", input);
        else
          await api("manager/reviews", "POST", {
            ...input,
            employeeId: employee.id,
            month,
          });
        saved();
      }
    } catch (e) {
      fail((e as Error).message);
      if (e instanceof Failure && e.status === 409) show(true);
    } finally {
      set("");
    }
  }
  return (
    <dialog
      aria-labelledby="title"
      ref={ref}
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
    >
      <div className="spread">
        <small>
          {review ? "Edit" : "New"} review · {label(month)}
        </small>
        <button aria-label="Close" disabled={!!busy} onClick={close}>
          <X />
        </button>
      </div>
      <h2 id="title">{employee.displayName}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !conflict) void action("save");
        }}
      >
        <fieldset disabled={!!busy}>
          {keys.map((k) => (
            <fieldset className="ratings" key={k}>
              <legend>{categories[k]}</legend>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n}>
                  <input
                    className="sr-only"
                    type="radio"
                    name={k}
                    required
                    checked={scores[k] === n}
                    onChange={() => {
                      rate({ ...scores, [k]: n });
                      suggest(undefined);
                    }}
                  />
                  {n}
                </label>
              ))}
            </fieldset>
          ))}
          <div className="spread">
            <label htmlFor="comment">Manager feedback</label>
            <button
              type="button"
              className="ai"
              disabled={!ready}
              onClick={() => action("draft")}
            >
              <Sparkles />
              {busy === "draft" ? "Drafting…" : "Improve feedback"}
            </button>
          </div>
          <textarea
            id="comment"
            required
            maxLength={2000}
            rows={4}
            placeholder="Describe the work and a next step…"
            value={comment}
            onChange={(e) => {
              write(e.target.value);
              suggest(undefined);
            }}
          />
          <p className="note">
            {comment.length}/2,000 · {warning}
          </p>
          {draft && (
            <aside>
              <b>Gemini suggestion</b>
              <p>{draft.suggestion}</p>
              {draft.warning && <p>Check before using · {draft.warning}</p>}
              <button
                type="button"
                onClick={() => {
                  write(draft.suggestion);
                  suggest(undefined);
                }}
              >
                Use draft
              </button>
              <button type="button" onClick={() => suggest(undefined)}>
                Discard
              </button>
            </aside>
          )}
          {error && <p role="alert">{error}</p>}
          {conflict ? (
            <button type="button" onClick={() => action("load")}>
              Load existing review
            </button>
          ) : (
            <button className="primary w-full mt-4" disabled={!ready}>
              {busy === "save" ? "Saving…" : "Save review"}
            </button>
          )}
        </fieldset>
      </form>
    </dialog>
  );
}
