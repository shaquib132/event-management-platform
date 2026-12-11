import { useCallback, useState } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';

// Tiny toast system: const { notify, toasts, dismiss } = useToast(); then render <ToastContainer />.
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message, type = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  return { notify, toasts, dismiss };
}

export function ToastContainer({ toasts, dismiss }) {
  return (
    <div className="fixed right-4 top-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 rounded-lg border bg-white p-3 shadow-lg ${
            t.type === 'error' ? 'border-red-200' : 'border-emerald-200'
          }`}
        >
          {t.type === 'error' ? (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
          )}
          <p className="flex-1 text-sm text-slate-700">{t.message}</p>
          <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-600" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
