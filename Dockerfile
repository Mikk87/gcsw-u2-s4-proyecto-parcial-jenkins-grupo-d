# Imagen oficial liviana de Node.js 22 LTS sobre Alpine Linux
FROM node:22-alpine

# Metadatos de trazabilidad inyectados desde Jenkins durante la etapa Build
ARG APP_VERSION=1.0.0
ARG BUILD_NUMBER=local
ARG GIT_COMMIT=local-dev
ARG DEPLOY_TIME=desarrollo

ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=${APP_VERSION} \
    BUILD_NUMBER=${BUILD_NUMBER} \
    GIT_COMMIT=${GIT_COMMIT} \
    DEPLOY_TIME=${DEPLOY_TIME}

WORKDIR /app

# Instalar únicamente dependencias de producción para mantener la imagen reducida
COPY package*.json ./
RUN npm ci --omit=dev

# Copiar código fuente y script de validación
COPY src ./src
COPY scripts ./scripts

# Ejecutar verificación de compilación/sintaxis dentro del contenedor
RUN npm run build

EXPOSE 3000

# Verificación periódica de salud del servicio HTTP
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
