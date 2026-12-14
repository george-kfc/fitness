import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const cli = './node_modules/.bin/wrangler'
const run = (cmd, args, options = {}) => {
  const result = spawnSync(cmd, args, { stdio: 'inherit', encoding: 'utf8', ...options })
  if (result.status !== 0) throw Error(cmd + ' 执行未完成，请检查网络和授权后重试。')
  return result.stdout
}

function hasSyncKey() {
  const list = JSON.parse(
    run(cli, ['secret', 'list', '--format', 'json'], { stdio: ['inherit', 'pipe', 'inherit'] })
  )
  if (!Array.isArray(list)) throw Error('无法检查密钥，未修改原有密钥。')
  return list.some(s => s.name === 'SYNC_KEY')
}

async function install() {
  const updating = process.argv.includes('--update')
  const file = join(mkdtempSync(join(tmpdir(), 'gymgym-')), 'result.jsonl')
  console.log('浏览器打开后，请核对 Cloudflare 账号和访问范围，选择 Allow（允许）。')
  run(cli, ['login', '--scopes', 'account:read', 'user:read', 'workers_scripts:write'])
  if (updating && !hasSyncKey())
    throw Error('此账号下未找到原版 Gym Sport 的同步密钥，已停止更新。请核对账号。')
  if (!updating) console.log('如提示注册 workers.dev，请按 Y 并输入自选英文子域名，如 gym-log-加几位数字。')
  run(cli, ['deploy', '--keep-vars', '--no-autoconfig'], {
    env: { ...process.env, WRANGLER_OUTPUT_FILE_PATH: file },
  })
  const info = readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .map(s => JSON.parse(s))
    .findLast(x => x.type === 'deploy')
  const url = JSON.stringify(info?.targets || []).match(
    /https:\/\/[a-z0-9-]+\.[a-z0-9.-]+\.workers\.dev/i
  )?.[0]
  if (!hasSyncKey()) {
    if (updating) throw Error('更新后无法确认原密钥，未创建新密钥。请核对原服务。')
    console.log('正在为你生成独立的手机同步密钥。')
    const key = randomBytes(16).toString('hex')
    run('/usr/bin/pbcopy', [], { stdio: ['pipe', 'inherit', 'inherit'], input: key })
    run(cli, ['secret', 'put', 'SYNC_KEY'], { stdio: ['pipe', 'inherit', 'inherit'], input: key })
    console.log('已将 32 位同步密钥复制到 Mac 剪贴板，请立即粘贴到「密码」App 保存。不要发送到聊天。')
    run('/usr/bin/osascript', [
      '-e',
      'display dialog "手机同步密钥已复制。请先在「密码」App 新建 Gym Sport 项目，粘贴到密码栏并保存。保存前不要复制其他内容。此密钥可访问全部云端训练数据。" buttons {"我已保存"} default button 1 with title "Gym Sport"',
    ])
  } else console.log('已保留原来的同步密钥。')
  if (!url) {
    console.log('网址见上方部署结果中以 workers.dev 结尾的一行。')
    return
  }
  console.log('你的固定网址：' + url)
  for (let i = 0; i < 12; i++) {
    try {
      const res = await fetch(url + '/api/health', { redirect: 'error', signal: AbortSignal.timeout(4000) })
      if (res.ok && (await res.json()).ready) {
        console.log(
          updating
            ? '更新完成。请在 iPhone 上彻底关闭 Gym Sport 后从原图标重新打开。'
            : '服务已就绪。用 iPhone Safari 打开此网址，添加到主屏幕，然后从主屏幕进入设置 → 私人云备份，粘贴同步密钥并连接。'
        )
        run('/usr/bin/open', [url])
        return
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 3000))
  }
  console.log('已提交部署，当前网络还无法确认服务就绪。稍后请用 Safari 访问上方网址。')
}
install().catch(err => {
  console.error(err.message)
  process.exitCode = 1
})
