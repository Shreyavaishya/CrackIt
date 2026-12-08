export default function AnalyticsLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading performance analytics"
      className="mx-auto max-w-6xl space-y-7 motion-safe:animate-pulse"
    >
      <div className="space-y-3">
        <div className="h-3 w-32 rounded bg-muted" />
        <div className="h-9 w-64 max-w-full rounded-lg bg-muted" />
        <div className="h-4 w-80 max-w-full rounded bg-muted" />
      </div>

      <div className="h-11 w-72 max-w-full rounded-xl bg-muted" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="h-9 w-20 rounded bg-muted" />
            <div className="h-3 w-28 rounded bg-muted" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="h-96 rounded-xl border border-border bg-card" />
        <div className="h-96 rounded-xl border border-border bg-card" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-64 rounded-xl border border-border bg-card" />
        <div className="h-64 rounded-xl border border-border bg-card" />
      </div>
    </section>
  );
}
