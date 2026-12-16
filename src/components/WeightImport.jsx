import { readWeightImage } from '../lib/weight-ocr.js'
import { useMemo, useRef, useState } from 'react'
import { parseWeights } from '../lib/weight-import.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

export default function WeightImport() {
  const dialog = useRef(null)
  const picker = useRef(null)
  const [scanning, setScanning] = useState(false)
  const [message, setMessage] = useState('')
  const [text, setText] = useState('')
  const [skip, setSkip] = useState([])
  const bodyweight = useStore(s => s.bodyweight)
  const importWeights = useStore(s => s.importWeights)
  const toast = useUI(s => s.toast)
  const { rows, issues, duplicates } = useMemo(() => parseWeights(text), [text])
  const existing = new Set(bodyweight.map(r => r.d))
  const selected = rows.filter(r => !existing.has(r.d) && !skip.includes(r.d))
  const scan = async event => {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    if (file.size > 15 * 1024 * 1024) {
      setMessage('截图超过 15 MB，请裁剪后再选。')
      return
    }
    setScanning(true)
    setMessage('')
    try {
      const result = await readWeightImage(file)
      const found = parseWeights(result)
      setText(old => [old, result].filter(Boolean).join('\n'))
      setMessage(
        found.rows.length
          ? '识别出 ' + found.rows.length + ' 天，请核对日期、单位和小数点。'
          : '没找到完整记录。请保留日期、体重和单位，或在下方手动填写。'
      )
    } catch {
      setMessage('未能读取截图，请检查网络后重试，或在首页手动记录。')
    } finally {
      setScanning(false)
    }
  }
  const save = () => {
    const n = importWeights(selected)
    dialog.current.close()
    setMessage('')
    setText('')
    setSkip([])
    toast('已新增 ' + n + ' 天体重记录')
  }
  return (
    <>
      <button className="chip" onClick={() => dialog.current.showModal()}>
        导入体重
      </button>
      <dialog className="ref-dialog weight-import" aria-label="导入体重" ref={dialog}>
        <div className="ref-bar row-between">
          <h2 className="h2">导入体重</h2>
          <button onClick={() => dialog.current.close()}>关闭</button>
        </div>
        <div className="ref-body">
          <input
            hidden
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="体重截图"
            ref={picker}
            onChange={scan}
          />
          <button className="btn primary block" disabled={scanning} onClick={() => picker.current.click()}>
            {scanning ? '正在本机识别…' : '选择体重截图'}
          </button>
          <p className="dim small">
            蚂蚁阿福「身材管理」请保留右上角单位、日期和大号体重。也支持带单位的称重列表。首次需联网，截图只在本机识别。旧截图里的“今天”请改为实际日期。
          </p>
          {message && (
            <p className="accent small" role="status">
              {message}
            </p>
          )}
          <textarea
            className="input"
            rows={4}
            maxLength={24000}
            aria-label="称重记录"
            value={text}
            onChange={e => {
              setText(e.target.value)
              setSkip([])
            }}
            placeholder={'2026-05-01 08:30 72.5 kg\n5月2日 72.3 公斤\n今天 144 斤'}
          />
          <p className="dim small">
            跳过已有日期。同一天取最晚一条，同一时间取第一条。确认后保存，开启云备份时同步。
          </p>
          {issues.length > 0 && (
            <details className="card advice">
              <summary>未识别 {issues.length} 行 · 不会导入</summary>
              <p>{issues.join('\n')}</p>
            </details>
          )}
          {rows.length > 0 && (
            <>
              <p>核对日期和体重</p>
              <section className="card">
                {rows.map(r => (
                  <label key={r.d} className="row-between">
                    <input
                      type="checkbox"
                      disabled={existing.has(r.d)}
                      checked={!existing.has(r.d) && !skip.includes(r.d)}
                      onChange={e => setSkip(e.target.checked ? skip.filter(d => d !== r.d) : [...skip, r.d])}
                    />
                    <span className="grow">
                      {r.d}{' '}
                      {!r.dateOnly &&
                        new Date(r.t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      {existing.has(r.d) ? (
                        <small className="dim"> · 已有记录</small>
                      ) : (
                        duplicates.has(r.d) && <small className="accent"> · 同日多条</small>
                      )}
                    </span>
                    <strong>{r.kg} kg</strong>
                  </label>
                ))}
              </section>
              <button className="btn primary block" disabled={scanning || !selected.length} onClick={save}>
                确认新增 {selected.length} 天
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
