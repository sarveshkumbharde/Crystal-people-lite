import { useState, useEffect } from "react";
import { api } from "../api/client";
export function useData<T>(path: string) {
  const [data, set] = useState<T>();
  const [error, fail] = useState("");
  const [count, refresh] = useState(0);
  const retry = () => refresh((n) => n + 1);
  useEffect(() => {
    let active = true;
    fail("");
    api<T>(path)
      .then((v) => {
        if (active) set(v);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [path, count]);
  return { data, error, retry };
}
