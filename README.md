# 🥖 La Preferida — Panadería & Repostería

Sistema de gestión completo para una panadería y repostería: catálogo de productos, pedidos en línea con notificaciones en tiempo real, ventas, facturación (PDF), reportes (Excel) y panel de administración con control de inventario y usuarios.

## Estado del despliegue

✅ **Listo para producción.** Preparado para desplegarse en **Render** (app Node.js) + **Neon** (PostgreSQL). El backend sirve también el frontend en un solo dominio (sin CORS ni proxy en producción).

## Tecnologías

### Backend (`backend/`)
| Tecnología | Uso |
|---|---|
| Node.js 20 LTS | Entorno de ejecución |
| Express 4 | API REST |
| Sequelize 6 + pg | ORM para PostgreSQL |
| PostgreSQL | Base de datos (Neon en producción / local en desarrollo) |
| Socket.IO 4 | Notificaciones en tiempo real (pedidos, stock) |
| JWT (jsonwebtoken) | Autenticación (expiración 8 h) |
| bcryptjs | Hash de contraseñas |
| pdfkit | Facturas en PDF |
| exceljs | Reportes en Excel |
| helmet / express-rate-limit / cors | Seguridad básica |
| dotenv | Variables de entorno |

### Frontend (`frontend/`)
| Tecnología | Uso |
|---|---|
| HTML + CSS + JavaScript vanilla | Interfaz (multi-página: inicio, login, registro y 3 dashboards) |
| Vite 5 | Servidor de desarrollo y build de producción |
| Socket.IO Client | Conexión en tiempo real |
| Chart.js | Gráficas del dashboard |
| SweetAlert2 | Alertas y diálogos |
| Font Awesome | Iconos |

## Arquitectura

```
Browser ──► ┌─────────────────────────────────────────────┐
            │  Express (puerto $PORT)                     │
            │  ├── /api/*          → rutas de la API      │
            │  ├── /socket.io/*    → notificaciones en    │
            │  │                     tiempo real          │
            │  └── / (estáticos)   → frontend/dist (build)│
            └───────────────┬─────────────────────────────┘
                            │
                     PostgreSQL (Neon)
```

- **Un solo dominio**: el backend sirve el build del frontend (`frontend/dist`) y todas las rutas `/api/*` y Socket.IO. No hay CORS en producción.
- En desarrollo, Vite sirve el frontend con proxy hacia `localhost:3000` para `/api` y `/socket.io`.

## Requisitos

- Node.js **20.11+** (LTS) — verificado en `package.json` con `engines`
- PostgreSQL 15 (local con Docker Compose, o Neon en la nube)

## Instalación local

### 1. Clonar e instalar dependencias

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Base de datos (opción local con Docker)

Levanta PostgreSQL + pgAdmin (opcional) con:

```bash
docker compose up -d
```

Esto crea `postgres` en el puerto `5432` con usuario `postgres`, contraseña `password` y base `la_preferida`.

### 3. Variables de entorno

```bash
cd backend
cp .env.example .env
```

Edita `.env` según tu entorno (los valores por defecto funcionan con el Docker Compose local).

### 4. Crear el esquema

En desarrollo el backend crea las tablas automáticamente al arrancar. Si prefieres migraciones explícitas:

```bash
cd backend
npm run db:migrate
```

### 5. Ejecutar

```bash
# Backend (puerto 3000)
cd backend
npm run dev

# Frontend (puerto 5173) — en otra terminal
cd frontend
npm run dev
```

Abre `http://localhost:5173`.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `PORT` | No | Puerto del servidor (Render lo asigna en producción) |
| `NODE_ENV` | No | `development` o `production` |
| `DATABASE_URL` | En producción | URL de conexión de Neon PostgreSQL |
| `POSTGRES_HOST` / `POSTGRES_PORT` / `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | En local | Conexión PostgreSQL local (si no hay `DATABASE_URL`) |
| `PGSSL` | No | `true` fuerza SSL (Neon); por defecto `true` en producción |
| `JWT_SECRET` | **Sí** | Secreto para firmar JWT (el servidor no arranca sin él) |
| `CORS_ORIGIN` | No | Orígenes permitidos (vacío = mismo origen) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | No | Crea el primer administrador en producción |
| `BACKUP_DIR` | No | Directorio de respaldos (por defecto `./backups`) |

## Comandos

### Backend
```bash
npm start              # Producción (node server.js)
npm run dev            # Desarrollo (nodemon)
npm run build          # Build del frontend (instala y compila con Vite)
npm run db:migrate     # Ejecuta migraciones de Sequelize
```

### Frontend
```bash
npm run dev            # Servidor de desarrollo Vite
npm run build          # Build de producción en dist/
npm run preview        # Previsualizar el build
```

## Estructura del proyecto

```
├── backend/
│   ├── config/            # Config de sequelize-cli
│   ├── middleware/        # Auth (JWT, permisos por rol)
│   ├── migrations/        # Migraciones de Sequelize
│   ├── routes/            # Rutas de la API
│   ├── backups/           # Respaldos locales (efímeros en Render)
│   ├── database.js        # Modelos Sequelize + conexión
│   ├── server.js          # Punto de entrada
│   └── .env.example       # Plantilla de variables de entorno
├── frontend/
│   ├── css/               # Estilos
│   ├── img/               # Imágenes de productos
│   ├── js/                # Lógica del frontend
│   └── *.html             # Páginas
├── docker-compose.yml     # PostgreSQL + pgAdmin (desarrollo)
├── Dockerfile             # Build de la imagen (opcional)
├── render.yaml            # Blueprint de Render
└── DEPLOY.md              # Guía paso a paso de despliegue
```

## Seguridad

- Contraseñas hasheadas con **bcrypt** (12 rondas).
- Tokens **JWT** con expiración de 8 horas y `JWT_SECRET` obligatorio (sin valores por defecto).
- **Permisos por rol** (Administrador / Empleado / Cliente) en todas las rutas protegidas.
- El registro público **solo crea clientes** (los roles de Empleado/Administrador se asignan desde el panel).
- **helmet**, **rate limiting** en `/api` y CORS restringido al mismo origen en producción.
- En producción **no se crean credenciales por defecto**; el primer administrador se define con `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
- `.env` y `node_modules/` están fuera de Git.

## Roles de acceso

| Rol | Acceso |
|---|---|
| **Administrador** | Todo: usuarios, productos, pedidos, ventas, reportes, respaldos, dashboard |
| **Empleado** | Pedidos, inventario/productos, ventas en mostrador |
| **Cliente** | Catálogo, crear y seguir sus pedidos, mis compras |

## Despliegue en Render + Neon

Sigue la guía completa en **[DEPLOY.md](DEPLOY.md)**.

Resumen rápido:
1. Crea una base PostgreSQL gratuita en **Neon** y copia su `DATABASE_URL`.
2. Sube el proyecto a **GitHub**.
3. En **Render**, crea un Web Service desde el repositorio con:
   - **Build Command**: `cd backend && npm install && npm run build`
   - **Start Command**: `cd backend && npx sequelize-cli db:migrate && npm start`
4. Define en Render: `NODE_ENV=production`, `PGSSL=true`, `DATABASE_URL`, `JWT_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`.

> Alternativa: usa `render.yaml` incluido en el repo (Blueprint de Render) y solo completa los secretos en el dashboard.
