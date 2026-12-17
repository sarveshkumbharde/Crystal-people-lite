export default function RequestState({
  error,
  retry,
}: {
  error: string;
  retry: () => void;
}) {
  return error ? (
    <div role="alert">
      {error} <button onClick={retry}>Retry</button>
    </div>
  ) : (
    <div role="status" className="animate-pulse rounded-xl bg-emerald-100 p-8">
      Loading…
    </div>
  );
}
