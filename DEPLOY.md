# Guía de Despliegue — La Preferida

```
GitHub
   │
   ├── frontend/ ─→ Vercel  (HTML + Vite)
   │
   └── backend/  ─→ Render  (Node.js + Express)
                      │
                      ├── Neon PostgreSQL  (DATABASE_URL)
                      └── Cloudinary      (imágenes de productos)
```

---

## 1. Crear base de datos en Neon

1. Entra a https://neon.tech y crea una cuenta (GitHub/Google).
2. **Create a project** → nombre: `la-preferida`, región cercana, plan Free.
3. Copia la cadena de conexión (pooled connection string):
   ```
   postgresql://usuario:contrasena@ep-xxxxx.us-east-2.aws.neon.tech/lapreferida?sslmode=require
   ```
4. Guarda esa URL como `DATABASE_URL` — **nunca la subas a Git**.

> Las tablas se crean automáticamente en el primer deploy (las migraciones de Sequelize se ejecutan en el arranque).

---

## 2. Crear cuenta en Cloudinary

1. Entra a https://cloudinary.com y crea una cuenta gratuita.
2. En el **Dashboard** de Cloudinary copia:
   - `Cloud Name`
   - `API Key`
   - `API Secret`
3. Guarda estos tres valores — los usarás en Render.

---

## 3. Subir a GitHub

```bash
git add .
git commit -m "Preparar proyecto para producción (Render + Vercel + Neon + Cloudinary)"
git branch -M main
# Si es un repositorio nuevo:
git remote add origin https://github.com/TU_USUARIO/la-preferida.git
git push -u origin main
```

---

## 4. Desplegar Backend en Render

1. Entra a https://render.com y crea una cuenta.
2. **New → Web Service** → selecciona tu repositorio.
3. Render detectará `render.yaml` automáticamente (Blueprint). Si no, configura manualmente:

| Campo | Valor |
|---|---|
| **Runtime** | Node |
| **Branch** | main |
| **Build Command** | `cd backend && npm install && npm run build` |
| **Start Command** | `cd backend && npx sequelize-cli db:migrate && npm start` |

4. En **Environment**, agrega estas variables (sin valores en el repositorio):

| Variable | Descripción |
|---|---|
| `NODE_ENV` | `production` |
| `PGSSL` | `true` |
| `DATABASE_URL` | URL de Neon (paso 1) |
| `JWT_SECRET` | Genera uno fuerte: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGIN` | URL de Vercel (la obtendrás en el paso 5, puedes dejarla vacía inicialmente y actualizar después) |
| `SEED_ADMIN_EMAIL` | Correo del primer administrador |
| `SEED_ADMIN_PASSWORD` | Contraseña fuerte para ese administrador |
| `CLOUDINARY_CLOUD_NAME` | Cloud Name de Cloudinary |
| `CLOUDINARY_API_KEY` | API Key de Cloudinary |
| `CLOUDINARY_API_SECRET` | API Secret de Cloudinary |

> `PORT` lo asigna Render automáticamente — NO la configures.

5. **Create Web Service** → espera que el estado sea *Live*.
6. Copia la URL del servicio: `https://la-preferida.onrender.com` (ejemplo).

---

## 5. Desplegar Frontend en Vercel

1. Entra a https://vercel.com y crea una cuenta.
2. **New Project** → importa tu repositorio de GitHub.
3. Vercel detectará Vite. Configura:

| Campo | Valor |
|---|---|
| **Root Directory** | `frontend` |
| **Framework** | Vite |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

4. En **Environment Variables** agrega:

| Variable | Valor |
|---|---|
| `VITE_API_URL` | URL del servicio de Render (ej. `https://la-preferida.onrender.com`) |

5. **Deploy** → copia la URL del frontend (ej. `https://la-preferida.vercel.app`).

---

## 6. Actualizar CORS_ORIGIN en Render

Una vez que tengas la URL de Vercel:
1. Ve a tu servicio en Render → **Environment**.
2. Actualiza `CORS_ORIGIN` con la URL exacta de Vercel:
   ```
   CORS_ORIGIN=https://la-preferida.vercel.app
   ```
3. Render redesplegará automáticamente.

---

## 7. Verificaciones finales

Reemplaza `TU_URL_BACKEND` y `TU_URL_FRONTEND`:

1. **API Health**: `https://TU_URL_BACKEND/api/health` → `{"success": true, ...}`
2. **Login**: `https://TU_URL_FRONTEND/login.html` → login con SEED_ADMIN_EMAIL/PASSWORD
3. **Catálogo**: productos visibles y con imágenes
4. **Pedidos**: crear pedido como cliente, ver en panel de empleado/admin
5. **Socket.IO**: abrir dos pestañas, comprobar notificaciones en tiempo real
6. **Cloudinary**: crear/editar producto y subir imagen desde el formulario

---

## Notas importantes

- **Plan Free de Render**: el servicio se duerme tras 15 min de inactividad. La primera petición puede tardar ~50 segundos en "despertar".
- **Plan Free de Neon**: la base de datos se pausa por inactividad y se reactiva automáticamente.
- **Backups**: el disco de Render es efímero. Los respaldos locales (`/api/backup`) se pierden al reiniciar. Neon tiene backups automáticos.
- **Imágenes estáticas**: las imágenes en `frontend/public/img/` (croissant.png, etc.) siguen funcionando desde Vercel CDN.
- **Imágenes dinámicas**: las nuevas imágenes de productos se almacenan en Cloudinary y permanecen aunque Render se reinicie.
