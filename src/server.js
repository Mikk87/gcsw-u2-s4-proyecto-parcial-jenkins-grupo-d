/**
 * Punto de entrada del servidor HTTP de producción/pruebas.
 *
 * Inicia la aplicación Express en el puerto configurado mediante la variable
 * de entorno `PORT` (por defecto `3000`).
 */

const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[GCSW Grupo D] Servidor CI/CD escuchando en http://localhost:${PORT}`);
  console.log(`[GCSW Grupo D] Healthcheck disponible en http://localhost:${PORT}/health`);
});
