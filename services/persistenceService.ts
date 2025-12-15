import { User, Monster, OfficeRole, MonsterStage, MonsterType, Task, TaskDifficulty, Message, Badge } from '../types';
import { API_URL } from './apiConfig';

// --- CACHÉ LOCAL REACTIVA ---
let localUsers: User[] = [];
let localTasks: Task[] = [];
let localSharedTasks: Task[] = [];

const listeners: Array<() => void> = [];

const notifyListeners = () => {
    listeners.forEach(callback => callback());
};

// --- SIMULACIÓN DE REAL-TIME (POLLING) ---
// En lugar de WebSockets complejos, pedimos datos cada 2 segundos.
// En una LAN, esto es imperceptible y muy rápido.
const initPolling = () => {
    const fetchData = async () => {
        try {
            // 1. Traer Usuarios
            const resUsers = await fetch(`${API_URL}/users`);
            if (resUsers.ok) localUsers = await resUsers.json();

            // 2. Traer Tareas Personales
            const resTasks = await fetch(`${API_URL}/tasks`);
            if (resTasks.ok) localTasks = await resTasks.json();

            // 3. Traer Tareas Compartidas
            const resShared = await fetch(`${API_URL}/sharedTasks`);
            if (resShared.ok) localSharedTasks = await resShared.json();

            notifyListeners();
        } catch (error) {
            console.error("Error conectando al servidor LAN:", error);
        }
    };

    fetchData(); // Primera carga inmediata
    setInterval(fetchData, 2000); // Repetir cada 2 segundos
};

initPolling();

// --- VALORES POR DEFECTO ---
const DEFAULT_MONSTER: Monster = {
    id: 'mon_default',
    name: 'Glitchy',
    type: MonsterType.DATA,
    stage: MonsterStage.BABY,
    level: 1,
    currentXp: 0,
    xpToNextLevel: 100,
    stats: { hp: 50, maxHp: 50, attack: 10, defense: 5, speed: 10 },
    skills: [{ id: 'sk_1', name: 'Ping', type: 'ATTACK', power: 10, cost: 0, unlockLevel: 1, animation: 'attack-right' }],
    activeSkills: ['sk_1'],
    equippedAccessories: [],
    imageBase64: null, 
    lore: 'Un bug del sistema que cobró vida.',
    mood: 'Eléctrico'
};

