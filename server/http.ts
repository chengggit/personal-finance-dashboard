export class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function requiredString(value: unknown, label: string, max = 200) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `${label} is required.`)
  }
  return value.trim().slice(0, max)
}

export function optionalString(value: unknown, max = 400) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

export function finiteNumber(value: unknown, label: string) {
  const number = Number(value)
  if (!Number.isFinite(number)) {
    throw new HttpError(400, `${label} must be a number.`)
  }
  return number
}

export const minor = (value: number) => Math.round(value * 100)

export const now = () => new Date().toISOString()
