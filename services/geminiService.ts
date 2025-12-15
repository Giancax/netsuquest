import { GoogleGenAI } from "@google/genai";
import { MonsterType, MonsterStage } from "../types";

// Helper para obtener la variable de entorno de forma segura en Vite
const getApiKey = () => {
    const viteKey = (import.meta as any).env?.VITE_API_KEY;
    if (viteKey) return viteKey;
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
        return process.env.API_KEY;
    }
    return '';
};

const API_KEY = getApiKey();
let ai: GoogleGenAI | null = null;

if (!API_KEY) {
    console.error("⛔ ERROR CRÍTICO: No se encontró la API Key.");
} else {
    try {
        ai = new GoogleGenAI({ apiKey: API_KEY });
    } catch (e) {
        console.error("Error inicializando GoogleGenAI:", e);
    }
}

// HELPER: Limpia el formato Markdown ```json ... ``` que a veces devuelve la IA
const cleanJson = (text: string): string => {
    return text.replace(/```json/g, '').replace(/```/g, '').trim();
};

/**
 * GENERADOR DE IMAGEN ESTILO TAMAGOTCHI (Determinista)
 * Ya no usa IA generativa para la imagen para evitar errores y tiempos de carga.
 * Usa DiceBear API (Pixel Art) basado en el nombre y tipo para generar un avatar único.
 */
export const generateMonsterImage = async (type: MonsterType, name: string, stage: MonsterStage): Promise<string | null> => {
    // Generamos una semilla única basada en los atributos
    const seed = `${name}-${type}-${stage}`;
    
    // DiceBear Pixel Art Collection
    // Documentación: https://www.dicebear.com/styles/pixel-art/
    return `https://api.dicebear.com/9.x/pixel-art/svg?seed=${seed}&scale=90&radius=10&backgroundColor=b6e3f4`;
};

export const generateMonsterLore = async (type: MonsterType, name: string, stage: MonsterStage): Promise<{ lore: string; mood: string }> => {
  if (!ai) return { lore: "Datos corruptos.", mood: "Glitch" };

  try {
    const prompt = `You are a Pokedex. Write a short bio (max 30 words) for a monster named "${name}" (${type}, stage ${stage}). 
    Also give a "Mood" (1 word).
    Return ONLY VALID JSON: { "lore": "string", "mood": "string" } in Spanish.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text || "{}";
    return JSON.parse(cleanJson(text));
  } catch (error) {
    console.error("Error generating lore:", error);
    return { lore: "Un ser misterioso de origen desconocido.", mood: "Neutral" };
  }
};

export const gamifyTaskDescription = async (taskTitle: string, role: string): Promise<{title: string, intro: string}> => {
    if (!ai) return { title: taskTitle, intro: "Nueva directiva asignada." };
    try {
        const prompt = `Turn this boring office task into a Fantasy RPG Quest name and intro.
        Task: "${taskTitle}"
        User Role: "${role}"
        
        Output format JSON:
        { 
          "title": "Fantasy Quest Name (Spanish)", 
          "intro": "One short sentence flavor text (Spanish)" 
        }`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        
        const text = response.text || "{}";
        const res = JSON.parse(cleanJson(text));
        
        return { 
            title: res.title || taskTitle, 
            intro: res.intro || "El destino del servidor depende de ti."
        };
    } catch (e) {
        console.error("Gamify error:", e);
        return { title: taskTitle, intro: "Misión prioritaria recibida." };
    }
}