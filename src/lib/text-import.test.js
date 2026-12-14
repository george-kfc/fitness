import { expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises.js'
import { parseTraining, promptText, makeImport, signature } from './text-import.js'
import { normalizeState } from './normalize.js'
import { entryVolume, prefillFor } from './workout.js'
import { best1RM } from './onerm.js'
import { weeklyReview } from './review.js'
const now = new Date(2026, 6, 6, 20)
const parse = text => parseTraining(text, EXERCISES, now)

it('按组复制的表格只记入实际训练，保留反馈和独立建议', () => {
  const { rows, meta, issues } = parse(`7月6日｜背部训练记录
一、背部训练
训练动作
第一组
第二组
第三组
辅助拉背
15kg×8
—
—
器械划船
20kg×10
25kg×未确认
30kg×6
器械划船第三组暂记。
背部训练
4组
合计
4组
Apple Watch力量训练消耗
300 千卡
三、次日肌肉反馈
上背
5/10
四、下次参考计划
卧推 50kg×8×3`)
  expect(issues).toEqual([])
  expect(meta).toMatchObject({
    day: '2026-07-06',
    title: '背部训练记录',
    total: 4,
    kcal: 300,
    feedback: ['上背', '5/10'],
  })
  expect(meta.advice).toContain('卧推')
  expect(rows.map(r => r.sets.length)).toEqual([1, 3])
  expect(rows[1].m).toBe('背')
  expect(rows[1].sets[1]).toMatchObject({ kg: 25, partial: true })
  expect(rows[1].sets[1].reps).toBeUndefined()
  expect(rows[1].sets[2].tentative).toBe(true)
  expect(entryVolume(rows[0])).toBe(0)
  expect(best1RM(rows[0].sets)).toBe(0)
  expect(entryVolume(rows[1])).toBe(200)
  rows[1].sets[2].tentative = false
  expect(entryVolume(rows[1])).toBe(380)
})

it('磅数、半程与变式可单独核对', () => {
  const { rows } = parse(`二、二头肌训练
弯举器
5kg×8
哑铃弯举
10磅×8
10磅×8
10磅×8
弯举器为单侧挂片重量，最后一组6次完整、2次半程。哑铃为单只重量，第一组普通弯举，后两组锤式弯举，左右各8次。`)
  expect(rows.map(r => r.sets.length)).toEqual([1, 1, 2])
  expect(rows[0].label).toBe('单侧挂片')
  expect(entryVolume(rows[0])).toBe(30)
  expect(rows[1].sets[0]).toMatchObject({ lb: 10, kg: 4.54, reps: 8 })
  expect(rows[2].exId).toBe('hammer-curl')
  expect(rows[2].category).toBe('二头肌')
})

it.each([
  '卧推 3组×8次 60kg',
  '卧推 60kg x 8 x 3',
  '**杠铃卧推** 60公斤×8/8/8',
  '卧推 3×8 60kg',
  '卧推 3组，每组8次，60kg',
  '| 卧推 | 60kg×8 | 60kg×8 | 60kg×8 | — |',
])('常用写法 %s', line => {
  const { rows, issues } = parse(line)
  expect(issues).toEqual([])
  expect(rows[0].exId).toBe('bench')
  expect(rows[0].sets).toHaveLength(3)
  expect(entryVolume(rows[0])).toBe(1440)
})

it('同名动作合并，多组、热身、次数和有氧互不混淆', () => {
  const { rows } = parse(promptText.split('\n').slice(1).join('\n') + '\n卧推 热身 20kg×12')
  expect(rows.map(r => r.sets.length)).toEqual([4, 3, 3, 3, 1])
  expect(rows[0].sets.at(-1).w).toBe(true)
  expect(entryVolume(rows[0])).toBe(1440)
  expect(rows[3].sets[0].sec).toBe(45)
  expect(rows[4].sets[0].min).toBe(10)
})

it('只写组数也能持久化，不虚构数据，不把未填值带入完成状态', () => {
  const { rows, meta } = parse('新器械\n3组')
  const { doc, created } = makeImport(rows, meta.day, 0, EXERCISES, () => 'abc', +now)
  const { workouts } = normalizeState({ workouts: [doc] })
  expect(workouts[0].entries[0].sets).toHaveLength(3)
  expect(workouts[0].volume).toBe(0)
  expect(weeklyReview(workouts, new Date(+now + 1000)).current.sets).toBe(3)
  const id = created[0].id
  expect(prefillFor(id, workouts)[0].partial).toBeUndefined()
  const again = parseTraining('新器械 3组', [...EXERCISES, ...created], now)
  expect(again.rows[0].exId).toBe(id)
  expect(signature(doc.entries)).toBe(signature(again.rows))
})

it('拒绝猜测计划区间、超量组数、无效日期', () => {
  const { issues, rows } = parse('卧推 3组×8～12次\n深蹲 9999组\n未做：引体向上 3组\n俯卧撑 3组')
  expect(issues).toHaveLength(3)
  expect(rows).toHaveLength(1)
  expect(() => makeImport(rows, '2026-02-31', 0, EXERCISES, () => 'a', +now)).toThrow()
})
