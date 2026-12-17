import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useSession } from "./hooks/useSession";
import AppHeader from "./components/AppHeader";
import LoginPage from "./pages/LoginPage";
import ManagerPage from "./pages/ManagerPage";
const EmployeePage = lazy(() => import("./pages/EmployeePage"));
export default function App() {
  const { actor, error, signIn, signOut } = useSession();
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
  if (!actor) return <LoginPage enter={signIn} />;
  const manager = actor.role === "MANAGER";
  const path = manager ? "/manager" : "/me";
  return (
    <div key={actor.id}>
      <AppHeader actor={actor} signOut={signOut} />
      <main>
        {error && <p role="alert">{error}</p>}
        <Routes>
          <Route
            path={path}
            element={
              manager ? (
                <ManagerPage current={actor.current} />
              ) : (
                <Suspense fallback={<p>Loading…</p>}>
                  <EmployeePage />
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
