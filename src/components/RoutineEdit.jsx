import { targetText, programTarget } from '../data/programs.js'
import DecimalInput from './DecimalInput.jsx'
import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore.js'
import ExercisePicker from './ExercisePicker.jsx'
import { DEFAULT_CFG, SCHEMES } from '../lib/progression.js'

/* 模板的渐进规则展示文案 */
export const cfgLabel = c =>
  !c || c.scheme === 'none'
    ? '不自动加重'
    : c.scheme === 'linear'
      ? `线性 ${c.inc}kg · 目标${c.reps}次`
      : c.scheme === 'greyskull'
        ? `Greyskull ${c.reps}次 · +${c.inc}kg`
        : c.scheme === 'triple'
          ? `三进程 ${c.min}-${c.max}次 × ${c.sets}组`
          : c.scheme === 'time'
            ? `计时 +${c.incSec}s · 目标 ${c.targetSec}秒`
            : `双进程 ${c.min}-${c.max}次 · +${c.inc}kg`

/* 模板编辑器：名称、动作列表（排序/超级组/独立休息）、渐进规则。
 * supersets 按「相邻行同组」建模：joins[i]=true 表示第 i 行与上一行同一超级组。 */
export default function RoutineEdit({ id, onClose }) {
  const existing = useStore(s => s.routines.find(r => r.id === id))
  const routine = existing ?? { name: '', exIds: [] }
  const addRoutine = useStore(s => s.addRoutine)
  const updateRoutine = useStore(s => s.updateRoutine)
  const [name, setName] = useState(routine.name)
  const [exIds, setExIds] = useState(routine.exIds)
  const [joins, setJoins] = useState(() => joinsFromGroups(routine.exIds, routine.supersets || []))
  const [cfg, setCfg] = useState({
    ...DEFAULT_CFG(),
    scheme: 'none',
    ...routine.cfg,
  })
  const [targets, setTargets] = useState(routine.targets || {})
  const swap = (index, next) => {
    const old = exIds[index]
    if (!next || exIds.includes(next)) return
    setExIds(exIds.map((v, i) => (i === index ? next : v)))
    const updated = { ...targets }
    if (updated[old]) updated[next] = updated[old]
    delete updated[old]
    setTargets(updated)
  }
  const alternatives = id => {
    const current = list.find(e => e.id === id)
    return current
      ? list.filter(e => e.m === current.m && e.type === current.type && !exIds.includes(e.id))
      : []
  }
  const [picking, setPicking] = useState(false)
  const allEx = useStore(s => s.allEx)
  const list = allEx()
  const nameOf = eid => list.find(e => e.id === eid)?.n || eid

  const groups = useMemo(() => groupsFromJoins(exIds, joins), [exIds, joins])
  const supCount = groups.filter(g => g.length > 1).length

  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= exIds.length) return
    const a = [...exIds]
    ;[a[i], a[j]] = [a[j], a[i]]
    setExIds(a)
    const jb = [...joins]
    ;[jb[i], jb[j]] = [jb[j], jb[i]] // join 标志跟着行走
    setJoins(jb)
  }
  const remove = i => {
    setExIds(exIds.filter((_, k) => k !== i))
    setJoins(joins.filter((_, k) => k !== i))
  }
  const toggleEx = ex => {
    setExIds(prev => (prev.includes(ex.id) ? prev.filter(x => x !== ex.id) : [...prev, ex.id]))
    setJoins(prev =>
      exIds.includes(ex.id) ? prev.filter((_, k) => k !== exIds.indexOf(ex.id)) : [...prev, false]
    )
  }
  const canSave = name.trim() && exIds.length > 0
  const save = () => {
    if (!canSave) return
    const data = {
      name: name.trim(),
      exIds,
      ...(routine.targets
        ? { targets: Object.fromEntries(Object.entries(targets).filter(([id]) => exIds.includes(id))) }
        : {}),
      supersets: groups.filter(g => g.length > 1),
      cfg,
    }
    if (id) updateRoutine(id, data)
    else addRoutine(data)
    onClose()
  }

  return (
    <div className="sheet-mask top" onClick={onClose}>
      <div className="sheet tall" onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <label className="grow" style={{ minWidth: 0 }}>
            <span className="dim small">模板名称</span>
            <input
              className="input"
              maxLength={40}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例如 胸日"
              style={{ width: '100%' }}
            />
          </label>
          <button className="btn primary" disabled={!canSave} onClick={save}>
            保存
          </button>
        </div>
        <div className="sheet-body">
          <p className="dim small">替换会保留动作位置，请按新动作重新选重量。点 × 移除动作，不影响历史。</p>
          <div className="section-title">
            动作（{exIds.length}）{supCount ? ` · ${supCount} 组超级组` : ''}
          </div>
          {exIds.map((eid, i) => (
            <div key={eid} className="edit-row">
              <span className="set-n">{i + 1}</span>
              <div className="grow">
                <div>{nameOf(eid)}</div>
                {cfg.scheme === 'none' && programTarget({ targets }, eid) && (
                  <div className="dim small">{targetText(targets[eid])}</div>
                )}
                {alternatives(eid).length > 0 && (
                  <select
                    className="swap-ex"
                    aria-label={'替换' + nameOf(eid)}
                    value=""
                    onChange={event => swap(i, event.target.value)}
                  >
                    <option value="">同肌群替换</option>
                    {alternatives(eid).map(ex => (
                      <option key={ex.id} value={ex.id}>
                        {ex.n} · {ex.eq}
                      </option>
                    ))}
                  </select>
                )}
                {i > 0 && (
                  <button
                    className={'chip sm' + (joins[i] ? ' on' : '')}
                    style={{ marginTop: 4 }}
                    onClick={() => setJoins(joins.map((v, k) => (k === i ? !v : v)))}
                  >
                    ↔ 与上一个组成超级组
                  </button>
                )}
              </div>
              <button className="icon-btn" onClick={() => move(i, -1)}>
                ↑
              </button>
              <button className="icon-btn" onClick={() => move(i, 1)}>
                ↓
              </button>
              <button className="icon-btn" aria-label={'移除' + nameOf(eid)} onClick={() => remove(i)}>
                ✕
              </button>
            </div>
          ))}
          <button className="btn ghost block sm" onClick={() => setPicking(true)}>
            ＋ 添加动作
          </button>

          <div className="section-title" style={{ marginTop: 6 }}>
            {routine.targets && (
              <p className="dim small">选「不加重」沿用方案组次。开启自动加重后改用下方规则。</p>
            )}
            渐进规则 · <span className="accent">{cfgLabel(cfg)}</span>
          </div>
          <div className="row wrap" style={{ marginTop: 4 }}>
            {SCHEMES.map(s => (
              <button
                key={s.id}
                className={'chip' + (cfg.scheme === s.id ? ' on' : '')}
                onClick={() => setCfg({ ...cfg, scheme: s.id })}
              >
                {s.name}
              </button>
            ))}
          </div>
          {cfg.scheme === 'linear' && (
            <div className="cfg-row">
              <NumField
                label="每次加重 kg"
                value={cfg.inc}
                step={0.5}
                onChange={v => setCfg({ ...cfg, inc: v })}
              />
              <NumField
                label="目标次数"
                value={cfg.reps}
                step={1}
                onChange={v => setCfg({ ...cfg, reps: v })}
              />
            </div>
          )}
          {cfg.scheme === 'greyskull' && (
            <div className="cfg-row">
              <NumField
                label="加重 kg"
                value={cfg.inc}
                step={0.5}
                onChange={v => setCfg({ ...cfg, inc: v })}
              />
              <NumField
                label="目标次数"
                value={cfg.reps}
                step={1}
                onChange={v => setCfg({ ...cfg, reps: v })}
              />
              <NumField
                label="冲刺加成 kg"
                value={cfg.bonusInc}
                step={0.5}
                onChange={v => setCfg({ ...cfg, bonusInc: v })}
              />
            </div>
          )}
          {cfg.scheme === 'double' && (
            <div className="cfg-row">
              <NumField
                label="加重 kg"
                value={cfg.inc}
                step={0.5}
                onChange={v => setCfg({ ...cfg, inc: v })}
              />
              <NumField
                label="最少次数"
                value={cfg.min}
                step={1}
                onChange={v => setCfg({ ...cfg, min: v })}
              />
              <NumField
                label="最多次数"
                value={cfg.max}
                step={1}
                onChange={v => setCfg({ ...cfg, max: v })}
              />
            </div>
          )}
          {cfg.scheme === 'triple' && (
            <div className="cfg-row">
              <NumField
                label="加重 kg"
                value={cfg.inc}
                step={0.5}
                onChange={v => setCfg({ ...cfg, inc: v })}
              />
              <NumField
                label="次数区间"
                value={cfg.min}
                step={1}
                onChange={v => setCfg({ ...cfg, min: v })}
              />
              <NumField label="至" value={cfg.max} step={1} onChange={v => setCfg({ ...cfg, max: v })} />
              <NumField label="组数" value={cfg.sets} step={1} onChange={v => setCfg({ ...cfg, sets: v })} />
              <NumField
                label="加到"
                value={cfg.setsMax}
                step={1}
                onChange={v => setCfg({ ...cfg, setsMax: v })}
              />
            </div>
          )}
          {cfg.scheme === 'time' && (
            <div className="cfg-row">
              <NumField
                label="目标秒数"
                value={cfg.targetSec}
                step={5}
                onChange={v => setCfg({ ...cfg, targetSec: v })}
              />
              <NumField
                label="每次加秒"
                value={cfg.incSec}
                step={5}
                onChange={v => setCfg({ ...cfg, incSec: v })}
              />
              <NumField
                label="上限秒"
                value={cfg.maxSec}
                step={5}
                onChange={v => setCfg({ ...cfg, maxSec: v })}
              />
            </div>
          )}

          <div className="row">
            <button className="btn primary grow" disabled={!canSave} onClick={save}>
              保存模板
            </button>
            <button className="btn ghost" onClick={onClose}>
              取消
            </button>
          </div>
        </div>
      </div>
      {picking && <ExercisePicker selected={exIds} onToggle={toggleEx} onClose={() => setPicking(false)} />}
    </div>
  )
}

function NumField({ label, value, step, onChange }) {
  return (
    <label className="num-field">
      <span className="dim small">{label}</span>
      <DecimalInput
        className="input"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        value={value}
        onNumber={v => {
          if (v !== null && (step < 1 || Number.isInteger(v))) onChange(v)
        }}
      />
    </label>
  )
}

/* joins ↔ supersets 互转：相邻行同组 → 组数组 */
function joinsFromGroups(exIds, groups) {
  const gOf = eid => groups.findIndex(g => g.includes(eid))
  return exIds.map((eid, i) => (i > 0 ? gOf(eid) >= 0 && gOf(eid) === gOf(exIds[i - 1]) : false))
}
function groupsFromJoins(exIds, joins) {
  const out = []
  for (let i = 0; i < exIds.length; i++) {
    if (i > 0 && joins[i] && out.length) out[out.length - 1].push(exIds[i])
    else out.push([exIds[i]])
  }
  return out
}
