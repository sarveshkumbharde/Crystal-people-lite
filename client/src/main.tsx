import { createRoot } from "react-dom/client";
import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  UserRound,
  LogOut,
  Gem,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { api, Failure, useData, Avatar, type Person } from "./shared";
import Manager from "./Manager";
const Timeline = lazy(() => import("./Timeline"));
function Brand() {
  return (
    <div className="brand">
      <Gem size={29} />
      Crystal People
    </div>
  );
}
function Login({ enter }: { enter: (p: Person) => void }) {
  const { data, state } = useData<Person[]>("demo-users");
  const [id, select] = useState("");
  const [busy, set] = useState(false);
  const [error, fail] = useState("");
  async function login(id: string) {
    set(true);
    try {
      enter(await api<Person>("session", "POST", { id }));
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
          {state || (
            <>
              <div className="role">
                <BriefcaseBusiness />
                Manager
              </div>
              <button
                className="primary w-full"
                disabled={busy}
                onClick={() =>
                  login(data!.find((p) => p.role === "MANAGER")!.id)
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
                {data!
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
function App() {
  const [actor, set] = useState<Person | null>();
  const [error, fail] = useState("");
  useEffect(() => {
    if (actor === undefined)
      api<Person>("session")
        .then(set)
        .catch((e) => {
          if (e instanceof Failure && e.status === 401) set(null);
          else fail("Could not restore session.");
        });
    const clear = () => set(null);
    window.addEventListener("expired", clear);
    const check = () => {
      if (actor)
        api<Person>("session")
          .then((p) => {
            if (p.id !== actor.id) set(p);
          })
          .catch((e) => {
            if (e instanceof Failure && e.status === 401) clear();
          });
    };
    window.addEventListener("focus", check);
    return () => {
      window.removeEventListener("expired", clear);
      window.removeEventListener("focus", check);
    };
  }, [actor?.id]);
  if (actor === undefined)
    return (
      <main>
        {error ? (
          <button onClick={() => location.reload()}>Retry sign-in</button>
        ) : (
          "Loading…"
        )}
      </main>
    );
  if (!actor) return <Login enter={set} />;
  const manager = actor.role === "MANAGER";
  const path = manager ? "/manager" : "/me";
  return (
    <div key={actor.id}>
      <header>
        <nav>
          <Brand />
          <div className="flex items-center gap-3">
            <Avatar name={actor.displayName} />
            <b className="hidden sm:block">{actor.displayName}</b>
            <button
              aria-label="Sign out"
              title="Sign out"
              onClick={async () => {
                try {
                  await api("session", "DELETE");
                  set(null);
                } catch {
                  fail("Sign out failed. Try again.");
                }
              }}
            >
              <LogOut />
            </button>
          </div>
        </nav>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        <Routes>
          <Route
            path={path}
            element={
              manager ? (
                <Manager current={actor.current} />
              ) : (
                <Suspense fallback={<p>Loading…</p>}>
                  <Timeline />
                </Suspense>
              )
            }
          />
          <Route path="*" element={<Navigate to={path} replace />} />
        </Routes>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
