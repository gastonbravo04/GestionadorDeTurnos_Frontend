// Enrutador simple por hash (SPA)
const app = document.getElementById('app');
const apiBaseLabel = document.getElementById('api-base');

// Optionally read base from query param or global
const baseUrl = window.__API_BASE__ || 'http://localhost:5000';
if (apiBaseLabel) apiBaseLabel.textContent = baseUrl;

function showLoading() {
  app.innerHTML = '<div class="loading">Cargando...</div>';
}

function showError(err) {
  console.error(err);
  app.innerHTML = `<div class="error">Ocurrió un error. Ver la consola para más detalles.</div>`;
}

// --- Views ---
// Delegar la renderización del inicio a un módulo externo (src/home.js) si existe,
// en caso contrario usar una implementación mínima.
async function renderHome() {
  try {
    if (window.Home && typeof window.Home.renderHome === 'function') {
      // permitir que el módulo externo renderice en la página
      return await window.Home.renderHome();
    }
  } catch (err) {
    console.error('El renderer de inicio falló, usando vista mínima:', err);
  }

  // vista por defecto
  app.innerHTML = `
    <section>
      <h2>Inicio</h2>
      <p>Bienvenido al Gestionador de Turnos. Usa el menú para navegar.</p>
    </section>
  `;
}

