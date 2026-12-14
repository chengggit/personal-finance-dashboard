import { Button } from '@/components/ui'

/** Full-screen state while the workspace is fetched from the local API. */
export function BootScreen({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-6">
      <div className="flex w-full max-w-[340px] flex-col items-center gap-4 text-center">
        {error ? (
          <>
            <h1 className="text-base font-semibold tracking-[-0.012em] text-foreground">
              Could not load the workspace
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{error}</p>
            <Button className="h-10 px-4 text-[12px] font-medium" onClick={onRetry}>
              Try again
            </Button>
          </>
        ) : (
          <>
            <span
              aria-hidden
              className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-foreground motion-reduce:animate-none"
            />
            <p className="text-sm text-muted-foreground">Loading workspace…</p>
          </>
        )}
      </div>
    </div>
  )
}
