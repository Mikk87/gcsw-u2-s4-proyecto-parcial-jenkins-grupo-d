/**
 * Fábrica de la aplicación Express para el Proyecto del Primer Parcial (CI/CD con Jenkins).
 *
 * Separa la construcción de la instancia `app` del arranque del servidor (`server.js`)
 * para facilitar pruebas unitarias y de integración aisladas con Supertest.
 */

const path = require('path');
const express = require('express');
const pkg = require('../package.json');
const { TaskService, DomainError } = require('./services/taskService');
const { createTaskRouter } = require('./routes/taskRoutes');

/** Tareas iniciales precargadas para demostrar el funcionamiento inmediato en el despliegue. */
const DEFAULT_SEED_TASKS = [
  {
    title: 'Configurar servidor Jenkins y plugins CI/CD',
    description: 'Instalar Jenkins LTS con plugins de Git, GitHub, Pipeline, JUnit y notificaciones.',
    priority: 'alta',
    status: 'completada',
    assignee: 'Grupo D'
  },
  {
    title: 'Implementar etapas Build, Test y Deploy en Jenkinsfile',
    description: 'Automatizar compilación, pruebas unitarias con reporte JUnit y despliegue en Docker.',
    priority: 'alta',
    status: 'completada',
    assignee: 'Grupo D'
  },
  {
    title: 'Configurar Webhook en GitHub y notificaciones automáticas',
    description: 'Conectar eventos push de GitHub al endpoint /github-webhook/ de Jenkins y alertas SMTP.',
    priority: 'media',
    status: 'en_progreso',
    assignee: 'Grupo D'
  }
];

/**
 * Crea y configura la aplicación Express.
 * @param {Object} options - Opciones de inicialización (e.g., `seedTasks`).
 * @returns {import('express').Express}
 */
function createApp(options = {}) {
  const app = express();
  const seedTasks = options.seedTasks !== undefined ? options.seedTasks : DEFAULT_SEED_TASKS;
  const taskService = new TaskService(seedTasks);

  // Metadatos del despliegue inyectados desde Docker / Jenkins en tiempo de construcción
  const buildMetadata = {
    project: 'Proyecto del Primer Parcial — Pipeline CI/CD con Jenkins',
    course: 'Gestión de la Configuración del Software (U2-S4)',
    university: 'Universidad de Guayaquil — Facultad de Ciencias Matemáticas y Físicas',
    group: 'Grupo D',
    version: process.env.APP_VERSION || pkg.version,
    buildNumber: process.env.BUILD_NUMBER || 'local',
    gitCommit: (process.env.GIT_COMMIT || 'local-dev').slice(0, 7),
    deployTime: process.env.DEPLOY_TIME || new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  };

  // Middlewares base
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  /**
   * Endpoint de verificación de salud utilizado por Docker HEALTHCHECK
   * y por el Smoke Test de la etapa Deploy del Jenkinsfile.
   */
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'OK',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      version: buildMetadata.version,
      buildNumber: buildMetadata.buildNumber,
      gitCommit: buildMetadata.gitCommit
    });
  });

  /** Endpoint con información institucional y trazabilidad del despliegue CI/CD. */
  app.get('/api/info', (req, res) => {
    res.status(200).json(buildMetadata);
  });

  // Rutas REST de tareas y métricas
  app.use('/api', createTaskRouter(taskService));

  // Middleware de ruta no encontrada para /api/*
  app.use('/api', (req, res) => {
    res.status(404).json({
      error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    });
  });

  // Middleware centralizado de manejo de errores
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof DomainError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'El cuerpo JSON enviado tiene un formato inválido.' });
    }
    return res.status(500).json({ error: 'Error interno del servidor.' });
  });

  return app;
}

module.exports = { createApp, DEFAULT_SEED_TASKS };
