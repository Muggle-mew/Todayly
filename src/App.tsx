import { NavLink, Navigate, Route, Routes } from 'react-router'
import { CalendarDays, CheckSquare, Settings as SettingsIcon } from 'lucide-react'
import { StoreProvider } from '@/lib/store'
import CalendarView from '@/sections/CalendarView'
import TasksView from '@/sections/TasksView'
import SettingsView from '@/sections/SettingsView'

const NAV = [
  { to: '/calendar', label: 'Календарь', icon: CalendarDays },
  { to: '/tasks', label: 'Задачи', icon: CheckSquare },
  { to: '/settings', label: 'Настройки', icon: SettingsIcon },
]

function AppShell() {
  return (
    <div className="min-h-100dvh synth-grid-bg flex flex-col md:flex-row">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex md:flex-col md:w-56 shrink-0 glass-panel border-r border-[#1a2540] p-4 sticky top-0 h-screen">
        <div className="mb-8">
          <h1 className="text-2xl font-bold synth-gradient-text">Todayly</h1>
          <p className="text-[11px] text-[#5a6b85] mt-1">твой день под неоновым светом</p>
        </div>
        <nav className="space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ' +
                (isActive
                  ? 'text-[#00f3ff] neon-border-cyan bg-[#00f3ff]/5'
                  : 'text-[#8fa3bf] hover:bg-white/5 hover:text-[#e6f6ff]')
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 p-3 sm:p-5 pb-20 md:pb-5 h-auto md:h-screen md:overflow-hidden flex flex-col">
        <Routes>
          <Route path="/" element={<Navigate to="/calendar" replace />} />
          <Route path="/calendar" element={<CalendarView />} />
          <Route path="/tasks" element={<TasksView />} />
          <Route path="/settings" element={<SettingsView />} />
        </Routes>
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass-panel border-t border-[#1a2540] flex justify-around py-2 z-40">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              'flex flex-col items-center gap-0.5 px-4 py-1.5 min-h-[44px] justify-center rounded-lg text-[11px] ' +
              (isActive ? 'text-[#00f3ff]' : 'text-[#8fa3bf]')
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  )
}
