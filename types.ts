
export interface User {
  id: string;
  username: string;
  email: string;
  password?: string;
  role: OfficeRole;
  level: number;
  currentXp: number;
  xpToNextLevel: number;
  gold: number; // New Economy
  completedTasksHistory: TaskHistory[];
  badges: Badge[]; // New Achievement Tree
  messages: Message[]; // New Inbox
  inventory: Item[]; // New Inventory
  team: Monster[]; // New Multi-monster support
  activeMonsterId: string; // ID of the currently equipped monster
}

export interface Message {
    id: string;
    fromId: string;
    fromName: string;
    subject: string;
    body: string;
    read: boolean;
    timestamp: number;
    type: 'SYSTEM' | 'USER' | 'BATTLE_LOG';
}

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon: string; // Emoji or URL
    assignedBy: string; // Manager ID
    dateEarned: number;
}

export interface Item {
    id: string;
    name: string;
    description: string;
    type: 'ACCESSORY' | 'CONSUMABLE';
    price: number;
    minLevel: number;
    statBoost?: {
        attack?: number;
        defense?: number;
        hp?: number;
        maxHp?: number;
        speed?: number;
    };
    icon: string;
}

export interface Skill {
    id: string;
    name: string;
    type: 'ATTACK' | 'HEAL' | 'BUFF' | 'DEBUFF';
    power: number; // Damage or Heal amount
    cost: number; // Energy/Cooldown cost (simplified to cooldown turns)
    unlockLevel: number;
    animation: 'attack-right' | 'heal' | 'magic';
}

export interface Monster {
  id: string; // Unique ID per instance
  name: string;
  type: MonsterType;
  stage: MonsterStage;
  level: number;
  currentXp: number;
  xpToNextLevel: number;
  stats: {
      hp: number;
      maxHp: number;
      attack: number;
      defense: number;
      speed: number;
  };
  skills: Skill[]; // Unlocked skills
  activeSkills: string[]; // IDs of 4 active skills
  equippedAccessories: Item[];
  imageBase64: string | null;
  lore: string;
  mood: string;
}

export enum TaskDifficulty {
    EASY = 'Fácil',
    NORMAL = 'Normal',
    HARD = 'Difícil',
    HARDCORE = 'Ultra Hardcore'
}

export interface TaskHistory {
  taskId: string;
  title: string;
  xpGained: number;
  goldGained: number;
  completedAt: number;
  difficulty: TaskDifficulty;
}

export interface Task {
  id: string;
  title: string;
  description: string; // Descripción técnica original
  rpgIntro?: string;   // Introducción de rol generada por IA
  difficulty: TaskDifficulty; 
  xpReward: number;
  goldReward: number; 
  completed: boolean;
  timestamp: number;
  dueDate?: number;
  isShared?: boolean;
  completedBy?: string;
}

export enum MonsterStage {
  BABY = 1,     // Niveles 1-14
  ADULT = 2,    // Niveles 15-29
  ULTIMATE = 3  // Nivel 30+
}

export enum MonsterType {
  FIRE = 'Fuego',
  WATER = 'Agua',
  PLANT = 'Planta',
  ELECTRIC = 'Electricidad',
  SHADOW = 'Sombra',
  OFFICE = 'Oficina',
  DATA = 'Cibernético',
}

export enum OfficeRole {
  SYSADMIN = 'Administrador del Sistema',
  NOTEBOOK_TECH = 'Técnico de Notebooks',
  RECEPTION = 'Recepción de Notebooks',
  IT_ANALYST = 'Analista TI',
  IT_OPERATIONS_LEAD = 'Jefe de Operaciones TI',
  IT_SUB_MANAGER = 'Sub Gerente TI',
  MANAGEMENT = 'Gerencia',
}

export enum RankTitle {
  NOVICE = 'Novato',
  APPRENTICE = 'Aprendiz',
  EXPERT = 'Experto',
  MASTER = 'Maestro',
}

export enum AppView {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  TASKS = 'TASKS',
  HISTORY = 'HISTORY',
  TEAM = 'TEAM', 
  BATTLE = 'BATTLE', 
  SHOP = 'SHOP', 
  MAIL = 'MAIL', 
  ADMIN_PANEL = 'ADMIN_PANEL',
  ALL_TEAM = 'ALL_TEAM', // New Team View
}