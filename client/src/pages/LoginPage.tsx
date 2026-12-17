import { useState } from "react";
import { ArrowRight, BriefcaseBusiness, UserRound } from "lucide-react";
import { api } from "../api/client";
import { useData } from "../hooks/useData";
import Brand from "../components/Brand";
import RequestState from "../components/RequestState";
import type { Person, Session } from "../types";
export default function LoginPage({ enter }: { enter: (p: Session) => void }) {
  const { data, error: loadError, retry } = useData<Person[]>("demo-users");
  const [id, select] = useState("");
  const [busy, set] = useState(false);
  const [error, fail] = useState("");
  async function login(id: string) {
    set(true);
    try {
      enter(await api<Session>("session", "POST", { id }));
    } catch (e) {
      fail((e as Error).message);
      set(false);
    }
  }
  return (
    <main className="login">
      <section className="land">
        <Brand />
        <div>
          <small>Monthly check-ins</small>
          <h1>
            See progress
            <br />
            take shape.
          </h1>
          <p>One conversation at a time.</p>
        </div>
      </section>
      <section className="access">
        <div>
          <small className="tag">Public demo</small>
          <h2>Welcome</h2>
          <p>Choose a role to explore Crystal People.</p>
          {!data || loadError ? (
            <RequestState error={loadError} retry={retry} />
          ) : (
            <>
              <div className="role">
                <BriefcaseBusiness />
                Manager
              </div>
              <button
                className="primary w-full"
                disabled={busy}
                onClick={() =>
                  login(data.find((p) => p.role === "MANAGER")!.id)
                }
              >
                Continue as manager <ArrowRight />
              </button>
              <div className="divider">or</div>
              <label className="role" htmlFor="person">
                <UserRound />
                Employee
              </label>
              <select
                className="w-full mb-3"
                id="person"
                value={id}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">Select your name</option>
                {data
                  .filter((p) => p.role === "EMPLOYEE")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName}
                    </option>
                  ))}
              </select>
              <button
                className="outlineBtn w-full"
                disabled={!id || busy}
                onClick={() => login(id)}
              >
                Continue as employee <ArrowRight />
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <p className="note">
            Simulated sign-in with fictional records. Anyone can use any
            account. For adult evaluators in India.
          </p>
        </div>
      </section>
    </main>
  );
}
