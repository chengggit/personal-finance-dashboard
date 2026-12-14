import type { FastifyInstance } from 'fastify'

import { buildBootstrap } from '../bootstrap.ts'
import type { Db } from '../db.ts'
import { importWorkspace } from '../import.ts'
import { resetToDemo } from '../seed-demo.ts'

export function registerDataRoutes(app: FastifyInstance, db: Db) {
  app.get('/api/export', () => buildBootstrap(db))

  app.post('/api/import', (request) => {
    importWorkspace(db, request.body)
    return buildBootstrap(db)
  })

  app.post('/api/reset-demo', () => {
    resetToDemo(db)
    return buildBootstrap(db)
  })
}
