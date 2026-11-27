import { useState } from 'react'
import { Plus, Trash2, Download } from 'lucide-react'
import { useStore } from '@/lib/store'

export default function SettingsView() {
  const { store, addCalendar, updateCalendar, deleteCalendar, clearAll } = useStore()
  const [name, setName] = useState('')
  const [color, setColor] = useState('#00f3ff')
  const [confirmClear, setConfirmClear] = useState(false)

  const submit = () => {
    if (!name.trim()) return
    addCalendar({ name: name.trim(), color })
    setName('')
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'todayly-backup.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const field = 'w-full rounded-lg bg-[#0d1426] border border-[#22304a] px-3 py-2 text-sm text-[#e6f6ff] placeholder:text-[#5a6b85] focus:outline-none focus:border-[#00f3ff] focus:shadow-[0_0_8px_rgba(0,243,255,0.4)]'

  return (
    <div className="max-w-2xl space-y-6 overflow-auto">
      <h2 className="text-base sm:text-lg font-semibold text-[#e6f6ff]">Настройки</h2>

      {/* Calendars */}
      <section className="glass-panel rounded-xl border border-[#22304a] p-4 space-y-3">
        <h3 className="text-sm font-semibold neon-text-cyan">Мои календари</h3>
        <div className="space-y-2">
          {store.calendars.map((c) => (
            <div key={c.id} className="flex items-center gap-3">
              <button
                onClick={() => updateCalendar(c.id, { enabled: !c.enabled })}
                aria-label={c.enabled ? 'Скрыть календарь' : 'Показать календарь'}
                className="w-5 h-5 rounded cursor-pointer border transition-all"
                style={
                  c.enabled
                    ? { background: c.color, borderColor: c.color, boxShadow: `0 0 8px ${c.color}88` }
                    : { background: 'transparent', borderColor: '#5a6b85' }
                }
              />
              <span className={'flex-1 text-sm ' + (c.enabled ? 'text-[#e6f6ff]' : 'text-[#5a6b85]')}>{c.name}</span>
              <span className="w-4 h-4 rounded" style={{ background: c.color, boxShadow: `0 0 6px ${c.color}88` }} />
              <button onClick={() => deleteCalendar(c.id)} aria-label="Удалить календарь" className="p-1.5 rounded-md hover:bg-white/10 text-[#ff4460] cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 pt-2 border-t border-[#1a2540]">
          <input className={field + ' flex-1'} placeholder="Название календаря" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-10 h-10 rounded cursor-pointer bg-transparent border border-[#22304a]" aria-label="Цвет" />
          <button onClick={submit} className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm neon-border-cyan text-[#00f3ff] hover:bg-[#00f3ff]/10 cursor-pointer">
            <Plus className="w-4 h-4" /> Добавить
          </button>
        </div>
      </section>

      {/* Data */}
      <section className="glass-panel rounded-xl border border-[#22304a] p-4 space-y-3">
        <h3 className="text-sm font-semibold neon-text-magenta">Данные</h3>
        <p className="text-xs text-[#8fa3bf]">
          Сейчас все задачи и события хранятся в вашем браузере на этом устройстве. Выгрузите резервную копию, чтобы ничего не потерять.
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportJson} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm neon-border-cyan text-[#00f3ff] hover:bg-[#00f3ff]/10 cursor-pointer">
            <Download className="w-4 h-4" /> Скачать резервную копию
          </button>
          {!confirmClear ? (
            <button onClick={() => setConfirmClear(true)} className="px-3 py-2 rounded-lg text-sm border border-[#ff4460]/60 text-[#ff4460] hover:bg-[#ff4460]/10 cursor-pointer">
              Очистить все данные
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#ff4460]">Удалить все задачи и события?</span>
              <button onClick={() => { clearAll(); setConfirmClear(false) }} className="px-3 py-2 rounded-lg text-sm bg-[#ff4460] text-white hover:opacity-90 cursor-pointer">
                Да, удалить
              </button>
              <button onClick={() => setConfirmClear(false)} className="px-3 py-2 rounded-lg text-sm border border-[#22304a] text-[#8fa3bf] hover:bg-white/5 cursor-pointer">
                Отмена
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
