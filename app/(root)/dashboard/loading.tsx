export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="space-y-8 motion-safe:animate-pulse"
    >
      <span className="sr-only">
        Loading your practice dashboard...
      </span>

      <div aria-hidden="true" className="space-y-8">
        <header className="space-y-4">
          <div className="h-3 w-32 rounded bg-secondary" />

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-3">
              <div className="h-9 w-56 max-w-full rounded-lg bg-secondary sm:w-72" />
              <div className="h-4 w-64 max-w-full rounded bg-secondary" />
            </div>

            <div className="h-10 w-36 rounded-lg bg-secondary" />
          </div>
        </header>

        <section className="min-h-[245px] rounded-2xl bg-primary/10 p-6 sm:p-9">
          <div className="space-y-5">
            <div className="h-4 w-32 rounded bg-primary/10" />
            <div className="h-8 w-72 max-w-full rounded bg-primary/10" />
            <div className="h-4 w-64 max-w-full rounded bg-primary/10" />
            <div className="h-11 w-36 rounded-lg bg-primary/10" />
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-secondary" />
                <div className="size-9 rounded-lg bg-secondary" />
              </div>

              <div className="h-8 w-20 rounded bg-secondary" />
              <div className="h-3 w-36 rounded bg-secondary" />
            </div>
          ))}
        </section>

        <section className="space-y-5">
          <div className="space-y-3">
            <div className="h-6 w-40 rounded bg-secondary" />
            <div className="h-4 w-64 max-w-full rounded bg-secondary" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="space-y-5 rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="size-11 rounded-xl bg-secondary" />
                  <div className="h-5 w-24 rounded-full bg-secondary" />
                </div>

                <div className="h-6 w-40 rounded bg-secondary" />
                <div className="h-3 w-28 rounded bg-secondary" />
                <div className="h-4 w-32 rounded bg-secondary" />

                <div className="flex gap-2">
                  <div className="h-6 w-14 rounded bg-secondary" />
                  <div className="h-6 w-16 rounded bg-secondary" />
                </div>

                <div className="h-16 rounded-lg bg-secondary" />
                <div className="h-10 rounded-lg bg-secondary" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