// Pacientes: list, view, edit, delete — interfaz más realista
async function renderPacientes() {
  showLoading();
  try {
    const pacientes = await API.listPacientes();
    // build UI: top action bar, left filters (in mobile will stack), center list, right detail
    app.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>Pacientes</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="pacientes-search" placeholder="Buscar por nombre, DNI o teléfono" style="padding:8px;border-radius:6px;border:1px solid #d1d5db;min-width:260px">
            <button id="btn-new-paciente" class="btn">Nuevo paciente</button>
            <a class="btn secondary" href="#/pacientes">Actualizar</a>
          </div>
        </div>

        <div style="display:flex;gap:16px;margin-top:12px">
          <div style="flex:2">
            <div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <div class="section-title">Resumen</div>
                <div style="font-size:20px;font-weight:700">${pacientes.length} pacientes</div>
                <div class="small-muted">Información básica y acciones rápidas</div>
              </div>
              <div>
                <div style="font-size:12px;color:var(--muted)">Último registro</div>
                <div style="font-weight:600">${pacientes[0] ? (pacientes[0].nombre ?? '-') : '-'}</div>
              </div>
            </div>

            <div class="table-wrap">
              <table class="data-table" id="pacientes-table">
                <thead><tr><th>ID</th><th>Nombre</th><th>DNI</th><th>Teléfono</th><th>Acciones</th></tr></thead>
                <tbody>
                  ${pacientes.map(p => `
                    <tr data-id="${p.id}">
                      <td>${p.id ?? ''}</td>
                      <td>${p.nombre ?? '(sin nombre)'}</td>
                      <td>${p.dni ?? '-'}</td>
                      <td>${p.telefono ?? '-'}</td>
                      <td>
                        <button data-action="view" data-id="${p.id}" title="Ver"><i class="fa-solid fa-eye"></i></button>
                        <button data-action="edit" data-id="${p.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button data-action="delete" data-id="${p.id}" title="Eliminar">Eliminar</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <aside style="flex:1">
            <div class="detail-panel">
              <div class="section-title">Detalle del paciente</div>
              <div id="paciente-detail" class="small-muted">Seleccioná un paciente para ver detalles aquí.</div>
            </div>
            <div class="detail-panel" style="margin-top:12px">
              <div class="section-title">Acciones rápidas</div>
              <div class="small-muted">También podés crear un paciente nuevo desde el botón "Nuevo paciente".</div>
            </div>
          </aside>
        </div>
      </section>
    `;

    // attach delete handler for the agenda detail (button added above)
    try {
      const delBtn = document.getElementById('delete-agenda-btn');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          agendaDeleteConfirm(agenda.id);
        });
      }
    } catch (e) { console.error('Error attaching delete handler for agenda:', e); }

    // --- Reserve button: open modal to create a turno for this agenda ---
    try {
      const asideEl = app.querySelector('aside');
      if (asideEl) {
        const reserveDiv = document.createElement('div');
        reserveDiv.className = 'detail-panel';
        reserveDiv.innerHTML = `
          <div class="section-title">Reservar turno</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <button id="btn-reservar-turno" class="btn">Reservar turno</button>
          </div>
        `;
        asideEl.appendChild(reserveDiv);

        document.getElementById('btn-reservar-turno').addEventListener('click', async () => {
          // fetch pacientes to populate select
          let pacientes = [];
          try { pacientes = await API.listPacientes(); } catch (e) { pacientes = []; }
          const patientOptions = pacientes.map(p => `<option value="${p.id}">${p.id} — ${p.nombre ?? '(sin nombre)'}</option>`).join('');
          const content = `
            <form id="reserve-form">
              <label class="form-label">Paciente</label>
              <select name="paciente_id" required>
                <option value="">-- seleccionar --</option>
                ${patientOptions}
              </select>
              <label class="form-label">Fecha</label>
              <input name="fecha" type="date" value="${agenda.fecha}" required>
              <label class="form-label">Hora (HH:MM)</label>
              <input name="hora" placeholder="09:30" required>
              <label class="form-label">Nota</label>
              <input name="nota">
            </form>
          `;

          window.UI.openModal({
            title: 'Reservar turno',
            content,
            submitText: 'Reservar',
            onSubmit: async (container, close) => {
              if (!window.UI.validateForm(container)) return;
              const fd = new FormData(container.querySelector('form'));
              const payload = Object.fromEntries(fd.entries());
              payload.agenda_id = String(agenda.id);
              payload.fecha = payload.fecha || agenda.fecha;
              payload.estado = payload.estado || 'pendiente';

              try {
                // check conflicts locally (best-effort). Backend must enforce uniqueness.
                const all = await API.listTurnos();
                const conflict = (Array.isArray(all) ? all : []).find(t => String(t.agenda_id) === String(payload.agenda_id) && String((t.fecha || payload.fecha)) === String(payload.fecha) && String(t.hora) === String(payload.hora));
                if (conflict) {
                  window.UI.toast('Ya existe un turno en esa fecha/hora', 'error');
                  return;
                }
                await API.createTurno(payload);
                window.UI.toast('Turno reservado', 'info');
                close();
                routeTo('/turnos');
              } catch (e) {
                // handle backend conflict (409) if returned as Response
                if (e && e.status === 409) {
                  window.UI.toast('No se pudo reservar: el horario ya está ocupado', 'error');
                } else {
                  window.UI.toast('Error reservando turno. Revisá la consola.', 'error');
                }
                console.error(e);
              }
            }
          });
        });
      }
    } catch (e) { console.error('Error añadiendo botón reservar:', e); }

    // Search/filter
    const tableBody = app.querySelector('#pacientes-table tbody');
    const search = app.querySelector('#pacientes-search');
    function applyFilter() {
      const term = (search.value || '').toLowerCase().trim();
      tableBody.innerHTML = pacientes.filter(p => {
        if (!term) return true;
        return String(p.nombre || '').toLowerCase().includes(term) || String(p.dni || '').toLowerCase().includes(term) || String(p.telefono || '').toLowerCase().includes(term);
      }).map(p => `
        <tr data-id="${p.id}">
          <td>${p.id ?? ''}</td>
          <td>${p.nombre ?? '(sin nombre)'}</td>
          <td>${p.dni ?? '-'}</td>
          <td>${p.telefono ?? '-'}</td>
          <td>
            <button data-action="view" data-id="${p.id}" title="Ver"><i class="fa-solid fa-eye"></i></button>
            <button data-action="edit" data-id="${p.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
            <button data-action="delete" data-id="${p.id}" title="Eliminar">Eliminar</button>
          </td>
        </tr>
      `).join('');
      attachRowActions();
    }
    search.addEventListener('input', applyFilter);

    // new paciente modal
    app.querySelector('#btn-new-paciente').addEventListener('click', () => {
      const content = `
        <form id="new-paciente-form">
          <label class="form-label">Nombre</label>
          <input name="nombre" required>
          <label class="form-label">DNI</label>
          <input name="dni">
          <label class="form-label">Teléfono</label>
          <input name="telefono">
        </form>
      `;
      window.UI.openModal({
        title: 'Crear paciente',
        content,
        submitText: 'Crear',
        onSubmit: async (container, close) => {
          if (!window.UI.validateForm(container)) return;
          const form = container.querySelector('form');
          const fd = new FormData(form);
          const payload = Object.fromEntries(fd.entries());
          try {
            if (API.createPaciente) {
              await API.createPaciente(payload);
              window.UI.toast('Paciente creado', 'info');
              close(); routeTo('/pacientes');
            } else {
              window.UI.toast('El backend no expone POST /pacientes. Operación simulada.', 'info');
              close();
            }
          } catch (e) { window.UI.toast('Error creando paciente', 'error'); console.error(e); }
        }
      });
    });

    function attachRowActions() {
      app.querySelectorAll('button[data-action]').forEach(btn => {
        const action = btn.dataset.action; const id = btn.dataset.id;
        btn.replaceWith(btn.cloneNode(true)); // remove old handlers
      });
      app.querySelectorAll('button[data-action]').forEach(btn => {
        const action = btn.dataset.action; const id = btn.dataset.id;
        btn.addEventListener('click', () => {
          if (action === 'view') return renderPacienteDetail(id);
          if (action === 'edit') return renderPacienteEdit(id);
          if (action === 'delete') return pacienteDeleteConfirm(id);
        });
      });
    }

    // initial attach
    attachRowActions();

  } catch (err) { showError(err); }
}

