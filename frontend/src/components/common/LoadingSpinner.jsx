export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'min-h-[60vh] flex flex-col items-center justify-center gap-3'
    : 'py-12 flex flex-col items-center justify-center gap-3';

  return (
    <div className={wrapperClass}>
      <div className="w-9 h-9 rounded-full border-[3px] border-slate-200 border-t-indigo-600 animate-spin" />
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  );
}
