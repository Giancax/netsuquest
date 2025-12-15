import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Task } from '../types';

interface CalendarWidgetProps {
  tasks: Task[];
  sharedTasks: Task[];
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ tasks, sharedTasks }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // Helper to get days in month
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay(); // 0 = Sunday

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  
  const daysInMonth = getDaysInMonth(year, month);
  const startDay = getFirstDayOfMonth(year, month);
  
  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Combine tasks for display
  const allTasks = [...tasks, ...sharedTasks];

  const getTasksForDay = (day: number) => {
    return allTasks.filter(t => {
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate);
      return d.getDate() === day && d.getMonth() === month && d.getFullYear() === year;
    });
  };

  const renderCalendarGrid = (compact: boolean) => {
    const grid = [];
    // Empty cells for offset
    for (let i = 0; i < startDay; i++) {
      grid.push(<div key={`empty-${i}`} className="text-transparent">0</div>);
    }
    
    // Days
    for (let day = 1; day <= daysInMonth; day++) {
      const dayTasks = getTasksForDay(day);
      const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
      const hasTasks = dayTasks.length > 0;
      const hasUrgent = dayTasks.some(t => !t.completed);

      grid.push(
        <div 
          key={day}
          onClick={(e) => {
             if (isExpanded) {
                 e.stopPropagation();
                 setSelectedDay(day);
             }
          }}
          className={`
            relative flex flex-col items-center justify-center rounded-lg transition-colors
            ${compact ? 'h-8 text-xs' : 'h-16 md:h-24 text-sm border border-slate-700/50 hover:bg-slate-800/80 cursor-pointer'}
            ${isToday ? 'bg-indigo-900/50 text-indigo-300 font-bold border border-indigo-500/50' : 'text-slate-300'}
            ${selectedDay === day && isExpanded ? 'ring-2 ring-indigo-400 bg-slate-800' : ''}
          `}
        >
          <span>{day}</span>
          
          {/* Dots indicators */}
          {hasTasks && (
            <div className="flex gap-1 mt-1">
               {dayTasks.filter(t => t.isShared).length > 0 && <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>}
               {dayTasks.filter(t => !t.isShared).length > 0 && <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>}
            </div>
          )}
          
          {/* Expanded view task preview text (desktop only) */}
          {isExpanded && !compact && dayTasks.length > 0 && (
             <div className="hidden md:block w-full px-1 mt-1">
                 {dayTasks.slice(0, 2).map(t => (
                     <div key={t.id} className={`text-[9px] truncate rounded px-1 mb-0.5 ${t.completed ? 'line-through opacity-50' : ''} ${t.isShared ? 'bg-purple-900/30 text-purple-200' : 'bg-blue-900/30 text-blue-200'}`}>
                         {t.title}
                     </div>
                 ))}
                 {dayTasks.length > 2 && <div className="text-[8px] text-center text-slate-500">+{dayTasks.length - 2} más</div>}
             </div>
          )}
        </div>
      );
    }
    return grid;
  };

  // Compact View (Widget)
  if (!isExpanded) {
    return (
      <div 
        onClick={() => setIsExpanded(true)}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl cursor-pointer hover:border-indigo-500 hover:shadow-indigo-500/10 transition-all group"
      >
        <div className="flex justify-between items-center mb-4">
           <h2 className="text-2xl font-bold flex items-center gap-2">
            <span className="text-indigo-500">📅</span> Cronograma
           </h2>
           <span className="text-xs text-slate-500 group-hover:text-indigo-400 transition-colors">Click para expandir ↗</span>
        </div>
        
        <div className="flex items-center justify-between mb-2 text-slate-400 text-sm font-medium">
            <button onClick={handlePrevMonth} className="hover:text-white px-2">←</button>
            <span>{monthNames[month]} {year}</span>
            <button onClick={handleNextMonth} className="hover:text-white px-2">→</button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500 mb-1">
          <div>D</div><div>L</div><div>M</div><div>M</div><div>J</div><div>V</div><div>S</div>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {renderCalendarGrid(true)}
        </div>
        
        {/* Next deadline summary */}
        <div className="mt-4 pt-3 border-t border-slate-800">
           <div className="text-xs text-slate-400 mb-1">Próximo Vencimiento:</div>
           {(() => {
               const nextTask = allTasks
                .filter(t => !t.completed && t.dueDate && t.dueDate > Date.now())
                .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0))[0];
               
               if (!nextTask) return <div className="text-sm text-slate-500 italic">No hay tareas pendientes próximas.</div>;
               
               return (
                   <div className="flex items-center gap-2 text-sm text-slate-200">
                       <span className={`w-2 h-2 rounded-full ${nextTask.isShared ? 'bg-purple-500' : 'bg-blue-500'}`}></span>
                       <span className="truncate">{nextTask.title}</span>
                       <span className="text-xs text-slate-500 whitespace-nowrap">{new Date(nextTask.dueDate!).toLocaleDateString()}</span>
                   </div>
               )
           })()}
        </div>
      </div>
    );
  }

  // Expanded View (Modal) - USANDO PORTAL
  return createPortal(
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-fade-in p-4" onClick={() => setIsExpanded(false)}>
         <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
             {/* Header */}
             <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
                 <h2 className="text-2xl font-bold text-white flex items-center gap-2">📅 Calendario Operativo</h2>
                 <div className="flex items-center gap-4">
                     <div className="flex items-center gap-2 bg-slate-900 rounded-lg p-1 border border-slate-700">
                         <button onClick={handlePrevMonth} className="hover:bg-slate-800 p-2 rounded text-slate-300">←</button>
                         <span className="w-32 text-center font-bold">{monthNames[month]} {year}</span>
                         <button onClick={handleNextMonth} className="hover:bg-slate-800 p-2 rounded text-slate-300">→</button>
                     </div>
                     <button onClick={() => setIsExpanded(false)} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg">Cerrar</button>
                 </div>
             </div>

             <div className="flex flex-1 min-h-0">
                 {/* Main Calendar Grid */}
                 <div className="flex-1 p-4 overflow-y-auto">
                     <div className="grid grid-cols-7 gap-2 text-center font-bold text-slate-400 mb-2">
                        <div>Dom</div><div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div>
                     </div>
                     <div className="grid grid-cols-7 gap-2 h-full auto-rows-fr">
                        {renderCalendarGrid(false)}
                     </div>
                 </div>

                 {/* Side Panel for Selected Day */}
                 <div className="w-80 bg-slate-800/30 border-l border-slate-800 p-4 overflow-y-auto">
                     <h3 className="text-lg font-bold text-indigo-400 mb-4">
                         {selectedDay ? `${selectedDay} de ${monthNames[month]}` : 'Selecciona un día'}
                     </h3>
                     
                     {selectedDay ? (
                         <div className="space-y-3">
                             {getTasksForDay(selectedDay).length === 0 ? (
                                 <p className="text-slate-500 italic">No hay eventos para este día.</p>
                             ) : (
                                 getTasksForDay(selectedDay).map(t => (
                                     <div key={t.id} className={`p-3 rounded-lg border ${t.completed ? 'opacity-60 bg-slate-800 border-slate-700' : 'bg-slate-800 border-slate-600'}`}>
                                         <div className="flex items-start gap-2">
                                             <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${t.isShared ? 'bg-purple-500' : 'bg-blue-500'}`}></div>
                                             <div>
                                                 <p className={`text-sm font-medium ${t.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>{t.title}</p>
                                                 <p className="text-xs text-slate-500 mt-1">{t.isShared ? 'Misión Global' : 'Misión Personal'}</p>
                                             </div>
                                         </div>
                                     </div>
                                 ))
                             )}
                         </div>
                     ) : (
                         <div className="text-slate-500 text-sm">
                             Haz clic en un día del calendario para ver las tareas detalladas.
                         </div>
                     )}
                     
                     <div className="mt-8 pt-4 border-t border-slate-700/50">
                         <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Leyenda</h4>
                         <div className="flex items-center gap-2 mb-1">
                             <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                             <span className="text-sm text-slate-300">Global / Equipo</span>
                         </div>
                         <div className="flex items-center gap-2">
                             <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                             <span className="text-sm text-slate-300">Personal / Asignada</span>
                         </div>
                     </div>
                 </div>
             </div>
         </div>
      </div>,
      document.body
  );
};