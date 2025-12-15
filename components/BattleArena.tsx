import React, { useState, useEffect } from 'react';
import { User, Monster, Skill, MonsterType, MonsterStage } from '../types';
import { Button } from './Button';

interface BattleArenaProps {
    user: User;
    opponent?: Monster; // If provided, PvP. Else Random PvE.
    onBattleEnd: (win: boolean, rewards: { xp: number, gold: number }) => void;
    onClose: () => void;
}

const ELEMENT_COLORS: Record<MonsterType, string> = {
    [MonsterType.FIRE]: 'text-red-500',
    [MonsterType.WATER]: 'text-blue-500',
    [MonsterType.PLANT]: 'text-green-500',
    [MonsterType.ELECTRIC]: 'text-yellow-400',
    [MonsterType.SHADOW]: 'text-purple-500',
    [MonsterType.OFFICE]: 'text-slate-400',
    [MonsterType.DATA]: 'text-cyan-400',
};

const DEFAULT_SKILLS: Skill[] = [
    { id: 'atk_basic', name: 'Golpe', type: 'ATTACK', power: 10, cost: 0, unlockLevel: 1, animation: 'attack-right' },
    { id: 'atk_strong', name: 'Smash', type: 'ATTACK', power: 25, cost: 2, unlockLevel: 5, animation: 'attack-right' },
    { id: 'heal_basic', name: 'Reinicio', type: 'HEAL', power: 30, cost: 3, unlockLevel: 3, animation: 'heal' },
];

