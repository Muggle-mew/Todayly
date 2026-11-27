import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Store, Task, CalEvent, Calendar } from '@/types'

const STORAGE_KEY = 'todayly-data-v1'

const uid = () => crypto.randomUUID()

const defaultStore: Store = {
  calendars: [
    { id: 'cal-work', name: 'Рабочие встречи', color: '#00f3ff', enabled: true },
    { id: 'cal-personal', name: 'Личное', color: '#ff00ff', enabled: true },
    { id: 'cal-projects', name: 'Проекты', color: '#bd00ff', enabled: true },
    { id: 'cal-release', name: 'Релизы', color: '#39ff14', enabled: true },
  ],
  tasks: [
    {
      id: uid(),
      title: 'Подготовить отчёт',
      comment: 'Собрать цифры за неделю',
      deadline: new Date(Date.now() + 86400000).toISOString(),
      isCompleted: false,
      calendarId: 'cal-work',
    },
    {
      id: uid(),
      title: 'Созвон с командой',
      comment: '',
      deadline: new Date(Date.now() + 172800000).toISOString(),
      isCompleted: false,
      calendarId: 'cal-work',
    },
    {
      id: uid(),
      title: 'Обновить документацию',
      comment: 'Раздел про API',
      deadline: new Date(Date.now() + 259200000).toISOString(),
      isCompleted: true,
      calendarId: 'cal-projects',
    },
  ],
  events: [
    {
      id: uid(),
      title: 'Утренняя планёрка',
      startTime: iso(9, 30),
      endTime: iso(10, 0),
      description: 'Статус задач',
      type: 'work',
    },
    {
      id: uid(),
      title: 'Дизайн-спринт',
      startTime: iso(14, 0),
      endTime: iso(16, 0),
      description: 'UI макеты',
      type: 'project',
    },
    {
      id: uid(),
      title: 'Вечерняя тренировка',
      startTime: iso(19, 0),
      endTime: iso(20, 30),
      description: '',
      type: 'personal',
    },
  ],
}

function iso(h: number, m: number) {
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

function load(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Store
  } catch {
    /* ignore */
  }
  return defaultStore
}

interface StoreCtx {
  store: Store
  addTask: (t: Omit<Task, 'id' | 'isCompleted'>) => void
  updateTask: (id: string, patch: Partial<Task>) => void
  deleteTask: (id: string) => void
  addEvent: (e: Omit<CalEvent, 'id'>) => void
  updateEvent: (id: string, patch: Partial<CalEvent>) => void
  deleteEvent: (id: string) => void
  addCalendar: (c: Omit<Calendar, 'id' | 'enabled'>) => void
  updateCalendar: (id: string, patch: Partial<Calendar>) => void
  deleteCalendar: (id: string) => void
  clearAll: () => void
}

const Ctx = createContext<StoreCtx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
    } catch {
      /* ignore */
    }
  }, [store])

  const value: StoreCtx = {
    store,
    addTask: (t) => setStore((s) => ({ ...s, tasks: [...s.tasks, { ...t, id: uid(), isCompleted: false }] })),
    updateTask: (id, patch) =>
      setStore((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
    deleteTask: (id) => setStore((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) })),
    addEvent: (e) => setStore((s) => ({ ...s, events: [...s.events, { ...e, id: uid() }] })),
    updateEvent: (id, patch) =>
      setStore((s) => ({ ...s, events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
    deleteEvent: (id) => setStore((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) })),
    addCalendar: (c) => setStore((s) => ({ ...s, calendars: [...s.calendars, { ...c, id: uid(), enabled: true }] })),
    updateCalendar: (id, patch) =>
      setStore((s) => ({ ...s, calendars: s.calendars.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    deleteCalendar: (id) =>
      setStore((s) => ({
        ...s,
        calendars: s.calendars.filter((c) => c.id !== id),
        tasks: s.tasks.map((t) => (t.calendarId === id ? { ...t, calendarId: null } : t)),
      })),
    clearAll: () => setStore({ tasks: [], events: [], calendars: defaultStore.calendars }),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore must be inside StoreProvider')
  return ctx
}

export const EVENT_TYPE_COLORS: Record<string, string> = {
  work: '#00f3ff',
  personal: '#ff00ff',
  project: '#bd00ff',
  release: '#39ff14',
}

export const EVENT_TYPE_LABELS: Record<string, string> = {
  work: 'Работа',
  personal: 'Личное',
  project: 'Проект',
  release: 'Релиз',
}