export const persistenceService = {
  subscribe: (callback: () => void) => {
      listeners.push(callback);
      return () => {
          const index = listeners.indexOf(callback);
          if (index > -1) listeners.splice(index, 1);
      };
  },

  getAllUsers: (): User[] => localUsers,
  getUser: (id: string): User | undefined => localUsers.find(u => u.id === id),
  getUserTasks: (userId: string): Task[] => localTasks.filter((t: any) => t.ownerId === userId),
  getSharedTasks: (): Task[] => localSharedTasks,

  // --- AUTENTICACIÓN (REST) ---
  verifyCredentials: async (identifier: string, password: string): Promise<User | null> => {
      try {
        // Buscamos directamente en el servidor
        const response = await fetch(`${API_URL}/users?password=${password}`); 
        const users = await response.json();
        
        // json-server no soporta OR query complejo nativo facilmente en una linea,
        // asi que filtramos en memoria el resultado (que sera pequeño)
        const user = users.find((u: User) => 
            u.email.toLowerCase() === identifier.toLowerCase() || u.username === identifier
        );
        return user || null;
      } catch (e) {
          console.error("Error login:", e);
          return null;
      }
  },

  // --- ESCRITURA (REST) ---

  createUser: async (username: string, email: string, password: string, role: OfficeRole): Promise<User> => {
      // Verificar existencia
      const check = await fetch(`${API_URL}/users?email=${email}`);
      const found = await check.json();
      if (found.length > 0) throw new Error("El usuario ya existe");

      const timestamp = Date.now();
      const userId = `user_${timestamp}`;
      const newMonsterId = `mon_${timestamp}`;

      const newUser: User = {
        id: userId,
        username,
        email,
        password,
        role,
        level: 1,
        currentXp: 0,
        xpToNextLevel: 100,
        gold: 0,
        completedTasksHistory: [],
        badges: [],
        messages: [],
        inventory: [],
        team: [{...DEFAULT_MONSTER, id: newMonsterId}],
        activeMonsterId: newMonsterId
      };

      // POST Usuario
      await fetch(`${API_URL}/users`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(newUser)
      });

      // POST Tarea Inicial
      const initTask = { 
          id: `init_${timestamp}`, 
          ownerId: userId,
          title: 'Revisar correos', 
          description: 'Limpieza.', 
          xpReward: 20, 
          goldReward: 10, 
          difficulty: TaskDifficulty.EASY, 
          completed: false, 
          timestamp: Date.now(), 
          dueDate: Date.now() + 86400000 
      };
      
      await fetch(`${API_URL}/tasks`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(initTask)
      });

      return newUser;
  },

  updateUser: async (user: User) => {
      await fetch(`${API_URL}/users/${user.id}`, {
          method: 'PUT', // PUT reemplaza todo el objeto
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(user)
      });
      // Actualizamos localmente para feedback instantáneo
      localUsers = localUsers.map(u => u.id === user.id ? user : u);
      notifyListeners();
  },

  deleteUser: async (userId: string) => {
      await fetch(`${API_URL}/users/${userId}`, { method: 'DELETE' });
      
      // Borrar tareas asociadas (json-server no hace cascada automatica)
      const tasksToDelete = localTasks.filter((t: any) => t.ownerId === userId);
      for (const t of tasksToDelete) {
          await fetch(`${API_URL}/tasks/${t.id}`, { method: 'DELETE' });
      }
      notifyListeners();
  },

  removeMonsterFromUser: async (userId: string, monsterId: string) => {
      const user = localUsers.find(u => u.id === userId);
      if (user) {
          const updatedTeam = user.team.filter(m => m.id !== monsterId);
          let newActive = user.activeMonsterId;
          if (user.activeMonsterId === monsterId) {
              newActive = updatedTeam.length > 0 ? updatedTeam[0].id : '';
          }
          const updatedUser = { ...user, team: updatedTeam, activeMonsterId: newActive };
          await persistenceService.updateUser(updatedUser);
      }
  },

  sendMessage: async (fromUser: User, toUserId: string, subject: string, body: string, type: 'USER' | 'BATTLE_LOG' = 'USER') => {
      const targetUser = localUsers.find(u => u.id === toUserId);
      if (targetUser) {
          const msg: Message = {
              id: `msg_${Date.now()}`,
              fromId: fromUser.id,
              fromName: fromUser.username,
              subject,
              body,
              read: false,
              timestamp: Date.now(),
              type
          };
          const updatedUser = { ...targetUser, messages: [msg, ...targetUser.messages] };
          await persistenceService.updateUser(updatedUser);
      }
  },

  markMessageRead: async (userId: string, msgId: string) => {
      const user = localUsers.find(u => u.id === userId);
      if (user) {
          const updatedMessages = user.messages.map(m => 
              m.id === msgId ? { ...m, read: true } : m
          );
          const updatedUser = { ...user, messages: updatedMessages };
          await persistenceService.updateUser(updatedUser);
      }
  },

  // --- GESTIÓN DE TAREAS ---
  
  saveUserTasks: async (userId: string, tasks: Task[]) => {
      // Optimización: json-server prefiere peticiones individuales, pero para mantener
      // la estructura de la app, haremos un "Upsert" manual.
      // Iteramos sobre las tareas, si existen hacemos PUT, si no POST.
      // Esto es intensivo en red, pero seguro.
      
      for (const task of tasks) {
          const exists = localTasks.find(t => t.id === task.id);
          const taskWithOwner = { ...task, ownerId: userId };
          
          if (exists) {
              await fetch(`${API_URL}/tasks/${task.id}`, {
                  method: 'PUT',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify(taskWithOwner)
              });
          } else {
               await fetch(`${API_URL}/tasks`, {
                  method: 'POST',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify(taskWithOwner)
              });
          }
      }
      // Volvemos a leer para sincronizar
      const res = await fetch(`${API_URL}/tasks`);
      localTasks = await res.json();
      notifyListeners();
  },

  saveSharedTasks: async (tasks: Task[]) => {
      for (const task of tasks) {
          const exists = localSharedTasks.find(t => t.id === task.id);
          
          if (exists) {
              await fetch(`${API_URL}/sharedTasks/${task.id}`, {
                  method: 'PUT',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify(task)
              });
          } else {
               await fetch(`${API_URL}/sharedTasks`, {
                  method: 'POST',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify(task)
              });
          }
      }
      const res = await fetch(`${API_URL}/sharedTasks`);
      localSharedTasks = await res.json();
      notifyListeners();
  },
  
  addBadgeToUser: async (userId: string, badge: Badge) => {
      const user = localUsers.find(u => u.id === userId);
      if(user) {
          const updatedUser = { ...user, badges: [...user.badges, badge] };
          await persistenceService.updateUser(updatedUser);
      }
  }
};