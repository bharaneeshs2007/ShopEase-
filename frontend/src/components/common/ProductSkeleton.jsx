export default function ProductSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden animate-pulse"
        >
          <div className="aspect-square bg-slate-100" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-20 bg-slate-100 rounded" />
            <div className="h-4 w-3/4 bg-slate-200 rounded" />
            <div className="h-3 w-1/2 bg-slate-100 rounded" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-5 w-16 bg-slate-200 rounded" />
              <div className="h-9 w-24 bg-slate-100 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
