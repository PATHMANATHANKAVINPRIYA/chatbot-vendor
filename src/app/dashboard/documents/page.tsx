import { Suspense } from "react";

import { BookOpenText, Hash, Lightbulb } from "lucide-react";
import DocumentForm from "./DocumentForm";
import DocumentList from "./DocumentList";

export default function DocumentsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      {/* Header */}
      <header className="home-reveal flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="flex min-w-0 gap-4 sm:gap-5">
          <span className="home-icon-frame grid size-12 shrink-0 place-items-center rounded-xl ring-1 ring-border">
            <BookOpenText className="size-6" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <p className="home-kicker uppercase">Knowledge base</p>
            <h1 className="text-2xl font-semibold tracking-tight text-pioneer-heading sm:text-3xl">
              Training documents
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              The chatbot answers your customers only from these documents. Keep them accurate and up to date.
            </p>
          </div>
        </div>
        <div className="shrink-0 sm:pt-1">
          <DocumentForm />
        </div>
      </header>

      {/* Tip */}
      <aside
        className="home-reveal home-reveal-delay-1 flex items-start gap-3 rounded-xl border border-border bg-secondary px-4 py-3.5 text-sm text-secondary-foreground"
      >
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-pioneer-brand" />
        <p className="leading-relaxed">
          <span className="font-semibold">Tip:</span> use{" "}
          <code className="inline-flex items-center gap-0.5 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-xs text-foreground">
            <Hash className="size-3" />
            <Hash className="-ml-1 size-3" /> Heading
          </code>{" "}
          lines to split a document into topics. Each topic is matched separately, so answers stay focused.
        </p>
      </aside>



      {/* Existing documents */}
      <section className="home-flush home-reveal home-reveal-delay-3 space-y-4">
        <h2 className="text-lg font-semibold text-pioneer-heading">Your documents</h2>
        <Suspense fallback={<DocumentListSkeleton />}>
          <DocumentList />
        </Suspense>
      </section>
    </div>
  );
}

function DocumentListSkeleton() {
  return (
    <div role="status" aria-label="Loading documents" className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
        >
          <div className="size-10 shrink-0 animate-pulse rounded-lg bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-8 w-16 animate-pulse rounded-lg bg-muted" />
        </div>
      ))}
      <span className="sr-only">Loading documents…</span>
    </div>
  );
}