import { DISPLAY_DAYS, WEEKDAY_CN } from '../lib/plan.js'
import { localDate } from '../lib/dates.js'
import { weeklyReview } from '../lib/review.js'

export default function WeekStrip({ workouts, plan }) {
  const now = new Date()
  const { current } = weeklyReview(workouts, now)
  const today = (now.getDay() + 6) % 7
  const days = new Set(workouts.map(w => localDate(w.start)))
  return (
    <section className="card weekstrip">
      <div className="row-between">
        <strong>本周进度</strong>
        <span className="small dim">
          <b className="accent">{current.sessions}</b> / 3 次 · {current.minutes} 分钟
        </span>
      </div>
      <div className="weekdays">
        {DISPLAY_DAYS.map((n, i) => {
          const d = new Date(now)
          d.setDate(d.getDate() + i - today)
          const done = days.has(localDate(d))
          const planned = plan.mode === 'week' && plan.week?.[n]
          return (
            <div
              key={n}
              aria-current={today === i ? 'date' : undefined}
              className={done ? 'logged' : planned ? 'scheduled' : ''}
            >
              {WEEKDAY_CN[n][1]}
              <span aria-label={done ? '已训练' : planned ? '计划训练日' : undefined}>
                {done ? '✓' : d.getDate()}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
