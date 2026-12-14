import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

import { seedReference } from './reference.ts'

export type Db = DatabaseSync

const here = dirname(fileURLToPath(import.meta.url))
const migrationsDir = join(here, 'migrations')
const defaultDbPath = join(here, '..', 'data', 'finance.db')

/** DB_PATH wins; otherwise the repo-local data/finance.db. */
export function resolveDbPath() {
  const configured = process.env.DB_PATH
  return configured ? resolve(configured) : defaultDbPath
}

export function openDb(path = resolveDbPath()): Db {
  mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  migrate(db)
  seedReference(db)
  return db
}

export function migrate(db: Db) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)',
  )
  const applied = db.prepare('SELECT 1 FROM _migrations WHERE name = ?')
  const mark = db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)')

  for (const file of readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    if (applied.get(file)) continue
    const sql = readFileSync(join(migrationsDir, file), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      mark.run(file, new Date().toISOString())
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}

/** Deletes the database (and its WAL files) so the next open starts fresh. */
export function resetDbFile(path = resolveDbPath()) {
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${path}${suffix}`, { force: true })
  }
}
