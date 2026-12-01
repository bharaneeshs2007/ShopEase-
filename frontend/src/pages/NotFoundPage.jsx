import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-indigo-600 mb-2">404 Error</p>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">Page Not Found</h1>
      <p className="text-slate-500 max-w-md mb-8">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
      >
        <ArrowLeft size={16} /> Return Home
      </Link>
    </div>
  );
}
