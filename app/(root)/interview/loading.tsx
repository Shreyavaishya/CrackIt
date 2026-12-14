function SectionHeadingSkeleton() {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="size-9 shrink-0 rounded-lg bg-secondary" />

      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-5 w-36 max-w-full rounded bg-secondary" />
        <div className="h-4 w-72 max-w-full rounded bg-secondary" />
      </div>
    </div>
  );
}

const cardClass =
  "rounded-2xl border border-border bg-card p-5 sm:p-6";

export default function InterviewSetupLoading() {
  return (
    <section
      role="status"
      aria-busy="true"
      className="mx-auto w-full max-w-6xl"
    >
      <span className="sr-only">
        Loading interview configuration
      </span>

      <div
        aria-hidden="true"
        className="motion-safe:animate-pulse"
      >
        <header className="mb-7 space-y-3">
          <div className="mb-5 h-5 w-36 rounded bg-secondary" />
          <div className="h-10 w-80 max-w-full rounded-lg bg-secondary" />
          <div className="h-4 w-full max-w-xl rounded bg-secondary" />
          <div className="h-4 w-64 max-w-full rounded bg-secondary" />
        </header>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-5">
            <div className={cardClass}>
              <SectionHeadingSkeleton />

              <div className="mb-2 h-4 w-20 rounded bg-secondary" />
              <div className="h-12 rounded-lg bg-secondary" />

              <div className="mt-3 flex flex-wrap gap-2">
                {[112, 120, 128, 88, 100].map((width) => (
                  <div
                    key={width}
                    style={{ width }}
                    className="h-7 rounded-md bg-secondary"
                  />
                ))}
              </div>

              <div className="mt-6">
                <div className="mb-3 h-4 w-32 rounded bg-secondary" />

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      key={index}
                      className="space-y-2 rounded-xl border border-border p-3.5"
                    >
                      <div className="h-4 w-20 rounded bg-secondary" />
                      <div className="h-3 w-36 max-w-full rounded bg-secondary" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={cardClass}>
              <SectionHeadingSkeleton />

              <div className="space-y-2.5">
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl border border-border p-3.5"
                  >
                    <div className="size-10 shrink-0 rounded-lg bg-secondary" />

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-24 rounded bg-secondary" />
                      <div className="h-3 w-64 max-w-full rounded bg-secondary" />
                    </div>

                    <div className="size-5 shrink-0 rounded-full bg-secondary" />
                  </div>
                ))}
              </div>
            </div>

            <div className={cardClass}>
              <SectionHeadingSkeleton />

              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-6">
                <div className="size-10 rounded-lg bg-secondary" />
                <div className="h-4 w-40 max-w-full rounded bg-secondary" />
                <div className="h-3 w-56 max-w-full rounded bg-secondary" />
              </div>

              <div className="mt-5 space-y-3">
                <div className="h-4 w-32 rounded bg-secondary" />
                <div className="h-24 rounded-lg bg-secondary" />
                <div className="h-4 w-36 rounded bg-secondary" />
                <div className="h-24 rounded-lg bg-secondary" />
              </div>
            </div>

            <div className={cardClass}>
              <SectionHeadingSkeleton />

              <div className="mb-2 h-4 w-40 rounded bg-secondary" />

              <div className="flex gap-2">
                <div className="h-12 min-w-0 flex-1 rounded-lg bg-secondary" />
                <div className="h-12 w-16 shrink-0 rounded-lg bg-secondary" />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {[64, 88, 80, 72, 56, 100].map((width) => (
                  <div
                    key={width}
                    style={{ width }}
                    className="h-7 rounded-md bg-secondary"
                  />
                ))}
              </div>

              <div className="mt-6 border-t border-border pt-5">
                <div className="mb-3 h-4 w-28 rounded bg-secondary" />

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      key={index}
                      className="space-y-3 rounded-xl border border-border p-3.5"
                    >
                      <div className="size-4 rounded bg-secondary" />
                      <div className="h-6 w-12 rounded bg-secondary" />
                      <div className="h-3 w-16 max-w-full rounded bg-secondary" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 xl:sticky xl:top-8">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="space-y-3 rounded-xl bg-primary/10 p-4">
                <div className="mb-4 size-9 rounded-lg bg-primary/10" />
                <div className="h-6 w-48 max-w-full rounded bg-primary/15" />
                <div className="h-3 w-full rounded bg-primary/10" />
                <div className="h-3 w-3/4 rounded bg-primary/10" />
              </div>

              <div className="px-1 pb-1 pt-5">
                <div className="h-3 w-20 rounded bg-secondary" />
                <div className="mt-2 h-6 w-40 rounded bg-secondary" />

                <div className="mt-5 space-y-3.5 border-y border-border py-4">
                  {Array.from({ length: 6 }, (_, index) => (
                    <div
                      key={index}
                      className="flex justify-between gap-3"
                    >
                      <div className="h-4 w-24 rounded bg-secondary" />
                      <div className="h-4 w-20 rounded bg-secondary" />
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  <div className="h-3 w-24 rounded bg-secondary" />
                  <div className="h-3 w-full rounded bg-secondary" />
                  <div className="h-3 w-3/4 rounded bg-secondary" />
                </div>

                <div className="mt-5 space-y-3 rounded-xl border border-border bg-background p-3">
                  <div className="h-3 w-28 rounded bg-secondary" />
                  <div className="h-3 w-full rounded bg-secondary" />
                  <div className="h-3 w-5/6 rounded bg-secondary" />
                  <div className="h-3 w-3/4 rounded bg-secondary" />

                  <div className="flex items-center gap-2">
                    <div className="size-4 shrink-0 rounded bg-secondary" />
                    <div className="h-4 flex-1 rounded bg-secondary" />
                  </div>
                </div>

                <div className="mt-5 h-12 rounded-lg bg-secondary" />
                <div className="mx-auto mt-4 h-3 w-36 rounded bg-secondary" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
