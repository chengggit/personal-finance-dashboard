import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
const mode = args.includes('--demo') ? 'demo' : args.includes('--empty') ? 'empty' : 'default'
const dbPath = resolve(
  mode === 'demo' ? 'data/demo.db' : mode === 'empty' ? 'data/empty.db' : 'data/finance.db',
)
const env = { ...process.env, DB_PATH: dbPath }
const bin = (name) => resolve('node_modules', '.bin', name)

const run = (command, commandArgs) =>
  new Promise((resolveRun, reject) => {
    const child = spawn(command, commandArgs, { stdio: 'inherit', env })
    child.on('exit', (code) =>
      code === 0 ? resolveRun() : reject(new Error(`${command} exited with ${code}`)),
    )
  })

// dev:demo and dev:empty start from a known database; plain dev keeps its own.
if (mode !== 'default') {
  await run(bin('tsx'), ['server/cli.ts', mode === 'demo' ? 'demo' : 'reset'])
}

const children = [
  spawn(bin('tsx'), ['watch', 'server/index.ts'], { stdio: 'inherit', env }),
  spawn(bin('vite'), [], { stdio: 'inherit', env }),
]

let stopping = false
const stop = (code = 0) => {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill('SIGTERM')
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
for (const child of children) {
  child.on('exit', (code) => {
    if (!stopping) stop(code ?? 0)
  })
}
