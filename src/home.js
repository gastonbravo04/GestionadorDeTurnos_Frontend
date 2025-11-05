// Vista de inicio realista: hero, estadísticas y acciones rápidas
(function () {
  async function renderHome() {
    const app = document.getElementById('app');
    const apiBase = window.API && window.API.baseUrl ? window.API.baseUrl : (window.__API_BASE__ || 'http://localhost:5000');
    app.innerHTML = '<div class="loading">Cargando panel...</div>';

    try {
      // Fetch lightweight stats (use endpoints available)
      let pacientes = [];
      let agendas = [];
      try { pacientes = await API.listPacientes(); } catch (e) { pacientes = []; }
      try { agendas = await API.listAgendas(); } catch (e) { agendas = []; }

      const pacienteCount = Array.isArray(pacientes) ? pacientes.length : 0;
      const agendaCount = Array.isArray(agendas) ? agendas.length : 0;

      // build recent agendas list (limit 5)
      const recentAgendas = agendas.slice(0,5);

      app.innerHTML = `
        <section class="dashboard-grid">
          <div>
            <div class="cards">
              <div class="card">
                <div class="section-title">Pacientes</div>
                <div style="font-size:28px;font-weight:700">${pacienteCount}</div>
                <div class="small-muted">Total de pacientes registrados</div>
              </div>
              <div class="card">
                <div class="section-title">Agendas</div>
                <div style="font-size:28px;font-weight:700">${agendaCount}</div>
                <div class="small-muted">Días con agendas disponibles</div>
              </div>
              <div class="card">
                <div class="section-title">Acciones rápidas</div>
                <div style="margin-top:8px">
                  <a class="btn" href="#/pacientes">Ver Pacientes</a>
                  <a class="btn" href="#/agendas">Ver Agendas</a>
                </div>
              </div>
            </div>

            <div class="panel chart-card">
              <div class="section-title">Actividad (Agendas por fecha)</div>
              <canvas id="agendasChart" height="160"></canvas>
            </div>

            <div class="panel" style="margin-top:12px">
              <div class="section-title">Agendas recientes</div>
              ${recentAgendas.length === 0 ? '<p class="muted">No hay agendas registradas.</p>' : `
                <ul class="recent-list">
                  ${recentAgendas.map(a => `<li class="detail-item">ID ${a.id} — ${a.fecha}</li>`).join('')}
                </ul>
              `}
            </div>
          </div>

          <aside>
            <div class="panel detail-panel">
              <div class="section-title">Resumen rápido</div>
              <p class="small-muted">Usá los links de la izquierda para acceder a Turnos, Pacientes y Agendas. Las acciones de crear/editar requieren endpoints activos en el backend.</p>
              <hr style="margin:10px 0">
              <div><strong>Pacientes:</strong> ${pacienteCount}</div>
              <div><strong>Agendas:</strong> ${agendaCount}</div>
            </div>

            <div class="panel" style="margin-top:12px">
              <div class="section-title">Últimos pacientes</div>
              ${pacientes.slice(0,6).length === 0 ? '<p class="muted">No hay pacientes registrados.</p>' : `
                <ul class="recent-list">
                  ${pacientes.slice(0,6).map(p => `<li>${p.id} — ${p.nombre ?? '(sin nombre)'}<div class="small-muted">DNI: ${p.dni ?? '-'}</div></li>`).join('')}
                </ul>
              `}
            </div>
          </aside>
        </section>
      `;

      // small enhancement: animate counts (simple)
      document.querySelectorAll('.stat-value').forEach((el, idx) => {
        el.style.opacity = 0;
        setTimeout(() => { el.style.transition = 'opacity .35s'; el.style.opacity = 1; }, 100 + idx*80);
      });

      // Build chart using agendas: group by fecha
      try {
        if (typeof Chart !== 'undefined') {
          const ctx = document.getElementById('agendasChart').getContext('2d');
          // group agendas by fecha
          const counts = {};
          agendas.forEach(a => { counts[a.fecha] = (counts[a.fecha] || 0) + 1; });
          const labels = Object.keys(counts).sort();
          const data = labels.map(l => counts[l]);

          // destroy previous chart if exists
          if (window._agendasChartInstance) {
            try { window._agendasChartInstance.destroy(); } catch (e) {}
          }

          window._agendasChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
              labels,
              datasets: [{ label: 'Agendas', data, backgroundColor: '#2b6cb0' }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: { y: { beginAtZero: true } }
            }
          });
        } else {
            console.warn('Chart.js no disponible — el gráfico no se renderizará.');
          }
      } catch (e) { console.error('Error creando gráfico:', e); }

    } catch (err) {
      console.error('Home render error', err);
      app.innerHTML = `<section class="panel"><h2>Inicio</h2><p class="error">No se pudo cargar el panel principal. Ver consola para más detalles.</p></section>`;
    }
  }

  // expose to the global router in app.js
  window.Home = { renderHome };
})();
