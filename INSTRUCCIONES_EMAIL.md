# Configuración de EmailJS para Netsupport Quest

Para que el envío de correos funcione, sigue estos pasos:

## 1. Crear el Servicio (Service)
1. Ve a **Email Services**.
2. Agrega un servicio tipo **SMTP**.
3. Configura:
   - Host: `mail.mundoportatil.cl`
   - User: `alertas@mundoportatil.cl`
   - Password: (Tu contraseña)
4. Copia el **Service ID** (ej. `service_xyz`) y pégalo en `services/notificationService.ts`.

## 2. Crear la Plantilla (Template)
1. Ve a **Email Templates**.
2. Crea una nueva plantilla.
3. En la pestaña **Settings** (Configuración):
   - **Template ID:** `template_alerta_tareas` (o actualiza el código si usas otro).
   - **To Email:** `{{to_email}}` (CRÍTICO: Sin esto no llegará al destinatario).
   - **From Name:** `{{from_name}}`
   - **Subject:** `{{subject}}`

4. En la pestaña **Content** (Diseño), pega el siguiente HTML en el código fuente `< >`:

```html
<div style="font-family: sans-serif; background-color: #0f172a; padding: 20px; color: #e2e8f0;">
    <div style="max-width: 600px; margin: 0 auto; background: #1e293b; border-radius: 10px; border: 1px solid #334155;">
        <div style="background: #4f46e5; padding: 15px; color: white; text-align: center;">
            <h2 style="margin:0;">{{from_name}}</h2>
        </div>
        <div style="padding: 20px;">
            <p style="font-size: 16px;">{{message}}</p>
            <hr style="border-color: #334155;">
            <p style="font-size: 12px; color: #94a3b8;">
                Prioridad: {{priority}}<br>
                Remitente: {{from_email}}
            </p>
        </div>
    </div>
</div>
```

## 3. Conectar el Código
1. Ve a **Account** (tu perfil en EmailJS) -> **API Keys**.
2. Copia tu **Public Key**.
3. Abre `services/notificationService.ts` en tu código.
4. Reemplaza las constantes al inicio:
   ```typescript
   const EMAIL_SERVICE_ID = 'tu_service_id';
   const EMAIL_TEMPLATE_ID = 'template_alerta_tareas';
   const EMAIL_PUBLIC_KEY = 'tu_public_key';
   ```
5. Descomenta la línea `await emailjs.send(...)`.
