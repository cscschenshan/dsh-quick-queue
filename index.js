/**
 * Host half of dsh-quick-queue: persists the plugin state in DSH_HOME.
 */
import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const name = 'dsh-quick-queue'

const ROUTE_PREFIX = '/dsh-quick-queue'
const STATE_ROUTE = `${ROUTE_PREFIX}/state`
const MAX_BODY_BYTES = 1024 * 1024

function stateFile() {
  const home = process.env.DSH_HOME && process.env.DSH_HOME.trim() ? process.env.DSH_HOME : join(homedir(), '.dsh')
  return join(home, 'dsh-quick-queue', 'state.json')
}

function sendJson(res, status, payload) {
  try {
    const body = JSON.stringify(payload)
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(body)
  } catch {
    try { res.end() } catch { /* ignore */ }
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('request body too large'))
        try { req.destroy() } catch { /* ignore */ }
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

async function handle(req, res) {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (url.pathname !== STATE_ROUTE) {
      sendJson(res, 404, { ok: false, error: 'not found' })
      return
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      let state = null
      let corrupt = false
      try {
        const text = await fs.readFile(stateFile(), 'utf8')
        try {
          state = JSON.parse(text)
        } catch {
          corrupt = true
        }
      } catch (err) {
        if (!err || err.code !== 'ENOENT') throw err
      }
      sendJson(res, 200, { ok: true, state, corrupt })
      return
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      const body = await readBody(req)
      let parsed
      try {
        parsed = JSON.parse(body)
      } catch {
        sendJson(res, 400, { ok: false, error: 'invalid JSON body' })
        return
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.state || typeof parsed.state !== 'object' || Array.isArray(parsed.state)) {
        sendJson(res, 400, { ok: false, error: 'expected { state: {...} }' })
        return
      }
      const file = stateFile()
      await fs.mkdir(dirname(file), { recursive: true })
      const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
      await fs.writeFile(tmp, JSON.stringify(parsed.state), 'utf8')
      await fs.rename(tmp, file)
      sendJson(res, 200, { ok: true, savedAt: Date.now() })
      return
    }
    res.setHeader('allow', 'GET, POST')
    sendJson(res, 405, { ok: false, error: 'method not allowed' })
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err && err.message ? err.message : String(err) })
  }
}

export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => {
      const dispose = webCtx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler: handle })
      return () => {
        try { dispose && dispose() } catch { /* ignore */ }
      }
    })
  })
}
