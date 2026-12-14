export default function InterviewRoomLoading() {
  return (
    <section
      role="status"
      aria-busy="true"
      className="mx-auto w-full max-w-6xl space-y-6"
    >
      <span className="sr-only">
        Loading your interview room
      </span>

      <div
        aria-hidden="true"
        className="space-y-6 motion-safe:animate-pulse"
      >
        <div className="h-5 w-36 rounded bg-secondary" />

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-3">
            <div className="h-3 w-28 rounded bg-secondary" />
            <div className="h-10 w-64 max-w-full rounded-lg bg-secondary" />
            <div className="h-4 w-44 rounded bg-secondary" />
          </div>

          <div className="flex gap-2">
            <div className="h-9 w-24 rounded-lg bg-secondary" />
            <div className="h-9 w-28 rounded-lg bg-secondary" />
          </div>
        </header>

        <div className="flex flex-wrap gap-2">
          {[64, 80, 72].map((width) => (
            <div
              key={width}
              style={{ width }}
              className="h-7 rounded-md bg-secondary"
            />
          ))}
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-28 rounded bg-secondary" />
              <div className="h-4 w-24 rounded bg-secondary" />
            </div>

            <div className="mt-3 h-1.5 rounded-full bg-secondary" />
          </div>

          <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-3">
              <div className="flex min-h-72 flex-1 flex-col rounded-xl bg-primary/5 p-5">
                <div className="flex justify-between gap-2">
                  <div className="h-7 w-28 rounded-md bg-secondary" />
                  <div className="h-4 w-20 rounded bg-secondary" />
                </div>

                <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6">
                  <div className="size-20 rounded-full bg-secondary ring-8 ring-primary/5" />
                  <div className="h-6 w-36 rounded bg-secondary" />
                  <div className="h-8 w-24 rounded bg-secondary" />
                  <div className="h-4 w-28 rounded bg-secondary" />
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-border p-4">
                <div className="size-12 shrink-0 rounded-xl bg-secondary" />

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-28 rounded bg-secondary" />
                  <div className="h-3 w-36 max-w-full rounded bg-secondary" />
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border px-5 py-4">
                <div className="size-9 rounded-lg bg-secondary" />

                <div className="space-y-2">
                  <div className="h-4 w-28 rounded bg-secondary" />
                  <div className="h-3 w-36 rounded bg-secondary" />
                </div>
              </div>

              <div className="flex h-80 flex-col items-center justify-center gap-4 p-5 xl:h-[380px]">
                <div className="size-14 rounded-2xl bg-secondary" />
                <div className="h-4 w-36 rounded bg-secondary" />
                <div className="h-3 w-48 max-w-full rounded bg-secondary" />
              </div>

              <div className="mt-auto border-t border-border px-5 py-3">
                <div className="h-3 w-56 max-w-full rounded bg-secondary" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="size-5 shrink-0 rounded bg-secondary" />

              <div className="min-w-0 flex-1 space-y-3">
                <div className="h-4 w-32 rounded bg-secondary" />
                <div className="h-3 w-full rounded bg-secondary" />
                <div className="h-3 w-5/6 rounded bg-secondary" />
                <div className="h-3 w-3/4 rounded bg-secondary" />

                <div className="flex items-center gap-3 pt-2">
                  <div className="size-4 shrink-0 rounded bg-secondary" />
                  <div className="h-4 w-64 max-w-full rounded bg-secondary" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap justify-center gap-3">
              <div className="h-12 w-40 rounded-lg bg-secondary" />
              <div className="h-12 w-28 rounded-lg bg-secondary" />
            </div>

            <div className="mx-auto mt-3 h-3 w-80 max-w-full rounded bg-secondary" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="size-5 shrink-0 rounded bg-secondary" />

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-28 max-w-full rounded bg-secondary" />
                  <div className="h-3 w-full rounded bg-secondary" />
                  <div className="h-3 w-3/4 rounded bg-secondary" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