async function renderPacienteDetail(id) {
  showLoading();
  try {
    const p = await API.getPaciente(id);
    app.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h2>Paciente: ${p.nombre ?? ('ID ' + (p.id || ''))}</h2>
          <div>
            <button class="btn" id="edit-paciente-btn">Editar</button>
            <a class="btn secondary" href="#/pacientes">Volver</a>
          </div>
        </div>
        <div style="display:flex;gap:16px;margin-top:12px">
          <div style="flex:1">
            <div class="detail-panel">
              <div class="section-title">Información personal</div>
              <div><strong>Nombre:</strong> ${p.nombre ?? '-'}</div>
              <div><strong>DNI:</strong> ${p.dni ?? '-'}</div>
              <div><strong>Teléfono:</strong> ${p.telefono ?? '-'}</div>
            </div>

            <div class="detail-panel" style="margin-top:12px">
              <div class="section-title">Notas</div>
              <p class="small-muted">No hay notas registradas para este paciente.</p>
            </div>
          </div>

          <aside style="width:320px">
            <div class="detail-panel">
              <div class="section-title">Historial rápido</div>
              <p class="small-muted">Historial y próximos turnos aparecerían aquí si el backend los expone.</p>
            </div>
          </aside>
        </div>
      </section>
    `;

    document.getElementById('edit-paciente-btn').addEventListener('click', () => renderPacienteEdit(id));

  } catch (err) { showError(err); }
}

async function renderPacienteEdit(id) {
  showLoading();
  try {
    const p = await API.getPaciente(id);
    const content = `
      <form id="paciente-modal-form">
        <label class="form-label">Nombre</label>
        <input name="nombre" value="${p.nombre ?? ''}" required>
        <label class="form-label">DNI</label>
        <input name="dni" value="${p.dni ?? ''}">
        <label class="form-label">Teléfono</label>
        <input name="telefono" value="${p.telefono ?? ''}">
      </form>
    `;

    window.UI.openModal({
      title: `Editar paciente ${p.id}`,
      content,
      submitText: 'Guardar cambios',
      onSubmit: async (container, close) => {
        if (!window.UI.validateForm(container)) return;
        const form = container.querySelector('form');
        const fd = new FormData(form);
        const payload = Object.fromEntries(fd.entries());
        try {
          await API.updatePaciente(id, payload);
          window.UI.toast('Paciente actualizado', 'info');
          close(); routeTo('/pacientes');
        } catch (e) { window.UI.toast('Error al actualizar paciente', 'error'); console.error(e); }
      }
    });

  } catch (err) { showError(err); }
}

async function pacienteDeleteConfirm(id) {
  if (!confirm('¿Eliminar paciente?')) return;
  showLoading();
  try {
    await API.deletePaciente(id);
    // if we're on pacientes view, re-render it to reflect deletion immediately
    if ((location.hash || '').startsWith('#/pacientes')) {
      window.UI && window.UI.toast && window.UI.toast('Paciente eliminado', 'info');
      await renderPacientes();
    } else {
      routeTo('/pacientes');
    }
  } catch (err) { showError(err); }
}

// Agendas
async function renderAgendas() {
  showLoading();
  try {
    const agendas = await API.listAgendas();
    app.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>Agendas</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="agendas-date-filter" type="date" style="padding:8px;border-radius:6px;border:1px solid #d1d5db">
            <button id="btn-new-agenda" class="btn">Nueva agenda</button>
            <a class="btn secondary" href="#/agendas">Actualizar</a>
          </div>
        </div>

        <div style="display:flex;gap:16px;margin-top:12px">
          <div style="flex:2">
            <div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <div class="section-title">Resumen</div>
                <div style="font-size:20px;font-weight:700">${agendas.length} agendas</div>
                <div class="small-muted">Días con turnos abiertos</div>
              </div>
              <div class="small-muted">Próxima: ${agendas[0] ? agendas[0].fecha : '-'}</div>
            </div>

            <div class="table-wrap">
              <table class="data-table" id="agendas-table">
                <thead><tr><th>ID</th><th>Fecha</th><th>Recepcionista</th><th>Acciones</th></tr></thead>
                <tbody>
                  ${agendas.map(a => `
                    <tr data-id="${a.id}">
                      <td>${a.id ?? ''}</td>
                      <td>${a.fecha ?? ''}</td>
                      <td>${a.recepcionista_id ?? '-'}</td>
                      <td><button data-action="view" data-id="${a.id}" title="Ver">Ver</button> <button data-action="delete" data-id="${a.id}" title="Eliminar">Eliminar</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <aside style="flex:1">
            <div class="detail-panel">
              <div class="section-title">Detalle de agenda</div>
              <div id="agenda-detail" class="small-muted">Seleccioná una agenda para ver sus detalles.</div>
            </div>

            <div class="detail-panel" style="margin-top:12px">
              <div class="section-title">Crear nueva agenda</div>
              <form id="agenda-form">
                <label class="form-label">Fecha</label>
                <input name="fecha" type="date" required>
                <div class="form-actions"><button type="submit">Crear</button></div>
              </form>
            </div>
          </aside>
        </div>
      </section>
    `;

    // actions
    app.querySelectorAll('button[data-action]').forEach(btn => {
      const action = btn.dataset.action; const id = btn.dataset.id;
      btn.addEventListener('click', () => {
        if (action === 'view') return renderAgendaDetail(id);
        if (action === 'delete') return agendaDeleteConfirm(id);
      });
    });

    // date filter
    const dateFilter = app.querySelector('#agendas-date-filter');
    dateFilter.addEventListener('change', () => {
      const v = dateFilter.value;
      const tbody = app.querySelector('#agendas-table tbody');
      tbody.innerHTML = agendas.filter(a => !v || a.fecha === v).map(a => `
        <tr data-id="${a.id}">
          <td>${a.id ?? ''}</td>
          <td>${a.fecha ?? ''}</td>
          <td>${a.recepcionista_id ?? '-'}</td>
          <td><button data-action="view" data-id="${a.id}" title="Ver">Ver</button> <button data-action="delete" data-id="${a.id}" title="Eliminar">Eliminar</button></td>
        </tr>
      `).join('');
    });

    // new agenda modal quick action
    app.querySelector('#btn-new-agenda').addEventListener('click', () => {
      const content = `
        <form id="new-agenda-form">
          <label class="form-label">Fecha</label>
          <input name="fecha" type="date" required>
        </form>
      `;
      window.UI.openModal({
        title: 'Crear agenda',
        content,
        submitText: 'Crear',
        onSubmit: async (container, close) => {
          if (!window.UI.validateForm(container)) return;
          const fd = new FormData(container.querySelector('form'));
          const payload = { fecha: fd.get('fecha') };
          try { await API.createAgenda(payload); window.UI.toast('Agenda creada', 'info'); close(); routeTo('/agendas'); } catch (e) { window.UI.toast('Error creando agenda', 'error'); console.error(e); }
        }
      });
    });

    // submit create form (aside)
    document.getElementById('agenda-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = { fecha: fd.get('fecha') };
      try { await API.createAgenda(payload); routeTo('/agendas'); } catch (err) { showError(err); }
    });

  } catch (err) { showError(err); }
}

async function renderAgendaDetail(id) {
  showLoading();
  try {
    let agenda = null;
    try { agenda = API.getAgenda ? await API.getAgenda(id) : null; } catch (e) { agenda = null; }
    if (!agenda) {
      const all = await API.listAgendas();
      agenda = all.find(x => String(x.id) === String(id));
    }
    if (!agenda) {
      app.innerHTML = `<section class="panel"><h2>Agenda no encontrada</h2><p class="muted">No se encontró la agenda seleccionada.</p></section>`;
      return;
    }

    app.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h2>Agenda: ${agenda.fecha || ('ID ' + agenda.id)}</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <button id="delete-agenda-btn" class="btn" style="background:#e53e3e;color:#fff;border:0;padding:8px 10px;border-radius:6px">Eliminar agenda</button>
            <a class="btn secondary" href="#/agendas">Volver</a>
          </div>
        </div>
        <div style="margin-top:12px;display:flex;gap:12px">
          <div style="flex:1">
            <div class="detail-panel">
              <div><strong>Fecha:</strong> ${agenda.fecha}</div>
              <div><strong>ID:</strong> ${agenda.id}</div>
              <div class="small-muted">Recepcionista: ${agenda.recepcionista_id ?? '-'}</div>
            </div>
          </div>
          <aside style="width:320px">
            <div class="detail-panel">
              <div class="section-title">Turnos en esta agenda</div>
              <p class="small-muted">Si el backend expone turnos por agenda, se listarían aquí.</p>
            </div>
          </aside>
        </div>
      </section>
    `;

  } catch (err) { console.error(err); showError(err); }
}

