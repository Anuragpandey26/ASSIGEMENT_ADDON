import { Loader2 } from 'lucide-react';

export default function Spinner({ label = 'Loading...', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 py-8 text-slate-500 ${className}`}>
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
}
