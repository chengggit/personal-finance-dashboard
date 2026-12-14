import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge class names, resolving conflicting Tailwind utilities.
 * (Legacy code uses `cx` in ./cx — this is the Tailwind-era equivalent.)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
