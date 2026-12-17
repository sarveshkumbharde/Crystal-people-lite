export const formatMonth = (s: string) =>
  new Date(s + "-01T00:00Z").toLocaleString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
