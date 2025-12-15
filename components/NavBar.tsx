import React from 'react';
import { AppView, OfficeRole, User } from '../types';

interface NavBarProps {
    currentView: AppView;
    onNavigate: (view: AppView) => void;
    user: User;
}

export const NavBar: React.FC<NavBarProps> = ({ currentView, onNavigate, user }) => {
    const isAdmin = user.role === OfficeRole.SYSADMIN;

    const navItems = [
        { id: AppView.DASHBOARD, label: 'Base', icon: '🏰' },
        { id: AppView.TASKS, label: 'Misiones', icon: '📜' },
        { id: AppView.TEAM, label: 'Laboratorio', icon: '🧬' }, // Renamed to Lab logic
        { id: AppView.ALL_TEAM, label: 'Equipo', icon: '👥' }, // New Team View
        { id: AppView.MAIL, label: 'Buzón', icon: '📨' },
    ];

    if (isAdmin) {
        navItems.push({ id: AppView.ADMIN_PANEL, label: 'Admin', icon: '⚙️' });
    }

    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4">
            <div className="glass-panel rounded-2xl p-2 flex justify-around items-center shadow-2xl border border-white/10 relative">
                {/* Glow effect behind active item */}
                <div className="absolute inset-0 rounded-2xl bg-indigo-500/5 pointer-events-none"></div>

                {navItems.map((item) => {
                    const isActive = currentView === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => onNavigate(item.id)}
                            className={`
                                relative flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300 w-14 h-14 md:w-16 md:h-16
                                ${isActive ? 'bg-indigo-600 -translate-y-4 shadow-[0_10px_20px_rgba(79,70,229,0.5)] scale-110 border border-indigo-400' : 'hover:bg-white/5 text-slate-400'}
                            `}
                        >
                            <span className={`text-xl md:text-2xl mb-0.5 filter ${isActive ? 'drop-shadow-md' : 'grayscale opacity-70'}`}>
                                {item.icon}
                            </span>
                            <span className={`text-[9px] md:text-[10px] font-bold uppercase ${isActive ? 'text-white' : 'text-slate-500'}`}>
                                {item.label}
                            </span>
                            
                            {/* Active Indicator Dot */}
                            {isActive && (
                                <span className="absolute -bottom-2 w-1 h-1 bg-indigo-300 rounded-full shadow-[0_0_5px_rgba(255,255,255,0.8)]"></span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};