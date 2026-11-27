import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Clock } from 'lucide-react'
import { useStore, EVENT_TYPE_COLORS } from '@/lib/store'
import {
  WEEKDAYS_SHORT, startOfWeek, addDays, isSameDay,
  fmtTime, fmtDate, monthLabel, weekLabel,
} from '@/lib/date'
import type { CalEvent, Task } from '@/types'
import ItemModal from '@/components/ItemModal'

type ViewMode = 'day' | 'week' | 'month'
const HOUR_START = 7
const HOUR_END = 23
const HOUR_PX = 56

export default function CalendarView() {
  const { store, deleteEvent, deleteTask, updateTask } = useStore()
  const [mode, setMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'day' : 'week'
  )
  const [cursor, setCursor] = useState(new Date())
  const [modalOpen, setModalOpen] = useState(false)
  const [modalKind, setModalKind] = useState<'task' | 'event'>('event')
  const [editEvent, setEditEvent] = useState<CalEvent | null>(null)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [defaultDate, setDefaultDate] = useState<Date | undefined>()

  const enabledIds = useMemo(() => new Set(store.calendars.filter((c) => c.enabled).map((c) => c.id)), [store.calendars])
  const calColor = (id: string | null) => store.calendars.find((c) => c.id === id)?.color

  const visibleTasks = store.tasks.filter((t) => !t.calendarId || enabledIds.has(t.calendarId))

  const navigate = (dir: number) => {
    const d = new Date(cursor)
    if (mode === 'day') setCursor(addDays(d, dir))
    else if (mode === 'week') setCursor(addDays(d, dir * 7))
    else setCursor(new Date(d.getFullYear(), d.getMonth() + dir, 1))
  }

  const goToday = () => setCursor(new Date())

  const openCreate = (kind: 'task' | 'event', date?: Date) => {
    setModalKind(kind)
    setEditTask(null)
    setEditEvent(null)
    setDefaultDate(date)
    setModalOpen(true)
  }

  const openEditEvent = (e: CalEvent) => {
    setModalKind('event')
    setEditEvent(e)
    setEditTask(null)
    setModalOpen(true)
  }

  const label =
    mode === 'day'
      ? fmtDate(cursor)
      : mode === 'week'
        ? weekLabel(startOfWeek(cursor))
        : monthLabel(cursor)

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
        <div className="flex rounded-lg overflow-hidden border border-[#22304a]">
          {(['day', 'week', 'month'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={
                'px-3 sm:px-4 py-2 text-sm transition-all cursor-pointer ' +
                (mode === m
                  ? 'bg-[#00f3ff]/15 text-[#00f3ff] shadow-[inset_0_0_10px_rgba(0,243,255,0.25)]'
                  : 'text-[#8fa3bf] hover:bg-white/5')
              }
            >
              {m === 'day' ? 'День' : m === 'week' ? 'Неделя' : 'Месяц'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button onClick={() => navigate(-1)} aria-label="Назад" className="p-2 rounded-md hover:bg-white/10 cursor-pointer">
            <ChevronLeft className="w-4 h-4 text-[#00f3ff]" />
          </button>
          <button onClick={() => navigate(1)} aria-label="Вперёд" className="p-2 rounded-md hover:bg-white/10 cursor-pointer">
            <ChevronRight className="w-4 h-4 text-[#00f3ff]" />
          </button>
          <button onClick={goToday} className="ml-1 px-3 py-1.5 text-xs rounded-md border border-[#00f3ff]/50 text-[#00f3ff] hover:bg-[#00f3ff]/10 cursor-pointer">
            Сегодня
          </button>
        </div>

        <h2 className="text-base sm:text-lg font-semibold text-[#e6f6ff]">{label}</h2>

        <div className="ml-auto flex gap-2">
          <button
            onClick={() => openCreate('event', cursor)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm neon-border-magenta text-[#ff00ff] hover:bg-[#ff00ff]/10 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Событие
          </button>
          <button
            onClick={() => openCreate('task', cursor)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm neon-border-cyan text-[#00f3ff] hover:bg-[#00f3ff]/10 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Задача
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-auto">
        {mode === 'month' ? (
          <MonthGrid
            cursor={cursor}
            events={store.events}
            tasks={visibleTasks}
            calColor={calColor}
            onEditEvent={openEditEvent}
            onPickDay={(d) => { setCursor(d); setMode('day') }}
          />
        ) : (
          <TimeGrid
            days={mode === 'day' ? [cursor] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i))}
            events={store.events}
            tasks={visibleTasks}
            calColor={calColor}
            onEditEvent={openEditEvent}
            onToggleTask={(id, done) => updateTask(id, { isCompleted: done })}
            onDeleteEvent={deleteEvent}
            onDeleteTask={deleteTask}
          />
        )}
      </div>

      <ItemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        kind={modalKind}
        editEvent={editEvent}
        editTask={editTask}
        defaultDate={defaultDate}
      />
    </div>
  )
}

/* ---------- Week / Day time grid ---------- */

function TimeGrid({
  days, events, tasks, calColor, onEditEvent, onToggleTask, onDeleteEvent, onDeleteTask,
}: {
  days: Date[]
  events: CalEvent[]
  tasks: Task[]
  calColor: (id: string | null) => string | undefined
  onEditEvent: (e: CalEvent) => void
  onToggleTask: (id: string, done: boolean) => void
  onDeleteEvent: (id: string) => void
  onDeleteTask: (id: string) => void
}) {
  const hours = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i)
  const totalH = (HOUR_END - HOUR_START + 1) * HOUR_PX
  const now = new Date()
  const todayInDays = days.some((d) => isSameDay(d, now))
  const nowLineY = ((now.getHours() - HOUR_START) + now.getMinutes() / 60) * HOUR_PX

  return (
    <div className="flex min-w-[560px]">
      {/* Hours column */}
      <div className="w-14 shrink-0 pt-10">
        {hours.map((h) => (
          <div key={h} className="h-14 text-[11px] text-[#5a6b85] pr-2 text-right -mt-2">
            {String(h).padStart(2, '0')}:00
          </div>
        ))}
      </div>

      {/* Day columns */}
      {days.map((day) => {
        const dayEvents = events.filter((e) => isSameDay(new Date(e.startTime), day))
        const dayTasks = tasks.filter((t) => isSameDay(new Date(t.deadline), day))
        const isToday = isSameDay(day, now)
        return (
          <div key={day.toISOString()} className="flex-1 min-w-[100px] border-l border-[#1a2540]">
            {/* Day header */}
            <div className={'sticky top-0 z-10 glass-panel text-center py-1.5 border-b border-[#1a2540]'}>
              <div className="text-[11px] text-[#8fa3bf]">{WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}</div>
              <div className={'text-sm font-semibold ' + (isToday ? 'neon-text-cyan' : 'text-[#e6f6ff]')}>{day.getDate()}</div>
            </div>

            {/* All-day tasks strip */}
            {dayTasks.length > 0 && (
              <div className="p-1 space-y-1 border-b border-[#1a2540]">
                {dayTasks.map((t) => {
                  const color = calColor(t.calendarId) ?? '#00f3ff'
                  return (
                    <button
                      key={t.id}
                      onClick={() => onToggleTask(t.id, !t.isCompleted)}
                      onDoubleClick={() => onDeleteTask(t.id)}
                      title={t.isCompleted ? 'Нажмите, чтобы вернуть в работу. Двойной клик — удалить' : 'Нажмите, чтобы выполнить. Двойной клик — удалить'}
                      className="w-full text-left text-[11px] px-2 py-1 rounded-md border truncate cursor-pointer transition-opacity"
                      style={{
                        borderColor: color + '88',
                        color,
                        background: color + '12',
                        opacity: t.isCompleted ? 0.45 : 1,
                        textDecoration: t.isCompleted ? 'line-through' : 'none',
                      }}
                    >
                      {t.title}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Time area */}
            <div className="relative" style={{ height: totalH }}>
              {hours.map((h, i) => (
                <div key={h} className="absolute w-full border-t border-[#141d33]" style={{ top: i * HOUR_PX }} />
              ))}
              {isToday && todayInDays && nowLineY >= 0 && nowLineY <= totalH && (
                <div className="absolute w-full h-[2px] bg-[#ff0044] shadow-[0_0_8px_#ff0044]" style={{ top: nowLineY }} />
              )}
              {dayEvents.map((e) => {
                const s = new Date(e.startTime)
                const en = new Date(e.endTime)
                const top = Math.max(0, (s.getHours() - HOUR_START + s.getMinutes() / 60) * HOUR_PX)
                const height = Math.max(24, ((en.getTime() - s.getTime()) / 3600000) * HOUR_PX)
                const color = EVENT_TYPE_COLORS[e.type] ?? '#00f3ff'
                return (
                  <button
                    key={e.id}
                    onClick={() => onEditEvent(e)}
                    onDoubleClick={() => onDeleteEvent(e.id)}
                    title="Нажмите, чтобы редактировать. Двойной клик — удалить"
                    className="absolute left-1 right-1 rounded-lg border p-1.5 text-left overflow-hidden cursor-pointer hover:brightness-125 transition-all"
                    style={{
                      top,
                      height,
                      borderColor: color + '99',
                      background: `linear-gradient(135deg, ${color}22, ${color}0d)`,
                      boxShadow: `0 0 10px ${color}44, inset 0 0 6px ${color}18`,
                    }}
                  >
                    <div className="text-[11px] font-semibold leading-tight truncate" style={{ color }}>{e.title}</div>
                    <div className="text-[10px] text-[#8fa3bf] flex items-center gap-1">
                      <Clock className="w-3 h-3" />{fmtTime(e.startTime)}–{fmtTime(e.endTime)}
                    </div>
                    {height > 52 && e.description && (
                      <div className="text-[10px] text-[#8fa3bf] truncate">{e.description}</div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Month grid ---------- */

function MonthGrid({
  cursor, events, tasks, calColor, onEditEvent, onPickDay,
}: {
  cursor: Date
  events: CalEvent[]
  tasks: Task[]
  calColor: (id: string | null) => string | undefined
  onEditEvent: (e: CalEvent) => void
  onPickDay: (d: Date) => void
}) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const gridStart = startOfWeek(first)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const now = new Date()

  return (
    <div className="min-w-[560px]">
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS_SHORT.map((w) => (
          <div key={w} className="text-center text-[11px] text-[#5a6b85] py-1">{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px bg-[#1a2540] rounded-lg overflow-hidden">
        {cells.map((d) => {
          const inMonth = d.getMonth() === cursor.getMonth()
          const dayEvents = events.filter((e) => isSameDay(new Date(e.startTime), d))
          const dayTasks = tasks.filter((t) => isSameDay(new Date(t.deadline), d))
          const isToday = isSameDay(d, now)
          return (
            <button
              key={d.toISOString()}
              onClick={() => onPickDay(d)}
              className={
                'min-h-[84px] p-1.5 text-left bg-[#0d1426] hover:bg-[#111a30] transition-colors cursor-pointer flex flex-col gap-0.5 ' +
                (inMonth ? '' : 'opacity-35')
              }
            >
              <span
                className={
                  'text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full ' +
                  (isToday ? 'bg-[#00f3ff]/20 neon-text-cyan' : 'text-[#c8d6e8]')
                }
              >
                {d.getDate()}
              </span>
              {dayEvents.slice(0, 2).map((e) => (
                <span
                  key={e.id}
                  onClick={(ev) => { ev.stopPropagation(); onEditEvent(e) }}
                  className="text-[10px] px-1 py-0.5 rounded truncate border"
                  style={{ borderColor: (EVENT_TYPE_COLORS[e.type] ?? '#00f3ff') + '66', color: EVENT_TYPE_COLORS[e.type] ?? '#00f3ff' }}
                >
                  {fmtTime(e.startTime)} {e.title}
                </span>
              ))}
              {dayTasks.slice(0, Math.max(0, 3 - dayEvents.length)).map((t) => (
                <span
                  key={t.id}
                  className="text-[10px] px-1 py-0.5 rounded truncate border"
                  style={{
                    borderColor: (calColor(t.calendarId) ?? '#00f3ff') + '66',
                    color: calColor(t.calendarId) ?? '#00f3ff',
                    textDecoration: t.isCompleted ? 'line-through' : 'none',
                    opacity: t.isCompleted ? 0.5 : 1,
                  }}
                >
                  {t.title}
                </span>
              ))}
              {dayEvents.length + dayTasks.length > 3 && (
                <span className="text-[10px] text-[#5a6b85]">ещё {dayEvents.length + dayTasks.length - 3}</span>
              )}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-[11px] text-[#5a6b85]">Нажмите на день, чтобы открыть его расписание.</p>
    </div>
  )
}
