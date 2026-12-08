export default function HistoryLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading interview history"
      className="mx-auto max-w-6xl space-y-7"
    >
      <div className="space-y-3 motion-safe:animate-pulse">
        <div className="h-4 w-32 rounded bg-muted" />
        <div className="h-9 w-64 max-w-full rounded-lg bg-muted" />
        <div className="h-4 w-80 max-w-full rounded bg-muted" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-xl border border-border bg-card p-5 motion-safe:animate-pulse"
          >
            <div className="h-4 w-28 rounded bg-muted" />
            <div className="h-8 w-20 rounded bg-muted" />
            <div className="h-3 w-36 rounded bg-muted" />
          </div>
        ))}
      </div>

      <div className="h-24 rounded-xl border border-border bg-card motion-safe:animate-pulse" />

      <div className="space-y-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 rounded-xl border border-border bg-card motion-safe:animate-pulse"
          />
        ))}
      </div>
    </section>
  );
}
