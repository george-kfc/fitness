import { useMemo, useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { referenceByPart, latestExercises } from '../lib/reference.js'
import { entryVolume } from '../lib/workout.js'
import { kgText, setText } from './TrainingStats.jsx'
import './TrainingReference.css'

function SetValue({ entry, set }) {
  if (entry.type === 'time' && set.kg != null && set.sec == null) return set.kg + ' 秒'
  if (entry.type === 'cardio')
    return [
      setText(set),
      set.speed != null && set.speed + ' km/h',
      set.incl != null && '坡度 ' + set.incl + '%',
    ]
      .filter(Boolean)
      .join(' · ')
  return (
    <>
      {setText(set, true)}
      {set.partial && set.kg != null && !set.reps && <small>次数待确认</small>}
      {set.partial && set.kg == null && set.reps && <small>重量待确认</small>}
      {set.tentative && <small>暂记</small>}
      {set.rir != null && <small> · RIR {set.rir}</small>}
    </>
  )
}

function ExerciseRecord({ entry, date }) {
  const volume = entryVolume(entry)
  return (
    <section className="card ref-exercise">
      {date && <div className="dim small">{date}</div>}
      <div className="row-between">
        <strong>
          {entry.name} {typeof entry.label === 'string' && <small>{entry.label}</small>}
        </strong>
        <span>
          {entry.sets.length} 组{volume > 0 && ' · ' + kgText(volume) + ' kg'}
        </span>
      </div>
      <RecordSets entry={entry} />
    </section>
  )
}

export function RecordSets({ entry }) {
  return (
    <ol className="ref-sets">
      {entry.sets.map((s, i) => (
        <li
          key={i}
          className={[
            s.tentative || s.partial ? 'ref-check' : '',
            s.half || s.lb || s.assisted || s.rir != null || entry.type === 'cardio' ? 'ref-wide' : '',
          ].join(' ')}
        >
          <span aria-label={'第' + (i + 1) + '组'}>{i + 1}</span>
          <div>
            <SetValue entry={entry} set={s} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function ReferenceList({ sessions, query }) {
  const [byExercise, setByExercise] = useState(true)
  const [position, setPosition] = useState(0)
  const index = Math.min(position, sessions.length - 1)
  const { date, entries, notes } = sessions[index]
  const normalize = s => s.normalize('NFKC').replace(/\s/g, '').toLowerCase()
  const items = latestExercises(sessions).filter(({ entry }) =>
    normalize(entry.name).includes(normalize(query))
  )
  return (
    <>
      {!query && (
        <div className="ref-switch">
          <button aria-pressed={byExercise} onClick={() => setByExercise(true)}>
            各动作最近一次
          </button>
          <button aria-pressed={!byExercise} onClick={() => setByExercise(false)}>
            按训练场次
          </button>
        </div>
      )}
      {byExercise || query ? (
        <>
          <p className="dim small">
            {items.length
              ? (query ? '全部部位 · ' : '') + items.length + ' 个动作 · 每项显示最后一次的正式组'
              : '没有匹配的动作，试试更短的关键词。'}
          </p>
          {items.map(({ entry, date }) => (
            <ExerciseRecord key={entry.exId} entry={entry} date={date} />
          ))}
        </>
      ) : (
        <>
          <div className="ref-session" aria-live="polite">
            <div className="row-between">
              <button disabled={index === sessions.length - 1} onClick={() => setPosition(index + 1)}>
                ‹ 更早
              </button>
              <strong>
                {index === 0 ? '最近' : '第 ' + (sessions.length - index) + ' 次'} · {date}
              </strong>
              <button disabled={index === 0} onClick={() => setPosition(index - 1)}>
                较新 ›
              </button>
            </div>
            <div className="ref-totals">
              <span>
                <b>{entries.length}</b> 动作
              </span>
              <span>
                <b>{entries.reduce((sum, e) => sum + e.sets.length, 0)}</b> 组
              </span>
              <span>
                <b>{kgText(entries.reduce((sum, e) => sum + entryVolume(e), 0))}</b> kg 容量
              </span>
            </div>
          </div>
          {entries.map((entry, i) => (
            <ExerciseRecord key={entry.exId + ':' + i} entry={entry} />
          ))}
          {Array.isArray(notes) && notes.length > 0 && (
            <details className="card advice">
              <summary>当次训练备注</summary>
              <p>{notes.join('\n')}</p>
            </details>
          )}
          <p className="dim small">
            只展示正式组。容量按完整次数计算，单侧不翻倍，辅助、暂记和缺少数值的组除外。
          </p>
        </>
      )}
    </>
  )
}

export default function TrainingReference({ compact = false }) {
  const workouts = useStore(s => s.workouts)
  const customEx = useStore(s => s.customEx)
  const parts = useMemo(() => referenceByPart(workouts, customEx), [workouts, customEx])
  const [selection, setSelection] = useState(null)
  const [query, setQuery] = useState('')
  const dialog = useRef(null)
  const input = useRef(null)
  const names = [...parts.keys()]
  if (!names.length) return null
  const recent = parts.get('全部')[0]
  const selected = parts.has(selection) ? selection : names[0]
  function open(part, search = false) {
    setSelection(part)
    dialog.current.showModal()
    dialog.current.scrollTop = 0
    if (search) input.current.focus()
  }
  return (
    <>
      {compact ? (
        <button className="card ref-shortcut" onClick={() => open(names[0])}>
          上次重量与次数 <span>按动作或部位查 ›</span>
        </button>
      ) : (
        <section className="card ref-home">
          <div className="row-between">
            <strong>上次重量与次数</strong>
            <button className="ref-search" onClick={() => open('全部', true)}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                aria-hidden
              >
                <circle cx="8" cy="8" r="6" />
                <path d="M12 12l6 6" />
              </svg>
              查动作
            </button>
          </div>
          <div className="ref-options">
            {names.slice(1).map(part => (
              <button key={part} onClick={() => open(part)}>
                <span>{part}</span>
                <small>{parts.get(part)[0].date.slice(5).replace('-', '/')}</small>
                <span aria-hidden>›</span>
              </button>
            ))}
          </div>
          <div className="last-table">
            <div className="row-between dim small">
              <span>最近训练 · {recent.date.slice(5).replace('-', '/')}</span>
              <span>末组记录</span>
            </div>
            {recent.entries.slice(0, 3).map(entry => (
              <button
                key={entry.exId}
                onClick={() => {
                  setQuery(entry.name)
                  open('全部')
                }}
              >
                <span>{entry.name}</span>
                <small>{entry.sets.length} 组</small>
                <b>{setText(entry.sets.at(-1))}</b>
              </button>
            ))}
          </div>
        </section>
      )}
      <dialog
        ref={dialog}
        className="ref-dialog"
        aria-label="训练参考"
        onClose={() => {
          setSelection(null)
          setQuery('')
        }}
      >
        <div className="ref-bar row-between">
          <h2 className="h2">训练参考</h2>
          <button onClick={() => dialog.current.close()}>关闭</button>
        </div>
        <div className="ref-body">
          <input
            className="input"
            type="search"
            ref={input}
            placeholder="搜索所有动作，如划船"
            aria-label="搜索所有动作"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {!query.trim() && (
            <div className="ref-parts">
              {names.map(part => (
                <button
                  key={part}
                  className={'chip' + (selected === part ? ' on' : '')}
                  aria-pressed={selected === part}
                  onClick={() => setSelection(part)}
                >
                  {part}
                </button>
              ))}
            </div>
          )}
          {selection && (
            <ReferenceList
              key={selected}
              query={query.trim()}
              sessions={parts.get(query.trim() ? '全部' : selected)}
            />
          )}
        </div>
      </dialog>
    </>
  )
}
