/* ==========================================================================
   Yanne Diario — Módulo Diario (Guardar con título, fecha o ambas)
   ========================================================================== */

const RNDiary = (() => {
  const MOODS = [
    '✨ Inspirada', '😊 Feliz', '💜 En paz', '🔥 Decidida',
    '😤 Estresada', '💭 Pensativa', '🥺 Sensible', '😴 Cansada'
  ];

  let editingId = null; // null = nueva entrada
  let searchQuery = '';
  let filterMode = 'all'; // 'all' | 'with-date' | 'no-date'

  function render(container, app) {
    const entries = app.state.diaryEntries || [];
    const active = editingId ? entries.find(e => e.id === editingId) || null : null;

    const filtered = entries.filter(e => {
      if (filterMode === 'with-date' && !e.date) return false;
      if (filterMode === 'no-date' && e.date) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${e.title || ''} ${e.date || ''} ${e.content || ''} ${e.mood || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="diary-layout">
        <!-- Lista de páginas del diario -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📖 Mis Páginas (${entries.length})</h3>
            <button class="btn-primary" id="diary-new-btn">+ Nueva</button>
          </div>
          <div class="form-group">
            <input type="search" id="diary-search" class="input" placeholder="Buscar por título, fecha o texto..." value="${app.escapeHtml(searchQuery)}" />
          </div>
          <div class="pill-tabs" style="margin-bottom:10px;">
            <button type="button" class="pill-tab ${filterMode === 'all' ? 'active' : ''}" data-df="all">Todas</button>
            <button type="button" class="pill-tab ${filterMode === 'with-date' ? 'active' : ''}" data-df="with-date">Con fecha</button>
            <button type="button" class="pill-tab ${filterMode === 'no-date' ? 'active' : ''}" data-df="no-date">Solo título</button>
          </div>
          <div class="diary-history-list">
            ${filtered.length === 0 ? '<p class="muted" style="padding:10px 0;">No hay entradas todavía.</p>' : filtered.map(e => `
              <div class="diary-entry-item ${editingId === e.id ? 'active' : ''}" data-id="${e.id}">
                <div class="diary-meta-row">
                  <span>${e.date ? `📅 ${app.escapeHtml(e.date)}` : '📌 Sin fecha'}</span>
                  <span>${app.escapeHtml(e.mood || '')}</span>
                </div>
                <div class="diary-item-title">${app.escapeHtml(e.title || 'Sin título')}</div>
                <div class="muted" style="font-size:0.82rem;">${app.escapeHtml((e.content || '').slice(0, 75))}${(e.content || '').length > 75 ? '…' : ''}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Editor flexible -->
        <div class="card diary-editor-card">
          <div class="card-header" style="flex-wrap:wrap; gap:8px;">
            <h3 class="card-title">${active ? '✏️ Editando página' : '✒️ Nueva página personal'}</h3>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              ${active ? '<button type="button" class="btn-danger-sm" id="diary-delete-btn">Eliminar</button>' : ''}
              <button type="button" class="btn-primary" id="diary-save-btn">💾 Guardar</button>
            </div>
          </div>
          <p class="muted" style="font-size:0.84rem; margin-bottom:14px;">
            Puedes guardarla con <strong>título</strong>, con <strong>fecha</strong> o con <strong>ambas</strong>. Tú decides.
          </p>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="diary-title">Título (opcional si pones fecha)</label>
              <input type="text" id="diary-title" class="input" placeholder="Ej. Algo que no quiero olvidar..." value="${app.escapeHtml(active ? active.title || '' : '')}" />
            </div>
            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                <label class="form-label" for="diary-date" style="margin:0;">Fecha (opcional si pones título)</label>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="tiny-link-btn" id="diary-set-today">Hoy</button>
                  <button type="button" class="tiny-link-btn" id="diary-clear-date">Quitar</button>
                </div>
              </div>
              <input type="date" id="diary-date" class="input" value="${active ? app.escapeHtml(active.date || '') : RNDB.todayISO()}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Estado de ánimo (opcional)</label>
            <div class="mood-grid" id="diary-moods">
              ${MOODS.map(m => {
                const selected = active ? active.mood === m : false;
                return `<button type="button" class="mood-btn ${selected ? 'active' : ''}" data-mood="${m}">${m}</button>`;
              }).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="diary-content">Escribe libremente</label>
            <textarea id="diary-content" class="textarea" rows="11" placeholder="Todo lo que sientas, pienses o hayas vivido hoy...">${app.escapeHtml(active ? active.content || '' : '')}</textarea>
          </div>
        </div>
      </div>
    `;

    let selectedMood = active ? (active.mood || '') : '';

    container.querySelector('#diary-new-btn').onclick = () => {
      editingId = null;
      render(container, app);
    };

    container.querySelector('#diary-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render(container, app);
      const inp = container.querySelector('#diary-search');
      if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
    });

    container.querySelectorAll('[data-df]').forEach(btn => {
      btn.addEventListener('click', () => {
        filterMode = btn.dataset.df;
        render(container, app);
      });
    });

    container.querySelectorAll('.diary-entry-item').forEach(el => {
      el.addEventListener('click', () => {
        editingId = el.dataset.id;
        render(container, app);
      });
    });

    container.querySelector('#diary-set-today').onclick = () => {
      container.querySelector('#diary-date').value = RNDB.todayISO();
    };
    container.querySelector('#diary-clear-date').onclick = () => {
      container.querySelector('#diary-date').value = '';
    };

    container.querySelectorAll('.mood-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = btn.dataset.mood;
        if (selectedMood === m) {
          selectedMood = '';
          btn.classList.remove('active');
        } else {
          selectedMood = m;
          container.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
      });
    });

    container.querySelector('#diary-save-btn').onclick = () => {
      const title = container.querySelector('#diary-title').value.trim();
      const date = container.querySelector('#diary-date').value.trim();
      const content = container.querySelector('#diary-content').value.trim();

      if (!title && !date) {
        app.toast('Agrega un título, una fecha o ambas para guardar.');
        return;
      }
      if (!content && !title) {
        app.toast('Escribe algo en tu diario antes de guardar.');
        return;
      }

      const now = new Date().toISOString();
      if (active) {
        active.title = title;
        active.date = date;
        active.mood = selectedMood;
        active.content = content;
        active.updatedAt = now;
      } else {
        const newEntry = {
          id: RNDB.makeId('diary'),
          title,
          date,
          mood: selectedMood,
          content,
          createdAt: now,
          updatedAt: now
        };
        app.state.diaryEntries.unshift(newEntry);
        editingId = newEntry.id;
      }

      app.persist();
      app.toast('✨ Guardado en tu Diario');
      render(container, app);
    };

    const delBtn = container.querySelector('#diary-delete-btn');
    if (delBtn && active) {
      delBtn.onclick = () => {
        app.state.diaryEntries = app.state.diaryEntries.filter(e => e.id !== active.id);
        editingId = null;
        app.persist();
        app.toast('Entrada eliminada');
        render(container, app);
      };
    }
  }

  return { render };
})();
