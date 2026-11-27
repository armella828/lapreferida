# =============================================
# Dockerfile — La Preferida (backend + frontend)
# Multi-stage: compila el frontend y sirve todo
# desde un solo contenedor Node.js.
# =============================================

# ---- Etapa 1: build del frontend ----
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# ---- Etapa 2: dependencias del backend ----
FROM node:20-alpine AS backend-deps
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --omit=dev

# ---- Etapa 3: imagen final ----
FROM node:20-alpine AS runtime
WORKDIR /app/backend
ENV NODE_ENV=production

# Copiar backend (código y dependencias)
COPY --from=backend-deps /app/backend/node_modules ./node_modules
COPY backend/package.json ./
COPY backend/server.js ./
COPY backend/database.js ./
COPY backend/check_db.js ./
COPY backend/.sequelizerc ./
COPY backend/migrate_nuevos_productos.js ./
COPY backend/middleware ./middleware
COPY backend/routes ./routes
COPY backend/config ./config
COPY backend/migrations ./migrations
COPY analisis /app/analisis

# Copiar el build del frontend generado en la etapa 1
COPY --from=frontend-build /app/frontend/dist ../frontend/dist

# Directorio de respaldos (efímero; usa BACKUP_DIR externo para persistencia)
RUN mkdir -p backups

EXPOSE 3000

# En producción las tablas las crean las migraciones.
CMD ["sh", "-c", "npx sequelize-cli db:migrate && node server.js"]
