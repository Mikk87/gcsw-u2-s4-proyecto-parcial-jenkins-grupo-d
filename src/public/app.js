/**
 * Lógica del cliente web para el Tablero CI/CD — Grupo D.
 * Consume los endpoints `/health`, `/api/info`, `/api/stats` y `/api/tasks`.
 */

let currentStatusFilter = '';

/** Carga metadatos de despliegue y estado de salud del servidor. */
async function loadSystemInfo() {
  const [infoRes, healthRes] = await Promise.all([
    fetch('/api/info'),
    fetch('/health')
  ]);

  const info = await infoRes.json();
  const health = await healthRes.json();

  document.getElementById('meta-version').textContent = `v${info.version}`;
  document.getElementById('meta-build').textContent = `#${info.buildNumber}`;
  document.getElementById('meta-commit').textContent = info.gitCommit;
  document.getElementById('meta-deploy-time').textContent = `Despliegue: ${new Date(info.deployTime).toLocaleString('es-EC')}`;
  document.getElementById('health-text').textContent = `Servicio ${health.status}`;
}

/** Carga estadísticas y actualiza contadores de filtros. */
async function loadStats() {
  const res = await fetch('/api/stats');
  const stats = await res.json();

  document.getElementById('stat-rate').textContent = `${stats.completionRate}%`;
  document.getElementById('count-total').textContent = stats.total;
  document.getElementById('count-pendiente').textContent = stats.byStatus.pendiente;
  document.getElementById('count-progreso').textContent = stats.byStatus.en_progreso;
  document.getElementById('count-completada').textContent = stats.byStatus.completada;
}

/** Obtiene y renderiza la lista de tareas según el filtro activo. */
async function loadTasks() {
  const query = currentStatusFilter ? `?status=${encodeURIComponent(currentStatusFilter)}` : '';
  const res = await fetch(`/api/tasks${query}`);
  const payload = await res.json();

  const container = document.getElementById('task-list');
  container.innerHTML = '';

  if (payload.data.length === 0) {
    container.innerHTML = '<p style="color:#64748b;font-size:0.9rem;">No hay tareas para el filtro seleccionado.</p>';
    return;
  }

  for (const task of payload.data) {
    const item = document.createElement('div');
    item.className = `task-item ${task.status}`;

    const nextStatus = task.status === 'completada' ? 'pendiente' : 'completada';
    const toggleLabel = task.status === 'completada' ? 'Reabrir' : 'Completar';

    item.innerHTML = `
      <div>
        <div class="task-title">#${task.id} · ${escapeHtml(task.title)}</div>
        ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ''}
        <div class="task-tags">
          <span class="tag ${task.priority}">Prioridad ${task.priority}</span>
          <span class="tag">${task.status.replace('_', ' ')}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-small complete" data-action="toggle" data-id="${task.id}" data-next="${nextStatus}">${toggleLabel}</button>
        <button class="btn-small delete" data-action="delete" data-id="${task.id}">Eliminar</button>
      </div>
    `;
    container.appendChild(item);
  }
}

/** Escapa caracteres HTML para prevenir inyección XSS en el cliente. */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function refreshAll() {
  await Promise.all([loadStats(), loadTasks()]);
}

// Registro de nueva tarea
document.getElementById('task-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const titleInput = document.getElementById('task-title');
  const descInput = document.getElementById('task-desc');
  const priorityInput = document.getElementById('task-priority');
  const feedback = document.getElementById('form-feedback');

  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: titleInput.value,
      description: descInput.value,
      priority: priorityInput.value
    })
  });

  if (res.ok) {
    titleInput.value = '';
    descInput.value = '';
    feedback.style.color = '#059669';
    feedback.textContent = 'Tarea registrada correctamente.';
    await refreshAll();
  } else {
    const err = await res.json();
    feedback.style.color = '#dc2626';
    feedback.textContent = err.error || 'No se pudo registrar la tarea.';
  }
});

// Acciones de completar o eliminar tarea
document.getElementById('task-list').addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id, next } = btn.dataset;
  if (action === 'toggle') {
    await fetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next })
    });
  } else if (action === 'delete') {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
  }
  await refreshAll();
});

// Botones de filtro
document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    document.querySelectorAll('.filter-btn').forEach((el) => el.classList.remove('active'));
    btn.classList.add('active');
    currentStatusFilter = btn.dataset.status;
    await loadTasks();
  });
});

// Arranque inicial
loadSystemInfo().then(refreshAll);