async function agendaDeleteConfirm(id) {
  if (!confirm('¿Eliminar agenda?')) return;
  showLoading();
  try {
    await API.deleteAgenda(id);
    if ((location.hash || '').startsWith('#/agendas')) {
      window.UI && window.UI.toast && window.UI.toast('Agenda eliminada', 'info');
      await renderAgendas();
    } else {
      routeTo('/agendas');
    }
  } catch (err) { showError(err); }
}

// Turnos and Recepcionistas - backend endpoints not found in resources, show placeholder
async function renderTurnos() {
  showLoading();
  try {
    const turnos = await API.listTurnos();
    // try also to fetch agendas to populate filter
    let agendas = [];
    try { agendas = await API.listAgendas(); } catch (e) { agendas = []; }

    app.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>Turnos</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="turnos-search" placeholder="Buscar por paciente o estado" style="padding:8px;border-radius:6px;border:1px solid #d1d5db;min-width:220px">
            <select id="turnos-agenda-filter" style="padding:8px;border-radius:6px;border:1px solid #d1d5db">
              <option value="">Todas las agendas</option>
              ${agendas.map(a => `<option value="${a.id}">${a.fecha} (${a.id})</option>`).join('')}
            </select>
            <button id="btn-new-turno" class="btn">Nuevo turno</button>
            <a class="btn secondary" href="#/turnos">Actualizar</a>
          </div>
        </div>

        <div style="display:flex;gap:16px;margin-top:12px">
          <div style="flex:2">
            <div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <div class="section-title">Resumen</div>
                <div style="font-size:20px;font-weight:700">${Array.isArray(turnos) ? turnos.length : 0} turnos</div>
                <div class="small-muted">Estado y agenda</div>
              </div>
            </div>

            <div class="table-wrap">
              <table class="data-table" id="turnos-table">
                <thead><tr><th>ID</th><th>Paciente</th><th>Agenda</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  ${turnos.map(t => `
                    <tr data-id="${t.id}">
                      <td>${t.id ?? ''}</td>
                      <td>${t.paciente_id ?? (t.paciente && t.paciente.nombre) ?? '-'}</td>
                      <td>${t.agenda_id ?? (t.agenda && t.agenda.fecha) ?? '-'}</td>
                      <td>${t.estado ?? '-'}</td>
                      <td>
                        <button data-action="view" data-id="${t.id}" title="Ver"><i class="fa-solid fa-eye"></i></button>
                        <button data-action="edit" data-id="${t.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button data-action="delete" data-id="${t.id}" title="Eliminar">Eliminar</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <aside style="flex:1">
            <div class="detail-panel">
              <div class="section-title">Detalle del turno</div>
              <div id="turno-detail" class="small-muted">Seleccioná un turno para ver detalles.</div>
            </div>
            <div class="detail-panel" style="margin-top:12px">
              <div class="section-title">Crear turno rápido</div>
              <form id="turno-form">
                <label class="form-label">Paciente ID</label>
                <input name="paciente_id" required>
                <label class="form-label">Agenda ID</label>
                <input name="agenda_id" required>
                <label class="form-label">Estado</label>
                <input name="estado" value="pendiente">
                <div class="form-actions"><button type="submit">Crear</button></div>
              </form>
            </div>
          </aside>
        </div>
      </section>
    `;

    // attach actions
    function attachTurnoActions() {
      app.querySelectorAll('button[data-action]').forEach(btn => {
        const action = btn.dataset.action; const id = btn.dataset.id;
        btn.replaceWith(btn.cloneNode(true));
      });
      app.querySelectorAll('button[data-action]').forEach(btn => {
        const action = btn.dataset.action; const id = btn.dataset.id;
        btn.addEventListener('click', async () => {
          if (action === 'delete') {
            if (!confirm('Eliminar turno?')) return;
            try { await API.deleteTurno(id); window.UI && window.UI.toast && window.UI.toast('Turno eliminado', 'info'); await renderTurnos(); } catch (e) { showError(e); }
          }
          if (action === 'edit') {
            alert('Editar turno no implementado en este demo.');
          }
          if (action === 'view') {
            // render detail in aside
            const all = await API.listTurnos();
            const t = all.find(x => String(x.id) === String(id));
            const detail = document.getElementById('turno-detail');
            if (t) detail.innerHTML = `<div><strong>ID:</strong> ${t.id}</div><div><strong>Paciente:</strong> ${t.paciente_id ?? (t.paciente && t.paciente.nombre) ?? '-'}</div><div><strong>Agenda:</strong> ${t.agenda_id ?? (t.agenda && t.agenda.fecha) ?? '-'}</div><div><strong>Estado:</strong> ${t.estado ?? '-'}</div>`;
          }
        });
      });
    }
    attachTurnoActions();

    // filters
    const search = app.querySelector('#turnos-search');
    const agendaFilter = app.querySelector('#turnos-agenda-filter');
    const tbody = app.querySelector('#turnos-table tbody');
    function applyTurnoFilter() {
      const term = (search.value || '').toLowerCase().trim();
      const aId = agendaFilter.value;
      tbody.innerHTML = turnos.filter(t => {
        if (aId && String(t.agenda_id) !== String(aId)) return false;
        if (!term) return true;
        const patientText = String(t.paciente_id || (t.paciente && t.paciente.nombre) || '').toLowerCase();
        return patientText.includes(term) || String(t.estado || '').toLowerCase().includes(term);
      }).map(t => `
        <tr data-id="${t.id}">
          <td>${t.id ?? ''}</td>
          <td>${t.paciente_id ?? (t.paciente && t.paciente.nombre) ?? '-'}</td>
          <td>${t.agenda_id ?? (t.agenda && t.agenda.fecha) ?? '-'}</td>
          <td>${t.estado ?? '-'}</td>
          <td>
            <button data-action="view" data-id="${t.id}" title="Ver"><i class="fa-solid fa-eye"></i></button>
            <button data-action="edit" data-id="${t.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
            <button data-action="delete" data-id="${t.id}" title="Eliminar">Eliminar</button>
          </td>
        </tr>
      `).join('');
      attachTurnoActions();
    }
    search.addEventListener('input', applyTurnoFilter);
    agendaFilter.addEventListener('change', applyTurnoFilter);

    // new turno quick modal
    app.querySelector('#btn-new-turno').addEventListener('click', () => {
      const content = `
        <form id="new-turno-form">
          <label class="form-label">Paciente ID</label>
          <input name="paciente_id" required>
          <label class="form-label">Agenda ID</label>
          <input name="agenda_id" required>
          <label class="form-label">Estado</label>
          <input name="estado" value="pendiente">
        </form>
      `;
      window.UI.openModal({ title: 'Crear turno', content, submitText: 'Crear', onSubmit: async (container, close) => {
        if (!window.UI.validateForm(container)) return;
        const fd = new FormData(container.querySelector('form'));
        const payload = Object.fromEntries(fd.entries());
        try { await API.createTurno(payload); window.UI.toast('Turno creado', 'info'); close(); routeTo('/turnos'); } catch (e) { window.UI.toast('Error creando turno', 'error'); console.error(e); }
      }});
    });

    // aside create form fallback
    document.getElementById('turno-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      try { await API.createTurno(payload); routeTo('/turnos'); } catch (err) { showError(err); }
    });

  } catch (err) {
    // backend probably doesn't expose endpoints yet — show helpful message and a small form
    app.innerHTML = `
      <section>
        <h2>Turnos</h2>
        <p class="muted">No se detectaron endpoints de Turnos en el backend. Si agregás /turnos podré listar y crear turnos desde aquí.</p>
        <p class="muted">Mientras tanto, podés preparar los datos localmente o pedirme que añada los recursos en el backend.</p>
      </section>
    `;
    console.warn('Turnos fetch failed:', err);
  }
}

async function renderRecepcionistas() {
  showLoading();
  try {
    const reps = await API.listRecepcionistas();
    app.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>Recepcionistas</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="recep-search" placeholder="Buscar por nombre o email" style="padding:8px;border-radius:6px;border:1px solid #d1d5db;min-width:220px">
            <button id="btn-new-recep" class="btn">Nuevo</button>
            <a class="btn secondary" href="#/recepcionistas">Actualizar</a>
          </div>
        </div>

        <div style="display:flex;gap:16px;margin-top:12px">
          <div style="flex:2">
            <div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <div class="section-title">Resumen</div>
                <div style="font-size:20px;font-weight:700">${reps.length} recepcionistas</div>
                <div class="small-muted">Usuarios con acceso al sistema</div>
              </div>
            </div>

            <div class="table-wrap">
              <table class="data-table" id="recep-table">
                <thead><tr><th>ID</th><th>Nombre</th><th>Email</th><th>Acciones</th></tr></thead>
                <tbody>
                  ${reps.map(r => `
                    <tr data-id="${r.id}">
                      <td>${r.id ?? ''}</td>
                      <td>${r.nombre ?? ''}</td>
                      <td>${r.email ?? ''}</td>
                      <td>
                        <button data-action="view" data-id="${r.id}" title="Ver"><i class="fa-solid fa-eye"></i></button>
                        <button data-action="edit" data-id="${r.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button data-action="delete" data-id="${r.id}" title="Eliminar">Eliminar</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <aside style="flex:1">
            <div class="detail-panel">
              <div class="section-title">Detalle</div>
              <div id="recep-detail" class="small-muted">Seleccioná una recepcionista para ver datos.</div>
            </div>
            <div class="detail-panel" style="margin-top:12px">
              <div class="section-title">Crear recepcionista</div>
              <form id="recep-form">
                <label class="form-label">Nombre</label>
                <input name="nombre" required>
                <label class="form-label">Email</label>
                <input name="email" type="email">
                <div class="form-actions"><button type="submit">Crear</button></div>
              </form>
            </div>
          </aside>
        </div>
      </section>
    `;

    // attach actions
    function attachRecepActions() {
      app.querySelectorAll('button[data-action]').forEach(btn => btn.replaceWith(btn.cloneNode(true)));
      app.querySelectorAll('button[data-action]').forEach(btn => {
        const action = btn.dataset.action; const id = btn.dataset.id;
        btn.addEventListener('click', async () => {
          if (action === 'delete') {
            if (!confirm('Eliminar recepcionista?')) return;
            try { await API.deleteRecepcionista(id); window.UI && window.UI.toast && window.UI.toast('Recepcionista eliminado', 'info'); await renderRecepcionistas(); } catch (e) { showError(e); }
          }
          if (action === 'edit') { alert('Editar recepcionista no implementado aquí.'); }
          if (action === 'view') {
            const all = await API.listRecepcionistas();
            const r = all.find(x => String(x.id) === String(id));
            const detail = document.getElementById('recep-detail');
            if (r) detail.innerHTML = `<div><strong>ID:</strong> ${r.id}</div><div><strong>Nombre:</strong> ${r.nombre}</div><div class="small-muted">${r.email || ''}</div>`;
          }
        });
      });
    }
    attachRecepActions();

    // search
    const search = app.querySelector('#recep-search');
    const tbody = app.querySelector('#recep-table tbody');
    search.addEventListener('input', () => {
      const term = (search.value || '').toLowerCase().trim();
      tbody.innerHTML = reps.filter(r => !term || String(r.nombre || '').toLowerCase().includes(term) || String(r.email || '').toLowerCase().includes(term)).map(r => `
        <tr data-id="${r.id}">
          <td>${r.id ?? ''}</td>
          <td>${r.nombre ?? ''}</td>
          <td>${r.email ?? ''}</td>
          <td>
            <button data-action="view" data-id="${r.id}" title="Ver"><i class="fa-solid fa-eye"></i></button>
            <button data-action="edit" data-id="${r.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
            <button data-action="delete" data-id="${r.id}" title="Eliminar">Eliminar</button>
          </td>
        </tr>
      `).join('');
      attachRecepActions();
    });

    // create
    app.querySelector('#btn-new-recep').addEventListener('click', () => {
      const content = `
        <form id="new-recep-form">
          <label class="form-label">Nombre</label>
          <input name="nombre" required>
          <label class="form-label">Email</label>
          <input name="email" type="email">
        </form>
      `;
      window.UI.openModal({ title: 'Crear recepcionista', content, submitText: 'Crear', onSubmit: async (container, close) => {
        if (!window.UI.validateForm(container)) return;
        const fd = new FormData(container.querySelector('form'));
        const payload = Object.fromEntries(fd.entries());
        try { await API.createRecepcionista(payload); window.UI.toast('Recepcionista creado', 'info'); close(); routeTo('/recepcionistas'); } catch (e) { window.UI.toast('Error creando recepcionista', 'error'); console.error(e); }
      }});
    });

    document.getElementById('recep-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      try { await API.createRecepcionista(payload); routeTo('/recepcionistas'); } catch (err) { showError(err); }
    });

  } catch (err) {
    app.innerHTML = `
      <section>
        <h2>Recepcionistas</h2>
        <p class="muted">No se detectaron endpoints de recepcionistas en el backend. Si agregás /recepcionistas podré listar y crear recepcionistas desde aquí.</p>
      </section>
    `;
    console.warn('Recepcionistas fetch failed:', err);
  }
}

// Router
function routeTo(path) {
  if (!path.startsWith('/')) path = '/' + path;
  location.hash = '#' + path;
}

async function router() {
  const hash = location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);
  if (hash === '/' || parts.length === 0) return renderHome();
  if (parts[0] === 'pacientes') {
    if (parts[1]) return renderPacienteDetail(parts[1]);
    return renderPacientes();
  }
  if (parts[0] === 'agendas') return renderAgendas();
  if (parts[0] === 'turnos') return renderTurnos();
  if (parts[0] === 'recepcionistas') return renderRecepcionistas();
  // not found
  app.innerHTML = '<section><h2>No encontrado</h2></section>';
}

window.addEventListener('hashchange', router);
window.addEventListener('load', router);
