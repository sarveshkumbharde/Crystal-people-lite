import { useState } from "react";
import { Sparkles } from "lucide-react";
import { api } from "../../api/client";
import { warning } from "../../constants";
import type { Advice } from "../../types";
import { formatMonth } from "../../utils/formatMonth";

export default function CoachingPanel({ range }: { range: string }) {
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
              {formatMonth(s.month)} · {s.text}
            </p>
          ))}
          <b>Focus area</b>
          <p>
            {formatMonth(result.improvement.month)} · {result.improvement.text}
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
