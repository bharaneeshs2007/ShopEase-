import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', showTagline = false }) {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };
  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${iconSizes[size]} rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-sm shadow-indigo-600/25 group-hover:shadow-md group-hover:shadow-indigo-600/30 transition-all`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" aria-hidden="true">
          <path
            d="M6 8h12l-1 11.5a2 2 0 0 1-2 1.5H9a2 2 0 0 1-2-1.5L6 8Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9 8V6a3 3 0 0 1 6 0v2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="14" r="1.5" fill="currentColor" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSizes[size]} font-extrabold tracking-tight text-slate-900`}>
          Shop<span className="text-indigo-600">Ease</span>
        </span>
        {showTagline && (
          <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400 mt-0.5">
            Curated Living
          </span>
        )}
      </div>
    </Link>
  );
}
