# Guía de Despliegue — La Preferida en Render + Neon

Guía paso a paso para desplegar **La Preferida** de forma gratuita usando **Render** (aplicación Node.js + Express) y **Neon** (PostgreSQL). El backend sirve también el frontend, por lo que todo funciona en **un solo dominio** sin problemas de CORS.

---

## 1. Crear cuenta en Neon

1. Entra a https://neon.tech y crea una cuenta (puedes usar tu cuenta de GitHub/Google).
2. En el dashboard, haz clic en **Create a project**.
3. Nombra el proyecto (ej. `la-preferida`), elige una región cercana y selecciona el plan **Free**.
4. Cuando el proyecto esté listo, Neon te muestra las credenciales de conexión.

## 2. Crear la base de datos PostgreSQL

1. En el dashboard de Neon, abre tu proyecto.
2. Copia la cadena de conexión. Para esta app usa la URL de **pooled** o **direct** de tipo:
   ```
   postgresql://usuario:contrasena@ep-xxxxx.us-east-2.aws.neon.tech/lapreferida?sslmode=require
   ```
   Si no viene con `?sslmode=require`, la añades manualmente (o deja que `PGSSL=true` se encargue).
3. Guarda esa URL en un lugar seguro: la usarás en Render y **nunca la subas a Git**.

> Las tablas se crean automáticamente al desplegar (las migraciones se ejecutan en el arranque). No necesitas crear tablas a mano.

## 3. Crear cuenta en Render

1. Entra a https://render.com y crea una cuenta gratuita (puedes usar GitHub).
2. Conecta tu cuenta de GitHub para que Render pueda leer tu repositorio.

## 4. Subir el proyecto a GitHub

Desde tu máquina (después de revisar los cambios):

```bash
git add .
git commit -m "Preparar proyecto para producción (Render + Neon)"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/la-preferida.git
git push -u origin main
```

## 5. Conectar el repositorio en Render

1. En Render, haz clic en **New → Web Service** (o **Blueprint** si quieres usar `render.yaml`).
2. Selecciona el repositorio `la-preferida`.
3. Render detectará `render.yaml` (Blueprint) automáticamente si eliges esa opción.

### Si NO usas `render.yaml` (configuración manual del Web Service):

- **Name**: `la-preferida`
- **Runtime**: `Node`
- **Region**: la más cercana a tus clientes
- **Branch**: `main`

### Build Command
```
cd backend && npm install && npm run build
```

> `npm run build` instala las dependencias del frontend y genera el build de producción con Vite en `frontend/dist`.

### Start Command
```
cd backend && npx sequelize-cli db:migrate && npm start
```

> Las migraciones se ejecutan antes de arrancar el servidor.

### Plan
- Selecciona el plan **Free** (el servicio entra en reposo tras 15 min de inactividad; la primera petición tarda unos segundos en "despertar").

## 6. Configurar variables de entorno en Render

En la sección **Environment** de tu servicio, agrega:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `PGSSL` | `true` |
| `DATABASE_URL` | La URL de conexión de Neon (paso 2) — **secreto** |
| `JWT_SECRET` | Genera uno fuerte: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` — **secreto** |
| `SEED_ADMIN_EMAIL` | Correo del primer administrador (ej. `admin@tudominio.com`) — **secreto** |
| `SEED_ADMIN_PASSWORD` | Contraseña fuerte para ese administrador — **secreto** |
| `CORS_ORIGIN` | Déjala vacía (mismo origen). Solo llénala si sirves el frontend desde otro dominio. |

> `PORT` lo asigna Render automáticamente (se inyecta como variable de entorno y el backend lo usa vía `process.env.PORT`). No la configures.

## 7. Realizar el deploy

1. Haz clic en **Create Web Service**.
2. Render hará el build y ejecutará las migraciones automáticamente.
3. Espera a que el estado pase de *Deploying* a *Live* (puede tardar 2–5 minutos).
4. Cuando esté en vivo, verás una URL tipo `https://la-preferida.onrender.com`.

## 8. Comprobaciones finales

Reemplaza `TU_URL` por la URL de tu servicio y verifica:

1. **API**: `https://TU_URL/api/health` → debe responder `{"success": true, ...}`
2. **Login**: entra a `https://TU_URL/login.html` e inicia sesión con el correo/contraseña de `SEED_ADMIN_*`
3. **Productos**: revisa que el catálogo cargue en la página de inicio y en el panel
4. **Pedidos**: crea un pedido como cliente y verifica que aparezca al empleado/administrador
5. **Ventas**: registra/consulta ventas en el panel de administración
6. **Reportes**: genera un reporte desde el dashboard
7. **Socket.IO**: haz dos pestañas; un nuevo pedido debe notificarse en tiempo real
8. **PDF**: genera una factura en PDF (se descarga desde el panel)
9. **Excel**: exporta un reporte en Excel
10. **Imágenes**: verifica que las imágenes de los productos carguen (están servidas por el mismo dominio)

> Si algún usuario administrador no se creó (por ejemplo, si agregaste `SEED_ADMIN_*` después del primer deploy), cambia una de esas variables en Render (agrega un espacio) y haz **Deploy** nuevamente, o crea el usuario desde el panel de administración si ya existe otro admin.

---

## Limitaciones y notas

- **Disco efímero en Render**: los respaldos locales (`/api/backup`) se guardan en `backend/backups`, que en Render **se borra al reiniciar** el servicio. Úsalos como respaldo temporal. Para persistencia, Neon tiene sus propios backups automáticos. El código ya acepta la variable `BACKUP_DIR` para apuntar a un storage externo (S3, etc.) en el futuro.
- **Imágenes**: las imágenes de los productos son estáticas y viajan en el repositorio. No uses Render como almacenamiento permanente para imágenes subidas por usuarios.
- **Plan Free de Render**: el servicio se duerme con inactividad y se reinicia ocasionalmente (el primer acceso puede tardar ~50s).
- **Neon Free**: la base se pausa tras inactividad; se reactiva automáticamente con la primera conexión.
