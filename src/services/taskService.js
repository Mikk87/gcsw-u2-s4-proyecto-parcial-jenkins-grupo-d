/**
 * Servicio de gestión de tareas (capa de lógica de negocio).
 *
 * Administra el ciclo de vida CRUD de tareas en memoria, aplicando validaciones
 * de integridad y calculando métricas de avance para el tablero del Grupo D.
 */

const VALID_PRIORITIES = ['alta', 'media', 'baja'];
const VALID_STATUSES = ['pendiente', 'en_progreso', 'completada'];

/**
 * Error de dominio para distinguir fallos de validación (HTTP 400)
 * o recursos inexistentes (HTTP 404) de errores internos del servidor.
 */
class DomainError extends Error {
  /**
   * @param {string} message - Descripción legible del error.
   * @param {number} statusCode - Código de estado HTTP asociado.
   */
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'DomainError';
    this.statusCode = statusCode;
  }
}

class TaskService {
  /**
   * Inicializa el servicio con tareas de ejemplo opcionales para demostración.
   * @param {Array<Object>} initialTasks - Lista opcional de tareas iniciales.
   */
  constructor(initialTasks = []) {
    this.tasks = [];
    this.nextId = 1;

    for (const item of initialTasks) {
      this.createTask(item);
    }
  }

  /**
   * Lista todas las tareas, permitiendo filtrar por estado y/o prioridad.
   * @param {Object} filters - Filtros opcionales `{ status, priority }`.
   * @returns {Array<Object>} Arreglo de tareas que cumplen los filtros.
   */
  listTasks(filters = {}) {
    const { status, priority } = filters;

    if (status && !VALID_STATUSES.includes(status)) {
      throw new DomainError(
        `Estado inválido '${status}'. Valores permitidos: ${VALID_STATUSES.join(', ')}.`,
        400
      );
    }

    if (priority && !VALID_PRIORITIES.includes(priority)) {
      throw new DomainError(
        `Prioridad inválida '${priority}'. Valores permitidos: ${VALID_PRIORITIES.join(', ')}.`,
        400
      );
    }

    return this.tasks
      .filter((task) => (!status || task.status === status))
      .filter((task) => (!priority || task.priority === priority))
      .map((task) => ({ ...task }));
  }

  /**
   * Obtiene una tarea específica por su identificador numérico.
   * @param {number|string} id - Identificador de la tarea.
   * @returns {Object} Copia de la tarea encontrada.
   */
  getTaskById(id) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new DomainError('El identificador de la tarea debe ser un entero positivo.', 400);
    }

    const found = this.tasks.find((task) => task.id === numericId);
    if (!found) {
      throw new DomainError(`No se encontró la tarea con ID ${numericId}.`, 404);
    }

    return { ...found };
  }

  /**
   * Crea una nueva tarea validando título, prioridad y estado.
   * @param {Object} payload - Datos de la nueva tarea.
   * @returns {Object} Tarea recién creada.
   */
  createTask(payload = {}) {
    const rawTitle = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (rawTitle.length < 3) {
      throw new DomainError('El título de la tarea es obligatorio y debe tener al menos 3 caracteres.', 400);
    }

    const description = typeof payload.description === 'string' ? payload.description.trim() : '';
    const priority = payload.priority || 'media';
    const status = payload.status || 'pendiente';
    const assignee = typeof payload.assignee === 'string' && payload.assignee.trim()
      ? payload.assignee.trim()
      : 'Grupo D';

    if (!VALID_PRIORITIES.includes(priority)) {
      throw new DomainError(
        `Prioridad inválida '${priority}'. Valores permitidos: ${VALID_PRIORITIES.join(', ')}.`,
        400
      );
    }

    if (!VALID_STATUSES.includes(status)) {
      throw new DomainError(
        `Estado inválido '${status}'. Valores permitidos: ${VALID_STATUSES.join(', ')}.`,
        400
      );
    }

    const now = new Date().toISOString();
    const task = {
      id: this.nextId++,
      title: rawTitle,
      description,
      priority,
      status,
      assignee,
      createdAt: now,
      updatedAt: now
    };

    this.tasks.push(task);
    return { ...task };
  }

  /**
   * Actualiza parcialmente los campos permitidos de una tarea existente.
   * @param {number|string} id - Identificador de la tarea.
   * @param {Object} updates - Campos a modificar.
   * @returns {Object} Tarea actualizada.
   */
  updateTask(id, updates = {}) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new DomainError('El identificador de la tarea debe ser un entero positivo.', 400);
    }

    const index = this.tasks.findIndex((task) => task.id === numericId);
    if (index === -1) {
      throw new DomainError(`No se encontró la tarea con ID ${numericId}.`, 404);
    }

    const current = this.tasks[index];
    const next = { ...current };

    if (updates.title !== undefined) {
      const trimmed = typeof updates.title === 'string' ? updates.title.trim() : '';
      if (trimmed.length < 3) {
        throw new DomainError('El título debe tener al menos 3 caracteres.', 400);
      }
      next.title = trimmed;
    }

    if (updates.description !== undefined) {
      next.description = typeof updates.description === 'string' ? updates.description.trim() : '';
    }

    if (updates.priority !== undefined) {
      if (!VALID_PRIORITIES.includes(updates.priority)) {
        throw new DomainError(
          `Prioridad inválida '${updates.priority}'. Valores permitidos: ${VALID_PRIORITIES.join(', ')}.`,
          400
        );
      }
      next.priority = updates.priority;
    }

    if (updates.status !== undefined) {
      if (!VALID_STATUSES.includes(updates.status)) {
        throw new DomainError(
          `Estado inválido '${updates.status}'. Valores permitidos: ${VALID_STATUSES.join(', ')}.`,
          400
        );
      }
      next.status = updates.status;
    }

    if (updates.assignee !== undefined && typeof updates.assignee === 'string' && updates.assignee.trim()) {
      next.assignee = updates.assignee.trim();
    }

    next.updatedAt = new Date().toISOString();
    this.tasks[index] = next;
    return { ...next };
  }

  /**
   * Elimina una tarea existente por su ID.
   * @param {number|string} id - Identificador de la tarea a eliminar.
   * @returns {Object} Tarea eliminada.
   */
  deleteTask(id) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new DomainError('El identificador de la tarea debe ser un entero positivo.', 400);
    }

    const index = this.tasks.findIndex((task) => task.id === numericId);
    if (index === -1) {
      throw new DomainError(`No se encontró la tarea con ID ${numericId}.`, 404);
    }

    const [removed] = this.tasks.splice(index, 1);
    return { ...removed };
  }

  /**
   * Calcula estadísticas agregadas del tablero de tareas.
   * @returns {Object} Resumen numérico por estado, prioridad y porcentaje de avance.
   */
  getStats() {
    const total = this.tasks.length;
    const byStatus = {
      pendiente: 0,
      en_progreso: 0,
      completada: 0
    };
    const byPriority = {
      alta: 0,
      media: 0,
      baja: 0
    };

    for (const task of this.tasks) {
      byStatus[task.status] = (byStatus[task.status] || 0) + 1;
      byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;
    }

    const completionRate = total === 0 ? 0 : Math.round((byStatus.completada / total) * 100);

    return {
      total,
      byStatus,
      byPriority,
      completionRate
    };
  }
}

module.exports = {
  TaskService,
  DomainError,
  VALID_PRIORITIES,
  VALID_STATUSES
};
