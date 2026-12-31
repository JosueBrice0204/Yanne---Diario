/* ==========================================================================
   Yanne Diario — Módulo Notas (Solo dice "Nota" y ella decide qué anotar)
   ========================================================================== */

const RNNotes = (() => {
  let searchQuery = '';

  const TONES = [
    { id: 'violet', label: 'Morado', color: '#7e22ce' },
    { id: 'obsidian', label: 'Negro', color: '#27272a' },
    { id: 'plum', label: 'Ciruela', color: '#9d174d' },
    { id: 'indigo', label: 'Índigo', color: '#4338ca' }
  ];

  function openNoteEditor(app, container, existing = null) {
    const contentVal = existing ? (existing.content || '') : '';
    const isChecklist = existing ? Boolean(existing.asChecklist) : false;
    const toneVal = existing ? (existing.tone || 'violet') : 'violet';
    const pinnedVal = existing ? Boolean(existing.pinned) : false;

    app.openModal(`
      <h3 class="card-title" style="margin-bottom:10px;">📝 Nota</h3>
      <div class="form-group">
        <textarea id="note-editor-text" class="textarea" rows="10" placeholder="Escribe lo que quieras: lista del supermercado, quehaceres, ideas...">${app.escapeHtml(contentVal)}</textarea>
      </div>
      <div class="form-row" style="align-items:center; margin-bottom:10px;">
        <label class="inline-check">
          <input type="checkbox" id="note-as-checklist" ${isChecklist ? 'checked' : ''} />
          <span>Mostrar cada línea como casilla</span>
        </label>
        <label class="inline-check">
          <input type="checkbox" id="note-pinned" ${pinnedVal ? 'checked' : ''} />
          <span>📌 Fijar arriba</span>
        </label>
      </div>
      <div class="form-group">
        <div class="tone-picker">
          ${TONES.map(t => `
            <button type="button" class="tone-dot ${toneVal === t.id ? 'active' : ''}" data-tone="${t.id}" title="${t.label}" style="background:${t.color};"></button>
          `).join('')}
        </div>
      </div>
      <div class="modal-actions" style="justify-content:space-between;">
        ${existing ? '<button type="button" class="btn-danger-sm" id="note-del-btn">Eliminar</button>' : '<span></span>'}
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn-secondary" id="note-cancel-btn">Cancelar</button>
          <button type="button" class="btn-primary" id="note-save-btn">Guardar Nota</button>
        </div>
      </div>
    `);

    let chosenTone = toneVal;
    const modal = document.getElementById('app-modal-content');
    modal.querySelectorAll('.tone-dot').forEach(btn => {
      btn.addEventListener('click', () => {
        chosenTone = btn.dataset.tone;
        modal.querySelectorAll('.tone-dot').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    modal.querySelector('#note-cancel-btn').onclick = app.closeModal;
    modal.querySelector('#note-save-btn').onclick = () => {
      const content = modal.querySelector('#note-editor-text').value;
      if (!content.trim()) {
        app.toast('Escribe algo en tu nota antes de guardar.');
        return;
      }
      const asChecklist = modal.querySelector('#note-as-checklist').checked;
      const pinned = modal.querySelector('#note-pinned').checked;
      const now = new Date().toISOString();

      if (existing) {
        existing.content = content;
        existing.asChecklist = asChecklist;
        existing.pinned = pinned;
        existing.tone = chosenTone;
        existing.updatedAt = now;
      } else {
        app.state.notes.unshift({
          id: RNDB.makeId('note'),
          content,
          asChecklist,
          checkedLines: {},
          pinned,
          tone: chosenTone,
          createdAt: now,
          updatedAt: now
        });
      }
      app.persist();
      app.closeModal();
      app.toast('📝 Nota guardada');
      render(container, app);
    };

    const delBtn = modal.querySelector('#note-del-btn');
    if (delBtn && existing) {
      delBtn.onclick = () => {
        app.state.notes = app.state.notes.filter(n => n.id !== existing.id);
        app.persist();
        app.closeModal();
        app.toast('Nota eliminada');
        render(container, app);
      };
    }

    setTimeout(() => {
      const ta = modal.querySelector('#note-editor-text');
      if (ta) ta.focus();
    }, 60);
  }

  function render(container, app) {
    const notes = [...(app.state.notes || [])];
    notes.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    const filtered = notes.filter(n => {
      if (!searchQuery.trim()) return true;
      return (n.content || '').toLowerCase().includes(searchQuery.toLowerCase());
    });

    container.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="notes-toolbar">
          <input type="search" id="notes-search" class="input" placeholder="Buscar dentro de tus notas..." value="${app.escapeHtml(searchQuery)}" style="flex:1; min-width:180px;" />
          <button type="button" class="btn-primary" id="notes-add-btn">+ Nueva Nota</button>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="card" style="text-align:center; padding:36px 20px;">
          <p class="muted" style="margin-bottom:14px;">No hay notas guardadas todavía.</p>
          <button type="button" class="btn-primary" id="notes-add-empty">Crear mi primera Nota</button>
        </div>
      ` : `
        <div class="notes-grid">
          ${filtered.map(n => {
            const lines = (n.content || '').split('\n');
            return `
              <article class="note-card tone-${app.escapeHtml(n.tone || 'violet')}" data-note-id="${n.id}">
                <div class="note-card-head">
                  <span class="note-label">Nota</span>
                  <div class="note-card-actions">
                    <button type="button" class="note-icon-btn btn-pin-note" data-id="${n.id}" title="Fijar">${n.pinned ? '📌' : '📍'}</button>
                    <button type="button" class="note-icon-btn btn-edit-note" data-id="${n.id}" title="Editar">✏️</button>
                    <button type="button" class="note-icon-btn btn-del-note" data-id="${n.id}" title="Eliminar">🗑️</button>
                  </div>
                </div>
                <div class="note-card-body">
                  ${n.asChecklist ? `
                    <ul class="note-checklist">
                      ${lines.map((line, idx) => {
                        if (!line.trim()) return '';
                        const checked = Boolean(n.checkedLines && n.checkedLines[idx]);
                        return `
                          <li class="${checked ? 'checked' : ''}">
                            <label>
                              <input type="checkbox" class="note-line-chk" data-note-id="${n.id}" data-line-idx="${idx}" ${checked ? 'checked' : ''} />
                              <span>${app.escapeHtml(line)}</span>
                            </label>
                          </li>
                        `;
                      }).join('')}
                    </ul>
                  ` : `<div class="note-free-text">${app.escapeHtml(n.content || '')}</div>`}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;

    const addBtn = container.querySelector('#notes-add-btn');
    if (addBtn) addBtn.onclick = () => openNoteEditor(app, container, null);
    const addEmpty = container.querySelector('#notes-add-empty');
    if (addEmpty) addEmpty.onclick = () => openNoteEditor(app, container, null);

    container.querySelector('#notes-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render(container, app);
      const inp = container.querySelector('#notes-search');
      if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
    });

    container.querySelectorAll('.btn-pin-note').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const note = app.state.notes.find(x => x.id === btn.dataset.id);
        if (note) { note.pinned = !note.pinned; app.persist(); render(container, app); }
      });
    });

    container.querySelectorAll('.btn-edit-note').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const note = app.state.notes.find(x => x.id === btn.dataset.id);
        if (note) openNoteEditor(app, container, note);
      });
    });

    container.querySelectorAll('.btn-del-note').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        app.state.notes = app.state.notes.filter(x => x.id !== btn.dataset.id);
        app.persist();
        app.toast('Nota eliminada');
        render(container, app);
      });
    });

    container.querySelectorAll('.note-line-chk').forEach(chk => {
      chk.addEventListener('change', (e) => {
        e.stopPropagation();
        const note = app.state.notes.find(x => x.id === chk.dataset.noteId);
        if (note) {
          note.checkedLines = note.checkedLines || {};
          note.checkedLines[chk.dataset.lineIdx] = chk.checked;
          app.persist();
          chk.closest('li').classList.toggle('checked', chk.checked);
        }
      });
    });

    container.querySelectorAll('.note-card-body').forEach(body => {
      body.addEventListener('click', (e) => {
        if (e.target.closest('label, input')) return;
        const id = body.closest('.note-card').dataset.noteId;
        const note = app.state.notes.find(x => x.id === id);
        if (note) openNoteEditor(app, container, note);
      });
    });
  }

  return { render };
})();
