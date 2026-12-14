#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const run = (command, args, options = {}) =>
  spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: false, ...options })

const major = Number(process.versions.node.split('.')[0])
if (major < 24) {
  console.error(`Node 24 or newer is required (running ${process.version}).`)
  process.exit(1)
}

console.log('› Installing dependencies')
if (run('npm', ['ci']).status !== 0) process.exit(1)

console.log('› Building the app')
if (run('npm', ['run', 'build']).status !== 0) process.exit(1)

console.log('› Preparing the database')
if (run(join(root, 'node_modules', '.bin', 'tsx'), ['server/cli.ts', 'migrate']).status !== 0) {
  process.exit(1)
}

console.log('› Linking the fdb command')
const link = run('npm', ['link'], { stdio: 'ignore' })
let linked = link.status === 0

if (!linked) {
  // Fall back to a shim when the npm prefix is not writable.
  const binDir = join(homedir(), '.local', 'bin')
  const shim = join(binDir, 'fdb')
  try {
    mkdirSync(binDir, { recursive: true })
    writeFileSync(shim, `#!/bin/sh\nexec node "${join(root, 'bin', 'fdb.mjs')}" "$@"\n`)
    chmodSync(shim, 0o755)
    linked = true
    console.log(`  linked via ${shim}`)
    if (!(process.env.PATH ?? '').split(':').includes(binDir)) {
      console.log(`  add ${binDir} to PATH to use it from any directory`)
    }
  } catch (error) {
    console.error(`  could not link fdb: ${error.message}`)
  }
}

console.log(`
Done. Start the dashboard from anywhere:

  fdb                # data/finance.db
  fdb --demo         # data/demo.db, freshly seeded
  fdb --empty        # data/empty.db, reference data only
  fdb --port 9095

Run \`npm run unsetup\` to remove the command.
`)
