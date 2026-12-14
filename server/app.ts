import Fastify from 'fastify'

import { buildBootstrap } from './bootstrap.ts'
import { openDb } from './db.ts'

/** The API is additive in phase 1: the frontend still reads localStorage. */
export function buildApp(options: { dbPath?: string } = {}) {
  const db = openDb(options.dbPath)
  const app = Fastify({ logger: false })

  app.get('/api/health', () => ({ ok: true }))
  app.get('/api/bootstrap', () => buildBootstrap(db))

  app.addHook('onClose', async () => {
    db.close()
  })

  return app
}
