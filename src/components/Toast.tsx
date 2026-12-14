import { useEffect } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { useApp } from '../store'

export function Toast() {
  const { toast, dismissToast } = useApp()

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => dismissToast(), 3600)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null

  return (
    <div
      className="fixed right-[22px] bottom-[22px] z-[130] max-[760px]:right-[14px] max-[760px]:bottom-[14px] max-[760px]:left-[14px]"
      aria-live="polite"
      aria-atomic="true"
    >
      <button
        type="button"
        className="flex w-full [animation:toast-in_0.18s_ease_both] items-center gap-[9px] rounded-[14px] bg-primary px-4 py-3 text-left text-[12px] font-medium text-primary-foreground shadow-[0_20px_50px_rgba(0,0,0,0.22)]"
        onClick={dismissToast}
        role="status"
      >
        {toast.tone === 'error' ? (
          <CircleAlert size={17} strokeWidth={1.8} aria-hidden className="text-[#ffb4b0]" />
        ) : (
          <CircleCheck size={17} strokeWidth={1.8} aria-hidden className="opacity-75" />
        )}
        <span>{toast.message}</span>
      </button>
    </div>
  )
}
