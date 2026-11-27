import { useMemo, useState } from 'react'
import { Plus, Search, MessageSquare, Trash2, Pencil, Check, Undo2 } from 'lucide-react'
import { useStore } from '@/lib/store'
import { fmtDate, fmtTime } from '@/lib/date'
import type { Task } from '@/types'
import ItemModal from '@/components/ItemModal'

type Filter = 'active' | 'done' | 'all'

export default function TasksView() {
  const { store, updateTask, deleteTask } = useStore()
  const [filter, setFilter] = useState<Filter>('active')
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)

  const calColor = (id: string | null) => store.calendars.find((c) => c.id === id)?.color ?? '#00f3ff'
  const calName = (id: string | null) => store.calendars.find((c) => c.id === id)?.name

  const tasks = useMemo(() => {
    let list = [...store.tasks].sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    if (filter === 'active') list = list.filter((t) => !t.isCompleted)
    if (filter === 'done') list = list.filter((t) => t.isCompleted)
    if (query.trim()) list = list.filter((t) => (t.title + ' ' + t.comment).toLowerCase().includes(query.trim().toLowerCase()))
    return list
  }, [store.tasks, filter, query])

  const openCreate = () => { setEditTask(null); setModalOpen(true) }
  const openEdit = (t: Task) => { setEditTask(t); setModalOpen(true) }

  const total = store.tasks.length
  const done = store.tasks.filter((t) => t.isCompleted).length

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
        <h2 className="text-base sm:text-lg font-semibold text-[#e6f6ff]">Задачи</h2>
        <div className="flex rounded-lg overflow-hidden border border-[#22304a]">
          {(['active', 'done', 'all'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={
                'px-3 py-2 text-sm transition-all cursor-pointer ' +
                (filter === f ? 'bg-[#ff00ff]/15 text-[#ff00ff] shadow-[inset_0_0_10px_rgba(255,0,255,0.25)]' : 'text-[#8fa3bf] hover:bg-white/5')
              }
            >
              {f === 'active' ? 'Активные' : f === 'done' ? 'Выполненные' : 'Все'}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[140px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a6b85]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск задач..."
            className="w-full rounded-lg bg-[#0d1426] border border-[#22304a] pl-9 pr-3 py-2 text-sm text-[#e6f6ff] placeholder:text-[#5a6b85] focus:outline-none focus:border-[#ff00ff] focus:shadow-[0_0_8px_rgba(255,0,255,0.4)]"
          />
        </div>
        <button
          onClick={openCreate}
          className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#0a0f1c] bg-gradient-to-r from-[#ff00ff] to-[#bd00ff] hover:opacity-90 cursor-pointer shadow-[0_0_16px_rgba(255,0,255,0.45)]"
        >
          <Plus className="w-4 h-4" /> Новая задача
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
        {[
          { label: 'Всего', value: total, color: '#00f3ff' },
          { label: 'Выполнено', value: done, color: '#39ff14' },
          { label: 'В работе', value: total - done, color: '#ff00ff' },
        ].map((s) => (
          <div key={s.label} className="glass-panel rounded-xl border border-[#22304a] p-3 text-center">
            <div className="text-xl font-bold" style={{ color: s.color, textShadow: `0 0 10px ${s.color}66` }}>{s.value}</div>
            <div className="text-[11px] text-[#8fa3bf]">{s.label}</div>
          </div>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 min-h-0 overflow-auto space-y-2">
        {tasks.length === 0 && (
          <div className="text-center py-16 text-[#5a6b85]">
            <p className="text-lg mb-2">Здесь пока пусто</p>
            <p className="text-sm">Нажмите «Новая задача», чтобы добавить первую.</p>
          </div>
        )}
        {tasks.map((t) => {
          const color = calColor(t.calendarId)
          const overdue = !t.isCompleted && new Date(t.deadline).getTime() < Date.now()
          return (
            <div
              key={t.id}
              className={
                'glass-panel rounded-xl border p-3 sm:p-4 flex items-start gap-3 transition-opacity ' +
                (t.isCompleted ? 'opacity-50 border-[#22304a]' : overdue ? 'border-[#ff0044]/60 shadow-[0_0_10px_rgba(255,0,68,0.25)]' : 'border-[#22304a] hover:border-[#00f3ff]/40')
              }
            >
              <button
                onClick={() => updateTask(t.id, { isCompleted: !t.isCompleted })}
                aria-label={t.isCompleted ? 'Вернуть в работу' : 'Выполнить'}
                className={
                  'mt-0.5 w-6 h-6 shrink-0 rounded-md border flex items-center justify-center cursor-pointer transition-all ' +
                  (t.isCompleted
                    ? 'border-[#39ff14] bg-[#39ff14]/20 text-[#39ff14] shadow-[0_0_8px_rgba(57,255,20,0.5)]'
                    : 'border-[#5a6b85] hover:border-[#39ff14] text-transparent hover:text-[#39ff14]')
                }
              >
                {t.isCompleted ? <Check className="w-4 h-4" /> : <Check className="w-4 h-4" />}
              </button>

              <div className="flex-1 min-w-0">
                <div className={'text-sm sm:text-base font-medium ' + (t.isCompleted ? 'line-through text-[#8fa3bf]' : 'text-[#e6f6ff]')}>{t.title}</div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[#8fa3bf]">
                  <span style={{ color: overdue ? '#ff4460' : '#8fa3bf' }}>
                    {fmtDate(new Date(t.deadline))}, {fmtTime(t.deadline)}{overdue ? ' · просрочено' : ''}
                  </span>
                  {t.comment && (
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />{t.comment}
                    </span>
                  )}
                  {t.calendarId && (
                    <span className="px-1.5 py-0.5 rounded border" style={{ borderColor: color + '66', color }}>
                      {calName(t.calendarId)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-1 shrink-0">
                <button onClick={() => openEdit(t)} aria-label="Редактировать" className="p-2 rounded-md hover:bg-white/10 text-[#00f3ff] cursor-pointer">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => deleteTask(t.id)} aria-label="Удалить" className="p-2 rounded-md hover:bg-white/10 text-[#ff4460] cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
                {t.isCompleted && (
                  <button onClick={() => updateTask(t.id, { isCompleted: false })} aria-label="Вернуть" className="p-2 rounded-md hover:bg-white/10 text-[#8fa3bf] cursor-pointer hidden">
                    <Undo2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <ItemModal open={modalOpen} onClose={() => setModalOpen(false)} kind="task" editTask={editTask} />
    </div>
  )
}
