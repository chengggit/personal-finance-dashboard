import type { AppState } from '../types'

/** Loads the whole workspace from the local API. */
export async function fetchBootstrap(signal?: AbortSignal): Promise<AppState> {
  const response = await fetch('/api/bootstrap', { signal })
  if (!response.ok) {
    throw new Error(`The workspace API answered ${response.status}.`)
  }
  return (await response.json()) as AppState
}
