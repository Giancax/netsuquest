import React, { useEffect, useMemo, useState } from 'react';
import { Task, TaskDifficulty } from '../types';
import { Button } from './Button';

interface TaskCardProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, newTitle: string, newDesc: string) => void;
}

const DIFFICULTY_COLORS: Record<TaskDifficulty, string> = {
    [TaskDifficulty.EASY]: 'border-emerald-500/50 bg-emerald-900/10 text-emerald-400',
    [TaskDifficulty.NORMAL]: 'border-blue-500/50 bg-blue-900/10 text-blue-400',
    [TaskDifficulty.HARD]: 'border-amber-500/50 bg-amber-900/10 text-amber-400',
    [TaskDifficulty.HARDCORE]: 'border-red-500/50 bg-red-900/10 text-red-400',
};

export const TaskCard: React.FC<TaskCardProps> = ({ task, onToggle, onDelete, onEdit }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDesc, setEditDesc] = useState(task.description);

  useEffect(() => {
    setEditTitle(task.title);
    setEditDesc(task.description);
  }, [task.title, task.description]);

  const diffColor = DIFFICULTY_COLORS[task.difficulty];

  const formattedDueDate = useMemo(() => {
    return task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '';
  }, [task.dueDate]);

  const handleSave = () => {
    const trimmedTitle = editTitle.trim();
    if (trimmedTitle) {
      onEdit(task.id, trimmedTitle, editDesc.trim());
      setIsEditing(false);
    }
  };

  return (
    <div className={`relative group transition-all duration-300 ${task.completed ? 'opacity-50 grayscale' : 'hover:scale-[1.01]'}`}>

        {/* Holographic Card Container */}
        <div className={`glass-card p-4 rounded-xl border-l-4 ${task.completed ? 'border-l-slate-600' : diffColor.split(' ')[0]} relative overflow-hidden`}>

            {/* Tech Background Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none"></div>

            <div className="relative z-10 flex gap-4 items-start">

                {/* Interactive Checkbox */}
                <button
                    onClick={() => onToggle(task.id)}
                    className={`mt-1 w-6 h-6 rounded flex items-center justify-center border-2 transition-all duration-300 shrink-0 ${
                        task.completed
                        ? 'bg-emerald-500 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : 'bg-slate-900/50 border-slate-600 hover:border-indigo-400'
                    }`}
                >
                    {task.completed && <span className="text-white font-bold text-xs">✓</span>}
                </button>

                <div className="flex-1 min-w-0">
                    {isEditing ? (
                        <div className="flex flex-col gap-2">
                            <input
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full bg-slate-900/80 border border-indigo-500/50 rounded px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                placeholder="Título"
                            />
                            <textarea
                                value={editDesc}
                                onChange={(e) => setEditDesc(e.target.value)}
                                className="w-full bg-slate-900/80 border border-slate-600 rounded px-3 py-2 text-white text-xs resize-none h-20 focus:outline-none"
                                placeholder="Descripción técnica"
                            />
                            <div className="flex gap-2 justify-end">
                                <Button className="!py-1 !px-3 !text-xs" onClick={handleSave}>Guardar</Button>
                                <Button variant="ghost" className="!py-1 !px-3 !text-xs" onClick={() => setIsEditing(false)}>Cancelar</Button>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <div className="flex justify-between items-start gap-2">
                                <h3 className={`font-bold text-base leading-tight ${task.completed ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                                    {task.title}
                                </h3>
                                <div className="flex gap-2 shrink-0">
                                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${diffColor}`}>
                                        {task.difficulty}
                                    </span>
                                    {/* Edit/Delete Buttons */}
                                    {!task.completed && (
                                        <>
                                            <button onClick={() => setIsEditing(true)} className="text-slate-500 hover:text-indigo-400 transition-colors">✏️</button>
                                            <button onClick={() => onDelete(task.id)} className="text-slate-500 hover:text-red-400 transition-colors">🗑️</button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* RPG Intro */}
                            {task.rpgIntro && (
                                <p className="text-xs text-indigo-300 italic mt-1 font-serif">"{task.rpgIntro}"</p>
                            )}

                            {/* Original Description */}
                            <div className="mt-2 bg-slate-900/50 p-2 rounded border border-slate-700/50">
                                <p className="text-xs text-slate-400 font-mono">{task.description}</p>
                            </div>

                            <div className="flex items-center gap-3 mt-3 text-xs font-mono text-slate-500">
                                <span className="flex items-center gap-1 text-indigo-300">
                                    <span>✨</span> +{task.xpReward} XP
                                </span>
                                <span className="flex items-center gap-1 text-amber-300">
                                    <span>💰</span> +{task.goldReward} G
                                </span>
                                {formattedDueDate && (
                                    <span className="flex items-center gap-1">
                                        <span>⏳</span> {formattedDueDate}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};
