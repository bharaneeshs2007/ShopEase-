import { Star } from 'lucide-react';

export default function StarRating({ rating = 0, count, size = 14, showValue = true }) {
  const rounded = Math.round(Number(rating) * 2) / 2;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = rounded >= star;
          const half = !filled && rounded >= star - 0.5;
          return (
            <Star
              key={star}
              size={size}
              className={
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : half
                    ? 'fill-amber-200 text-amber-400'
                    : 'fill-slate-100 text-slate-300'
              }
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-medium text-slate-600 tabular-nums">
          {Number(rating || 0).toFixed(1)}
          {count !== undefined && <span className="text-slate-400 ml-1">({count})</span>}
        </span>
      )}
    </div>
  );
}
