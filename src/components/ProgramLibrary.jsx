import { useState, useRef } from 'react'
import { programs, byExercise, plannedSets, templateKey, targetText } from '../data/programs.js'
import { WEEKDAY_CN } from '../lib/plan.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import './ProgramLibrary.css'

function Details({ program: p, install, existing }) {
  const counts = plannedSets(p)
  const total = counts.reduce((sum, [, n]) => sum + n, 0)
  return (
    <>
      <h2 className="h2">{p.title}</h2>
      <p className="dim small">{p.intro}</p>
      <section className="card">
        <strong>每周 {total} 个正式组</strong>
        <div className="volume-bars">
          {counts.map(([m, n]) => (
            <div key={m}>
              <span>{m}</span>
              <div>
                <i style={{ width: (n / counts[0][1]) * 100 + '%' }} />
              </div>
              <span>{n} 组</span>
            </div>
          ))}
        </div>
        <span className="dim small">按主要肌群统计原方案，未计热身和辅助肌群。</span>
      </section>
      <p className="small">
        每次约 {p.minutes} 分钟。先热身，选能再做 2
        次的重量。连续两次所有组都达到次数上限且动作稳定，再小幅加重。单侧动作按每侧计次。
      </p>
      {p.days.map(d => (
        <section key={d.weekday} className="card">
          <div className="row-between">
            <strong>
              <span className="accent">{WEEKDAY_CN[d.weekday]}</span> {d.name}
            </strong>
            <span className="dim small">组 × 次 · 组间休息</span>
          </div>
          {d.items.map(t => (
            <div key={t.id} className="prescription">
              <span>{byExercise.get(t.id).n}</span>
              <span>{targetText(t)}</span>
            </div>
          ))}
        </section>
      ))}
      <p className="dim small">
        {p.credit}{' '}
        <a href={p.source} rel="noreferrer" target="_blank">
          参考资料
        </a>{' '}
        {p.extra && (
          <a href={p.extra} rel="noreferrer" target="_blank">
            对照资料
          </a>
        )}
      </p>
      <p className="dim small">
        未列日期为休息日。只加模板会保留现有排课。{existing > 0 && '已有的训练日会沿用你的修改，不重复添加。'}
      </p>
      <div className="program-actions">
        <button
          disabled={existing === p.days.length}
          className="btn ghost grow"
          onClick={() => install(false)}
        >
          {existing === p.days.length ? '已加入模板' : '只加模板'}
        </button>
        <button className="btn primary grow" onClick={() => install(true)}>
          按周排课
        </button>
      </div>
    </>
  )
}
export default function ProgramLibrary() {
  const dialog = useRef(null)
  const [freq, setFreq] = useState(0)
  const [selected, select] = useState(null)
  const routines = useStore(s => s.routines)
  const installProgram = useStore(s => s.installProgram)
  const toast = useUI(s => s.toast)
  const count = p => p.days.filter(d => routines.some(r => r.programKey === templateKey(p, d))).length
  const view = p => {
    select(p)
    dialog.current.scrollTop = 0
  }
  const install = schedule => {
    if (
      schedule &&
      !confirm(
        '将切换到「每周固定」，替换当前一周排课。未列日期设为休息，已有模板、轮换列表和历史保留。继续吗？'
      )
    )
      return
    const n = installProgram(selected, schedule)
    dialog.current.close()
    toast(schedule ? '已按周排课，其他日期休息' : '已加入 ' + n + ' 个模板，排课未变')
  }
  return (
    <>
      <button
        className="card row-between program-entry"
        onClick={() => {
          view(null)
          dialog.current.showModal()
        }}
      >
        <span>
          <strong>训练方案库</strong>
          <small>每周 2–6 练 · 三分化、四分化、五分化</small>
        </span>
        <span className="accent">{programs.length} 套 ›</span>
      </button>
      <dialog ref={dialog} className="ref-dialog program-dialog" aria-label="训练方案库">
        <div className="ref-bar row-between">
          {selected ? (
            <button onClick={() => view(null)}>‹ 全部方案</button>
          ) : (
            <h2 className="h2">训练方案库</h2>
          )}
          <button onClick={() => dialog.current.close()}>关闭</button>
        </div>
        <div className="ref-body">
          {selected ? (
            <Details program={selected} existing={count(selected)} install={install} />
          ) : (
            <>
              <div className="plan-chips">
                {[0, 2, 3, 4, 5, 6].map(n => (
                  <button
                    key={n}
                    className={'chip sm' + (freq === n ? ' on' : '')}
                    aria-pressed={freq === n}
                    onClick={() => setFreq(n)}
                  >
                    {n ? n + ' 练' : '全部'}
                  </button>
                ))}
              </div>
              <p className="dim small">按每周可练天数选择。均为参考改编，点开查看动作、组次和资料来源。</p>
              {programs
                .filter(p => !freq || freq === p.days.length)
                .map(p => (
                  <button key={p.id} className="card btn program-item" onClick={() => view(p)}>
                    <span className="row-between">
                      <span className="accent small">
                        每周 {p.days.length} 练 · {p.minutes} 分钟 · {p.level}
                      </span>
                      <span className="dim small">{count(p) ? '已加入 ›' : '预览 ›'}</span>
                    </span>
                    <strong>{p.title}</strong>
                    <span className="dim small">{p.days.map(d => d.name).join(' / ')}</span>
                  </button>
                ))}
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
