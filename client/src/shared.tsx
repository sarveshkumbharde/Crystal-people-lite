import { useEffect, useState } from "react";
export type Person = {
  id: string;
  displayName: string;
  role: "MANAGER" | "EMPLOYEE";
  current: string;
};
export type Review = {
  id: string;
  quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  month: string;
  average: number;
};
export const categories = {
  quality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};
export const keys = Object.keys(categories) as (keyof typeof categories)[];
export const label = (s: string) =>
  new Date(s + "-01T00:00Z").toLocaleString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== "session")
      window.dispatchEvent(new Event("expired"));
    throw new Failure(response.status, data.error);
  }
  return data;
}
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
  return {
    data,
    retry,
    state: error ? (
      <div role="alert">
        {error} <button onClick={retry}>Retry</button>
      </div>
    ) : !data ? (
      <div
        role="status"
        className="animate-pulse rounded-xl bg-emerald-100 p-8"
      >
        Loading…
      </div>
    ) : null,
  };
}
export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="avatar">
      {name
        .split(" ")
        .map((s) => s[0])
        .join("")}
    </span>
  );
}
export const warning =
  "Fictional data only. Gemini may use submitted content for training. Omit personal and confidential details.";
