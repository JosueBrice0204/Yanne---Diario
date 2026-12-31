/* ==========================================================================
   Yanne Diario — Módulo Recuerdos (Subir fotos, título y carpetas opcionales)
   ========================================================================== */

const RNMemories = (() => {
  let activeFolder = '__ALL__'; // '__ALL__' = Todas las fotos
  let searchQuery = '';

  function fileToCompressedDataUrl(file, maxSide = 1280) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function openPhotoModal(app, container, photo) {
    const folders = app.state.memoryFolders || [];
    app.openModal(`
      <div class="mem-lightbox-wrap">
        <img src="${photo.dataUrl}" alt="${app.escapeHtml(photo.title || 'Recuerdo')}" class="mem-lightbox-img" />
        <div class="form-row" style="margin-top:14px;">
          <div class="form-group">
            <label class="form-label" for="mem-edit-title">Título (opcional)</label>
            <input type="text" id="mem-edit-title" class="input" placeholder="Sin título..." value="${app.escapeHtml(photo.title || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="mem-edit-folder">Carpeta (opcional)</label>
            <select id="mem-edit-folder" class="select">
              <option value="">Todas las fotos (sin carpeta)</option>
              ${folders.map(f => `<option value="${app.escapeHtml(f)}" ${photo.folder === f ? 'selected' : ''}>📁 ${app.escapeHtml(f)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn-danger-sm" id="mem-delete-btn">Eliminar foto</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-secondary" id="mem-close-btn">Cerrar</button>
            <button type="button" class="btn-primary" id="mem-save-btn">Guardar cambios</button>
          </div>
        </div>
      </div>
    `);

    const modal = document.getElementById('app-modal-content');
    modal.querySelector('#mem-close-btn').onclick = app.closeModal;
    modal.querySelector('#mem-save-btn').onclick = async () => {
      photo.title = modal.querySelector('#mem-edit-title').value.trim();
      photo.folder = modal.querySelector('#mem-edit-folder').value;
      await RNDB.idbPut('photos', photo);
      app.closeModal();
      app.toast('📸 Recuerdo actualizado');
      render(container, app);
    };
    modal.querySelector('#mem-delete-btn').onclick = async () => {
      await RNDB.idbDelete('photos', photo.id);
      app.closeModal();
      app.toast('Foto eliminada');
      render(container, app);
    };
  }

  async function render(container, app) {
    let photos = [];
    try { photos = await RNDB.idbGetAll('photos'); } catch (e) { console.warn(e); }
    photos.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const folders = app.state.memoryFolders || [];
    const filtered = photos.filter(p => {
      if (activeFolder !== '__ALL__' && p.folder !== activeFolder) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.title || ''} ${p.folder || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header" style="flex-wrap:wrap; gap:10px;">
          <h3 class="card-title">📸 Subir Recuerdos</h3>
          <button type="button" class="btn-outline-magic" id="mem-create-folder">+ Crear carpeta</button>
        </div>
        <p class="muted" style="font-size:0.84rem; margin-bottom:12px;">
          El título y la carpeta son <strong>opcionales</strong>. Si no eliges ninguno, tus fotos se guardarán directamente en <strong>Todas las fotos</strong>.
        </p>
        <div class="form-row" style="align-items:flex-end;">
          <div class="form-group">
            <label class="form-label" for="mem-up-title">Título (opcional)</label>
            <input type="text" id="mem-up-title" class="input" placeholder="Ej. Tarde especial..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="mem-up-folder">Carpeta (opcional)</label>
            <select id="mem-up-folder" class="select">
              <option value="">Todas las fotos (sin carpeta)</option>
              ${folders.map(f => `<option value="${app.escapeHtml(f)}">📁 ${app.escapeHtml(f)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="flex:0 0 auto;">
            <input type="file" id="mem-file-input" accept="image/*" multiple class="hidden" />
            <button type="button" class="btn-primary" id="mem-upload-btn">📤 Subir fotos</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="notes-toolbar" style="margin-bottom:12px;">
          <input type="search" id="mem-search" class="input" placeholder="Buscar por título o carpeta..." value="${app.escapeHtml(searchQuery)}" style="flex:1; min-width:180px;" />
        </div>

        <div class="pill-tabs">
          <button type="button" class="pill-tab ${activeFolder === '__ALL__' ? 'active' : ''}" data-folder="__ALL__">
            🖼️ Todas las fotos (${photos.length})
          </button>
          ${folders.map(f => {
            const count = photos.filter(p => p.folder === f).length;
            return `
              <span class="folder-pill-wrap">
                <button type="button" class="pill-tab ${activeFolder === f ? 'active' : ''}" data-folder="${app.escapeHtml(f)}">
                  📁 ${app.escapeHtml(f)} (${count})
                </button>
                <button type="button" class="folder-del-x" data-del-folder="${app.escapeHtml(f)}" title="Eliminar carpeta (las fotos se conservan)">×</button>
              </span>
            `;
          }).join('')}
        </div>

        ${filtered.length === 0 ? `
          <div style="text-align:center; padding:34px 16px;">
            <p class="muted">No hay fotos aquí todavía. ¡Sube tus primeros recuerdos!</p>
          </div>
        ` : `
          <div class="memories-grid">
            ${filtered.map(p => `
              <div class="memory-tile" data-id="${p.id}">
                <img src="${p.dataUrl}" alt="${app.escapeHtml(p.title || 'Recuerdo')}" loading="lazy" />
                ${(p.title || p.folder) ? `
                  <div class="memory-tile-cap">
                    ${p.title ? `<strong>${app.escapeHtml(p.title)}</strong>` : ''}
                    ${p.folder ? `<span>📁 ${app.escapeHtml(p.folder)}</span>` : ''}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    const fileInput = container.querySelector('#mem-file-input');
    container.querySelector('#mem-upload-btn').onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const files = Array.from(fileInput.files || []).filter(f => f.type.startsWith('image/'));
      if (files.length === 0) return;
      const title = container.querySelector('#mem-up-title').value.trim();
      const folder = container.querySelector('#mem-up-folder').value;
      app.toast(`Subiendo ${files.length} foto${files.length > 1 ? 's' : ''}…`);
      for (const f of files) {
        const dataUrl = await fileToCompressedDataUrl(f);
        await RNDB.idbPut('photos', {
          id: RNDB.makeId('pho'),
          title, // opcional — queda vacío si no puso ninguno
          folder, // opcional — queda vacío -> Todas las fotos
          dataUrl,
          createdAt: new Date().toISOString()
        });
      }
      fileInput.value = '';
      app.toast(`📸 ${files.length} recuerdo${files.length > 1 ? 's' : ''} guardado${files.length > 1 ? 's' : ''}`);
      render(container, app);
    };

    container.querySelector('#mem-create-folder').onclick = () => {
      app.openModal(`
        <h3 class="card-title" style="margin-bottom:10px;">📁 Nueva Carpeta</h3>
        <div class="form-group">
          <label class="form-label" for="new-folder-name">Nombre de la carpeta</label>
          <input type="text" id="new-folder-name" class="input" placeholder="Ej. Viajes, Familia, Momentos..." />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="nf-cancel">Cancelar</button>
          <button type="button" class="btn-primary" id="nf-save">Crear</button>
        </div>
      `);
      document.getElementById('nf-cancel').onclick = app.closeModal;
      document.getElementById('nf-save').onclick = () => {
        const name = document.getElementById('new-folder-name').value.trim();
        if (!name) return;
        app.state.memoryFolders = app.state.memoryFolders || [];
        if (!app.state.memoryFolders.includes(name)) {
          app.state.memoryFolders.push(name);
          app.persist();
        }
        activeFolder = name;
        app.closeModal();
        app.toast(`📁 Carpeta «${name}» creada`);
        render(container, app);
      };
    };

    container.querySelectorAll('[data-folder]').forEach(btn => {
      btn.addEventListener('click', () => { activeFolder = btn.dataset.folder; render(container, app); });
    });

    container.querySelectorAll('[data-del-folder]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const fname = btn.dataset.delFolder;
        app.state.memoryFolders = (app.state.memoryFolders || []).filter(f => f !== fname);
        for (const p of photos) {
          if (p.folder === fname) {
            p.folder = '';
            await RNDB.idbPut('photos', p);
          }
        }
        if (activeFolder === fname) activeFolder = '__ALL__';
        app.persist();
        app.toast('Carpeta eliminada (las fotos siguen en Todas las fotos)');
        render(container, app);
      });
    });

    container.querySelector('#mem-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render(container, app);
      const inp = container.querySelector('#mem-search');
      if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
    });

    container.querySelectorAll('.memory-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        const found = photos.find(p => p.id === tile.dataset.id);
        if (found) openPhotoModal(app, container, found);
      });
    });
  }

  return { render };
})();
