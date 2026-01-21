import React, { useState, useEffect } from 'react';
import { CheckCircle2, Plus, Calendar as CalendarIcon, Flame, Trash2, X, ArrowLeft } from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';

// Типы
interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

interface Habit {
  id: string;
  title: string;
  streak: number;
  history: string[];
}

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: number;
  type: 'work' | 'personal';
}

interface MainGoal {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
}

function App() {
  const [activeView, setActiveView] = useState<'dashboard' | 'goal' | 'calendar'>('dashboard');
  const [selectedDateForModal, setSelectedDateForModal] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Init State from LocalStorage
  const [mainGoals, setMainGoals] = useState<MainGoal[]>(() => {
    const saved = localStorage.getItem('mainGoals');
    return saved ? JSON.parse(saved) : [{ id: '1', title: 'Доделать презентацию для инвестора', notes: '', completed: false }];
  });

  const [events, setEvents] = useState<Event[]>(() => {
    const saved = localStorage.getItem('events');
    const parsed = saved ? JSON.parse(saved) : [
      { id: '1', title: 'Созвон с командой', date: format(new Date(), 'yyyy-MM-dd'), time: '14:00', duration: 60, type: 'work' }
    ];
    // Migration for existing data
    return parsed.map((e: any) => ({
        ...e,
        duration: e.duration || 30
    }));
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('tasks');
    const parsed = saved ? JSON.parse(saved) : [
      { id: '1', title: 'Отправить оффер клиенту', description: 'Не забыть прикрепить КП', completed: false },
      { id: '2', title: 'Купить корм коту', description: '', completed: false },
      { id: '3', title: 'Позвонить маме', description: '', completed: true },
    ];
    // Migration
    return parsed.map((t: any) => ({
        ...t,
        description: t.description || ''
    }));
  });

  const [habits, setHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem('habits');
    const parsed = saved ? JSON.parse(saved) : [
      { id: '1', title: '💧 Вода 2л', streak: 12, history: [] },
      { id: '2', title: '📖 Чтение 30 мин', streak: 5, history: [] },
    ];
    // Migration
    return parsed.map((h: any) => ({
        ...h,
        history: h.history || [],
        // If converting from old format where completedToday existed
        completedToday: undefined 
    }));
  });

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('mainGoals', JSON.stringify(mainGoals));
  }, [mainGoals]);

  useEffect(() => {
    localStorage.setItem('events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('habits', JSON.stringify(habits));
  }, [habits]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'task' | 'habit' | 'goal' | 'event' | 'task-detail'>('task');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemTime, setNewItemTime] = useState('');
  const [newItemDuration, setNewItemDuration] = useState(30);

  const toggleTask = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setNewItemTitle(task.title);
    setNewItemDescription(task.description);
    setModalType('task-detail');
    setIsModalOpen(true);
  };

  const updateTask = () => {
    if (!selectedTask) return;
    setTasks(tasks.map(t => t.id === selectedTask.id ? { ...t, title: newItemTitle, description: newItemDescription } : t));
    setIsModalOpen(false);
  };

  const deleteTask = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setTasks(tasks.filter(t => t.id !== id));
  };

  const toggleHabit = (id: string) => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    setHabits(habits.map(h => {
      if (h.id === id) {
        const isCompletedToday = h.history.includes(todayStr);
        let newHistory = isCompletedToday 
          ? h.history.filter(d => d !== todayStr)
          : [...h.history, todayStr];
        
        let newStreak = h.streak;
        if (!isCompletedToday) {
           newStreak += 1;
        } else {
           newStreak = Math.max(0, newStreak - 1);
        }

        return { ...h, history: newHistory, streak: newStreak };
      }
      return h;
    }));
  };

  const deleteHabit = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setHabits(habits.filter(h => h.id !== id));
  };

  const deleteEvent = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Удалить событие?')) {
        setEvents(events.filter(ev => ev.id !== id));
    }
  };

  const toggleMainGoal = (id: string) => {
    setMainGoals(mainGoals.map(g => g.id === id ? { ...g, completed: !g.completed } : g));
  };

  const openModal = (type: 'task' | 'habit' | 'goal' | 'event', dateStr?: string, timeStr?: string) => {
    if (type === 'goal') {
      setActiveView('goal');
      return;
    }
    if (type === 'event' && !dateStr) {
      setActiveView('calendar');
      return;
    }
    
    setModalType(type);
    setNewItemTitle('');
    setNewItemDescription('');
    setNewItemTime(timeStr || '');
    setNewItemDuration(30);
    if (dateStr) setSelectedDateForModal(dateStr);
    setIsModalOpen(true);
  };

  const handleAddItem = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newItemTitle.trim() && modalType !== 'task-detail') return;
    
    if (modalType === 'task-detail') {
        updateTask();
        return;
    }

    if (modalType === 'task') {
      const newTask: Task = {
        id: Date.now().toString(),
        title: newItemTitle,
        description: newItemDescription,
        completed: false
      };
      setTasks([newTask, ...tasks]);
    } else if (modalType === 'habit') {
      const newHabit: Habit = {
        id: Date.now().toString(),
        title: newItemTitle,
        streak: 0,
        history: []
      };
      setHabits([...habits, newHabit]);
    } else if (modalType === 'goal') {
       // Handled in view
    } else if (modalType === 'event') {
      const newEvent: Event = {
        id: Date.now().toString(),
        title: newItemTitle,
        date: selectedDateForModal,
        time: newItemTime || '00:00',
        duration: newItemDuration,
        type: 'work'
      };
      setEvents([...events, newEvent].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
    }
    
    setNewItemTitle('');
    setNewItemDescription('');
    setNewItemTime('');
    setIsModalOpen(false);
  };

  const today = format(new Date(), 'd MMMM, EEEE', { locale: ru });
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: endOfWeek(weekStart, { weekStartsOn: 1 }) });
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="min-h-screen bg-[#0f0f11] text-foreground selection:bg-primary selection:text-white relative overflow-hidden font-sans">
      
      {/* Dynamic Background Orbs (Shared) */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/10 rounded-full blur-[120px] animate-pulse delay-1000" />
      </div>

      {/* Modal for New Item */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-[#27272a] w-full max-w-md p-6 rounded-3xl shadow-2xl ring-1 ring-white/10 animate-fade-in-up">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">
                {modalType === 'task' && 'Новая задача'}
                {modalType === 'task-detail' && 'Редактировать задачу'}
                {modalType === 'habit' && 'Новая привычка'}
                {modalType === 'event' && 'Событие'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleAddItem}>
              <input 
                autoFocus
                type="text" 
                placeholder={
                  modalType === 'task' ? "Что нужно сделать?" : 
                  modalType === 'habit' ? "Название привычки" : "Название события"
                } 
                value={newItemTitle}
                onChange={(e) => setNewItemTitle(e.target.value)}
                className="w-full bg-[#18181b] text-white p-4 rounded-xl border border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all mb-4 placeholder:text-zinc-500"
              />
              
              {(modalType === 'task' || modalType === 'task-detail') && (
                  <textarea
                    placeholder="Описание задачи..."
                    value={newItemDescription}
                    onChange={(e) => setNewItemDescription(e.target.value)}
                    className="w-full h-32 bg-[#18181b] text-white p-4 rounded-xl border border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all mb-4 placeholder:text-zinc-500 resize-none"
                  />
              )}

              {modalType === 'event' && (
                <div className="flex gap-4 mb-4">
                    <div className="flex-1">
                        <label className="text-xs text-zinc-500 mb-1 block">Начало</label>
                        <input 
                          type="time" 
                          value={newItemTime}
                          onChange={(e) => setNewItemTime(e.target.value)}
                          className="w-full bg-[#18181b] text-white p-4 rounded-xl border border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                        />
                    </div>
                    <div className="flex-1">
                        <label className="text-xs text-zinc-500 mb-1 block">Длительность</label>
                        <select
                            value={newItemDuration}
                            onChange={(e) => setNewItemDuration(Number(e.target.value))}
                            className="w-full bg-[#18181b] text-white p-4 rounded-xl border border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all appearance-none"
                        >
                            <option value={15}>15 мин</option>
                            <option value={30}>30 мин</option>
                            <option value={45}>45 мин</option>
                            <option value={60}>1 час</option>
                            <option value={90}>1.5 часа</option>
                            <option value={120}>2 часа</option>
                        </select>
                    </div>
                </div>
              )}
              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-zinc-400 hover:text-white transition-colors"
                >
                  Отмена
                </button>
                <button 
                  type="submit"
                  disabled={!newItemTitle.trim()}
                  className="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {modalType === 'task-detail' ? 'Сохранить' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === DASHBOARD VIEW === */}
      {activeView === 'dashboard' && (
        <div className="relative z-10 p-4 md:p-10 pb-24 md:pb-10">
          {/* Header */}
          <header className="mb-6 md:mb-10 flex items-end justify-between max-w-5xl mx-auto animate-fade-in-down">
            <div>
              <p className="text-zinc-400 text-xs md:text-sm font-medium uppercase tracking-widest mb-1">{today}</p>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white">Добрый вечер,<br/><span className="text-blue-500">Алекс</span></h1>
            </div>
            <button className="w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden border-2 border-zinc-700 hover:border-blue-500 transition-all duration-300 shadow-lg shadow-blue-500/10">
              <img 
                src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex&backgroundColor=b6e3f4" 
                alt="Avatar" 
                className="w-full h-full object-cover"
              />
            </button>
          </header>

          {/* Main Grid */}
          <main className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 max-w-5xl mx-auto">
            
            {/* FOCUS TILE */}
            <div 
              onClick={() => openModal('goal')}
              className="cursor-pointer col-span-1 md:col-span-12 bg-gradient-to-br from-indigo-600 to-violet-700 text-white p-6 md:p-8 rounded-3xl md:rounded-[2rem] shadow-2xl relative overflow-hidden group hover:scale-[1.01] transition-all duration-300 ring-1 ring-white/10"
            >
              <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-4 md:mb-6 opacity-90">
                    <Flame className="w-4 h-4 md:w-5 md:h-5 text-yellow-300 fill-yellow-300 animate-pulse" />
                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-indigo-100">Главная цель</span>
                  </div>
                  
                  {mainGoals.length > 0 ? (
                      <div className="flex flex-col gap-3 md:gap-4">
                          {mainGoals.map((goal, idx) => (
                             <div key={goal.id} className="flex items-center justify-between gap-3 md:gap-4 border-b border-white/10 pb-3 md:pb-4 last:border-0 last:pb-0">
                                <div className="flex items-center gap-3 md:gap-4">
                                    <span className="text-indigo-200 font-bold opacity-50 text-sm md:text-base">0{idx + 1}</span>
                                    <h2 className={`text-lg md:text-3xl font-bold leading-tight drop-shadow-md transition-all ${goal.completed ? 'opacity-50 line-through decoration-2 decoration-white/30' : ''}`}>
                                        {goal.title}
                                    </h2>
                                </div>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); toggleMainGoal(goal.id); }}
                                  className={`shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center border transition-all ${
                                    goal.completed 
                                      ? 'bg-white text-indigo-600 border-white' 
                                      : 'bg-white/10 border-white/30 text-white hover:bg-white hover:text-indigo-600'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5" />
                                </button>
                             </div>
                          ))}
                      </div>
                  ) : (
                      <h2 className="text-2xl md:text-4xl font-bold leading-tight text-white/50">Добавьте цель...</h2>
                  )}
              </div>
              <div className="absolute -right-20 -top-40 w-96 h-96 bg-purple-500 rounded-full blur-[100px] opacity-40 group-hover:opacity-60 transition-opacity duration-700" />
            </div>

            {/* TASKS TILE */}
            <div className="col-span-1 md:col-span-7 bg-[#5b5b61] hover:bg-[#6b6b71] p-6 md:p-8 rounded-3xl md:rounded-[2rem] border border-white/5 shadow-xl transition-all duration-300">
              <div className="flex items-center justify-between mb-6 md:mb-8">
                <h3 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
                  Задачи
                  <span className="text-xs md:text-sm font-normal text-white/70 bg-white/10 px-2 md:px-3 py-0.5 md:py-1 rounded-full border border-white/5">{tasks.filter(t => !t.completed).length}</span>
                </h3>
                <button 
                  onClick={() => openModal('task')}
                  className="bg-blue-600 text-white w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center hover:bg-blue-500 transition-all active:scale-90 shadow-lg shadow-blue-500/30"
                >
                  <Plus className="w-5 h-5 md:w-6 md:h-6" />
                </button>
              </div>
              
              <div className="space-y-3 md:space-y-4">
                {tasks.map(task => (
                  <div 
                    key={task.id}
                    onClick={() => openTaskDetail(task)}
                    className={`group flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl cursor-pointer transition-all duration-200 border border-transparent hover:border-white/10 hover:bg-white/5 ${task.completed ? 'opacity-40' : ''}`}
                  >
                    <div 
                        onClick={(e) => toggleTask(e, task.id)}
                        className={`w-5 h-5 md:w-6 md:h-6 rounded-full border-2 flex items-center justify-center transition-all ${task.completed ? 'bg-blue-500 border-blue-500' : 'border-zinc-300 group-hover:border-blue-500'}`}
                    >
                      {task.completed && <CheckCircle2 className="w-3 h-3 md:w-4 md:h-4 text-white" />}
                    </div>
                    <span className={`text-base md:text-lg flex-1 ${task.completed ? 'line-through text-zinc-300' : 'text-white font-medium'}`}>
                      {task.title}
                    </span>
                    <button 
                      onClick={(e) => deleteTask(e, task.id)}
                      className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-2 text-zinc-400 hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="col-span-1 md:col-span-5 flex flex-col gap-4 md:gap-6">
              
              {/* HABITS TILE */}
              <div className="bg-[#5b5b61] hover:bg-[#6b6b71] p-6 md:p-8 rounded-3xl md:rounded-[2rem] border border-white/5 shadow-xl flex-1 transition-all duration-300">
                <div className="flex items-center justify-between mb-4 md:mb-6">
                  <h3 className="text-lg md:text-xl font-bold text-white">Привычки</h3>
                  <button 
                    onClick={() => openModal('habit')}
                    className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all"
                  >
                    <Plus className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                </div>
                <div className="space-y-5">
                  {habits.map(habit => {
                    const isCompletedToday = habit.history.includes(format(new Date(), 'yyyy-MM-dd'));
                    return (
                        <div key={habit.id} className="flex items-center justify-between group">
                        <div className="flex items-center gap-4 flex-1">
                            <button 
                            onClick={() => toggleHabit(habit.id)}
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 flex-shrink-0 ${isCompletedToday ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-zinc-300 group-hover:bg-white/20'}`}
                            >
                            {isCompletedToday ? <CheckCircle2 className="w-6 h-6" /> : <div className="w-2 h-2 rounded-full bg-current" />}
                            </button>
                            <div className="flex-1 min-w-0">
                            <p className="text-white font-medium text-lg truncate">{habit.title}</p>
                            <div className="flex items-center gap-1 text-xs text-zinc-300 mt-1">
                                <Flame className={`w-3 h-3 ${habit.streak > 0 ? 'text-orange-500' : 'text-zinc-500'}`} />
                                <span>{habit.streak} дней</span>
                            </div>
                            </div>
                            <button 
                            onClick={(e) => deleteHabit(e, habit.id)}
                            className="opacity-0 group-hover:opacity-100 p-2 text-zinc-400 hover:text-red-400 transition-all"
                            >
                            <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                        </div>
                    );
                  })}
                </div>
              </div>

              {/* EVENTS MINI TILE (Top 3) */}
              <div 
                onClick={() => openModal('event')}
                className="cursor-pointer bg-[#5b5b61] p-6 rounded-[2rem] border border-white/5 relative overflow-hidden shadow-lg group hover:ring-1 hover:ring-blue-500/30 transition-all min-h-[160px]"
              >
                 <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500 blur-[60px] opacity-20 group-hover:opacity-30 transition-opacity" />
                 <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4">
                       <CalendarIcon className="w-4 h-4 text-blue-400" />
                       <span className="text-xs font-bold uppercase text-zinc-300 tracking-widest">Ближайшие события</span>
                    </div>
                    
                    <div className="space-y-3">
                        {events
                          .filter(e => new Date(e.date + 'T' + e.time) >= new Date())
                          .sort((a, b) => new Date(a.date + 'T' + a.time).getTime() - new Date(b.date + 'T' + b.time).getTime())
                          .slice(0, 3)
                          .map(event => {
                             // Calculate end time
                             const [hours, minutes] = event.time.split(':').map(Number);
                             const endDate = new Date();
                             endDate.setHours(hours, minutes + event.duration);
                             const endTimeStr = format(endDate, 'HH:mm');

                             return (
                                <div key={event.id} className="flex items-center gap-3">
                                    <div className="w-1 h-8 rounded-full bg-blue-500/50"></div>
                                    <div>
                                        <h4 className="text-sm font-bold text-white leading-tight">{event.title}</h4>
                                        <p className="text-xs text-zinc-400">{format(parseISO(event.date), 'd MMM', {locale: ru})} • {event.time} - {endTimeStr}</p>
                                    </div>
                                </div>
                             );
                          })}
                        {events.length === 0 && (
                           <div className="text-zinc-500 text-sm">Нет предстоящих событий</div>
                        )}
                    </div>
                 </div>
              </div>

            </div>
          </main>
        </div>
      )}

      {/* === GOAL VIEW === */}
      {activeView === 'goal' && (
        <div className="min-h-screen p-6 md:p-10 relative flex flex-col">
            <button 
                onClick={() => setActiveView('dashboard')} 
                className="self-start mb-8 flex items-center gap-2 text-zinc-400 hover:text-white transition-colors px-4 py-2 rounded-full hover:bg-white/5"
            >
              <ArrowLeft className="w-5 h-5" />
              Назад
            </button>
            
            <div className="w-full max-w-3xl mx-auto animate-fade-in-up">
              <div className="bg-[#27272a] p-8 md:p-12 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>
                
                <div className="flex items-center gap-3 mb-8">
                  <Flame className="w-8 h-8 text-yellow-300 fill-yellow-300" />
                  <h2 className="text-sm font-bold uppercase tracking-widest text-indigo-300">Главные цели</h2>
                </div>

                <div className="space-y-12">
                   {mainGoals.map((goal, index) => (
                      <div key={goal.id} className="relative">
                          <div className="flex items-center gap-4 mb-4">
                              <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm font-bold text-white/50">{index + 1}</span>
                              <input 
                                  type="text" 
                                  value={goal.title} 
                                  onChange={(e) => setMainGoals(mainGoals.map(g => g.id === goal.id ? { ...g, title: e.target.value } : g))} 
                                  placeholder={`Цель #${index + 1}`} 
                                  className="flex-1 bg-transparent text-2xl md:text-3xl font-bold text-white placeholder:text-zinc-600 outline-none border-b border-white/10 pb-2 focus:border-indigo-500 transition-colors"
                              />
                              <button 
                                onClick={() => toggleMainGoal(goal.id)}
                                className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${goal.completed ? 'bg-green-500 border-green-500 text-white' : 'border-zinc-500 text-zinc-500 hover:border-white hover:text-white'}`}
                              >
                                  <CheckCircle2 className="w-5 h-5" />
                              </button>
                          </div>
                          <textarea 
                              value={goal.notes} 
                              onChange={(e) => setMainGoals(mainGoals.map(g => g.id === goal.id ? { ...g, notes: e.target.value } : g))} 
                              placeholder="Заметки и прогресс..." 
                              className="w-full h-32 bg-[#18181b] text-zinc-200 p-4 rounded-2xl border border-white/5 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 outline-none resize-none text-base transition-all"
                          ></textarea>
                          {mainGoals.length > 1 && (
                              <button 
                                  onClick={() => setMainGoals(mainGoals.filter(g => g.id !== goal.id))}
                                  className="absolute -right-10 top-2 text-zinc-600 hover:text-red-500 transition-colors"
                              >
                                  <Trash2 className="w-5 h-5" />
                              </button>
                          )}
                      </div>
                   ))}
                   
                   {mainGoals.length < 3 && (
                       <button 
                          onClick={() => setMainGoals([...mainGoals, { id: Date.now().toString(), title: '', notes: '', completed: false }])}
                          className="w-full py-4 rounded-2xl border border-dashed border-white/20 text-zinc-400 hover:text-white hover:border-white/40 transition-all flex items-center justify-center gap-2"
                       >
                           <Plus className="w-5 h-5" />
                           Добавить цель
                       </button>
                   )}
                </div>
              </div>
            </div>
        </div>
      )}

      {/* === CALENDAR VIEW === */}
      {activeView === 'calendar' && (
         <div className="h-screen flex flex-col bg-[#0f0f11]">
            <div className="p-4 border-b border-white/10 flex items-center gap-4 bg-[#18181b] z-20">
               <button 
                  onClick={() => setActiveView('dashboard')}
                  className="p-2 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
               >
                  <ArrowLeft className="w-5 h-5" />
               </button>
               <h2 className="text-xl font-bold text-white">Календарь</h2>
            </div>
            
            <div className="flex-1 flex flex-col overflow-hidden relative">
               {/* Days Header */}
               <div className="grid grid-cols-8 border-b border-white/10 bg-[#18181b] z-10">
                  <div className="p-4 border-r border-white/10 text-zinc-500 text-xs text-center pt-8">GMT+3</div>
                  {weekDays.map(day => (
                     <div key={day.toString()} className={`p-4 text-center border-r border-white/10 ${isSameDay(day, new Date()) ? 'bg-blue-900/10' : ''}`}>
                        <div className="text-zinc-400 text-xs uppercase mb-1">{format(day, 'EEE', { locale: ru })}</div>
                        <div className={`text-xl font-bold ${isSameDay(day, new Date()) ? 'text-blue-400' : 'text-white'}`}>{format(day, 'd')}</div>
                     </div>
                  ))}
               </div>

               {/* Time Grid (Scrollable) */}
               <div className="flex-1 overflow-y-auto custom-scrollbar">
                  {hours.map(hour => (
                     <div key={hour} className="grid grid-cols-8 h-20 border-b border-white/5 relative">
                        {/* Time Label */}
                        <div className="p-2 text-xs text-zinc-500 text-right pr-4 border-r border-white/10 relative">
                           <span className="relative -top-3">{hour.toString().padStart(2, '0')}:00</span>
                        </div>
                        
                        {/* Days Columns */}
                        {weekDays.map(day => {
                           const dayStr = format(day, 'yyyy-MM-dd');
                           // Filter events for this day and hour
                           const dayEvents = events.filter(e => e.date === dayStr && parseInt(e.time.split(':')[0]) === hour);
                           
                           return (
                              <div 
                                 key={day.toString()} 
                                 className="border-r border-white/10 relative group hover:bg-white/[0.02] transition-colors"
                              >
                                 {/* Click areas for 00 and 30 minutes */}
                                 <div 
                                    className="absolute top-0 left-0 w-full h-1/2 cursor-pointer z-0 hover:bg-white/5"
                                    onClick={() => openModal('event', dayStr, `${hour.toString().padStart(2, '0')}:00`)}
                                    title="Добавить событие"
                                 />
                                 <div 
                                    className="absolute bottom-0 left-0 w-full h-1/2 border-t border-white/5 cursor-pointer z-0 hover:bg-white/5"
                                    onClick={() => openModal('event', dayStr, `${hour.toString().padStart(2, '0')}:30`)}
                                    title="Добавить событие"
                                 />

                                 {/* Events Rendering */}
                                 {dayEvents.map(event => {
                                     const startMinutes = parseInt(event.time.split(':')[1]);
                                     
                                     // Calculate top position percentage within the hour slot (60 mins = 100% height)
                                     const topPercent = (startMinutes / 60) * 100;
                                     
                                     // Calculate height based on duration (60 mins = 100% of slot height, which is 5rem/80px)
                                     // We use absolute pixel height relative to the slot.
                                     // 1 hour slot = 5rem (h-20).
                                     const heightRem = (event.duration / 60) * 5;
                                     
                                     return (
                                        <div 
                                           key={event.id} 
                                           className="absolute inset-x-1 bg-blue-600 border border-blue-400/50 text-white text-[10px] p-1 rounded-md overflow-hidden z-10 shadow-sm cursor-pointer hover:scale-[1.02] transition-transform group/event" 
                                           style={{ 
                                               top: `${topPercent}%`, 
                                               height: `${heightRem}rem`,
                                               minHeight: '1.5rem',
                                               zIndex: 20
                                           }}
                                        >
                                           <div className="flex justify-between items-start gap-1">
                                                <div className="font-bold truncate flex-1">{event.title}</div>
                                                <button 
                                                    onClick={(e) => deleteEvent(e, event.id)}
                                                    className="opacity-0 group-hover/event:opacity-100 text-blue-200 hover:text-white transition-opacity"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                           </div>
                                           <div className="opacity-80 truncate">{event.time} ({event.duration}м)</div>
                                        </div>
                                     );
                                 })}
                              </div>
                           );
                        })}
                     </div>
                  ))}
               </div>
            </div>
         </div>
      )}
    </div>
  );
}

export default App;