import { entryVolume } from '../lib/workout.js'
import { localDate } from '../lib/dates.js'
import { useState } from 'react'
import { useStore } from '../store/useStore.js'

export const kgText = n => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
export function setText(s, compact = false) {
  if (s.sec != null) return s.sec + ' 秒'
  if (s.min != null) return kgText(s.min) + ' 分钟'
  const weight =
    s.kg == null ? '' : (s.assisted ? '辅助 ' : '') + (s.lb ? s.lb + ' 磅 / ' : '') + kgText(s.kg) + ' kg'
  const times = s.reps
    ? s.half
      ? s.reps - s.half + ' 完整 + ' + s.half + ' 半程'
      : s.reps + (compact ? '次' : ' 次')
    : ''
  return (
    (s.w ? '热身 ' : '') +
    ([weight, times].filter(Boolean).join(' × ') || '仅组数') +
    (!compact && weight && !times ? ' · 次数待确认' : '') +
    (!compact && s.tentative ? ' · 暂记' : '')
  )
}

export function TrainingStats({ entries, kcal }) {
  const groups = new Map()
  let volume = 0,
    sets = 0
  for (const e of entries) {
    const n = e.sets.filter(s => s.done && !s.w).length
    const m = e.category || e.m || '未分类'
    if (n) {
      const part = groups.get(m) || { n: 0, kg: 0 }
      part.n += n
      part.kg += entryVolume(e)
      groups.set(m, part)
    }
    sets += n
    volume += entryVolume(e)
  }
  return (
    <div className="training-stats">
      <div>
        <span>
          <b>{sets}</b> 组
        </span>
        <span>
          <b>{kgText(volume)}</b> kg 容量
        </span>
        {kcal > 0 && (
          <span>
            <b>{kcal}</b> 千卡
          </span>
        )}
      </div>
      <p className="dim small">
        {[...groups].map(([m, part]) => (
          <span className="stat-part" key={m}>
            <span>
              {m} · {part.n} 组
            </span>
            <span>{kgText(part.kg)} kg</span>
          </span>
        ))}
        {entries.some(e => e.sets.some(s => s.w)) ? ' · 不含热身' : ''}
      </p>
    </div>
  )
}

export function Advice({ workout }) {
  const editAdvice = useStore(s => s.editAdvice)
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(workout.advice)
  return (
    <details className="card advice">
      <summary>
        下次建议 <span className="dim small">{workout.d} · 仅供参考</span>
      </summary>
      {editing ? (
        <textarea
          className="input"
          aria-label="修改下次建议"
          value={value}
          rows={9}
          onChange={e => setValue(e.target.value)}
        />
      ) : (
        <p>{workout.advice}</p>
      )}
      <div className="row">
        {editing ? (
          <>
            <button
              className="btn primary sm"
              disabled={!value.trim()}
              onClick={() => {
                editAdvice(workout.id, value, false)
                setEditing(false)
              }}
            >
              保存建议
            </button>
            <button className="btn ghost sm" onClick={() => setEditing(false)}>
              取消
            </button>
          </>
        ) : (
          <>
            <button
              className="btn ghost sm"
              onClick={() => {
                setValue(workout.advice)
                setEditing(true)
              }}
            >
              修改建议
            </button>
            <button
              className="btn ghost sm"
              onClick={() => editAdvice(workout.id, workout.advice, !workout.hideAdvice)}
            >
              {workout.hideAdvice ? '在首页显示' : '从首页隐藏'}
            </button>
          </>
        )}
      </div>
    </details>
  )
}

export function SummaryCard({ workouts, startFree }) {
  const day = workouts[0] && localDate(workouts[0].start)
  const recent = workouts.filter(w => localDate(w.start) === day)
  const tip = workouts.find(w => typeof w.advice === 'string' && w.advice)
  return (
    <>
      <div className="quick">
        <button className="card import-link" onClick={() => (location.hash = '#/import')}>
          <span className="paste-icon">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <rect x="8" y="2" width="8" height="5" rx="2" />
              <path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M8 12h8M8 16h5" />
            </svg>
          </span>
          <span>
            <strong>导入 GPT 训练记录</strong>
          </span>
        </button>
        <button className="card start-card free" onClick={startFree}>
          <span aria-hidden="true">＋</span> 自由训练
        </button>
      </div>
      {recent.length > 0 && (
        <button className="card daily" onClick={() => (location.hash = '#/history')}>
          <div className="row-between">
            <strong>{day === localDate() ? '今日训练' : day + ' 训练'}</strong>
            <span className="dim small">查看历史 ›</span>
          </div>
          <TrainingStats
            entries={recent.flatMap(w => w.entries)}
            kcal={recent.reduce((n, w) => n + (Number(w.kcal) || 0), 0)}
          />
        </button>
      )}
      {tip && !tip.hideAdvice && <Advice key={tip.id} workout={tip} />}
    </>
  )
}
