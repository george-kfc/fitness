import { cpSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { execFileSync } from 'node:child_process'
execFileSync('npm', ['run', 'build'], { env: { ...process.env, VITE_PERSONAL: '1' }, stdio: 'inherit' })
const mime = {
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
}
const files = {}
for (const path of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!path.isFile()) continue
  const full = path.parentPath + '/' + path.name
  const key = full.slice('dist'.length)
  if (key.startsWith('/ocr-v7/')) continue
  if (
    !/^\/(?:assets\/[^/]+|icons\/[^/]+|index\.html|sw\.js|manifest\.webmanifest|NOTICE\.md|LICENSE)$/.test(
      key
    )
  )
    throw Error('Unexpected asset ' + key)
  files[key] = [mime[extname(key)] || 'text/plain; charset=utf-8', readFileSync(full, 'base64')]
}
if (!files['/index.html']) throw Error('Missing index')
mkdirSync('personal-dist', { recursive: true })
writeFileSync(
  'personal-dist/worker.mjs',
  readFileSync('backend/personal.js', 'utf8') +
    '\nconst files=' +
    JSON.stringify(files) +
    '\nexport default { fetch(request,env){return serve(request,env,files)} }\n'
)
cpSync('dist/ocr-v7', 'personal-dist/static/ocr-v7', { recursive: true })
