export default function SettingsLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading settings"
      className="mx-auto max-w-4xl space-y-7"
    >
      <div className="space-y-3 motion-safe:animate-pulse">
        <div className="h-3 w-32 rounded bg-secondary" />
        <div className="h-10 w-40 rounded-lg bg-secondary" />
        <div className="h-4 w-64 max-w-full rounded bg-secondary" />
      </div>

      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="space-y-5 rounded-xl border border-border bg-card p-6 motion-safe:animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-secondary" />

            <div className="flex-1 space-y-2">
              <div className="h-5 w-40 rounded bg-secondary" />
              <div className="h-3 w-56 max-w-full rounded bg-secondary" />
            </div>
          </div>

          <div className="h-16 rounded-lg bg-secondary/60" />
        </div>
      ))}
    </section>
  );
}
