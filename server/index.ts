import { buildApp } from './app.ts'
import { resolveDbPath } from './db.ts'

const port = Number(process.env.API_PORT ?? 9091)
const host = process.env.API_HOST ?? '127.0.0.1'
const app = buildApp({ serveStatic: process.env.SERVE_STATIC === '1' })

try {
  await app.listen({ port, host })
  console.log(`API  http://${host}:${port}`)
  console.log(`DB   ${resolveDbPath()}`)
} catch (error) {
  console.error(error)
  process.exit(1)
}
