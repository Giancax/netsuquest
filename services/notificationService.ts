import { Task, User } from "../types";
// Import EmailJS - You must run: npm install @emailjs/browser
import emailjs from '@emailjs/browser';

const NOTIFICATION_KEY = 'netsupport_notifications_log';

// ==================================================================================
// ⚠️ ZONA DE CONFIGURACIÓN DE CORREO (EMAILJS) ⚠️
// ==================================================================================
// 1. Ve a https://dashboard.emailjs.com/admin/account para obtener tu Public Key
// 2. Ve a Email Services para obtener el Service ID
// 3. Ve a Email Templates para obtener el Template ID
// ==================================================================================

const EMAIL_SERVICE_ID = 'service_mundoportatil';   // <--- PEGA TU SERVICE ID AQUÍ (ej: service_z8s9f7)
const EMAIL_TEMPLATE_ID = 'template_alerta_tareas'; // <--- PEGA TU TEMPLATE ID AQUÍ (ej: template_8d7f6g)
const EMAIL_PUBLIC_KEY = 'TU_PUBLIC_KEY_EMAILJS';   // <--- PEGA TU PUBLIC KEY AQUÍ (ej: user_98s7df89s7d)

// Cambia esto a TRUE cuando hayas puesto las claves reales arriba
const ENABLE_REAL_EMAILS = false; 

// ==================================================================================

interface NotificationLog {
    taskId: string;
    lastNotifiedAt: number;
}

export const notificationService = {
    /**
     * Verifica tareas por vencer y envía correos usando la configuración de MundoPortatil.
     */
    checkAndSimulateEmail: async (user: User, tasks: Task[]): Promise<string[]> => {
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        const alerts: string[] = [];
        
        // Cargar historial para no spammear
        const historyStr = localStorage.getItem(NOTIFICATION_KEY);
        let history: NotificationLog[] = historyStr ? JSON.parse(historyStr) : [];

        // Filtrar tareas que vencen en 48 horas o menos
        const pendingTasks = tasks.filter(task => {
            if (task.completed || !task.dueDate) return false;
            const timeDiff = task.dueDate - now;
            return timeDiff > 0 && timeDiff <= oneDayMs * 2;
        });

        if (pendingTasks.length > 0) {
            console.group('🔌 SMTP CONNECTION INIT');
            console.log(`Host: mail.mundoportatil.cl (via EmailJS)`);
            console.log(`Mode: ${ENABLE_REAL_EMAILS ? 'REAL SENDING' : 'SIMULATION'}`);
            console.groupEnd();
        }

        for (const task of pendingTasks) {
            // Verificar si ya notificamos hoy
            const alreadyNotified = history.find(h => h.taskId === task.id && (now - h.lastNotifiedAt) < oneDayMs);
            
            if (!alreadyNotified) {
                // 1. Definir destinatario forzando dominio @netsupport.cl
                // Si el usuario ya tiene el correo correcto se usa, si no, se extrae el nombre
                let recipientEmail = user.email;
                if (!recipientEmail.includes('@netsupport.cl')) {
                    const usernameSlug = user.username.toLowerCase().replace(/\s+/g, '.');
                    recipientEmail = `${usernameSlug}@netsupport.cl`;
                }

                const emailParams = {
                    to_email: recipientEmail,
                    from_name: "Intranet Netsupport",
                    from_email: "alertas@mundoportatil.cl",
                    subject: `⚠️ ALERTA: Misión [${task.title}] por expirar`,
                    message: `Estimado Agente ${user.username}, la tarea "${task.title}" vence el ${new Date(task.dueDate!).toLocaleDateString()}. Complétela en la intranet para asegurar su recompensa de XP.`,
                    priority: "High"
                };

                // 2. Intento de envío
                try {
                    console.log(`[SMTP SENDING] RCPT TO: <${recipientEmail}> VIA mail.mundoportatil.cl`);
                    
                    if (ENABLE_REAL_EMAILS) {
                        // ENVÍO REAL
                        await emailjs.send(EMAIL_SERVICE_ID, EMAIL_TEMPLATE_ID, emailParams, EMAIL_PUBLIC_KEY);
                        alerts.push(`📧 CORREO ENVIADO a ${recipientEmail}`);
                    } else {
                        // SIMULACIÓN
                        await new Promise(r => setTimeout(r, 800)); 
                        alerts.push(`📧 (Simulado) Enviado a ${recipientEmail}`);
                        console.warn('Simulación de envío. Pon ENABLE_REAL_EMAILS = true para enviar de verdad.');
                    }
                    
                    console.log(`[SMTP OK] 250 2.0.0 OK ${Date.now()}`);
                    
                    // Actualizar historial
                    history = history.filter(h => h.taskId !== task.id);
                    history.push({ taskId: task.id, lastNotifiedAt: now });

                } catch (error) {
                    console.error('[SMTP ERROR] Connection refused or Auth failed', error);
                    alerts.push(`❌ Error enviando correo a ${recipientEmail}`);
                }
            }
        }

        localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(history));
        return alerts;
    }
}