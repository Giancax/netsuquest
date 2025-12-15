import React from 'react';
import { Item, User, Monster } from '../types';
import { Button } from './Button';

interface ShopProps {
    user: User;
    onPurchaseItem: (item: Item, cost: number) => void;
    onPurchaseXp: (monsterId: string, amount: number, cost: number) => void;
    onClose: () => void;
}

// Generate items based on user level logic
const generateShopItems = (level: number): Item[] => {
    const items: Item[] = [
        { id: 'acc_1', name: 'Gafas de Sol', description: 'Aumenta el estilo y un poco el Ataque.', type: 'ACCESSORY', price: 100, minLevel: 1, statBoost: { attack: 2 }, icon: '🕶️' },
        { id: 'acc_2', name: 'Taza de Café', description: 'Recupera energía. +50 HP Max.', type: 'ACCESSORY', price: 150, minLevel: 1, statBoost: { maxHp: 50 }, icon: '☕' },
        { id: 'acc_3', name: 'Mouse Gamer', description: '+5 Velocidad.', type: 'ACCESSORY', price: 200, minLevel: 1, statBoost: { speed: 5 }, icon: '🖱️' },
    ];

    if (level >= 5) {
        items.push(
            { id: 'acc_4', name: 'Teclado RGB', description: '+10 Ataque.', type: 'ACCESSORY', price: 500, minLevel: 5, statBoost: { attack: 10 }, icon: '⌨️' },
            { id: 'acc_5', name: 'Router Wifi 6', description: '+10 Velocidad.', type: 'ACCESSORY', price: 600, minLevel: 5, statBoost: { speed: 10 }, icon: '📡' },
            { id: 'acc_6', name: 'Firewall Físico', description: '+20 Defensa.', type: 'ACCESSORY', price: 650, minLevel: 5, statBoost: { defense: 20 }, icon: '🧱' },
            { id: 'acc_7', name: 'Batería Externa', description: '+100 HP Max.', type: 'ACCESSORY', price: 550, minLevel: 5, statBoost: { maxHp: 100 }, icon: '🔋' }
        );
    }
    
    if (level >= 10) {
        items.push(
            { id: 'acc_8', name: 'Servidor Blade', description: '+30 Ataque +30 HP.', type: 'ACCESSORY', price: 1200, minLevel: 10, statBoost: { attack: 30, maxHp: 30 }, icon: '🖥️' },
            { id: 'acc_9', name: 'Cable de Fibra', description: 'Velocidad extrema +25.', type: 'ACCESSORY', price: 1500, minLevel: 10, statBoost: { speed: 25 }, icon: '🧵' }
        );
    }

    return items;
};

export const Shop: React.FC<ShopProps> = ({ user, onPurchaseItem, onPurchaseXp, onClose }) => {
    const items = generateShopItems(user.level);
    const [selectedMonsterId, setSelectedMonsterId] = React.useState(user.activeMonsterId || user.team[0]?.id);
    const xpPackCost = 200;
    const xpPackAmount = 500;

    return (
        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl animate-fade-in">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-amber-400 flex items-center gap-2">🛒 Tienda TI</h2>
                <div className="flex items-center gap-4">
                    <div className="bg-slate-800 px-4 py-2 rounded-lg border border-amber-500/30 text-amber-300 font-bold">
                        💰 {user.gold} G
                    </div>
                    <Button onClick={onClose} variant="secondary">Salir</Button>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Items Section */}
                <div>
                    <h3 className="text-xl font-bold text-white mb-4">Accesorios y Hardware</h3>
                    <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2">
                        {items.map(item => (
                            <div key={item.id} className="bg-slate-800 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <div className="text-2xl">{item.icon}</div>
                                    <div>
                                        <div className="font-bold text-slate-200">{item.name}</div>
                                        <div className="text-xs text-slate-400">{item.description}</div>
                                    </div>
                                </div>
                                <Button 
                                    className="!px-3 !py-1 text-sm"
                                    disabled={user.gold < item.price}
                                    onClick={() => onPurchaseItem(item, item.price)}
                                >
                                    {item.price} G
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* XP Section */}
                <div>
                    <h3 className="text-xl font-bold text-white mb-4">Capacitación (XP)</h3>
                    <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                        <p className="text-sm text-slate-400 mb-4">Envía a tu compañero a un curso intensivo.</p>
                        
                        <div className="mb-4">
                            <label className="block text-xs text-slate-500 mb-1">Seleccionar Compañero</label>
                            <select 
                                className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white"
                                value={selectedMonsterId}
                                onChange={(e) => setSelectedMonsterId(e.target.value)}
                            >
                                {user.team.map(m => (
                                    <option key={m.id} value={m.id}>{m.name} (Lvl {m.level})</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex justify-between items-center bg-slate-900 p-3 rounded border border-slate-600">
                            <div>
                                <div className="font-bold text-indigo-300">Curso Básico</div>
                                <div className="text-xs text-slate-500">+{xpPackAmount} XP</div>
                            </div>
                            <Button 
                                disabled={user.gold < xpPackCost}
                                onClick={() => onPurchaseXp(selectedMonsterId, xpPackAmount, xpPackCost)}
                            >
                                {xpPackCost} G
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};