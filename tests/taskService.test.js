/**
 * Pruebas unitarias para `TaskService` (capa de lógica de negocio).
 *
 * Valida la creación, consulta, actualización, eliminación, filtrado,
 * cálculo de estadísticas y manejo de errores de dominio.
 */

const { TaskService, DomainError } = require('../src/services/taskService');

describe('TaskService — Pruebas Unitarias', () => {
  let service;

  beforeEach(() => {
    service = new TaskService();
  });

  test('crea una tarea válida asignando valores por defecto', () => {
    const task = service.createTask({ title: 'Configurar Jenkinsfile' });

    expect(task.id).toBe(1);
    expect(task.title).toBe('Configurar Jenkinsfile');
    expect(task.priority).toBe('media');
    expect(task.status).toBe('pendiente');
    expect(task.assignee).toBe('Grupo D');
    expect(task.createdAt).toBeDefined();
  });

  test('rechaza crear una tarea con título vacío o menor a 3 caracteres', () => {
    expect(() => service.createTask({ title: '' })).toThrow(DomainError);
    expect(() => service.createTask({ title: 'ab' })).toThrow('al menos 3 caracteres');
  });

  test('rechaza prioridades o estados fuera de catálogo', () => {
    expect(() => service.createTask({ title: 'Tarea válida', priority: 'urgente' })).toThrow(DomainError);
    expect(() => service.createTask({ title: 'Tarea válida', status: 'archivada' })).toThrow(DomainError);
  });

  test('lista tareas aplicando filtros por estado y prioridad', () => {
    service.createTask({ title: 'Configurar Docker', priority: 'alta', status: 'completada' });
    service.createTask({ title: 'Escribir pruebas', priority: 'alta', status: 'pendiente' });
    service.createTask({ title: 'Grabar video', priority: 'baja', status: 'pendiente' });

    expect(service.listTasks()).toHaveLength(3);
    expect(service.listTasks({ status: 'pendiente' })).toHaveLength(2);
    expect(service.listTasks({ priority: 'alta' })).toHaveLength(2);
    expect(service.listTasks({ status: 'pendiente', priority: 'alta' })).toHaveLength(1);
  });

  test('actualiza estado y título de una tarea existente', () => {
    const created = service.createTask({ title: 'Webhook GitHub' });
    const updated = service.updateTask(created.id, {
      title: 'Webhook GitHub verificado',
      status: 'completada',
      priority: 'alta'
    });

    expect(updated.title).toBe('Webhook GitHub verificado');
    expect(updated.status).toBe('completada');
    expect(updated.priority).toBe('alta');
  });

  test('lanza error 404 al consultar o eliminar una tarea inexistente', () => {
    expect(() => service.getTaskById(999)).toThrow(DomainError);
    expect(() => service.deleteTask(999)).toThrow(DomainError);
  });

  test('elimina una tarea y la remueve del listado', () => {
    const created = service.createTask({ title: 'Tarea temporal' });
    const removed = service.deleteTask(created.id);

    expect(removed.id).toBe(created.id);
    expect(service.listTasks()).toHaveLength(0);
  });

  test('calcula estadísticas y porcentaje de avance correctamente', () => {
    service.createTask({ title: 'Etapa Build', status: 'completada', priority: 'alta' });
    service.createTask({ title: 'Etapa Test', status: 'completada', priority: 'alta' });
    service.createTask({ title: 'Etapa Deploy', status: 'en_progreso', priority: 'media' });
    service.createTask({ title: 'Informe Técnico', status: 'pendiente', priority: 'baja' });

    const stats = service.getStats();
    expect(stats.total).toBe(4);
    expect(stats.byStatus).toEqual({
      pendiente: 1,
      en_progreso: 1,
      completada: 2
    });
    expect(stats.byPriority).toEqual({
      alta: 2,
      media: 1,
      baja: 1
    });
    expect(stats.completionRate).toBe(50);
  });
});
