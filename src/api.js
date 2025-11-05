// Módulo auxiliar de API
const API = (function () {
  const baseUrl = window.__API_BASE__ || 'http://localhost:5000';
  // Backend blueprints are mounted under /api/v1 in the Flask app
  const apiBase = baseUrl.replace(/\/$/, '') + '/api/v1';

  function handleResponse(res) {
    if (!res.ok) throw res;
    return res.json();
  }

  // --- Local fallback (localStorage) ---
  function _localKey(kind) { return `gt_${kind}`; }
  function _readLocal(kind) {
    try { const v = localStorage.getItem(_localKey(kind)); return v ? JSON.parse(v) : []; } catch (e) { return []; }
  }
  function _writeLocal(kind, arr) { try { localStorage.setItem(_localKey(kind), JSON.stringify(arr)); } catch (e) { /* noop */ } }
  function _nextId(items) { const ids = items.map(i => Number(i.id) || 0); return ids.length ? Math.max(...ids) + 1 : 1; }

  async function listPacientes() {
    try {
      const res = await fetch(`${apiBase}/pacientes/`);
      return await handleResponse(res);
    } catch (e) {
      // fallback to localStorage
      return _readLocal('pacientes');
    }
  }

  async function getPaciente(id) {
    try {
      const res = await fetch(`${apiBase}/pacientes/${id}/`);
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('pacientes');
      return items.find(x => String(x.id) === String(id)) || null;
    }
  }

  async function updatePaciente(id, payload) {
    try {
      const res = await fetch(`${apiBase}/pacientes/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await handleResponse(res);
    } catch (e) {
      // update local
      const items = _readLocal('pacientes');
      const idx = items.findIndex(x => String(x.id) === String(id));
      if (idx >= 0) { items[idx] = Object.assign({}, items[idx], payload, { id: items[idx].id }); _writeLocal('pacientes', items); return items[idx]; }
      throw e;
    }
  }

  async function deletePaciente(id) {
    try {
      const res = await fetch(`${apiBase}/pacientes/${id}/`, { method: 'DELETE' });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('pacientes');
      const rest = items.filter(x => String(x.id) !== String(id));
      _writeLocal('pacientes', rest);
      return { message: 'deleted (local)', id };
    }
  }

  // Agendas
  async function listAgendas() {
    try {
      const res = await fetch(`${apiBase}/agendas`);
      return await handleResponse(res);
    } catch (e) {
      return _readLocal('agendas');
    }
  }

  async function createAgenda(payload) {
    try {
      const res = await fetch(`${apiBase}/agendas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('agendas');
      const id = _nextId(items);
      const rec = Object.assign({ id }, payload);
      items.unshift(rec); _writeLocal('agendas', items);
      return rec;
    }
  }

  async function deleteAgenda(id) {
    try {
      const res = await fetch(`${apiBase}/agendas/${id}`, { method: 'DELETE' });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('agendas');
      const rest = items.filter(x => String(x.id) !== String(id));
      _writeLocal('agendas', rest);
      return { message: 'deleted (local)', id };
    }
  }

  // Turnos endpoints (may not exist in backend; calls will fail gracefully)
  async function listTurnos() {
    try {
      const res = await fetch(`${apiBase}/turnos`);
      return await handleResponse(res);
    } catch (e) {
      return _readLocal('turnos');
    }
  }

  async function getTurno(id) {
    try {
      const res = await fetch(`${apiBase}/turnos/${id}`);
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('turnos');
      return items.find(x => String(x.id) === String(id)) || null;
    }
  }

  async function createTurno(payload) {
    try {
      const res = await fetch(`${apiBase}/turnos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('turnos');
      const id = _nextId(items);
      const rec = Object.assign({ id }, payload);
      items.unshift(rec); _writeLocal('turnos', items);
      return rec;
    }
  }

  async function updateTurno(id, payload) {
    try {
      const res = await fetch(`${apiBase}/turnos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('turnos');
      const idx = items.findIndex(x => String(x.id) === String(id));
      if (idx >= 0) { items[idx] = Object.assign({}, items[idx], payload, { id: items[idx].id }); _writeLocal('turnos', items); return items[idx]; }
      throw e;
    }
  }

  async function deleteTurno(id) {
    try {
      const res = await fetch(`${apiBase}/turnos/${id}`, { method: 'DELETE' });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('turnos');
      const rest = items.filter(x => String(x.id) !== String(id));
      _writeLocal('turnos', rest);
      return { message: 'deleted (local)', id };
    }
  }

  // Recepcionistas endpoints
  async function listRecepcionistas() {
    try {
      const res = await fetch(`${apiBase}/recepcionistas`);
      return await handleResponse(res);
    } catch (e) {
      return _readLocal('recepcionistas');
    }
  }

  async function getRecepcionista(id) {
    try {
      const res = await fetch(`${apiBase}/recepcionistas/${id}`);
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('recepcionistas');
      return items.find(x => String(x.id) === String(id)) || null;
    }
  }

  async function createRecepcionista(payload) {
    try {
      const res = await fetch(`${apiBase}/recepcionistas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('recepcionistas');
      const id = _nextId(items);
      const rec = Object.assign({ id }, payload);
      items.unshift(rec); _writeLocal('recepcionistas', items);
      return rec;
    }
  }

  async function updateRecepcionista(id, payload) {
    try {
      const res = await fetch(`${apiBase}/recepcionistas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await handleResponse(res);
    } catch (e) {
      const items = _readLocal('recepcionistas');
      const idx = items.findIndex(x => String(x.id) === String(id));
      if (idx >= 0) { items[idx] = Object.assign({}, items[idx], payload, { id: items[idx].id }); _writeLocal('recepcionistas', items); return items[idx]; }
      throw e;
    }
  }

  async function deleteRecepcionista(id) {
  try {
    const res = await fetch(`${apiBase}/recepcionistas/${id}`, { method: 'DELETE' });
    return await handleResponse(res);
  } catch (e) {
    // fallback to local
    const items = _readLocal('recepcionistas');
    const rest = items.filter(x => String(x.id) !== String(id));
    _writeLocal('recepcionistas', rest);
    return { message: 'deleted (local)', id };
  }
  }

  return {
    listPacientes,
    getPaciente,
    updatePaciente,
    deletePaciente,
    listAgendas,
    createAgenda,
    deleteAgenda,
    listTurnos,
    getTurno,
    createTurno,
    updateTurno,
    deleteTurno,
    listRecepcionistas,
    getRecepcionista,
    createRecepcionista,
    updateRecepcionista,
    deleteRecepcionista,
    baseUrl: apiBase,
    // expose a small helper to clear local simulated data
    _localClear: (kind) => { if (kind) localStorage.removeItem(_localKey(kind)); else { ['pacientes','agendas','turnos','recepcionistas'].forEach(k=> localStorage.removeItem(_localKey(k))); } }
  };
})();

window.API = API;