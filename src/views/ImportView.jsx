import { useState } from 'react'
import { parseTraining, promptText } from '../lib/text-import.js'
import { localDate } from '../lib/dates.js'
import { entryVolume } from '../lib/workout.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { TrainingStats, kgText, setText } from '../components/TrainingStats.jsx'
import { MUSCLES } from '../data/exercises.js'

const example =
  '杠铃卧推 60kg × 8次 × 3组\n坐姿划船 40kg×12，45kg×10\n俯卧撑 3组\n\n下次建议\n先保持重量，观察动作质量。'
const jump = () => document.querySelector('.screen').scrollTo(0, 0)

export default function ImportView() {
  const { allEx, importTraining, active } = useStore()
  const toast = useUI(s => s.toast)
  const [text, setTextValue] = useState('')
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [ignore, setIgnore] = useState(false)
  const [showPrompt, setShowPrompt] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promptText)
      toast('已复制，发给 GPT 即可')
    } catch {
      setShowPrompt(true)
    }
  }
  const preview = () => {
    const { rows, meta, issues } = parseTraining(text, allEx())
    setIgnore(false)
    setError('')
    setDraft({ rows, issues, ...meta, minutes: meta.minutes || '' })
    jump()
  }
  const save = () => {
    try {
      importTraining(draft.rows, { ...draft, minutes: Number(draft.minutes) })
      toast('已添加到训练历史')
      location.hash = '#/history'
    } catch (e) {
      setError(e.message)
    }
  }
  const back = () => {
    if (draft) {
      setDraft(null)
      setError('')
      jump()
    } else location.hash = '#/home'
  }
  const patch = updates => {
    setDraft({ ...draft, ...updates })
    setError('')
  }
  const update = (i, change) => patch({ rows: draft.rows.map((r, k) => (i === k ? { ...r, ...change } : r)) })
  const total = draft?.rows.reduce((n, row) => n + row.sets.length, 0)
  const mismatch = draft?.total != null && draft.total !== total
  const created = draft?.rows.filter(r => !r.exId).length
  return (
    <div className="page import-page">
      <div className="row-between">
        <button className="chip" onClick={back}>
          ‹ {draft ? '修改原文' : '首页'}
        </button>
        {!draft && (
          <button className="chip" onClick={copy}>
            复制总结指令
          </button>
        )}
      </div>
      <h1 className="h1">{draft ? '核对训练记录' : '导入 GPT 训练记录'}</h1>
      {!draft ? (
        <>
          <p className="sub">
            粘贴当天实际完成的训练。支持逐行文字、逐组表格和单独的「下次建议」。识别在本机完成。
          </p>
          {showPrompt && (
            <textarea
              aria-label="总结指令"
              readOnly
              className="input"
              value={promptText}
              rows={7}
              onFocus={e => e.target.select()}
            />
          )}
          <textarea
            aria-label="训练总结"
            className="input summary-text"
            value={text}
            onChange={e => setTextValue(e.target.value)}
            maxLength={30000}
            placeholder={example}
            rows={11}
          />
          <div className="row-between dim small">
            <button className="chip" disabled={!!text} onClick={() => setTextValue(example)}>
              填入示例
            </button>
            <span>{text.length} / 30000</span>
          </div>
          <button className="btn primary block import-go" disabled={!text.trim()} onClick={preview}>
            识别并预览
          </button>
          <p className="dim small">
            还没有总结？点右上角复制指令，发到训练时的 GPT 对话，再把回复粘贴回来。无需提供账号或密钥。
          </p>
        </>
      ) : (
        <>
          <section className="card">
            <input
              aria-label="训练名称"
              placeholder="训练名称（可选）"
              className="input block"
              value={draft.title}
              onChange={e => patch({ title: e.target.value })}
            />
            <div className="import-fields">
              <label>
                训练日期
                <input
                  type="date"
                  className="input"
                  max={localDate()}
                  value={draft.day}
                  onChange={e => patch({ day: e.target.value })}
                />
              </label>
              <label>
                用时（分钟）
                <input
                  type="number"
                  className="input"
                  inputMode="numeric"
                  min={1}
                  max={1440}
                  placeholder="可选"
                  value={draft.minutes}
                  onChange={e => patch({ minutes: e.target.value })}
                />
              </label>
            </div>
            <TrainingStats entries={draft.rows} kcal={draft.kcal} />
            <p className="dim small">
              按所填重量 × 完整次数统计，单侧、单只不翻倍。热身、辅助、暂记和缺少数值的组不计容量。磅换算为 kg
              后保留两位。
            </p>
          </section>
          {active && (
            <p className="import-warning">还有训练进行中。导入会新建一条历史，不会合并或结束那次训练。</p>
          )}
          {(draft.issues.length > 0 || mismatch) && (
            <div className="card import-warning">
              {mismatch && (
                <p>
                  原文合计 {draft.total} 组，当前识别 {total} 组。
                </p>
              )}
              {draft.issues.length > 0 && (
                <>
                  <strong>以下行未入账，请核对原文</strong>
                  <p>{draft.issues.join('\n')}</p>
                </>
              )}
              <label>
                <input type="checkbox" checked={ignore} onChange={e => setIgnore(e.target.checked)} />{' '}
                已核对，仅保存下方记录
              </label>
            </div>
          )}
          {!draft.rows.length && <p>没有识别出完成的动作。请返回修改原文，或使用总结指令重新整理。</p>}
          <div className="section-title">
            {draft.rows.length} 个动作 · 保存时新建 {created} 个
          </div>
          {draft.rows.map((r, i) => (
            <section key={r.key} className="card import-row">
              <div className="row-between">
                <strong>
                  {r.name} {!r.exId && <small className="accent">新建</small>}
                </strong>
                <span className="small">
                  {r.sets.length} 组 · {kgText(entryVolume(r))} kg
                </span>
              </div>
              {r.source !== r.name && <div className="dim small">原文 · {r.source}</div>}
              {r.label && <div className="accent small">{r.label}</div>}
              {r.sets.map((s, j) => {
                const updateSet = changes =>
                  update(i, { sets: r.sets.map((item, k) => (j === k ? { ...item, ...changes } : item)) })
                return (
                  <div key={j} className="import-set">
                    <span className="dim">{j + 1}</span>
                    <span>{setText(s)}</span>
                    {s.tentative && (
                      <button className="chip" onClick={() => updateSet({ tentative: false })}>
                        确认此组
                      </button>
                    )}
                    {s.partial && r.type === 'reps' && (
                      <div className="missing-fields">
                        <input
                          aria-label={r.name + '第' + (j + 1) + '组重量'}
                          className="input"
                          inputMode="decimal"
                          type="number"
                          step="any"
                          min={0}
                          placeholder="kg"
                          value={s.kg ?? ''}
                          onChange={e =>
                            updateSet({
                              kg: e.target.value === '' ? undefined : Number(e.target.value),
                              lb: undefined,
                            })
                          }
                        />
                        <input
                          aria-label={r.name + '第' + (j + 1) + '组次数'}
                          className="input"
                          type="number"
                          min={1}
                          inputMode="numeric"
                          placeholder="次数"
                          value={s.reps ?? ''}
                          onChange={e =>
                            updateSet({ reps: e.target.value === '' ? undefined : Number(e.target.value) })
                          }
                        />
                      </div>
                    )}
                  </div>
                )
              })}
              <div className="row-between import-actions">
                {!r.exId ? (
                  <select
                    className="chip"
                    aria-label={r.name + '肌群'}
                    value={r.m}
                    onChange={e => update(i, { m: e.target.value, category: undefined })}
                  >
                    {[...MUSCLES, '未分类'].map(m => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                ) : (
                  <span className="dim small">{r.m} · 已匹配</span>
                )}
                <button
                  className="chip"
                  onClick={() => {
                    setIgnore(false)
                    patch({ rows: draft.rows.filter((_, k) => i !== k) })
                  }}
                >
                  移除
                </button>
              </div>
            </section>
          ))}
          {!!draft.notes.length && (
            <details className="card advice">
              <summary>训练备注</summary>
              <p>{draft.notes.join('\n')}</p>
            </details>
          )}
          {!!draft.feedback.length && (
            <details className="card advice">
              <summary>次日反馈</summary>
              <p>{draft.feedback.join('\n')}</p>
            </details>
          )}
          <label>
            下次建议 · 仅供首页参考
            <textarea
              className="input"
              rows={draft.advice ? 7 : 2}
              value={draft.advice}
              placeholder="可选，不计入本次训练"
              onChange={e => patch({ advice: e.target.value })}
            />
          </label>
          {error && (
            <p className="import-warning" role="alert">
              {error}
            </p>
          )}
          <button
            className="btn primary block import-go"
            disabled={!draft.rows.length || ((draft.issues.length > 0 || mismatch) && !ignore)}
            onClick={save}
          >
            保存到历史 · {total} 组
          </button>
        </>
      )}
    </div>
  )
}
