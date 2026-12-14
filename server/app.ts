import { fileURLToPath } from 'node:url'

import fastifyStatic from '@fastify/static'
import Fastify from 'fastify'

import { buildBootstrap } from './bootstrap.ts'
import { openDb } from './db.ts'
import { HttpError } from './http.ts'
import { registerAccountRoutes } from './routes/accounts.ts'
import { registerPlanRoutes } from './routes/plan.ts'
import { registerTransactionRoutes } from './routes/transactions.ts'
import { registerWorkspaceRoutes } from './routes/workspace.ts'
import { registerDataRoutes } from './routes/data.ts'

export function buildApp(options: { dbPath?: string; serveStatic?: boolean } = {}) {
  const db = openDb(options.dbPath)
  const app = Fastify({ logger: false, bodyLimit: 10 * 1024 * 1024 })

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof HttpError) {
      return reply.status(error.status).send({ error: error.message })
    }
    console.error(error)
    return reply.status(500).send({ error: 'Something went wrong.' })
  })

  app.get('/api/health', () => ({ ok: true }))
  app.get('/api/bootstrap', () => buildBootstrap(db))
  registerTransactionRoutes(app, db)
  registerAccountRoutes(app, db)
  registerPlanRoutes(app, db)
  registerWorkspaceRoutes(app, db)
  registerDataRoutes(app, db)

  if (options.serveStatic) {
    app.register(fastifyStatic, {
      root: fileURLToPath(new URL('../dist', import.meta.url)),
      prefix: '/',
    })
  }

  app.addHook('onClose', async () => {
    db.close()
  })

  return app
}
