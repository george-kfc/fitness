import WeightImport from '../components/WeightImport.jsx'
import TrainingReference from '../components/TrainingReference.jsx'
import { SummaryCard } from '../components/TrainingStats.jsx'
import WeekStrip from '../components/WeekStrip.jsx'
import WeeklyReview from '../components/WeeklyReview.jsx'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import Dumbbell from '../components/Dumbbell.jsx'
import { todayPlan, nextAssigned, WEEKDAY_CN } from '../lib/plan.js'

const fmtDate = ts => {
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}
const fmtDur = ms => {
  const m = Math.round(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)}小时${m % 60}分` : `${m}分钟`
}

export default function Home() {
  const { workouts, bodyweight, routines, active, plan } = useStore()
  const { startWorkout, logBodyweight } = useStore()
  const { toast } = useUI()
  const go = r => {
    location.hash = '#/' + r
  }

  const todayW = bodyweight[0]
  const week = bodyweight.slice(0, 7)

  /* 今天的安排：week 模式按星期、rotation 模式按顺序 */
  const todayRid = todayPlan(plan, workouts)
  const todayRoutine = routines.find(r => r.id === todayRid)
  const restHint = !todayRoutine ? nextAssigned(plan, workouts) : null
  const restHintName = restHint ? routines.find(r => r.id === restHint.rid)?.name : null
  const dow = new Date().getDay()

  const begin = (name, ids, rid = null) => {
    if (active) {
      toast('有一次训练还在进行中')
      go('workout')
      return
    }
    startWorkout(name, ids, rid)
    go('workout')
  }

  return (
    <div className="page dashboard">
      <div className="brandline">
        <h1 className="h1">
          <img width="34" height="34" src="./icons/icon-192.png" alt="" />
          Gym Sport
        </h1>
        <span className="dim small">
          {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
        </span>
      </div>
      <div className="dashboard-grid">
        <div className="day-plan">
          <WeekStrip plan={plan} workouts={workouts} />
          <button
            className={'card panorama ' + (todayRoutine ? 'today-card' : 'rest-card')}
            onClick={() =>
              active
                ? go('workout')
                : todayRoutine
                  ? begin(todayRoutine.name, todayRoutine.exIds, todayRoutine.id)
                  : go('plan')
            }
          >
            <Dumbbell />
            <span className="eyebrow">
              {active ? '训练进行中' : '今日计划'} / {WEEKDAY_CN[dow]}
            </span>
            <strong>{active?.name || todayRoutine?.name || '今天休息'}</strong>
            <span className="headline-info">
              {active
                ? active.entries.length + ' 个动作 · ' + fmtDur(Date.now() - active.start)
                : todayRoutine
                  ? todayRoutine.exIds.length + ' 个动作 · 目标 45 分钟'
                  : restHintName
                    ? '下次 · ' + WEEKDAY_CN[(dow + restHint.inDays) % 7] + ' ' + restHintName
                    : '安排下一次训练'}
            </span>
            <span className="btn primary">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                <path d="M3 2Q3 0 5 1L15 7Q16 8 15 9L5 15Q3 16 3 14Z" />
              </svg>
              {active ? '继续训练' : todayRoutine ? '开始训练' : '查看计划'}
            </span>
          </button>
        </div>

        <div className="log-actions">
          <SummaryCard workouts={workouts} startFree={() => begin('自由训练', [])} />
        </div>
        <div className="last-sets">
          <TrainingReference />
        </div>
        <div className="templates">
          <div className="templates-heading">
            <strong>训练模板</strong>
            <button className="card-open" onClick={() => go('plan')}>
              管理计划 ›
            </button>
          </div>
          <div className="start-grid">
            {routines.map((r, i) => (
              <button key={r.id} className="card start-card" onClick={() => begin(r.name, r.exIds, r.id)}>
                <span className="numbering">{String(i + 1).padStart(2, '0')}</span>
                <div className="card-title">{r.name}</div>
                <div className="dim">{r.exIds.length} 个动作</div>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="dashboard-grid details">
        <div>
          <WeeklyReview workouts={workouts} />
        </div>
        <div>
          <div className="section-title row-between">
            <span>体重记录</span>
            <WeightImport />
          </div>
          <div className="card">
            {todayW ? (
              <div className="row-between">
                <span className="big-num">
                  {todayW.kg}
                  <small> kg</small>
                </span>
                <span className="dim small">
                  {fmtDate(todayW.t)}
                  {!todayW.dateOnly &&
                    ' · ' +
                      new Date(todayW.t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ) : null}
            <form
              className="row"
              onSubmit={e => {
                e.preventDefault()
                const v = parseFloat(new FormData(e.currentTarget).get('kg'))
                if (v > 20 && v < 300) {
                  logBodyweight(v)
                  toast('已记录体重')
                }
              }}
            >
              <input
                name="kg"
                className="input"
                inputMode="decimal"
                placeholder={todayW ? '有变化就在这里更新…' : '输入今天体重 (kg)'}
              />
              <button className="btn primary">记录</button>
            </form>
            {week.length > 1 && <Sparkline data={[...week].reverse().map(e => e.kg)} />}
          </div>
        </div>
      </div>
    </div>
  )
}

function Sparkline({ data: raw }) {
  const data = (raw || []).filter(v => Number.isFinite(v))
  if (data.length < 2) return null
  const min = Math.min(...data),
    max = Math.max(...data)
  const span = max - min || 1
  const W = 300,
    H = 56
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * W},${H - 6 - ((v - min) / span) * (H - 12)}`)
    .join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="spark">
      <polyline
        points={pts}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