export const BattleArena: React.FC<BattleArenaProps> = ({ user, opponent, onBattleEnd, onClose }) => {
    // Battle State
    const playerMonster = user.team.find(m => m.id === user.activeMonsterId) || user.team[0];
    const [enemy, setEnemy] = useState<Monster | null>(null);
    
    const [playerHp, setPlayerHp] = useState(0);
    const [enemyHp, setEnemyHp] = useState(0);
    const [turn, setTurn] = useState<'PLAYER' | 'ENEMY' | 'END'>('PLAYER');
    const [logs, setLogs] = useState<string[]>([]);
    
    // Animations
    const [playerAnim, setPlayerAnim] = useState('');
    const [enemyAnim, setEnemyAnim] = useState('');

    useEffect(() => {
        // Initialize Battle
        const pMaxHp = playerMonster.stats.maxHp;
        setPlayerHp(pMaxHp);

        if (opponent) {
            setEnemy(opponent);
            setEnemyHp(opponent.stats.maxHp);
            addLog(`⚔️ ¡Desafío PvP contra ${opponent.name}!`);
        } else {
            // Generate Random Enemy
            const lvl = playerMonster.level;
            const wildMonster: Monster = {
                id: 'wild_' + Date.now(),
                name: 'Bug Salvaje',
                type: MonsterType.SHADOW,
                stage: MonsterStage.BABY,
                level: lvl,
                currentXp: 0, 
                xpToNextLevel: 100,
                stats: {
                    hp: 0,
                    maxHp: 40 + (lvl * 10),
                    attack: 8 + (lvl * 2),
                    defense: 5 + lvl,
                    speed: 10
                },
                skills: [], activeSkills: [], equippedAccessories: [],
                imageBase64: null, lore: '', mood: 'Agresivo'
            };
            // Ensure wild monster has full HP
            wildMonster.stats.hp = wildMonster.stats.maxHp;
            
            setEnemy(wildMonster);
            setEnemyHp(wildMonster.stats.maxHp);
            addLog(`⚔️ ¡Un ${wildMonster.name} Nvl ${lvl} salvaje apareció!`);
        }
    }, []);

    const addLog = (msg: string) => {
        setLogs(prev => [msg, ...prev].slice(0, 5));
    };

    const handleAttack = async (skill: Skill) => {
        if (turn !== 'PLAYER' || !enemy) return;

        // 1. Player Attack
        setPlayerAnim(skill.animation === 'heal' ? 'animate-pulse text-green-400' : 'animate-attack-right');
        
        let dmg = 0;
        if (skill.type === 'ATTACK') {
            const rawDmg = (playerMonster.stats.attack * 0.5) + skill.power;
            dmg = Math.floor(rawDmg - (enemy.stats.defense * 0.2));
            if (dmg < 1) dmg = 1;
            
            setTimeout(() => setEnemyAnim('animate-damage animate-shake'), 300);
            
            setEnemyHp(prev => Math.max(0, prev - dmg));
            addLog(`👉 ${playerMonster.name} usó ${skill.name}. ${dmg} daño!`);
        } else if (skill.type === 'HEAL') {
            const heal = skill.power + (playerMonster.stats.maxHp * 0.1);
            setPlayerHp(prev => Math.min(playerMonster.stats.maxHp, prev + heal));
            addLog(`💚 ${playerMonster.name} recuperó ${Math.floor(heal)} HP.`);
        }

        setTimeout(() => {
            setPlayerAnim('');
            setEnemyAnim('');
            
            if (enemyHp - dmg <= 0 && skill.type === 'ATTACK') {
                endBattle(true);
            } else {
                setTurn('ENEMY');
                setTimeout(enemyTurn, 1000);
            }
        }, 1000);
    };

    const enemyTurn = () => {
        if (!enemy) return;

        setEnemyAnim('animate-attack-left');
        
        // Simple AI: Basic Attack
        const dmg = Math.floor((enemy.stats.attack * 0.6) - (playerMonster.stats.defense * 0.2));
        const finalDmg = Math.max(1, dmg);

        setTimeout(() => setPlayerAnim('animate-damage animate-shake'), 300);
        
        setPlayerHp(prev => Math.max(0, prev - finalDmg));
        addLog(`👹 ${enemy.name} ataca! ${finalDmg} daño.`);

        setTimeout(() => {
            setEnemyAnim('');
            setPlayerAnim('');
            
            if (playerHp - finalDmg <= 0) {
                endBattle(false);
            } else {
                setTurn('PLAYER');
            }
        }, 1000);
    };

    const endBattle = (win: boolean) => {
        setTurn('END');
        if (win) {
            addLog("🏆 ¡Victoria!");
            const xp = 50 + (playerMonster.level * 10);
            const gold = 20 + (playerMonster.level * 5);
            setTimeout(() => onBattleEnd(true, { xp, gold }), 1500);
        } else {
            addLog("💀 Derrota...");
            setTimeout(() => onBattleEnd(false, { xp: 10, gold: 0 }), 1500);
        }
    };

    if (!enemy) return <div>Cargando arena...</div>;

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
            <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[80vh]">
                {/* Header */}
                <div className="bg-slate-800 p-4 flex justify-between items-center border-b border-slate-700">
                    <h2 className="font-bold text-xl text-red-500">Arena de Batalla</h2>
                    <Button onClick={onClose} variant="ghost" className="!p-1">Abandonar</Button>
                </div>

                {/* Battle View */}
                <div className="flex-1 relative bg-[url('https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?q=80&w=2574&auto=format&fit=crop')] bg-cover bg-center">
                    <div className="absolute inset-0 bg-slate-900/70"></div>
                    
                    {/* Enemy Area (Top Right) */}
                    <div className="absolute top-10 right-10 flex flex-col items-end">
                        <div className="bg-slate-800/80 p-2 rounded-lg mb-2 border border-slate-600 w-48">
                            <div className="flex justify-between text-sm font-bold text-white">
                                <span>{enemy.name}</span>
                                <span>Lvl {enemy.level}</span>
                            </div>
                            <div className="w-full bg-slate-700 h-2 rounded-full mt-1">
                                <div className="bg-red-500 h-full rounded-full transition-all duration-500" style={{width: `${(enemyHp / enemy.stats.maxHp) * 100}%`}}></div>
                            </div>
                        </div>
                        <div className={`w-32 h-32 ${enemyAnim} transition-transform`}>
                             {/* Placeholder or generated image */}
                             <div className="w-full h-full bg-red-900/50 rounded-full flex items-center justify-center text-4xl border-4 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.5)]">
                                 👹
                             </div>
                        </div>
                    </div>

                    {/* Player Area (Bottom Left) */}
                    <div className="absolute bottom-10 left-10 flex flex-col items-start">
                        <div className={`w-32 h-32 ${playerAnim} transition-transform mb-2`}>
                            {playerMonster.imageBase64 ? (
                                <img src={`data:image/png;base64,${playerMonster.imageBase64}`} className="w-full h-full object-cover rounded-full border-4 border-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.5)]" />
                            ) : (
                                <div className="w-full h-full bg-indigo-900/50 rounded-full flex items-center justify-center text-4xl border-4 border-indigo-500">
                                    👾
                                </div>
                            )}
                        </div>
                        <div className="bg-slate-800/80 p-2 rounded-lg border border-slate-600 w-48">
                            <div className="flex justify-between text-sm font-bold text-white">
                                <span>{playerMonster.name}</span>
                                <span className={ELEMENT_COLORS[playerMonster.type]}>{playerHp}/{playerMonster.stats.maxHp}</span>
                            </div>
                            <div className="w-full bg-slate-700 h-2 rounded-full mt-1">
                                <div className="bg-green-500 h-full rounded-full transition-all duration-500" style={{width: `${(playerHp / playerMonster.stats.maxHp) * 100}%`}}></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Controls & Logs */}
                <div className="h-48 bg-slate-800 border-t border-slate-700 flex">
                    <div className="w-1/3 p-4 border-r border-slate-700 overflow-y-auto font-mono text-xs text-slate-300 space-y-1">
                        {logs.map((log, i) => <div key={i}>{log}</div>)}
                    </div>
                    
                    <div className="w-2/3 p-4 grid grid-cols-2 gap-2">
                         {turn === 'PLAYER' ? (
                             <>
                                {DEFAULT_SKILLS.map(skill => (
                                    <button
                                        key={skill.id}
                                        onClick={() => handleAttack(skill)}
                                        disabled={skill.unlockLevel > playerMonster.level}
                                        className={`p-3 rounded-lg font-bold text-left transition-colors border ${
                                            skill.type === 'HEAL' 
                                            ? 'bg-emerald-900/50 border-emerald-700 hover:bg-emerald-800 text-emerald-200' 
                                            : 'bg-indigo-900/50 border-indigo-700 hover:bg-indigo-800 text-indigo-200'
                                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                                    >
                                        <div className="flex justify-between">
                                            <span>{skill.name}</span>
                                            <span className="text-xs opacity-70">{skill.type === 'ATTACK' ? `Pwr ${skill.power}` : 'Heal'}</span>
                                        </div>
                                        {skill.unlockLevel > playerMonster.level && <div className="text-xs text-red-400">Nvl {skill.unlockLevel}</div>}
                                    </button>
                                ))}
                             </>
                         ) : (
                             <div className="col-span-2 flex items-center justify-center text-slate-400 italic">
                                 {turn === 'ENEMY' ? 'Turno del oponente...' : 'Batalla finalizada'}
                             </div>
                         )}
                    </div>
                </div>
            </div>
        </div>
    );
};