import React, { useState, useEffect, useRef } from 'react';
import { User, Task, Monster, MonsterType, AppView, OfficeRole, RankTitle, MonsterStage, TaskDifficulty, Badge, Message, Item } from './types';
import { generateMonsterImage, generateMonsterLore, gamifyTaskDescription } from './services/geminiService';
import { persistenceService } from './services/persistenceService';
import { notificationService } from './services/notificationService';
import { Header } from './components/Header';
import { NavBar } from './components/NavBar';
import { Button } from './components/Button';
import { TaskCard } from './components/TaskCard';
import { Shop } from './components/Shop';
import { BattleArena } from './components/BattleArena';
import { CalendarWidget } from './components/CalendarWidget';

// Utility: XP Curve (Exponential 20% harder each level)
const getXpForNextLevel = (level: number) => Math.floor(100 * Math.pow(1.2, level - 1));

// Roles that can see operational details
const isManager = (role: OfficeRole) => [OfficeRole.IT_SUB_MANAGER, OfficeRole.MANAGEMENT, OfficeRole.SYSADMIN, OfficeRole.IT_OPERATIONS_LEAD].includes(role);

// Roles that can EDIT users (Admin features)
const canManageUsers = (role: OfficeRole) => [OfficeRole.IT_SUB_MANAGER, OfficeRole.MANAGEMENT, OfficeRole.SYSADMIN].includes(role);

// Difficulty Rewards Multiplier
const DIFFICULTY_MULTIPLIER: Record<TaskDifficulty, { xp: number, gold: number }> = {
    [TaskDifficulty.EASY]: { xp: 1, gold: 1 },
    [TaskDifficulty.NORMAL]: { xp: 1.5, gold: 1.5 },
    [TaskDifficulty.HARD]: { xp: 2.5, gold: 3 },
    [TaskDifficulty.HARDCORE]: { xp: 5, gold: 10 }
};

const BASE_REWARDS = { xp: 20, gold: 10 };

