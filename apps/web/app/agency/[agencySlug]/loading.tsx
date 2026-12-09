export default function AgencyLoading() {
  return (
    <div role="status" aria-label="Yükleniyor" className="mx-auto max-w-6xl space-y-6 px-4 py-16">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-black/10" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded-lg bg-black/10" />
      <div className="grid gap-5 pt-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-64 animate-pulse rounded-2xl bg-black/10" />
        ))}
      </div>
      <span className="sr-only">Yükleniyor...</span>
    </div>
  );
}
