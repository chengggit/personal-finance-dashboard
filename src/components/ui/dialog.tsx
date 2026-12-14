import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from './button'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Modal dialog matching the legacy modal metrics (620px panel, 24px radius,
 * bottom sheet on small screens) with an entrance pop animation.
 * Focus goes to `[data-autofocus]` if present, else the first focusable
 * element — same behaviour as the legacy hand-rolled modal.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const contentRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return undefined
    const timer = window.setTimeout(() => {
      const panel = contentRef.current
      if (!panel) return
      const preferred = panel.querySelector<HTMLElement>('[data-autofocus]')
      const first = panel.querySelector<HTMLElement>(FOCUSABLE)
      ;(preferred ?? first ?? panel).focus()
    }, 30)
    return () => window.clearTimeout(timer)
  }, [open])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[110] flex items-end justify-center overflow-y-auto bg-[rgba(10,12,17,0.44)] p-0 min-[761px]:items-center min-[761px]:p-7 dark:bg-[rgba(0,0,0,0.7)]">
          <DialogPrimitive.Content
            ref={contentRef}
            onOpenAutoFocus={(event) => event.preventDefault()}
            className={cn(
              'flex max-h-[92vh] w-full [animation:pop-in_0.17s_ease_both] flex-col overflow-hidden rounded-t-[24px] border border-border bg-card shadow-[var(--shadow-modal)] min-[761px]:max-h-[calc(100vh-48px)] min-[761px]:rounded-[24px]',
              size === 'sm' && 'min-[761px]:max-w-[470px]',
              size === 'md' && 'min-[761px]:max-w-[620px]',
              size === 'lg' && 'min-[761px]:max-w-[680px]',
              className,
            )}
          >
            <div className="relative flex items-start justify-between gap-4 px-[18px] pt-5 pb-[15px] after:absolute after:right-[18px] after:bottom-0 after:left-[18px] after:h-px after:bg-border min-[761px]:px-[26px] min-[761px]:pt-6 min-[761px]:pb-[18px] min-[761px]:after:right-[26px] min-[761px]:after:left-[26px]">
              <div>
                <DialogPrimitive.Title className="text-[20px] leading-[1.3] font-semibold tracking-[-0.025em] text-foreground">
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-[5px] text-sm leading-[1.45] text-muted-foreground">
                    {description}
                  </DialogPrimitive.Description>
                ) : null}
              </div>
              <DialogPrimitive.Close asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-[38px] w-[38px] flex-none rounded-[11px]"
                  aria-label="Close dialog"
                >
                  <X />
                </Button>
              </DialogPrimitive.Close>
            </div>
            <div className="flex-1 overflow-y-auto px-[18px] py-[18px] min-[761px]:px-[26px] min-[761px]:pt-6 min-[761px]:pb-[26px]">
              {children}
            </div>
            {footer ? (
              <div className="relative flex items-center justify-end gap-2.5 px-[18px] pt-[14px] pb-[calc(14px+env(safe-area-inset-bottom))] before:absolute before:top-0 before:right-[18px] before:left-[18px] before:h-px before:bg-border min-[761px]:px-[26px] min-[761px]:py-4 min-[761px]:before:right-[26px] min-[761px]:before:left-[26px]">
                {footer}
              </div>
            ) : null}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Delete',
  tone = 'danger',
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  confirmLabel?: string
  tone?: 'danger' | 'primary'
}) {
  const buttonClass = 'h-10 px-4 text-[12px] font-medium'
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" className={buttonClass} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={tone === 'danger' ? 'destructive' : 'default'}
            className={buttonClass}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[12px] leading-[1.55] text-muted-foreground">
        This action updates the demo data on this device.
      </p>
    </Modal>
  )
}
