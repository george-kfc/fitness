const { Miniflare } = require('miniflare')
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const secret = require('node:crypto').randomBytes(16).toString('hex')
const mf = new Miniflare({
  name: 'gymgym',
  modules: true,
  scriptPath: process.env.WORKER_PATH || process.cwd() + '/personal-dist/worker.mjs',
  compatibilityDate: '2026-06-01',
  bindings: { SYNC_KEY: secret },
  durableObjects: { VAULT: { className: 'TrainingVault', useSQLite: true } },
})
;(async () => {
  let b
  try {
    const url = new URL(await mf.ready).origin
    const request = (path, options = {}) =>
      fetch(url + '/api/' + path, { headers: { Authorization: 'Bearer ' + secret }, ...options })
    assert.equal((await fetch(url + '/api/data')).status, 401)
    assert.equal((await fetch(url + '/api/backups')).status, 401)
    assert.equal((await request('health').then(r => r.json())).ready, true)
    b = await chromium.launch({ executablePath: '/usr/bin/chromium' })
    async function connect(kg) {
      const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      p.setDefaultTimeout(6500)
      await p.goto(url)
      const btn = name => p.getByRole('button', { name, exact: true })
      if (kg) {
        await p.locator('form input').fill(kg)
        await btn('记录').click()
      }
      await btn('设置').click()
      await p.getByLabel('同步密钥').fill(secret)
      await btn('连接').click()
      await p
        .getByText(/^已同步.*同步$/)
        .first()
        .waitFor()
      return p
    }
    const p = await connect('73')
    console.log('connection OK')
    const data = await request('data').then(r => r.json())
    assert.equal(data.state.bodyweight[0].kg, 73)
    assert.equal(JSON.stringify(data).includes(secret), false)
    const second = await connect()
    assert.equal(await second.evaluate(() => JSON.parse(localStorage.gym_gym_v1).state.bodyweight[0].kg), 73)
    await second.close()
    await p.getByText('首页', { exact: true }).click()
    await p.locator('form input').fill('74')
    await p.getByRole('button', { name: '记录', exact: true }).click()
    await p.waitForFunction(() => JSON.parse(localStorage.gym_gym_v1).state.sync.rev === 2)
    await p.getByText('设置', { exact: true }).click()
    await p.getByText('查看云端历史版本', { exact: true }).click()
    await p.getByText(/第 1 版/).waitFor()
    const [d] = await Promise.all([
      p.waitForEvent('download'),
      p.getByRole('button', { name: '下载', exact: true }).last().click(),
    ])
    const back = JSON.parse(fs.readFileSync(await d.path(), 'utf8'))
    assert.equal(back.bodyweight[0].kg, 73)
    assert.equal(back.app, 'gym-gym')
    await p.locator('input[type=file]').setInputFiles(await d.path())
    await p.getByText('确认导入', { exact: true }).click()
    await p.waitForFunction(() => JSON.parse(localStorage.gym_gym_v1).state.sync.rev === 3)
    assert.equal((await request('data').then(r => r.json())).state.bodyweight[0].kg, 73)
    console.log('2-device sync, auto update, download and restore PASS')
    await b.close()
    const put = baseRev =>
      request('data', { method: 'PUT', body: JSON.stringify({ baseRev, state: data.state }) })
    const race = await Promise.all([put(3), put(3)])
    assert.deepEqual(race.map(x => x.status).sort(), [200, 409])
    for (let i = 4; i < 33; i++) assert.equal((await put(i)).status, 200)
    const list = await request('backups').then(r => r.json())
    assert.equal(list.versions.length, 30)
    assert.equal(list.versions.at(-1).rev, 4)
    assert.equal((await request('backups/3')).status, 404)
    console.log('write conflicts + retention PASS')
  } finally {
    await b?.close()
    await mf.dispose()
  }
})()
