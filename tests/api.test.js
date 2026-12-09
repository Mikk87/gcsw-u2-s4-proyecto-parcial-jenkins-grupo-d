/**
 * Pruebas de integración HTTP para la API REST y endpoints de salud (`/health`, `/api/*`).
 *
 * Utiliza Supertest para ejercitar la aplicación Express sin abrir puertos reales.
 */

const request = require('supertest');
const { createApp } = require('../src/app');

describe('API REST CI/CD Grupo D — Pruebas de Integración', () => {
  let app;

  beforeEach(() => {
    app = createApp({ seedTasks: [] });
  });

  test('GET /health responde 200 OK con metadatos de salud', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body).toHaveProperty('version');
    expect(res.body).toHaveProperty('buildNumber');
  });

  test('GET /api/info devuelve información institucional del Grupo D', async () => {
    const res = await request(app).get('/api/info');

    expect(res.status).toBe(200);
    expect(res.body.group).toBe('Grupo D');
    expect(res.body.university).toContain('Universidad de Guayaquil');
  });

  test('flujo CRUD completo en /api/tasks (POST -> GET -> PATCH -> DELETE)', async () => {
    // 1. Crear
    const createRes = await request(app)
      .post('/api/tasks')
      .send({
        title: 'Probar despliegue automático',
        description: 'Verificar contenedor en puerto 3000',
        priority: 'alta'
      });

    expect(createRes.status).toBe(201);
    const taskId = createRes.body.id;

    // 2. Consultar listado
    const listRes = await request(app).get('/api/tasks');
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);

    // 3. Actualizar estado
    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .send({ status: 'completada' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.status).toBe('completada');

    // 4. Verificar estadísticas
    const statsRes = await request(app).get('/api/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.completionRate).toBe(100);

    // 5. Eliminar
    const delRes = await request(app).delete(`/api/tasks/${taskId}`);
    expect(delRes.status).toBe(200);

    // 6. Confirmar 404 tras eliminar
    const afterDelRes = await request(app).get(`/api/tasks/${taskId}`);
    expect(afterDelRes.status).toBe(404);
  });

  test('POST /api/tasks devuelve 400 cuando el título es inválido', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'ok' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('rutas inexistentes bajo /api responden 404 JSON', async () => {
    const res = await request(app).get('/api/recurso-inexistente');

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('Ruta no encontrada');
  });
});
