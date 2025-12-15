import React, { useState } from 'react';
import { User, OfficeRole } from '../types';
import { Button } from './Button';
import { Glossary } from './Glossary';

interface HeaderProps {
  user: User;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  const [showGlossary, setShowGlossary] = useState(false);
  const isAdmin = user.role === OfficeRole.SYSADMIN;
  const xpPercentage = Math.min(100, (user.currentXp / user.xpToNextLevel) * 100);

  return (
    <>
    <div className="sticky top-0 z-50 px-2 pt-2 md:px-4 md:pt-4">
        <div className="max-w-7xl mx-auto glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-4 relative overflow-hidden">
            {/* Background Accent */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500 opacity-50"></div>

            {/* User Info Section */}
            <div className="flex items-center gap-3 min-w-[200px]">
                <div className="w-12 h-12 bg-slate-800 rounded-lg flex items-center justify-center border border-slate-600 shadow-inner font-bold text-2xl relative">
                    {user.username.charAt(0).toUpperCase()}
                    <div className="absolute -bottom-1 -right-1 bg-indigo-600 text-[10px] px-1.5 rounded-full border border-slate-900">
                        Lvl {user.level}
                    </div>
                </div>
                <div className="flex flex-col">
                    <span className="font-bold text-white leading-none tracking-wide">{user.username}</span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider mt-1">{user.role}</span>
                </div>
            </div>

            {/* HUD Stats (XP & Gold) */}
            <div className="flex-1 flex items-center justify-center gap-6 px-2 md:px-8">
                {/* XP Bar */}
                <div className="flex-1 max-w-md flex flex-col gap-1 group cursor-default" title={`${user.currentXp} / ${user.xpToNextLevel} XP`}>
                    <div className="flex justify-between text-[10px] font-bold text-indigo-300 uppercase tracking-wider">
                        <span>Experiencia</span>
                        <span>{Math.floor(xpPercentage)}%</span>
                    </div>
                    <div className="h-3 bg-slate-900/80 rounded-full border border-slate-700/50 overflow-hidden relative shadow-inner">
                        <div 
                            className="h-full bg-gradient-to-r from-indigo-600 to-purple-500 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                            style={{ width: `${xpPercentage}%` }}
                        ></div>
                        {/* Grid lines over bar */}
                        <div className="absolute inset-0 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAIklEQVQIW2NkQAKrVq36zwjjgzhhZWGMYAEYB8RmROaABADeOQ8CXl/xfgAAAABJRU5ErkJggg==')] opacity-20"></div>
                    </div>
                </div>

                {/* Gold Display */}
                <div className="flex items-center gap-2 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-amber-500/20 shadow-lg">
                    <span className="text-xl filter drop-shadow-[0_0_3px_rgba(245,158,11,0.5)]">💰</span>
                    <span className="font-mono font-bold text-amber-400 text-lg">{user.gold.toLocaleString()}</span>
                </div>
            </div>

            {/* System Actions */}
            <div className="flex items-center gap-2">
                 <Button variant="ghost" onClick={() => setShowGlossary(true)} className="!p-2 text-indigo-400 hover:text-white border border-indigo-500/30" title="Glosario">
                    ?
                 </Button>
                 <Button variant="ghost" onClick={onLogout} className="!p-2 text-slate-400 hover:text-white">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                 </Button>
            </div>
        </div>
    </div>
    {showGlossary && <Glossary onClose={() => setShowGlossary(false)} />}
    </>
  );
};