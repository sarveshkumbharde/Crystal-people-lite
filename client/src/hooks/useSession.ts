import { useState, useEffect } from "react";
import { api, Failure } from "../api/client";
import type { Session } from "../types";
export function useSession() {
  const [actor, setActor] = useState<Session | null>();
  const [error, setError] = useState("");
  function signIn(session: Session | null) {
    setError("");
    setActor(session);
  }
  async function signOut() {
    try {
      await api("session", "DELETE");
      signIn(null);
    } catch {
      setError("Sign out failed. Try again.");
    }
  }
  useEffect(() => {
    let active = true;
    const clear = () => signIn(null);
    async function restore() {
      try {
        const next = await api<Session>("session");
        if (
          active &&
          (next.id !== actor?.id || next.current !== actor?.current)
        )
          signIn(next);
      } catch (e) {
        if (!active) return;
        if (e instanceof Failure && e.status === 401) clear();
        else if (actor === undefined) setError("Could not restore session.");
      }
    }
    if (actor === undefined) void restore();
    window.addEventListener("expired", clear);
    if (actor) window.addEventListener("focus", restore);
    return () => {
      active = false;
      window.removeEventListener("expired", clear);
      window.removeEventListener("focus", restore);
    };
  }, [actor]);
  return { actor, error, signIn, signOut };
}