const App: React.FC = () => {
  // --- STATE ---
  const [view, setView] = useState<AppView>(AppView.LOGIN);
  const [user, setUser] = useState<User | null>(null);
  
  // Data
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sharedTasks, setSharedTasks] = useState<Task[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // UI State
  const [activeMonster, setActiveMonster] = useState<Monster | null>(null);
  const [systemAlerts, setSystemAlerts] = useState<string[]>([]);
  const [taskToConfirm, setTaskToConfirm] = useState<{id: string, isShared: boolean} | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Login/Register State
  const [isRegistering, setIsRegistering] = useState(false);
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<OfficeRole>(OfficeRole.NOTEBOOK_TECH);
  const [loginError, setLoginError] = useState('');
  
  // Task Inputs
  const [newTaskInput, setNewTaskInput] = useState('');
  const [newTaskDifficulty, setNewTaskDifficulty] = useState<TaskDifficulty>(TaskDifficulty.NORMAL);
  const [newTaskDate, setNewTaskDate] = useState(''); 
  const [newTaskType, setNewTaskType] = useState<'PERSONAL' | 'GLOBAL' | 'ASSIGNED'>('PERSONAL');
  const [newTaskTargetUser, setNewTaskTargetUser] = useState<string>('');

  // Minigames & Modals
  const [showShop, setShowShop] = useState(false);
  const [showBattle, setShowBattle] = useState(false);
  const [battleOpponent, setBattleOpponent] = useState<Monster | undefined>(undefined);
  const [isGeneratingMonster, setIsGeneratingMonster] = useState(false);
  const [isEvolvingMonster, setIsEvolvingMonster] = useState(false);

  // Monster Management
  const [monsterNameInput, setMonsterNameInput] = useState('');
  const [monsterTypeInput, setMonsterTypeInput] = useState<MonsterType>(MonsterType.DATA);
  const [storedCreationLevel, setStoredCreationLevel] = useState<number>(() => {
      const saved = localStorage.getItem('netsupport_stored_monster_level');
      return saved ? parseInt(saved, 10) : 1;
  });
  const [selectedMonsterDetail, setSelectedMonsterDetail] = useState<Monster | null>(null);
  const [isEditingMonsterName, setIsEditingMonsterName] = useState(false);
  const [newMonsterName, setNewMonsterName] = useState('');

  // Management State (Viewing other users)
  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [selectedMemberTasks, setSelectedMemberTasks] = useState<Task[]>([]);
  
  // ADMIN MODAL STATES
  const [showAdminEdit, setShowAdminEdit] = useState(false);
  const [adminEditUser, setAdminEditUser] = useState<User | null>(null);
  const [adminEditPassword, setAdminEditPassword] = useState(''); // Only if changing
  
  // CREATE USER MODAL STATES
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ username: '', email: '', password: '', role: OfficeRole.NOTEBOOK_TECH });

  // Mail State
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgReceiver, setMsgReceiver] = useState('');

  // --- EFFECTS & REAL TIME SYNC ---
  
  useEffect(() => {
      localStorage.setItem('netsupport_stored_monster_level', storedCreationLevel.toString());
  }, [storedCreationLevel]);

  // Centralized data refresh logic
  const refreshUserData = (currentUserId: string) => {
    // With Firestore onSnapshot, getAllUsers() is always up to date from the service
    const refreshedUser = persistenceService.getUser(currentUserId);
    
    if (refreshedUser) {
        setUser(refreshedUser); 
        // These are also synchronous reads from the service's local reactive cache
        setTasks(persistenceService.getUserTasks(refreshedUser.id));
        
        let active = refreshedUser.team.find(m => m.id === refreshedUser.activeMonsterId);
        if (!active && refreshedUser.team.length > 0) active = refreshedUser.team[0];
        setActiveMonster(active || null);
    }
    setAllUsers(persistenceService.getAllUsers());
    setSharedTasks(persistenceService.getSharedTasks());
  };

  useEffect(() => {
      if (!user) return;
      
      // Initial Load
      refreshUserData(user.id);
      
      // Subscribe to real-time events (Triggered by Firestore updates)
      const unsubscribe = persistenceService.subscribe(() => {
          refreshUserData(user.id);
      });

      return () => unsubscribe();
  }, [user?.id]); // Re-subscribe only if user ID changes

  const getMonsterImageSrc = (monster: Monster) => {
      if (monster.imageBase64) {
          if (monster.imageBase64.startsWith('http')) return monster.imageBase64;
          return `data:image/png;base64,${monster.imageBase64}`;
      }
      return `https://cdn-icons-png.flaticon.com/512/528/528166.png`; 
  };

  // --- ACTIONS ---

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
        const loggedUser = await persistenceService.verifyCredentials(loginIdentifier, loginPassword);
        if (loggedUser) {
          setUser(loggedUser);
          setView(AppView.DASHBOARD);
          setLoginError('');
        } else {
          setLoginError('Credenciales incorrectas o error de red.');
        }
    } catch (err) {
        setLoginError('Error de conexión.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      if (!regEmail.endsWith('@netsupport.cl')) {
          setLoginError('Usa correo @netsupport.cl');
          setIsLoading(false);
          return;
      }
      try {
          const newUser = await persistenceService.createUser(regUsername, regEmail, regPassword, regRole);
          setUser(newUser);
          setView(AppView.DASHBOARD);
      } catch (error) {
          setLoginError('Error al crear usuario.');
      } finally {
          setIsLoading(false);
      }
  };

  // --- ADMIN ACTIONS ---
  
  const handleAdminUpdateUser = async () => {
      if (!adminEditUser) return;
      
      const updatedUser = { ...adminEditUser };
      
      // Update Password if provided
      if (adminEditPassword.trim()) {
          updatedUser.password = adminEditPassword.trim();
      }

      await persistenceService.updateUser(updatedUser);
      
      alert("Usuario actualizado correctamente.");
      setShowAdminEdit(false);
      setAdminEditPassword('');
      setSelectedMember(null); // Close member view to refresh context
  };

  const handleAdminResetLevel = async () => {
      if (!adminEditUser) return;
      if (!confirm("¿Estás seguro de reiniciar los niveles de este usuario? Volverá a nivel 1 y perderá su oro.")) return;

      const resetUser = { ...adminEditUser };
      resetUser.level = 1;
      resetUser.currentXp = 0;
      resetUser.xpToNextLevel = getXpForNextLevel(1);
      resetUser.gold = 0;
      
      // Reset active monster stats too
      if (resetUser.team.length > 0) {
          resetUser.team.forEach(m => {
             m.level = 1;
             m.stats.hp = 50;
             m.stats.maxHp = 50;
             m.stats.attack = 10;
          });
      }

      await persistenceService.updateUser(resetUser);
      setAdminEditUser(resetUser); // Update local state
      alert("Niveles reiniciados.");
  };

  const handleAdminDeleteUser = async () => {
      if (!adminEditUser) return;
      if (!confirm("⚠️ PELIGRO: ¿Eliminar este usuario permanentemente?")) return;
      
      await persistenceService.deleteUser(adminEditUser.id);
      setShowAdminEdit(false);
      setSelectedMember(null);
      alert("Usuario eliminado.");
  };

  const handleCreateNewUser = async () => {
      if (!newUserForm.username || !newUserForm.email || !newUserForm.password) return;
      try {
          await persistenceService.createUser(newUserForm.username, newUserForm.email, newUserForm.password, newUserForm.role);
          alert("Usuario creado exitosamente.");
          setShowCreateUser(false);
          setNewUserForm({ username: '', email: '', password: '', role: OfficeRole.NOTEBOOK_TECH });
      } catch (e: any) {
          alert("Error: " + e.message);
      }
  };


  // --- GAME LOGIC ---

  const checkLevelUp = async (currentUser: User) => {
    let u = { ...currentUser };
    let leveledUp = false;
    while (u.currentXp >= u.xpToNextLevel) {
      u.currentXp -= u.xpToNextLevel;
      u.level += 1;
      u.xpToNextLevel = getXpForNextLevel(u.level);
      leveledUp = true;
      if (u.level % 10 === 0 && u.team.length < 6) {
          alert(`🎉 ¡Nivel ${u.level}! Nuevo espacio en el equipo.`);
      }
    }
    if (leveledUp) {
        await persistenceService.updateUser(u);
        setUser(u);
    }
  };

  const handleTaskComplete = async (taskId: string, isShared: boolean) => {
      if (!user) return;
      setTaskToConfirm(null); 
      let taskList = isShared ? sharedTasks : tasks;
      const task = taskList.find(t => t.id === taskId);
      if (!task || task.completed) return;

      if (isShared) {
          const updated = sharedTasks.map(t => t.id === taskId ? { ...t, completed: true, completedBy: user.id } : t);
          // Optimistic UI update handled by subscription, but we call save to trigger Firestore
          await persistenceService.saveSharedTasks(updated);
      } else {
          const updated = tasks.map(t => t.id === taskId ? { ...t, completed: true } : t);
          await persistenceService.saveUserTasks(user.id, updated);
      }

      // Calculate based on difficulty
      const mult = DIFFICULTY_MULTIPLIER[task.difficulty];
      const u = { ...user };
      const xpGained = Math.floor(task.xpReward * mult.xp);
      const goldGained = Math.floor(task.goldReward * mult.gold);

      u.gold += goldGained;
      u.currentXp += xpGained;
      u.completedTasksHistory.unshift({ taskId: task.id, title: task.title, xpGained, goldGained, completedAt: Date.now(), difficulty: task.difficulty });

      setUser(u);
      await persistenceService.updateUser(u);
      checkLevelUp(u);
  };

  const addTask = async () => {
      if (!newTaskInput.trim() || !user) return;
      setIsLoading(true);

      const generated = await gamifyTaskDescription(newTaskInput, user.role);

      const t: Task = {
          id: Date.now().toString(),
          title: generated.title,
          rpgIntro: generated.intro,
          description: newTaskInput,
          difficulty: newTaskDifficulty,
          xpReward: BASE_REWARDS.xp,
          goldReward: BASE_REWARDS.gold,
          completed: false,
          timestamp: Date.now(),
          dueDate: newTaskDate ? new Date(newTaskDate).getTime() : undefined,
          isShared: newTaskType === 'GLOBAL'
      };

      if (newTaskType === 'GLOBAL') {
          const updated = [t, ...sharedTasks];
          await persistenceService.saveSharedTasks(updated);
          alert("Misión Global sincronizada.");
      } else if (newTaskType === 'ASSIGNED' && newTaskTargetUser) {
          // Fetch target user tasks (currently loaded in local cache of service)
          const targetUserTasks = persistenceService.getUserTasks(newTaskTargetUser);
          const updated = [t, ...targetUserTasks];
          await persistenceService.saveUserTasks(newTaskTargetUser, updated);
          
          const target = allUsers.find(u => u.id === newTaskTargetUser);
          if(target) await persistenceService.sendMessage(user, target.id, "Nueva Misión", `Se te asignó: ${generated.title}`);
          alert("Misión enviada al agente.");
      } else {
          const updated = [t, ...tasks];
          await persistenceService.saveUserTasks(user.id, updated);
      }
      setNewTaskInput('');
      setNewTaskDate(''); 
      setIsLoading(false);
  };

  // --- MONSTER LOGIC ---
  const createMonster = async () => {
    if (!monsterNameInput || !user) return;
    setIsGeneratingMonster(true);
    const startLevel = storedCreationLevel > 1 ? storedCreationLevel : 1;

    try {
      const [imgUrl, loreData] = await Promise.all([
        generateMonsterImage(monsterTypeInput, monsterNameInput, MonsterStage.BABY),
        generateMonsterLore(monsterTypeInput, monsterNameInput, MonsterStage.BABY)
      ]);

      const newMonster: Monster = {
        id: `mon_${Date.now()}`,
        name: monsterNameInput,
        type: monsterTypeInput,
        stage: MonsterStage.BABY,
        level: startLevel,
        currentXp: 0, xpToNextLevel: 100,
        stats: { hp: 50+(startLevel*5), maxHp: 50+(startLevel*5), attack: 10+startLevel, defense: 5, speed: 10 },
        skills: [{ id: `atk_${Date.now()}`, name: 'Golpe Pixel', type: 'ATTACK', power: 10, cost: 0, unlockLevel: 1, animation: 'attack-right' }],
        activeSkills: [], equippedAccessories: [],
        imageBase64: imgUrl,
        lore: loreData.lore, mood: loreData.mood
      };

      const u = { ...user };
      u.team.push(newMonster);
      if (!u.activeMonsterId) u.activeMonsterId = newMonster.id;
      
      await persistenceService.updateUser(u);
      setUser(u);
      setActiveMonster(newMonster);
      setStoredCreationLevel(1);
      setMonsterNameInput('');
      setView(AppView.DASHBOARD); 
    } catch (e) {
      alert("Error creando personaje.");
    } finally {
      setIsGeneratingMonster(false);
    }
  };

  const handleManualEvolution = async (monster: Monster) => {
      if (!user) return;
      let newStage: MonsterStage | null = null;
      if (monster.level >= 15 && monster.stage === MonsterStage.BABY) newStage = MonsterStage.ADULT;
      else if (monster.level >= 30 && monster.stage === MonsterStage.ADULT) newStage = MonsterStage.ULTIMATE;

      if (!newStage) return;

      setIsEvolvingMonster(true);
      try {
          const [newImg, newLore] = await Promise.all([
             generateMonsterImage(monster.type, monster.name, newStage),
             generateMonsterLore(monster.type, monster.name, newStage)
          ]);

          const u = { ...user };
          const idx = u.team.findIndex(m => m.id === monster.id);
          
          if (idx >= 0) {
             u.team[idx].stage = newStage;
             u.team[idx].lore = newLore.lore;
             u.team[idx].mood = newLore.mood;
             u.team[idx].stats.attack += 20;
             u.team[idx].stats.maxHp += 100;
             u.team[idx].stats.hp = u.team[idx].stats.maxHp;
             
             const newSkillId = `sk_${Date.now()}`;
             u.team[idx].skills.push({
                 id: newSkillId,
                 name: newStage === MonsterStage.ADULT ? 'Ataque Rápido' : 'Hiper Rayo',
                 type: 'ATTACK',
                 power: newStage === MonsterStage.ADULT ? 30 : 60,
                 cost: newStage === MonsterStage.ADULT ? 2 : 4,
                 unlockLevel: monster.level,
                 animation: 'attack-right'
             });

             if (newImg) u.team[idx].imageBase64 = newImg;

             await persistenceService.updateUser(u);
             setUser(u);
             setSelectedMonsterDetail(u.team[idx]);
             alert(`¡${monster.name} ha evolucionado a etapa ${newStage}!`);
          }
      } catch (e) {
          alert("Error en la evolución.");
      } finally {
          setIsEvolvingMonster(false);
      }
  };

  const handleDeleteMonster = async () => {
      if(!user || !selectedMonsterDetail) return;
      if(confirm(`¿Estás seguro de liberar a ${selectedMonsterDetail.name}? Esta acción no se puede deshacer.`)) {
          // Store current level for next creation (Reincarnation logic)
          setStoredCreationLevel(selectedMonsterDetail.level);
          
          await persistenceService.removeMonsterFromUser(user.id, selectedMonsterDetail.id);
          setSelectedMonsterDetail(null);
          // Refresh handled by subscription
          alert("Compañero liberado. Su nivel espiritual se conserva para tu próxima invocación.");
      }
  };

  const handleUpdateMonsterName = async () => {
      if(!user || !selectedMonsterDetail || !newMonsterName.trim()) return;
      const u = {...user};
      const idx = u.team.findIndex(m => m.id === selectedMonsterDetail.id);
      if(idx >= 0) {
          u.team[idx].name = newMonsterName;
          await persistenceService.updateUser(u);
          setUser(u);
          setSelectedMonsterDetail(u.team[idx]);
          setIsEditingMonsterName(false);
      }
  };

  const handleTrainMonster = async () => {
      if(!user || !selectedMonsterDetail) return;
      const cost = 100;
      if(user.gold < cost) {
          alert("No tienes suficiente oro (100 G) para entrenar.");
          return;
      }
      
      const u = {...user};
      u.gold -= cost;
      const idx = u.team.findIndex(m => m.id === selectedMonsterDetail.id);
      if(idx >= 0) {
          const stats = ['attack', 'defense', 'speed', 'maxHp'];
          const randomStat = stats[Math.floor(Math.random() * stats.length)];
          
          if(randomStat === 'maxHp') {
              u.team[idx].stats.maxHp += 5;
              u.team[idx].stats.hp += 5;
          } else {
              // @ts-ignore
              u.team[idx].stats[randomStat] += 1;
          }
          
          await persistenceService.updateUser(u);
          setUser(u);
          setSelectedMonsterDetail(u.team[idx]);
          alert(`¡Entrenamiento completo! ${randomStat.toUpperCase()} aumentó.`);
      }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!user || !msgReceiver || !msgSubject || !msgBody) return;
      await persistenceService.sendMessage(user, msgReceiver, msgSubject, msgBody);
      alert("Mensaje enviado.");
      setMsgSubject('');
      setMsgBody('');
      setMsgReceiver('');
  };

  // --- RENDER ---
  if (view === AppView.LOGIN) return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900">
          <div className="glass-panel p-8 rounded-2xl w-full max-w-md">
             <h1 className="text-3xl font-bold text-center mb-6 text-indigo-400">Netsupport Quest</h1>
             {loginError && <div className="text-red-400 text-center mb-4">{loginError}</div>}
             {!isRegistering ? (
                 <form onSubmit={handleLogin} className="space-y-4">
                     <input className="w-full p-2 bg-slate-800 rounded text-white" placeholder="Email" value={loginIdentifier} onChange={e=>setLoginIdentifier(e.target.value)} />
                     <input className="w-full p-2 bg-slate-800 rounded text-white" type="password" placeholder="Pass" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} />
                     <Button type="submit" className="w-full" isLoading={isLoading}>Entrar</Button>
                     <p onClick={()=>setIsRegistering(true)} className="text-center text-xs text-indigo-400 cursor-pointer">Registrarse</p>
                 </form>
             ) : (
                 <form onSubmit={handleRegister} className="space-y-4">
                     <input className="w-full p-2 bg-slate-800 rounded text-white" placeholder="Usuario" value={regUsername} onChange={e=>setRegUsername(e.target.value)} />
                     <input className="w-full p-2 bg-slate-800 rounded text-white" placeholder="Email" value={regEmail} onChange={e=>setRegEmail(e.target.value)} />
                     <input className="w-full p-2 bg-slate-800 rounded text-white" type="password" placeholder="Pass" value={regPassword} onChange={e=>setRegPassword(e.target.value)} />
                     <select className="w-full p-2 bg-slate-800 rounded text-white" value={regRole} onChange={e=>setRegRole(e.target.value as any)}>
                         {Object.values(OfficeRole).map(r=><option key={r} value={r}>{r}</option>)}
                     </select>
                     <Button type="submit" className="w-full" isLoading={isLoading}>Registrar</Button>
                     <p onClick={()=>setIsRegistering(false)} className="text-center text-xs text-indigo-400 cursor-pointer">Volver</p>
                 </form>
             )}
          </div>
      </div>
  );

  return (
    <div className="min-h-screen text-slate-100 font-sans pb-32">
      {user && <Header user={user} onLogout={() => setUser(null)} />}
      
      {/* Confirmation Modal */}
      {taskToConfirm && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
              <div className="glass-panel p-6 rounded-2xl w-full max-w-sm text-center">
                  <h3 className="text-xl font-bold mb-4">¿Confirmar Misión?</h3>
                  <div className="flex gap-4 justify-center">
                      <Button onClick={() => handleTaskComplete(taskToConfirm.id, taskToConfirm.isShared)}>Sí</Button>
                      <Button variant="ghost" onClick={() => setTaskToConfirm(null)}>No</Button>
                  </div>
              </div>
          </div>
      )}

      {/* Monster Details Modal */}
      {selectedMonsterDetail && user && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in">
              <div className="glass-panel w-full max-w-4xl p-6 rounded-2xl flex flex-col md:flex-row gap-6 relative">
                  <button onClick={() => { setSelectedMonsterDetail(null); setIsEditingMonsterName(false); }} className="absolute top-4 right-4 text-slate-400 hover:text-white">✕</button>
                  
                  <div className="md:w-1/3 flex flex-col items-center">
                      <div className="w-48 h-48 rounded-full border-4 border-indigo-500 overflow-hidden bg-white mb-4 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
                           <img src={getMonsterImageSrc(selectedMonsterDetail)} className="w-full h-full object-contain p-2" />
                      </div>
                      
                      {/* Name Editing Logic */}
                      <div className="flex items-center gap-2 mb-2">
                          {isEditingMonsterName ? (
                              <div className="flex gap-1">
                                  <input 
                                    className="bg-slate-800 text-white rounded px-2 py-1 text-sm w-32" 
                                    value={newMonsterName} 
                                    onChange={e => setNewMonsterName(e.target.value)}
                                  />
                                  <button onClick={handleUpdateMonsterName} className="text-green-400 text-xs">💾</button>
                              </div>
                          ) : (
                              <>
                                <h2 className="text-2xl font-bold">{selectedMonsterDetail.name}</h2>
                                <button onClick={() => {setIsEditingMonsterName(true); setNewMonsterName(selectedMonsterDetail.name);}} className="text-slate-500 hover:text-white text-xs">✏️</button>
                              </>
                          )}
                      </div>

                      <div className="text-indigo-400 text-sm mb-4">Lvl {selectedMonsterDetail.level} • {selectedMonsterDetail.type}</div>
                      
                      <div className="flex flex-col gap-2 w-full">
                           {((selectedMonsterDetail.level >= 15 && selectedMonsterDetail.stage === MonsterStage.BABY) || 
                            (selectedMonsterDetail.level >= 30 && selectedMonsterDetail.stage === MonsterStage.ADULT)) && (
                               <Button onClick={() => handleManualEvolution(selectedMonsterDetail)} isLoading={isEvolvingMonster} className="w-full bg-purple-600">
                                   ✨ Evolucionar
                               </Button>
                           )}
                           
                           <Button onClick={handleTrainMonster} variant="secondary" className="w-full text-xs" title="Cuesta 100 Oro">
                               🏋️ Entrenar (+Stat) - 100G
                           </Button>
                           
                           <Button onClick={handleDeleteMonster} variant="danger" className="w-full text-xs bg-red-900/50 hover:bg-red-800 border border-red-700">
                               🗑️ Liberar Compañero
                           </Button>
                      </div>
                  </div>
                  
                  <div className="md:w-2/3 space-y-4 overflow-y-auto max-h-[60vh] pr-2">
                       <div className="bg-slate-800 p-4 rounded-lg">
                           <h3 className="font-bold text-slate-400 mb-2">Biografía</h3>
                           <p className="italic text-slate-200">"{selectedMonsterDetail.lore}"</p>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-4">
                           <div className="bg-slate-800 p-3 rounded text-center"><div className="text-xs text-slate-500">ATAQUE</div><div className="font-bold text-xl">{selectedMonsterDetail.stats.attack}</div></div>
                           <div className="bg-slate-800 p-3 rounded text-center"><div className="text-xs text-slate-500">DEFENSA</div><div className="font-bold text-xl">{selectedMonsterDetail.stats.defense}</div></div>
                           <div className="bg-slate-800 p-3 rounded text-center"><div className="text-xs text-slate-500">VELOCIDAD</div><div className="font-bold text-xl">{selectedMonsterDetail.stats.speed}</div></div>
                           <div className="bg-slate-800 p-3 rounded text-center"><div className="text-xs text-slate-500">VIDA MAX</div><div className="font-bold text-xl">{selectedMonsterDetail.stats.maxHp}</div></div>
                       </div>

                       {/* Skills Section */}
                       <div>
                           <h3 className="font-bold text-indigo-400 border-b border-indigo-500/30 mb-2 mt-2">Habilidades Aprendidas</h3>
                           <div className="space-y-2">
                               {selectedMonsterDetail.skills.map(skill => (
                                   <div key={skill.id} className="flex justify-between bg-slate-800/50 p-2 rounded text-sm border border-slate-700">
                                       <span>{skill.name}</span>
                                       <span className="text-slate-400 text-xs">Poder: {skill.power}</span>
                                   </div>
                               ))}
                               {selectedMonsterDetail.skills.length === 0 && <p className="text-xs text-slate-500">Sin habilidades.</p>}
                           </div>
                       </div>
                  </div>
              </div>
          </div>
      )}

      {/* MEMBER DETAIL MODAL (FOR TEAM VIEW) */}
      {selectedMember && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in">
              <div className="glass-panel w-full max-w-4xl p-6 rounded-2xl relative max-h-[90vh] overflow-y-auto">
                   <button onClick={() => setSelectedMember(null)} className="absolute top-4 right-4 text-slate-400 hover:text-white text-xl">✕</button>
                   
                   <div className="flex flex-col md:flex-row gap-6 mb-8">
                       {/* Profile Section */}
                       <div className="md:w-1/3 text-center border-r border-slate-700 pr-6">
                            <div className="w-32 h-32 mx-auto bg-slate-800 rounded-full flex items-center justify-center text-4xl mb-4 border-2 border-slate-600">
                                {selectedMember.username[0]}
                            </div>
                            <h2 className="text-2xl font-bold">{selectedMember.username}</h2>
                            <p className="text-indigo-400 text-sm mb-4">{selectedMember.role}</p>
                            
                            <div className="grid grid-cols-2 gap-2 mb-4">
                                <div className="bg-slate-800 p-2 rounded">
                                    <div className="text-xs text-slate-500">Nivel</div>
                                    <div className="font-bold">{selectedMember.level}</div>
                                </div>
                                <div className="bg-slate-800 p-2 rounded">
                                    <div className="text-xs text-slate-500">XP</div>
                                    <div className="font-bold">{selectedMember.currentXp}</div>
                                </div>
                            </div>

                            {/* ADMIN CONTROLS BUTTON */}
                            {user && canManageUsers(user.role) && (
                                <Button 
                                    className="w-full mb-2 bg-slate-700 hover:bg-slate-600" 
                                    onClick={() => {
                                        setAdminEditUser(selectedMember);
                                        setShowAdminEdit(true);
                                    }}
                                >
                                    ⚙️ Administrar
                                </Button>
                            )}

                            {selectedMember.team.length > 0 && (
                                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Compañero Activo</h3>
                                    <div className="w-24 h-24 mx-auto bg-white rounded-full overflow-hidden mb-2">
                                        <img src={getMonsterImageSrc(selectedMember.team.find(m=>m.id===selectedMember.activeMonsterId) || selectedMember.team[0])} className="w-full h-full object-contain p-2" />
                                    </div>
                                    <div className="font-bold text-sm">{(selectedMember.team.find(m=>m.id===selectedMember.activeMonsterId) || selectedMember.team[0]).name}</div>
                                </div>
                            )}

                            {selectedMember.id !== user?.id && (
                                <Button 
                                    className="w-full mt-4 !bg-red-600 hover:!bg-red-500 border-none shadow-[0_0_15px_rgba(239,68,68,0.4)]"
                                    onClick={() => {
                                        setSelectedMember(null);
                                        setBattleOpponent(selectedMember.team.find(m=>m.id===selectedMember.activeMonsterId) || selectedMember.team[0]);
                                        setShowBattle(true);
                                    }}
                                >
                                    ⚔️ Desafiar a Batalla
                                </Button>
                            )}
                       </div>

                       {/* Manager View: Task History */}
                       <div className="md:w-2/3">
                           {isManager(user?.role || OfficeRole.NOTEBOOK_TECH) ? (
                               <>
                                   <h3 className="text-xl font-bold mb-4 border-b border-slate-700 pb-2">Expediente de Misiones</h3>
                                   <div className="space-y-4">
                                       <div>
                                           <h4 className="text-sm font-bold text-yellow-500 mb-2">En Progreso</h4>
                                           <div className="space-y-2">
                                               {(selectedMemberTasks.filter(t => !t.completed).length > 0) ? 
                                                    selectedMemberTasks.filter(t => !t.completed).map(t => (
                                                        <div key={t.id} className="bg-slate-800 p-3 rounded flex justify-between items-center">
                                                            <span>{t.title}</span>
                                                            <span className="text-xs bg-yellow-900 text-yellow-300 px-2 py-1 rounded">{t.difficulty}</span>
                                                        </div>
                                                    ))
                                               : <p className="text-slate-500 italic text-sm">Sin tareas pendientes.</p>}
                                           </div>
                                       </div>
                                       
                                       <div>
                                           <h4 className="text-sm font-bold text-green-500 mb-2">Historial Reciente</h4>
                                           <div className="space-y-2 max-h-60 overflow-y-auto">
                                                {selectedMember.completedTasksHistory.slice(0, 10).map(h => (
                                                    <div key={h.taskId} className="bg-slate-800/50 p-2 rounded flex justify-between items-center text-sm">
                                                        <span className="text-slate-300">{h.title}</span>
                                                        <div className="flex gap-2 text-xs">
                                                            <span className="text-indigo-400">+{h.xpGained} XP</span>
                                                            <span className="text-amber-400">+{h.goldGained} G</span>
                                                        </div>
                                                    </div>
                                                ))}
                                                {selectedMember.completedTasksHistory.length === 0 && <p className="text-slate-500 italic text-sm">Sin historial.</p>}
                                           </div>
                                       </div>
                                   </div>
                               </>
                           ) : (
                               <div className="h-full flex flex-col items-center justify-center text-slate-500 italic">
                                   <div className="text-4xl mb-4">🔒</div>
                                   <p>Solo Gerencia y Líderes pueden ver el detalle operativo.</p>
                                   <p>Desafía a este usuario a un duelo para probar sus habilidades.</p>
                               </div>
                           )}
                       </div>
                   </div>
              </div>
          </div>
      )}

      {/* ADMIN EDIT USER MODAL */}
      {showAdminEdit && adminEditUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
            <div className="glass-panel p-6 rounded-2xl w-full max-w-md">
                <h3 className="text-xl font-bold mb-4 text-indigo-400">⚙️ Administración de Usuario</h3>
                
                <div className="space-y-4">
                    <div>
                        <label className="text-xs text-slate-500">Nombre de Usuario</label>
                        <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                            value={adminEditUser.username}
                            onChange={e => setAdminEditUser({...adminEditUser, username: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-xs text-slate-500">Email</label>
                        <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                            value={adminEditUser.email}
                            onChange={e => setAdminEditUser({...adminEditUser, email: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-xs text-slate-500">Nueva Contraseña (Dejar en blanco para no cambiar)</label>
                        <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                            type="password"
                            placeholder="*******"
                            value={adminEditPassword}
                            onChange={e => setAdminEditPassword(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="text-xs text-slate-500">Rol</label>
                        <select className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white"
                             value={adminEditUser.role}
                             onChange={e => setAdminEditUser({...adminEditUser, role: e.target.value as OfficeRole})}
                        >
                            {Object.values(OfficeRole).map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-slate-500">Nivel Actual</label>
                        <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                            type="number"
                            value={adminEditUser.level}
                            onChange={e => setAdminEditUser({...adminEditUser, level: parseInt(e.target.value)})}
                        />
                    </div>
                    
                    <div className="flex gap-2 pt-4 border-t border-slate-700">
                        <Button className="flex-1" onClick={handleAdminUpdateUser}>Guardar</Button>
                        <Button variant="secondary" onClick={() => setShowAdminEdit(false)}>Cancelar</Button>
                    </div>

                    <div className="pt-4 border-t border-slate-700 space-y-2">
                        <h4 className="text-xs font-bold text-red-400 uppercase">Zona de Peligro</h4>
                        <Button variant="danger" className="w-full text-xs" onClick={handleAdminResetLevel}>
                            🔄 Reiniciar Niveles (Nvl 1)
                        </Button>
                        <Button variant="danger" className="w-full text-xs bg-red-900/50" onClick={handleAdminDeleteUser}>
                            🗑️ Eliminar Usuario
                        </Button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {showCreateUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
            <div className="glass-panel p-6 rounded-2xl w-full max-w-md">
                <h3 className="text-xl font-bold mb-4 text-green-400">➕ Nuevo Agente</h3>
                <div className="space-y-3">
                    <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                        placeholder="Nombre de Usuario"
                        value={newUserForm.username}
                        onChange={e => setNewUserForm({...newUserForm, username: e.target.value})}
                    />
                    <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                        placeholder="Email (@netsupport.cl)"
                        value={newUserForm.email}
                        onChange={e => setNewUserForm({...newUserForm, email: e.target.value})}
                    />
                    <input className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" 
                        type="password"
                        placeholder="Contraseña"
                        value={newUserForm.password}
                        onChange={e => setNewUserForm({...newUserForm, password: e.target.value})}
                    />
                    <select className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white"
                         value={newUserForm.role}
                         onChange={e => setNewUserForm({...newUserForm, role: e.target.value as OfficeRole})}
                    >
                        {Object.values(OfficeRole).map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                    
                    <div className="flex gap-2 pt-4">
                        <Button className="flex-1" onClick={handleCreateNewUser} isLoading={isLoading}>Crear Usuario</Button>
                        <Button variant="secondary" onClick={() => setShowCreateUser(false)}>Cancelar</Button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {showShop && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"><div className="w-full max-w-4xl"><Shop user={user} onClose={() => setShowShop(false)} onPurchaseItem={async (i,c) => {
          if(user.gold >= c) {
             const u = {...user, gold: user.gold-c, inventory: [...user.inventory, i]};
             await persistenceService.updateUser(u);
             setUser(u); 
          }
      }} onPurchaseXp={async (mid, amt, c) => {
          if(user.gold >= c) {
             const u = {...user, gold: user.gold-c};
             const idx = u.team.findIndex(m=>m.id===mid);
             if(idx>=0) {
                 u.team[idx].currentXp += amt; 
                 if(u.team[idx].currentXp >= 100) { u.team[idx].level++; u.team[idx].currentXp=0; }
                 await persistenceService.updateUser(u); setUser(u);
             }
          }
      }} /></div></div>}
      
      {showBattle && activeMonster && <BattleArena user={user} opponent={battleOpponent} onClose={() => setShowBattle(false)} onBattleEnd={async (win, rw) => {
          setShowBattle(false);
          if(win) {
              const u = {...user, gold: user.gold + rw.gold, currentXp: user.currentXp + rw.xp};
              await persistenceService.updateUser(u); setUser(u); checkLevelUp(u);
          }
      }} />}
    </div>
  );
};

export default App;