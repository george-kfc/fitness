// Gym Sport 改编方案。动作 id 与历史记录共用；每组重量由训练者按当天状态填写。
import { EXERCISES } from './exercises.js'
export const byExercise = new Map(EXERCISES.map(e => [e.id, e]))
const lift = name => 'https://github.com/astashov/liftosaur/blob/HEAD/programs/builtin/' + name + '.md'
const day = (weekday, name, ...items) => ({ weekday, name, items })
const move = (id, sets = 3, min = 8, max = 12, rest = 90) => ({ id, sets, min, max, rest })
const main = id => move(id, 3, 5, 8, 150)
const assist = id => move(id, 2, 10, 15, 75)
const upper = day(
  1,
  '上肢力量',
  main('bench'),
  main('barbell-row'),
  move('incline-db', 2),
  move('lat-pulldown', 2),
  assist('lateral-raise')
)
const lower = day(
  2,
  '下肢力量',
  main('squat'),
  move('rdl', 3, 6, 8, 150),
  move('leg-press', 2),
  assist('leg-curl'),
  assist('standing-calf')
)
const legs = [
  move('leg-press'),
  move('db-rdl', 3, 8, 10, 120),
  move('bulgarian', 2),
  assist('leg-curl'),
  assist('standing-calf'),
]
const push = [
  main('bench'),
  move('incline-db'),
  move('db-shoulder-press', 2),
  assist('lateral-raise'),
  assist('triceps-pushdown'),
]
const pull = [
  move('lat-pulldown'),
  move('seated-row'),
  move('db-row', 2),
  assist('face-pull'),
  assist('hammer-curl'),
]
const chest = [main('bench'), move('incline-db'), assist('pec-deck'), move('pushup', 2, 8, 15)]
const back = [
  move('lat-pulldown'),
  move('chest-sup-row'),
  move('cable-row-1', 2),
  assist('straight-arm-pulldown'),
  assist('face-pull'),
]
const shoulders = [
  move('db-shoulder-press'),
  move('lateral-raise', 3, 12, 15, 75),
  assist('rev-pec-deck'),
  assist('face-pull'),
]
export const programs = [
  {
    id: 'full3',
    title: '全身三练 · 45 分钟',
    code: '全身',
    level: '入门',
    minutes: 45,
    intro: '每次都练推、拉和下肢，隔天训练。适合每周三次，兼顾力量与增肌。',
    source: lift('basicBeginner'),
    credit: '参考 r/Fitness 入门训练，改为三天不同重点。',
    days: [
      day(1, '深蹲重点', main('squat'), move('db-bench'), move('seated-row'), assist('lateral-raise')),
      day(3, '卧推重点', main('bench'), move('db-rdl'), move('lat-pulldown'), assist('db-curl')),
      day(
        5,
        '腿举重点',
        move('leg-press'),
        move('db-shoulder-press'),
        move('chest-sup-row'),
        assist('leg-curl')
      ),
    ],
  },
  {
    id: 'tan',
    title: '谭成义 × 凯圣王 · 三分化',
    code: '联合',
    level: '有基础',
    minutes: 50,
    intro: '推、拉、腿分开练。拉日包含单侧练习，腿日侧重稳定和髋部发力。单侧动作每侧完成标注次数。',
    source:
      'https://github.com/lipoproteins/tan-kai-fitness-perspective/blob/HEAD/references/joint-three-day-split.md',
    credit:
      '参考两份社区整理，未直接核对原视频。用常规侧平举、单臂绳索划船和前蹲等替代部分动作，组次为本应用建议。',
    extra: 'https://github.com/Jmdyy/KaishengwangXTanchengyi',
    days: [
      day(
        1,
        '推',
        move('bench', 3, 6, 10, 120),
        move('incline-db', 2),
        move('dips', 2, 6, 10, 120),
        assist('skull-crusher'),
        assist('lateral-raise')
      ),
      day(
        3,
        '拉',
        move('single-pulldown', 2),
        move('cable-row-1', 3),
        move('close-pulldown', 2),
        assist('rear-delt-fly'),
        assist('cable-curl')
      ),
      day(
        5,
        '腿',
        move('1leg-dl', 2),
        move('bulgarian', 2),
        move('front-squat', 3, 6, 10, 150),
        move('rdl', 2, 8, 10, 120),
        assist('back-ext')
      ),
    ],
  },
  {
    id: 'ppl',
    title: '经典三分化 · 推拉腿',
    code: '推拉腿',
    level: '有基础',
    minutes: 50,
    intro: '每周完成一轮。推日练胸肩三头，拉日练背和二头，腿日练腿臀。',
    source: lift('metallicadpappl'),
    credit: '借鉴 Metallicadpa 的动作分组，从每周六练调整为三练。',
    days: [day(1, '推', ...push), day(3, '拉', ...pull), day(5, '腿', ...legs)],
  },
  {
    id: 'phul',
    title: 'PHUL · 上下肢四练',
    code: 'PHUL',
    level: '有基础',
    minutes: 55,
    intro: '前两天偏力量，后两天偏增肌。上下肢每周各练两次。',
    source: lift('phul'),
    credit: '参考 Brandon Campbell 的 PHUL，减少辅助动作和重负荷练习。',
    days: [
      upper,
      lower,
      day(
        4,
        '上肢增肌',
        move('incline-bb'),
        move('seated-row'),
        assist('cable-fly'),
        assist('lateral-raise'),
        assist('incline-curl'),
        assist('triceps-pushdown')
      ),
      day(5, '下肢增肌', ...legs),
    ],
  },
  {
    id: 'four',
    title: '部位四分化 · 胸背腿肩',
    code: '四分',
    level: '有基础',
    minutes: 50,
    intro: '胸背分开，手臂跟随推拉动作。肩部有独立训练日，周三和周末休息。',
    source: lift('bro-split'),
    credit: '从部位分化改编，将手臂拆入胸日和背日。',
    days: [
      day(1, '胸与三头', ...chest.slice(0, 3), move('triceps-pushdown'), assist('ohc-ext')),
      day(2, '背与二头', ...pull, assist('ez-curl')),
      day(4, '腿臀', ...legs),
      day(5, '肩与核心', ...shoulders, assist('crunch')),
    ],
  },
  {
    id: 'five',
    title: '部位五分化 · 单练胸日',
    code: '五分',
    level: '有基础',
    minutes: 45,
    intro: '胸、背、腿、肩、手臂各自独立。适合习惯一次专注一个部位的人。',
    source: lift('bro-split'),
    credit: '参考经典五日部位分化，肩日与手臂日之间留出休息日。',
    days: [
      day(1, '胸日', ...chest),
      day(2, '背日', ...back),
      day(3, '腿日', ...legs),
      day(4, '肩日', ...shoulders),
      day(6, '手臂日', move('ez-curl'), move('triceps-pushdown'), assist('hammer-curl'), assist('ohc-ext')),
    ],
  },
  {
    id: 'phat',
    title: 'PHAT · 力量增肌五练',
    code: 'PHAT',
    level: '进阶',
    minutes: 60,
    intro: '两次力量训练、三次分部位增肌。适合能稳定恢复的训练者。',
    source: lift('phat'),
    credit: '参考 Layne Norton 的 PHAT，保留周结构，省略速度组，降低总组数。',
    days: [
      upper,
      lower,
      day(4, '背肩', ...back.slice(0, 3), ...shoulders.slice(0, 3)),
      day(5, '腿臀', ...legs),
      day(6, '胸臂', ...chest.slice(0, 3), move('db-curl'), move('triceps-pushdown')),
    ],
  },
  {
    id: 'two',
    title: '全身双练 · 哑铃入门',
    code: '哑铃',
    level: '入门',
    minutes: 35,
    intro: '只有哑铃和地垫也能练。每次四个动作，每周两次，适合时间紧的日子。',
    source: lift('basicBeginner'),
    credit: '参考全身交替训练思路，改为两日哑铃和自重方案。',
    days: [
      day(1, '全身 A', move('goblet-squat'), move('db-floor'), move('db-row'), assist('glute-bridge')),
      day(4, '全身 B', move('db-rdl'), move('pushup', 2), move('db-row-both'), move('split-squat', 2)),
    ],
  },
  {
    id: 'arnold',
    title: '阿诺德式 · 三分化六练',
    code: '六练',
    level: '进阶',
    minutes: 50,
    intro: '胸背、肩臂、下肢各练两次。连续六天训练对恢复要求较高，疲劳时插入休息日。',
    source: lift('arnold-split'),
    credit: '参考 Arnold Split 的肌群配对，缩减单次组数并交替使用不同动作。',
    days: [
      day(1, '胸背 A', main('bench'), move('lat-pulldown'), move('incline-db', 2), move('seated-row', 2)),
      day(
        2,
        '肩臂 A',
        move('db-shoulder-press'),
        assist('lateral-raise'),
        assist('ez-curl'),
        assist('triceps-pushdown')
      ),
      day(3, '腿 A', ...lower.items.slice(0, 4)),
      day(
        4,
        '胸背 B',
        move('db-bench'),
        move('chest-sup-row'),
        assist('cable-fly'),
        move('close-pulldown', 2)
      ),
      day(
        5,
        '肩臂 B',
        move('cable-lateral'),
        assist('rev-pec-deck'),
        assist('hammer-curl'),
        assist('ohc-ext')
      ),
      day(6, '腿 B', ...legs.slice(0, 4)),
    ],
  },
]
export const targetText = t => t.sets + ' 组 × ' + t.min + '–' + t.max + ' 次 · ' + t.rest + ' 秒'

// 每个动作只按动作库的主肌群计一次，不把复合动作重复计入辅助肌群。
export function plannedSets(program) {
  const counts = new Map()
  for (const d of program.days)
    for (const t of d.items) {
      const m = byExercise.get(t.id).m
      counts.set(m, (counts.get(m) || 0) + t.sets)
    }
  return [...counts].sort((a, b) => b[1] - a[1])
}
export const templateKey = (program, day) => program.id + '-' + day.weekday
export function programTarget(routine, id) {
  const t = routine?.targets?.[id]
  return t &&
    [t.sets, t.min, t.max, t.rest].every(v => Number.isInteger(v) && v > 0) &&
    t.sets <= 20 &&
    t.min <= t.max &&
    t.max <= 100 &&
    t.rest <= 600
    ? t
    : null
}
