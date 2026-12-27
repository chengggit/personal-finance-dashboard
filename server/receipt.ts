import { HttpError, finiteNumber, minor, requiredString } from './http.ts'

const IMAGE_DATA = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i
/** Keeps the stored image under the API's 10 MB JSON body limit. */
const MAX_IMAGE_CHARS = 7_000_000
const MAX_ITEMS = 100
const MAX_ITEMS_JSON_CHARS = 100_000

export interface StoredReceipt {
  image: string | null
  itemsJson: string | null
}

export interface ReceiptItemPayload {
  name: string
  amount?: number
}

export interface ReceiptPayload {
  image?: string
  items?: ReceiptItemPayload[]
}

/**
 * Validates the optional receipt on a transaction. Items are stored as JSON
 * with prices in minor units, matching how transaction amounts are stored.
 */
export function receiptColumns(value: unknown): StoredReceipt {
  if (value === undefined || value === null) return { image: null, itemsJson: null }
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Receipt must be an object.')
  }
  const input = value as Record<string, unknown>

  let image: string | null = null
  if (input.image !== undefined && input.image !== null && input.image !== '') {
    if (typeof input.image !== 'string' || !IMAGE_DATA.test(input.image)) {
      throw new HttpError(400, 'Receipt image must be a PNG, JPG, WebP or GIF data URL.')
    }
    if (input.image.length > MAX_IMAGE_CHARS) {
      throw new HttpError(400, 'Receipt image is too large.')
    }
    image = input.image
  }

  let itemsJson: string | null = null
  if (input.items !== undefined && input.items !== null) {
    if (!Array.isArray(input.items)) {
      throw new HttpError(400, 'Receipt items must be a list.')
    }
    if (input.items.length > MAX_ITEMS) {
      throw new HttpError(400, `A receipt can list at most ${MAX_ITEMS} items.`)
    }
    const items: Array<{ name: string; amountMinor?: number }> = []
    for (const raw of input.items) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new HttpError(400, 'Each receipt item needs a name.')
      }
      const entry = raw as Record<string, unknown>
      const name = requiredString(entry.name, 'Receipt item name', 120)
      if (entry.amount === undefined || entry.amount === null || entry.amount === '') {
        items.push({ name })
        continue
      }
      const amount = finiteNumber(entry.amount, 'Receipt item amount')
      if (amount < 0) throw new HttpError(400, 'Receipt item amounts cannot be negative.')
      items.push({ name, amountMinor: minor(amount) })
    }
    if (items.length) {
      const json = JSON.stringify(items)
      if (json.length > MAX_ITEMS_JSON_CHARS) {
        throw new HttpError(400, 'Receipt item list is too large.')
      }
      itemsJson = json
    }
  }

  return image || itemsJson ? { image, itemsJson } : { image: null, itemsJson: null }
}

export function receiptFromColumns(
  image: string | null,
  itemsJson: string | null,
): ReceiptPayload | undefined {
  let items: ReceiptItemPayload[] | undefined
  if (itemsJson) {
    try {
      const parsed = JSON.parse(itemsJson) as unknown
      if (Array.isArray(parsed)) {
        const list = parsed.flatMap((raw): ReceiptItemPayload[] => {
          if (!raw || typeof raw !== 'object') return []
          const entry = raw as Record<string, unknown>
          if (typeof entry.name !== 'string' || !entry.name.trim()) return []
          const item: ReceiptItemPayload = { name: entry.name }
          if (typeof entry.amountMinor === 'number' && Number.isFinite(entry.amountMinor)) {
            item.amount = entry.amountMinor / 100
          }
          return [item]
        })
        if (list.length) items = list
      }
    } catch {
      items = undefined
    }
  }
  if (!image && !items) return undefined
  return {
    ...(image ? { image } : {}),
    ...(items ? { items } : {}),
  }
}
