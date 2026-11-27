export type EventType = 'work' | 'personal' | 'project' | 'release'

export interface Task {
  id: string
  title: string
  comment: string
  deadline: string // ISO datetime
  isCompleted: boolean
  calendarId: string | null
}

export interface CalEvent {
  id: string
  title: string
  startTime: string // ISO
  endTime: string // ISO
  description: string
  type: EventType
}

export interface Calendar {
  id: string
  name: string
  color: string // hex
  enabled: boolean
}

export interface Store {
  tasks: Task[]
  events: CalEvent[]
  calendars: Calendar[]
}
