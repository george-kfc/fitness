// Single-account Worker. Static files are bundled at build time. No open registration.
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
  })
const sizeLimit = 1700000

async function authorized(request, secret) {
  const hash = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  const a = new Uint8Array(await hash(request.headers.get('Authorization') || ''))
  const b = new Uint8Array(await hash('Bearer ' + secret))
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function serve(request, env, files) {
  const url = new URL(request.url)
  if (!url.pathname.startsWith('/api/')) {
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    const asset = files[path]
    if (!asset || !['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 404 })
    const [mime, payload] = asset
    const headers = {
      'content-type': mime,
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'no-referrer',
      'cache-control': path.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : 'no-cache',
    }
    return new Response(
      request.method === 'HEAD' ? null : Uint8Array.from(atob(payload), c => c.charCodeAt(0)),
      { headers }
    )
  }
  const ready = !!env.VAULT && /^[!-~]{24,128}$/.test(env.SYNC_KEY || '')
  if (request.method === 'GET' && url.pathname === '/api/health') return json({ ok: true, ready })
  if (!ready) return json({ error: '请先在 Cloudflare 配置 SYNC_KEY 并部署' }, 503)
  const origin = request.headers.get('Origin')
  if ((origin && origin !== url.origin) || !(await authorized(request, env.SYNC_KEY)))
    return json({ error: '同步密钥不正确' }, 401)
  if (Number(request.headers.get('content-length')) > sizeLimit)
    return json({ error: '备份过大，请导出本地备份' }, 413)
  return env.VAULT.get(env.VAULT.idFromName('personal')).fetch(request)
}

// All revision checks and writes happen synchronously inside the same SQLite object.
export class TrainingVault {
  constructor(ctx) {
    this.sql = ctx.storage.sql
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS snapshots(rev INTEGER PRIMARY KEY, at INTEGER NOT NULL, workouts INTEGER NOT NULL, data TEXT NOT NULL)'
    )
  }
  async fetch(request) {
    const path = new URL(request.url).pathname
    const query = (sql, ...args) => [...this.sql.exec(sql, ...args)]
    if (request.method === 'GET' && path === '/api/backups') {
      return json({ versions: query('SELECT rev, at, workouts FROM snapshots ORDER BY rev DESC') })
    }
    const match = path.match(/^\/api\/backups\/(\d+)$/)
    if (request.method === 'GET' && match) {
      const [doc] = query('SELECT data FROM snapshots WHERE rev=?', Number(match[1]))
      return doc ? json({ state: JSON.parse(doc.data) }) : json({ error: '备份不存在' }, 404)
    }
    if (path !== '/api/data') return json({ error: 'not found' }, 404)
    if (request.method === 'GET') {
      const [doc] = query('SELECT rev,data FROM snapshots ORDER BY rev DESC LIMIT 1')
      return json(doc ? { rev: doc.rev, state: JSON.parse(doc.data) } : { rev: 0, state: null })
    }
    if (request.method !== 'PUT') return json({ error: 'method' }, 405)
    const body = await request.json().catch(() => null)
    const state = body?.state
    if (
      !state ||
      !['workouts', 'customEx', 'bodyweight', 'routines'].every(k => Array.isArray(state[k])) ||
      !state.settings ||
      !state.plan ||
      state.workouts.some(w => !w?.id || !Array.isArray(w.entries))
    )
      return json({ error: '训练数据格式无效' }, 400)
    const data = JSON.stringify(state)
    if (new TextEncoder().encode(data).length > sizeLimit)
      return json({ error: '备份过大，请导出本地备份' }, 413)
    const [{ latest }] = query('SELECT coalesce(max(rev),0) AS latest FROM snapshots')
    if (body.baseRev !== latest) return json({ rev: latest }, 409)
    const rev = latest + 1
    this.sql.exec(
      'INSERT INTO snapshots(rev,at,workouts,data) VALUES (?,?,?,?)',
      rev,
      Date.now(),
      state.workouts.length,
      data
    )
    this.sql.exec('DELETE FROM snapshots WHERE rev <= ?', rev - 30)
    return json({ rev })
  }
}
