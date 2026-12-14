#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

spawnSync('npm', ['unlink', '-g', 'personal-finance-dashboard'], {
  cwd: root,
  stdio: 'ignore',
})

const shim = join(homedir(), '.local', 'bin', 'fdb')
if (existsSync(shim)) {
  try {
    if (readFileSync(shim, 'utf8').includes(root)) {
      rmSync(shim, { force: true })
      console.log(`removed ${shim}`)
    }
  } catch {
    // Leave a shim we cannot read alone.
  }
}

console.log('fdb unlinked. The data/ directory is untouched.')
