import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

export default function PersonalBackups() {
  const sync = useStore(s => s.sync)
  const toast = useUI(s => s.toast)
  const [versions, setVersions] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const load = async rev => {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/backups' + (rev ? '/' + rev : ''), {
        headers: { Authorization: 'Bearer ' + sync.token },
        cache: 'no-store',
        redirect: 'error',
      })
      if (!res.ok) throw Error('无法读取备份，请检查连接和密钥')
      const data = await res.json()
      if (!rev) {
        setVersions(data.versions)
        return
      }
      if (!Array.isArray(data.state?.workouts)) throw Error('备份数据不完整')
      const content = JSON.stringify({ ...data.state, app: 'gym-gym', version: 2, active: null })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
      a.download = 'gym-sport-backup-v' + rev + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60000)
      toast('下载后可用「导入备份」恢复')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <p className="dim small">保留最近 30 次成功写入。训练草稿仅保存在本机。恢复旧版前请先导出当前数据。</p>
      <button className="btn ghost block sm" disabled={busy} onClick={() => load()}>
        查看云端历史版本
      </button>
      {error && <p role="alert">{error}</p>}
      {versions && (
        <>
          <p className="dim small">
            下载所需版本，在「导入备份」中选择文件，核对后确认。恢复会替换当前记录并参与同步。
          </p>
          {versions.length === 0 && <p>还没有云端版本</p>}
          {versions.map(v => (
            <div className="row-between" key={v.rev}>
              <span className="small">
                第 {v.rev} 版 · {v.workouts} 次训练
                <br />
                {new Date(v.at).toLocaleString('zh-CN')}
              </span>
              <button className="chip" disabled={busy} onClick={() => load(v.rev)}>
                下载
              </button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
