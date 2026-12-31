/* ==========================================================================
   Yanne Diario — Módulo Recordatorio (Fecha + Hora + Personaje HP Aleatorio)
   ========================================================================== */

const RNReminders = (() => {
  const DAYS = [
    { num: 1, lbl: 'Lun' }, { num: 2, lbl: 'Mar' }, { num: 3, lbl: 'Mié' },
    { num: 4, lbl: 'Jue' }, { num: 5, lbl: 'Vie' }, { num: 6, lbl: 'Sáb' },
    { num: 0, lbl: 'Dom' }
  ];

  let filterTab = 'pending'; // 'pending' | 'completed' | 'all'

  function render(container, app) {
    const list = app.state.reminders || [];
    const filtered = list.filter(r => {
      if (filterTab === 'pending') return !r.completed;
      if (filterTab === 'completed') return Boolean(r.completed);
      return true;
    }).sort((a, b) => `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`));

    container.innerHTML = `
      <div class="grid-2">
        <!-- Crear Recordatorio -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🦉 Nuevo Recordatorio</h3>
            <button type="button" class="btn-outline-magic" id="rem-test-char">🎲 Probar aviso</button>
          </div>
          <p class="muted" style="font-size:0.84rem; margin-bottom:14px;">
            Cuando llegue la fecha y hora, un <strong>personaje aleatorio de Harry Potter</strong> te mandará una notificación como si fuera él mismo.
          </p>

          <form id="rem-form">
            <div class="form-group">
              <label class="form-label" for="rem-title">¿Qué debes recordar hacer?</label>
              <input type="text" id="rem-title" class="input" placeholder="Ej. Salir, lavar la ropa, cita médica, estudiar..." required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="rem-date">Fecha</label>
                <input type="date" id="rem-date" class="input" value="${RNDB.todayISO()}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="rem-time">Hora</label>
                <input type="time" id="rem-time" class="input" value="09:00" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Repetir días (opcional)</label>
              <div class="mood-grid" id="rem-days">
                ${DAYS.map(d => `<button type="button" class="pill-tab rem-day-btn" data-day="${d.num}">${d.lbl}</button>`).join('')}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="rem-note">Detalle extra (opcional)</label>
              <input type="text" id="rem-note" class="input" placeholder="Ej. Llevar paraguas o llaves" />
            </div>

            <div class="form-row" style="align-items:flex-end;">
              <div class="form-group">
                <label class="form-label" for="rem-sound">Sonido del aviso</label>
                <select id="rem-sound" class="select">
                  ${RNAudio.MELODY_CATALOG.map(m => `<option value="${m.id}">${m.label}</option>`).join('')}
                </select>
              </div>
              <div class="form-group" style="flex:0 0 auto;">
                <button type="button" id="rem-preview-snd" class="btn-secondary">🔊</button>
              </div>
            </div>

            <button type="submit" class="btn-primary" style="width:100%; margin-top:6px;">+ Guardar Recordatorio</button>
          </form>
        </div>

        <!-- Lista de Recordatorios -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🔔 Mis Recordatorios</h3>
          </div>
          <div class="pill-tabs">
            <button type="button" class="pill-tab ${filterTab === 'pending' ? 'active' : ''}" data-rt="pending">Pendientes (${list.filter(r => !r.completed).length})</button>
            <button type="button" class="pill-tab ${filterTab === 'completed' ? 'active' : ''}" data-rt="completed">Hechos (${list.filter(r => r.completed).length})</button>
            <button type="button" class="pill-tab ${filterTab === 'all' ? 'active' : ''}" data-rt="all">Todos (${list.length})</button>
          </div>

          <div class="rem-list">
            ${filtered.length === 0 ? '<p class="muted">No hay recordatorios en esta vista.</p>' : filtered.map(r => {
              const dayStr = (r.days && r.days.length > 0)
                ? r.days.map(d => (DAYS.find(x => x.num === d) || {}).lbl || '').join(', ')
                : (r.date || 'Sin fecha');
              return `
                <div class="alarm-item ${r.completed ? 'is-completed' : ''}">
                  <div style="min-width:0; flex:1;">
                    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                      <span class="alarm-time-big">${app.escapeHtml(r.time || '--:--')}</span>
                      <span class="tag-badge">${app.escapeHtml(dayStr)}</span>
                    </div>
                    <div style="font-weight:700; margin-top:4px; ${r.completed ? 'text-decoration:line-through; opacity:0.65;' : ''}">
                      ${app.escapeHtml(r.title)}
                    </div>
                    ${r.note ? `<div class="muted" style="font-size:0.82rem; margin-top:2px;">${app.escapeHtml(r.note)}</div>` : ''}
                  </div>
                  <div class="rem-actions">
                    <button type="button" class="note-icon-btn btn-rem-done" data-id="${r.id}" title="${r.completed ? 'Marcar pendiente' : 'Marcar hecho'}">${r.completed ? '↩️' : '✅'}</button>
                    <label class="switch" title="Activar/desactivar">
                      <input type="checkbox" class="rem-toggle" data-id="${r.id}" ${r.enabled ? 'checked' : ''} />
                      <span class="slider"></span>
                    </label>
                    <button type="button" class="note-icon-btn btn-rem-del" data-id="${r.id}" title="Eliminar">🗑️</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const selectedDays = new Set();
    container.querySelectorAll('.rem-day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.day);
        if (selectedDays.has(d)) { selectedDays.delete(d); btn.classList.remove('active'); }
        else { selectedDays.add(d); btn.classList.add('active'); }
      });
    });

    container.querySelector('#rem-preview-snd').onclick = () => {
      RNAudio.playPattern(container.querySelector('#rem-sound').value);
    };

    container.querySelector('#rem-test-char').onclick = () => {
      const sampleTitle = container.querySelector('#rem-title').value.trim() || 'Salir / Lavar la ropa';
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      app.triggerReminder({
        id: 'test-' + Date.now(),
        title: sampleTitle,
        date: RNDB.todayISO(),
        time,
        note: 'Prueba de notificación mágica',
        sound: container.querySelector('#rem-sound').value || 'hedwig',
        isTest: true
      });
    };

    container.querySelector('#rem-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#rem-title').value.trim();
      const date = container.querySelector('#rem-date').value;
      const time = container.querySelector('#rem-time').value;
      const note = container.querySelector('#rem-note').value.trim();
      const sound = container.querySelector('#rem-sound').value;
      if (!title || !time) return;

      app.state.reminders.push({
        id: RNDB.makeId('rem'),
        title,
        date,
        time,
        days: Array.from(selectedDays),
        note,
        sound,
        enabled: true,
        completed: false,
        lastTriggered: ''
      });
      app.persist();
      app.toast('🦉 Recordatorio programado con éxito');
      render(container, app);
    });

    container.querySelectorAll('[data-rt]').forEach(btn => {
      btn.addEventListener('click', () => { filterTab = btn.dataset.rt; render(container, app); });
    });

    container.querySelectorAll('.rem-toggle').forEach(chk => {
      chk.addEventListener('change', () => {
        const item = app.state.reminders.find(x => x.id === chk.dataset.id);
        if (item) { item.enabled = chk.checked; app.persist(); }
      });
    });

    container.querySelectorAll('.btn-rem-done').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = app.state.reminders.find(x => x.id === btn.dataset.id);
        if (item) { item.completed = !item.completed; app.persist(); render(container, app); }
      });
    });

    container.querySelectorAll('.btn-rem-del').forEach(btn => {
      btn.addEventListener('click', () => {
        app.state.reminders = app.state.reminders.filter(x => x.id !== btn.dataset.id);
        app.persist();
        app.toast('Recordatorio eliminado');
        render(container, app);
      });
    });
  }

  function checkDue(app, onTrigger) {
    const now = new Date();
    const today = RNDB.todayISO();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const wd = now.getDay();
    const stamp = `${today} ${hhmm}`;

    (app.state.reminders || []).forEach(r => {
      if (!r.enabled || r.completed) return;
      if (r.lastTriggered === stamp) return;
      if (r.time !== hhmm) return;

      const hasDays = Array.isArray(r.days) && r.days.length > 0;
      const matchesDay = hasDays ? r.days.includes(wd) : (!r.date || r.date === today);
      if (!matchesDay) return;

      r.lastTriggered = stamp;
      app.persist();
      onTrigger(r);
    });
  }

  return { render, checkDue };
})();
