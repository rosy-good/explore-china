import path from 'node:path'
import { spawn } from 'node:child_process'
const runtime = path.join(process.cwd(), '.sites-runtime')
process.env.NODE_USE_ENV_PROXY ??= '1'
const defaults = { CLOUDFLARE_CF_FETCH_ENABLED: 'false', WRANGLER_SEND_METRICS: 'false', WRANGLER_WRITE_LOGS: 'false', WRANGLER_LOG_PATH: path.join(runtime,'wrangler/logs'), WRANGLER_REGISTRY_PATH: path.join(runtime,'wrangler/dev-registry'), MINIFLARE_REGISTRY_PATH: path.join(runtime,'wrangler/registry') }
for (const [key, value] of Object.entries(defaults)) process.env[key] ??= value
const child = spawn(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'), ...process.argv.slice(2)], { stdio: 'inherit', env: process.env, windowsHide: true })
child.on('exit', code => { process.exitCode = code ?? 1 })
process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))
