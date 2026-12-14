import { openDb, resetDbFile, resolveDbPath } from './db.ts'
import { seedDemo } from './seed-demo.ts'

const command = process.argv[2]
const dbPath = resolveDbPath()

if (command === 'reset') {
  resetDbFile(dbPath)
  openDb(dbPath).close()
  console.log(`reset  ${dbPath}`)
} else if (command === 'seed') {
  const db = openDb(dbPath)
  seedDemo(db)
  db.close()
  console.log(`seeded ${dbPath}`)
} else if (command === 'migrate') {
  openDb(dbPath).close()
  console.log(`ready  ${dbPath}`)
} else if (command === 'demo') {
  resetDbFile(dbPath)
  const db = openDb(dbPath)
  seedDemo(db)
  db.close()
  console.log(`demo   ${dbPath}`)
} else {
  console.error('usage: tsx server/cli.ts <migrate|reset|seed|demo>')
  process.exitCode = 1
}
