/**
 * Enrutador REST para el recurso de tareas (`/api/tasks`) y estadísticas (`/api/stats`).
 *
 * Delega las reglas de negocio al `TaskService` y propaga cualquier `DomainError`
 * al middleware centralizado de manejo de errores.
 */

const express = require('express');

/**
 * Crea un router de Express inyectando la instancia de `TaskService`.
 * @param {import('../services/taskService').TaskService} taskService
 * @returns {import('express').Router}
 */
function createTaskRouter(taskService) {
  const router = express.Router();

  // GET /api/tasks?status=...&priority=...
  router.get('/tasks', (req, res, next) => {
    try {
      const tasks = taskService.listTasks({
        status: req.query.status,
        priority: req.query.priority
      });
      res.json({ count: tasks.length, data: tasks });
    } catch (error) {
      next(error);
    }
  });

  // GET /api/stats
  router.get('/stats', (req, res) => {
    res.json(taskService.getStats());
  });

  // GET /api/tasks/:id
  router.get('/tasks/:id', (req, res, next) => {
    try {
      const task = taskService.getTaskById(req.params.id);
      res.json(task);
    } catch (error) {
      next(error);
    }
  });

  // POST /api/tasks
  router.post('/tasks', (req, res, next) => {
    try {
      const created = taskService.createTask(req.body);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  });

  // PATCH /api/tasks/:id
  router.patch('/tasks/:id', (req, res, next) => {
    try {
      const updated = taskService.updateTask(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  // DELETE /api/tasks/:id
  router.delete('/tasks/:id', (req, res, next) => {
    try {
      const deleted = taskService.deleteTask(req.params.id);
      res.json({ message: 'Tarea eliminada correctamente.', data: deleted });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createTaskRouter };
