export default function FeedbackLoading() {
  return (
    <section
      role="status"
      aria-busy="true"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-12"
    >
      <span className="sr-only">
        Loading your performance report
      </span>

      <div
        aria-hidden="true"
        className="space-y-6 motion-safe:animate-pulse"
      >
        <div className="h-5 w-36 rounded bg-secondary" />

        <header className="space-y-3">
          <div className="h-3 w-36 rounded bg-secondary" />
          <div className="h-10 w-72 max-w-full rounded-lg bg-secondary" />

          <div className="flex flex-wrap gap-4">
            <div className="h-4 w-16 rounded bg-secondary" />
            <div className="h-4 w-28 rounded bg-secondary" />
            <div className="h-4 w-24 rounded bg-secondary" />
          </div>
        </header>

        <div className="flex flex-col items-center gap-6 rounded-2xl border border-border p-6 sm:flex-row md:p-8">
          <div className="size-36 shrink-0 rounded-full border-[10px] border-secondary" />

          <div className="w-full flex-1 space-y-3">
            <div className="h-3 w-32 rounded bg-secondary" />
            <div className="h-7 w-56 max-w-full rounded bg-secondary" />
            <div className="h-4 w-full rounded bg-secondary" />
            <div className="h-4 w-4/5 rounded bg-secondary" />
          </div>
        </div>

        <div className="space-y-6 rounded-2xl border border-border p-6">
          <div className="h-6 w-40 rounded bg-secondary" />

          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="space-y-3">
              <div className="flex justify-between gap-3">
                <div className="h-4 w-40 max-w-[65%] rounded bg-secondary" />
                <div className="h-4 w-12 rounded bg-secondary" />
              </div>

              <div className="h-2 rounded-full bg-secondary" />
              <div className="h-4 w-5/6 rounded bg-secondary" />
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <div
              key={index}
              className="space-y-4 rounded-2xl border border-border p-6"
            >
              <div className="h-6 w-40 max-w-full rounded bg-secondary" />
              <div className="h-4 w-full rounded bg-secondary" />
              <div className="h-4 w-5/6 rounded bg-secondary" />
              <div className="h-4 w-3/4 rounded bg-secondary" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
