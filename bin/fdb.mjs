#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const args = process.argv.slice(2)

const flagValue = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}

const demo = args.includes('--demo')
const empty = args.includes('--empty')
const noOpen = args.includes('--no-open')
const port = Number(flagValue('--port') ?? 9090)
// Loopback by default; --host 0.0.0.0 (or a Tailscale/LAN address) exposes it.
const host = flagValue('--host') ?? '127.0.0.1'
const dbArg = flagValue('--db')
const dbPath = dbArg
  ? resolve(dbArg)
  : join(root, 'data', demo ? 'demo.db' : empty ? 'empty.db' : 'finance.db')

const tsx = join(root, 'node_modules', '.bin', 'tsx')
if (!existsSync(join(root, 'dist', 'index.html')) || !existsSync(tsx)) {
  console.error('This checkout is not set up yet. Run `npm run setup` first.')
  process.exit(1)
}

const env = {
  ...process.env,
  DB_PATH: dbPath,
  API_PORT: String(port),
  API_HOST: host,
  SERVE_STATIC: '1',
}

const run = (command, commandArgs) =>
  new Promise((resolveRun, reject) => {
    const child = spawn(command, commandArgs, { cwd: root, stdio: 'inherit', env })
    child.on('exit', (code) =>
      code === 0 ? resolveRun() : reject(new Error(`${command} exited with ${code}`)),
    )
  })

if (demo || empty) {
  await run(tsx, ['server/cli.ts', demo ? 'demo' : 'reset'])
}

const server = spawn(tsx, ['server/index.ts'], { cwd: root, stdio: 'inherit', env })
const url = `http://${host === '0.0.0.0' || host === '::' ? 'localhost' : host}:${port}`

if (!noOpen) {
  setTimeout(() => {
    const opener =
      process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open'
    const child = spawn(opener, [url], { stdio: 'ignore', detached: true })
    child.on('error', () => {
      console.log(`Open ${url} in your browser.`)
    })
    child.unref()
  }, 1200)
}

let stopping = false
const stop = () => {
  stopping = true
  server.kill('SIGTERM')
  setTimeout(() => process.exit(0), 250)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
server.on('exit', (code) => {
  // The API logs its own listen errors; just propagate the status.
  process.exit(stopping ? 0 : (code ?? 0))
})
