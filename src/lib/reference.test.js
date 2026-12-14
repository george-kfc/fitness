import { expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises.js'
import { referenceByPart, latestExercises } from './reference.js'
import { compareEntry } from './review.js'
import { makeImport, parseTraining } from './text-import.js'

const set = (kg, reps = 8) => ({ kg, reps, done: true })
const workout = (date, entries) => ({ start: +new Date(date + 'T12:00:00'), entries })
const row = (exId, ...sets) => ({ exId, sets })
it('同部位独立取各动作最近正式组，跨来源和训练场次保留顺序', () => {
  const old = workout('2026-05-01', [
    row('t-row', set(10), set(15)),
    row('seated-row', set(20)),
    row('db-curl', set(8)),
  ])
  old.imported = true
  old.advice = '绳索下压 30kg×12'
  const recent = workout('2026-05-03', [row('seated-row', set(25), set(30, 6)), row('bench', set(50))])
  const warmup = workout('2026-05-05', [row('t-row', { ...set(5), w: true }, { ...set(30), done: false })])
  const history = [old, warmup, recent]
  const index = referenceByPart(history)
  expect([...index.keys()]).toEqual(['全部', '背部', '胸部', '二头肌'])
  const back = index.get('背部')
  expect(back.map(w => w.entries.length)).toEqual([1, 2])
  expect(latestExercises(back).map(({ date, entry: e }) => [date, e.exId, e.sets.map(s => s.kg)])).toEqual([
    ['2026-05-03', 'seated-row', [25, 30]],
    ['2026-05-01', 't-row', [10, 15]],
  ])
  expect(history[0]).toBe(old)
  expect(compareEntry(row('t-row'), history, Infinity).previous.sets).toEqual([set(10), set(15)])
})
it('逐行、横排和新建动作可按部位查询，保留待确认、暂记、辅助、半程和磅数', () => {
  const { rows, meta } = parseTraining(
    '背部训练\n辅助测试器 12kg×8\n|新器械|5kg×8|10kg×未确认|\n二头肌训练\n测试弯举 10磅×8\n下次建议\n卧推 50kg×6',
    EXERCISES
  )
  rows[1].sets[0].tentative = true
  rows[2].sets[0].half = 1
  const { doc, created } = makeImport(rows, meta.day, 0, EXERCISES, () => crypto.randomUUID())
  const parts = referenceByPart([doc], created)
  expect(parts.get('背部')[0].entries.map(e => e.sets)).toEqual([
    [{ ...set(12), assisted: true }],
    [
      { ...set(5), tentative: true },
      { kg: 10, partial: true, done: true },
    ],
  ])
  expect(parts.get('二头肌')[0].entries[0].sets[0]).toMatchObject({ lb: 10, half: 1 })
  expect(parts.has('胸部')).toBe(false)
})
it('补记计时、有氧、未分类与单次仅组数都能查到', () => {
  const parts = referenceByPart([
    workout('2026-04-30', [
      { ...row('plank', { sec: 30, done: true }), type: 'time' },
      { ...row('run', { min: 4, done: true }), type: 'cardio', m: '有氧' },
      row('other', { partial: true, done: true }),
    ]),
  ])
  expect([...parts.keys()]).toEqual(['全部', '核心', '有氧', '未分类'])
  expect(referenceByPart([]).size).toBe(0)
})
