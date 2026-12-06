/** Loading placeholders that match the real layout, so nothing jumps when data lands. */
export function TicketSkeleton() {
  return (
    <div className="ticket p-5" aria-hidden="true">
      <div className="flex gap-3">
        <div className="skeleton h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-4 w-1/3" />
        </div>
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="mt-5 flex gap-3">
          <div className="skeleton h-10 w-12 rounded-sm" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/3" />
          </div>
          <div className="skeleton h-7 w-14" />
        </div>
      ))}
      <div className="skeleton mt-6 h-10 w-28" />
    </div>
  );
}

export function RowSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="panel divide-y divide-line px-4" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3 py-4">
          <div className="skeleton h-10 w-12 rounded-sm" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-3 w-1/3" />
          </div>
          <div className="skeleton h-7 w-14" />
        </div>
      ))}
    </div>
  );
}
