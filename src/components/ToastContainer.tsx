import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../context/ToastContext.tsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isSuccess = toast.type === 'success';

          return (
            <motion.div
              key={toast.id}
              role={isError ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg shadow-[#171622]/8 ${
                isError
                  ? 'border-[#DC2626]/30'
                  : isSuccess
                    ? 'border-[#16A34A]/30'
                    : 'border-[#E6E6EE]'
              }`}
            >
              <span
                className={`mt-0.5 shrink-0 ${
                  isError
                    ? 'text-[#DC2626]'
                    : isSuccess
                      ? 'text-[#16A34A]'
                      : 'text-[#6D28D9]'
                }`}
                aria-hidden="true"
              >
                {isError ? (
                  <AlertCircle className="h-4 w-4" />
                ) : isSuccess ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Info className="h-4 w-4" />
                )}
              </span>

              <p className="flex-1 text-sm font-medium leading-snug text-[#171622]">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="shrink-0 rounded-md p-1 text-[#848299] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
