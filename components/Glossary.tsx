import React from 'react';
import { Button } from './Button';

interface GlossaryProps {
    onClose: () => void;
}

export const Glossary: React.FC<GlossaryProps> = ({ onClose }) => {
    const terms = [
        { term: "Experiencia (XP)", desc: "Puntos de Sabiduría Ancestral que obtienes al resolver problemas complejos.", normal: "Indicador de progreso laboral." },
        { term: "Oro (G)", desc: "Monedas forjadas en las minas del servidor central.", normal: "Créditos para canjear beneficios o accesorios." },
        { term: "Monstruo / Compañero", desc: "Espíritu digital invocado desde la nube que evoluciona con tu conocimiento.", normal: "Avatar personalizable." },
        { term: "Misiones", desc: "Directivas del Alto Mando para mantener el equilibrio del reino digital.", normal: "Tareas diarias de oficina." },
        { term: "Evolución", desc: "Metamorfosis sagrada que ocurre en los niveles 15 y 30.", normal: "Actualización visual del avatar al subir de nivel." },
        { term: "Combate PvP", desc: "Duelo de algoritmos para medir la eficiencia de tu código genético.", normal: "Minijuego amistoso entre colegas." },
        { term: "Mana / Energía", desc: "Recurso vital para ejecutar hechizos de soporte.", normal: "Capacidad diaria de trabajo." },
    ];

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-slate-900 border border-indigo-500/50 rounded-2xl p-6 max-w-2xl w-full shadow-[0_0_50px_rgba(79,70,229,0.2)]">
                <div className="flex justify-between items-center mb-6 border-b border-slate-700 pb-4">
                    <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">📖 Códice del Sistema (Glosario)</h2>
                    <Button variant="ghost" onClick={onClose}>✕</Button>
                </div>
                
                <div className="grid gap-4 max-h-[60vh] overflow-y-auto pr-2">
                    {terms.map((t, idx) => (
                        <div key={idx} className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 hover:border-indigo-500/30 transition-colors">
                            <h3 className="text-lg font-bold text-indigo-300 mb-1">{t.term}</h3>
                            <p className="text-slate-200 text-sm mb-2">{t.desc}</p>
                            <p className="text-xs text-slate-500 italic">({t.normal})</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};