import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import type { Task, CalEvent, EventType } from '@/types'
import { useStore, EVENT_TYPE_LABELS, EVENT_TYPE_COLORS } from '@/lib/store'

interface Props {
  open: boolean
  onClose: () => void
  kind: 'task' | 'event'
  editTask?: Task | null
  editEvent?: CalEvent | null
  defaultDate?: Date
}

function toInputDate(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function ItemModal({ open, onClose, kind, editTask, editEvent, defaultDate }: Props) {
  const { store, addTask, updateTask, addEvent, updateEvent } = useStore()
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [deadline, setDeadline] = useState('')
  const [calendarId, setCalendarId] = useState<string>('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [type, setType] = useState<EventType>('work')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (editTask) {
      setTitle(editTask.title)
      setComment(editTask.comment)
      setDeadline(toInputDate(editTask.deadline))
      setCalendarId(editTask.calendarId ?? '')
    } else if (editEvent) {
      setTitle(editEvent.title)
      setComment(editEvent.description)
      setStart(toInputDate(editEvent.startTime))
      setEnd(toInputDate(editEvent.endTime))
      setType(editEvent.type)
    } else {
      setTitle('')
      setComment('')
      const base = defaultDate ?? new Date()
      const s = new Date(base)
      s.setMinutes(0, 0, 0)
      const e = new Date(s.getTime() + 3600000)
      setDeadline(toInputDate(s.toISOString()))
      setStart(toInputDate(s.toISOString()))
      setEnd(toInputDate(e.toISOString()))
      setCalendarId('')
      setType('work')
    }
  }, [open, editTask, editEvent, defaultDate])

  if (!open) return null

  const submit = () => {
    if (!title.trim()) {
      setError('Введите название')
      return
    }
    if (kind === 'task') {
      if (!deadline) {
        setError('Укажите дедлайн')
        return
      }
      const iso = new Date(deadline).toISOString()
      const data = { title: title.trim(), comment, deadline: iso, calendarId: calendarId || null }
      editTask ? updateTask(editTask.id, data) : addTask(data)
    } else {
      if (!start || !end) {
        setError('Укажите время начала и конца')
        return
      }
      if (new Date(end) <= new Date(start)) {
        setError('Конец должен быть позже начала')
        return
      }
      const data = {
        title: title.trim(),
        startTime: new Date(start).toISOString(),
        endTime: new Date(end).toISOString(),
        description: comment,
        type,
      }
      editEvent ? updateEvent(editEvent.id, data) : addEvent(data)
    }
    onClose()
  }

  const field = 'w-full rounded-lg bg-[#0d1426] border border-[#22304a] px-3 py-2 text-sm text-[#e6f6ff] placeholder:text-[#5a6b85] focus:outline-none focus:border-[#00f3ff] focus:shadow-[0_0_8px_rgba(0,243,255,0.4)]'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-panel neon-border-cyan rounded-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold neon-text-cyan">
            {kind === 'task' ? (editTask ? 'Редактировать задачу' : 'Новая задача') : editEvent ? 'Редактировать событие' : 'Новое событие'}
          </h2>
          <button onClick={onClose} aria-label="Закрыть" className="p-1.5 rounded-md hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <input className={field} placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          <textarea
            className={field + ' min-h-[70px]'}
            placeholder={kind === 'task' ? 'Комментарий (необязательно)' : 'Описание (необязательно)'}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          {kind === 'task' ? (
            <>
              <label className="block text-xs text-[#8fa3bf]">
                Дедлайн
                <input type="datetime-local" className={field + ' mt-1'} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </label>
              <label className="block text-xs text-[#8fa3bf]">
                Календарь
                <select className={field + ' mt-1'} value={calendarId} onChange={(e) => setCalendarId(e.target.value)}>
                  <option value="">Без календаря</option>
                  {store.calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="block text-xs text-[#8fa3bf]">
                Начало
                <input type="datetime-local" className={field + ' mt-1'} value={start} onChange={(e) => setStart(e.target.value)} />
              </label>
              <label className="block text-xs text-[#8fa3bf]">
                Конец
                <input type="datetime-local" className={field + ' mt-1'} value={end} onChange={(e) => setEnd(e.target.value)} />
              </label>
              <div className="flex gap-2 flex-wrap">
                {Object.entries(EVENT_TYPE_LABELS).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setType(k as EventType)}
                    className="px-3 py-1.5 rounded-full text-xs border transition-all cursor-pointer"
                    style={
                      type === k
                        ? { borderColor: EVENT_TYPE_COLORS[k], color: EVENT_TYPE_COLORS[k], boxShadow: `0 0 8px ${EVENT_TYPE_COLORS[k]}66` }
                        : { borderColor: '#22304a', color: '#8fa3bf' }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {error && <p className="text-sm text-[#ff4460]">{error}</p>}

        <button
          onClick={submit}
          className="w-full py-2.5 rounded-lg font-semibold text-[#0a0f1c] bg-gradient-to-r from-[#00f3ff] to-[#bd00ff] hover:opacity-90 transition-opacity cursor-pointer shadow-[0_0_16px_rgba(0,243,255,0.45)]"
        >
          {editTask || editEvent ? 'Сохранить' : 'Создать'}
        </button>
      </div>
    </div>
  )
}
