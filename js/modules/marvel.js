/* ==========================================================================
   Yanne Diario — Sección Marvel • DOOM (Intro 5s, Retratos, Cómics PDF & Word)
   ========================================================================== */

const RNMarvel = (() => {
  let activeComicId = null;
  let searchQuery = '';
  let formatFilter = 'all'; // 'all' | 'pdf' | 'word'
  let currentPdfDoc = null;
  let currentBlobUrl = null;
  let viewerZoom = 1.0;
  let pdfScrollMode = true; // true = bajar continuamente por todas las páginas; false = página por página
  let dualPage = false;
  let useNativePdf = false;
  let doomSplashTimer = null;
  let keyListenerAttached = false;
  let activeContainer = null;
  let activeApp = null;
  let featuredCharKey = 'doom';

  function configurePdfWorker() {
    if (window.pdfjsLib) {
      if (location.protocol === 'http:' || location.protocol === 'https:') {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
      } else {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = '';
      }
    }
  }

  function showDoomSplash(onDone) {
    const overlay = document.getElementById('doom-splash-overlay');
    const bar = document.getElementById('doom-progress-bar');
    const txt = document.getElementById('doom-countdown-text');
    const skipBtn = document.getElementById('doom-skip-btn');
    const maskBox = document.getElementById('doom-splash-mask');
    if (!overlay) { if (onDone) onDone(); return; }

    if (doomSplashTimer) { clearInterval(doomSplashTimer); doomSplashTimer = null; }
    if (maskBox) maskBox.innerHTML = RNCharacters.DOOM_MASK_SVG;

    overlay.classList.remove('hidden');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.width = '0%';
      void bar.offsetWidth;
      bar.style.transition = 'width 5s linear';
      bar.style.width = '100%';
    }

    try { RNAudio.playPattern('doom'); } catch (_) {}

    let left = 5;
    if (txt) txt.textContent = `Entrando en ${left}s…`;

    const finish = () => {
      if (doomSplashTimer) { clearInterval(doomSplashTimer); doomSplashTimer = null; }
      overlay.classList.add('hidden');
      if (onDone) onDone();
    };

    if (skipBtn) skipBtn.onclick = finish;
    doomSplashTimer = setInterval(() => {
      left--;
      if (left <= 0) finish();
      else if (txt) txt.textContent = `Entrando en ${left}s…`;
    }, 1000);
  }

  function getProgress(app, comicId) {
    if (!app.state.comics) app.state.comics = { progress: {} };
    if (!app.state.comics.progress[comicId]) {
      app.state.comics.progress[comicId] = { currentPage: 1 };
    }
    return app.state.comics.progress[comicId];
  }

  function formatBytes(bytes) {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function downloadComicFile(comic, app) {
    const blob = new Blob([comic.data], { type: comic.mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = comic.fileName || `${comic.title}.${comic.ext || 'pdf'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    app.toast(`⬇️ Descargando «${comic.title}»`);
  }

  function confirmDeleteComic(comic, app, onDeleted) {
    app.openModal(`
      <h3 class="card-title" style="margin-bottom:8px;">🗑️ Borrar Cómic</h3>
      <p class="muted" style="line-height:1.5; margin-bottom:14px;">
        ¿Seguro que deseas borrar <strong>${app.escapeHtml(comic.title)}</strong> de tu bóveda? Luego podrás volver a subir o digitalizar cualquier otro cómic cuando quieras.
      </p>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" id="cdel-cancel">Cancelar</button>
        <button type="button" class="btn-danger-sm" id="cdel-confirm">Sí, borrar</button>
      </div>
    `);
    document.getElementById('cdel-cancel').onclick = app.closeModal;
    document.getElementById('cdel-confirm').onclick = async () => {
      await RNDB.idbDelete('comics', comic.id);
      if (app.state.comics && app.state.comics.progress) {
        delete app.state.comics.progress[comic.id];
      }
      app.persist();
      app.closeModal();
      app.toast(`🗑️ «${comic.title}» borrado`);
      if (onDeleted) onDeleted();
    };
  }

  async function extractPdfMetaAndThumb(arrayBuffer) {
    configurePdfWorker();
    if (!window.pdfjsLib) return { totalPages: 0, thumbnail: '' };
    const doc = await window.pdfjsLib.getDocument({
      data: arrayBuffer.slice(0),
      disableWorker: location.protocol === 'file:'
    }).promise;
    const totalPages = doc.numPages || 0;
    let thumbnail = '';
    try {
      const page = await doc.getPage(1);
      const vp = page.getViewport({ scale: 0.55 });
      const canvas = document.createElement('canvas');
      canvas.width = vp.width;
      canvas.height = vp.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      thumbnail = canvas.toDataURL('image/jpeg', 0.8);
    } catch (_) {}
    try { await doc.destroy(); } catch (_) {}
    return { totalPages, thumbnail };
  }

  async function handleComicFiles(files, customTitle, container, app, onComplete) {
    const valid = Array.from(files || []).filter(f => {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      return ['pdf', 'docx', 'doc'].includes(ext);
    });
    if (valid.length === 0) {
      app.toast('Selecciona archivos .PDF o Word (.DOCX / .DOC).');
      return;
    }

    const statusBox = container.querySelector('#comic-digitize-status');
    const statusTxt = container.querySelector('#comic-digitize-text');
    const statusFill = container.querySelector('#comic-digitize-fill');
    if (statusBox) statusBox.classList.remove('hidden');

    for (let i = 0; i < valid.length; i++) {
      const f = valid[i];
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (statusTxt) statusTxt.textContent = `⚡ Digitalizando «${f.name}» (${i + 1}/${valid.length})…`;
      if (statusFill) statusFill.style.width = `${Math.round(((i + 0.35) / valid.length) * 100)}%`;

      const buf = await f.arrayBuffer();
      let totalPages = 0;
      let thumbnail = '';
      if (ext === 'pdf') {
        try {
          const meta = await extractPdfMetaAndThumb(buf);
          totalPages = meta.totalPages;
          thumbnail = meta.thumbnail;
        } catch (err) {
          console.warn('No se pudo extraer miniatura PDF:', err);
        }
      }

      const title = (valid.length === 1 && customTitle)
        ? customTitle
        : f.name.replace(/\.[^.]+$/, '');

      await RNDB.idbPut('comics', {
        id: RNDB.makeId('comic'),
        title,
        fileName: f.name,
        ext,
        mime: f.type || (ext === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
        size: f.size,
        totalPages,
        thumbnail,
        data: buf,
        addedAt: new Date().toISOString()
      });
      if (statusFill) statusFill.style.width = `${Math.round(((i + 1) / valid.length) * 100)}%`;
    }

    app.toast(`⚡ ${valid.length} cómic${valid.length > 1 ? 's' : ''} digitalizado${valid.length > 1 ? 's' : ''}`);
    if (onComplete) onComplete();
  }

  function bindCastStrip(scopeEl, app) {
    const quoteBox = scopeEl.querySelector('#marvel-cast-quote');
    const nameEl = scopeEl.querySelector('#marvel-cast-active-name');
    const aliasEl = scopeEl.querySelector('#marvel-cast-active-alias');
    const imgEl = scopeEl.querySelector('#marvel-cast-active-img');
    const userName = (app.state.profile && app.state.profile.name) || 'Yanne';

    const updateTopBanner = (key) => {
      const m = RNCharacters.MARVEL_DATA[key];
      if (!m) return;
      const banner = document.getElementById('character-banner');
      if (banner) {
        banner.innerHTML = `
          <div class="character-avatar-wrap marvel-avatar-ring">
            <img src="${m.img}" alt="${app.escapeHtml(m.name)}" class="character-portrait-img" />
          </div>
          <div class="character-info">
            <span class="character-tag">${m.tag}</span>
            <h3 class="character-name">${app.escapeHtml(m.name)} <small style="opacity:0.75; font-size:0.75em;">(${app.escapeHtml(m.alias)})</small></h3>
            <p class="character-quote">${RNCharacters.formatName(m.quote, userName)}</p>
          </div>
        `;
      }
    };

    scopeEl.querySelectorAll('.marvel-cast-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.marvelKey;
        const m = RNCharacters.MARVEL_DATA[key];
        if (!m) return;
        featuredCharKey = key;
        scopeEl.querySelectorAll('.marvel-cast-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        if (imgEl) { imgEl.src = m.img; imgEl.alt = m.name; }
        if (nameEl) nameEl.textContent = m.name;
        if (aliasEl) aliasEl.textContent = m.alias;
        if (quoteBox) quoteBox.innerHTML = RNCharacters.formatName(m.quote, userName);
        updateTopBanner(key);
      });
    });
  }

  function renderCastCardHtml(app, title = '👥 Personajes de Avengers: Doomsday & Marvel') {
    const m = RNCharacters.MARVEL_DATA[featuredCharKey] || RNCharacters.MARVEL_DATA.doom;
    const userName = (app.state.profile && app.state.profile.name) || 'Yanne';
    return `
      <div class="card marvel-cast-card">
        <div class="card-header" style="margin-bottom:8px;">
          <h4 class="card-title" style="font-size:0.96rem;">${title}</h4>
          <span class="tag-badge marvel-badge">Toca un personaje</span>
        </div>
        <div class="marvel-cast-strip">
          ${RNCharacters.renderMarvelCastStrip(featuredCharKey)}
        </div>
        <div class="marvel-cast-spotlight">
          <img id="marvel-cast-active-img" src="${m.img}" alt="${app.escapeHtml(m.name)}" class="marvel-spotlight-img" />
          <div style="min-width:0;">
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <strong id="marvel-cast-active-name" style="font-family:var(--font-display); color:#fff;">${app.escapeHtml(m.name)}</strong>
              <span id="marvel-cast-active-alias" class="muted" style="font-size:0.78rem;">${app.escapeHtml(m.alias)}</span>
            </div>
            <p id="marvel-cast-quote" class="marvel-spotlight-quote">${RNCharacters.formatName(m.quote, userName)}</p>
          </div>
        </div>
      </div>
    `;
  }

  function cleanupReader() {
    if (currentPdfDoc) {
      try { currentPdfDoc.destroy(); } catch (_) {}
      currentPdfDoc = null;
    }
    if (currentBlobUrl) {
      try { URL.revokeObjectURL(currentBlobUrl); } catch (_) {}
      currentBlobUrl = null;
    }
  }

  async function render(container, app) {
    activeContainer = container;
    activeApp = app;
    if (!keyListenerAttached) {
      keyListenerAttached = true;
      document.addEventListener('keydown', (e) => {
        if (!activeComicId || !currentPdfDoc || pdfScrollMode || !activeContainer || !activeApp) return;
        if (e.target.matches('input, textarea, select')) return;
        if (e.key === 'ArrowRight') {
          const btn = activeContainer.querySelector('#comic-next-btn');
          if (btn && !btn.disabled) btn.click();
        } else if (e.key === 'ArrowLeft') {
          const btn = activeContainer.querySelector('#comic-prev-btn');
          if (btn && !btn.disabled) btn.click();
        }
      });
    }

    if (activeComicId) {
      await renderComicReader(container, app);
    } else {
      cleanupReader();
      await renderLibrary(container, app);
    }
  }

  async function renderLibrary(container, app) {
    let comics = [];
    try { comics = await RNDB.idbGetAll('comics'); } catch (e) { console.warn(e); }
    comics.sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));

    const filtered = comics.filter(c => {
      if (formatFilter === 'pdf' && c.ext !== 'pdf') return false;
      if (formatFilter === 'word' && c.ext !== 'docx' && c.ext !== 'doc') return false;
      if (searchQuery.trim()) {
        if (!(c.title || '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
      }
      return true;
    });

    container.innerHTML = `
      ${renderCastCardHtml(app)}

      <div class="card marvel-upload-card" style="margin:18px 0;">
        <div class="card-header" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h3 class="card-title">🛡️ Digitalizador de Cómics — PDF &amp; Word</h3>
            <p class="muted" style="font-size:0.84rem; margin-top:4px;">
              Sube cualquier cómic en <strong>.PDF</strong> o <strong>Word (.DOCX / .DOC)</strong>. Puedes <strong>leer bajando páginas</strong>, <strong>descargarlos</strong>, <strong>borrarlos</strong> y <strong>digitalizar otros</strong> cuando quieras.
            </p>
          </div>
          <button type="button" class="btn-outline-magic" id="doom-replay-intro">⚡ Ver intro DOOM</button>
        </div>

        <div class="form-row" style="align-items:flex-end; margin-top:12px;">
          <div class="form-group">
            <label class="form-label" for="comic-title-inp">Título del cómic (opcional)</label>
            <input type="text" id="comic-title-inp" class="input" placeholder="Ej. Secret Wars #1, Doctor Doom #1..." />
          </div>
          <div class="form-group" style="flex:0 0 auto;">
            <input type="file" id="comic-file-input" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" multiple class="hidden" />
            <button type="button" class="btn-primary marvel-btn" id="comic-upload-btn">📥 Subir y Digitalizar Cómic</button>
          </div>
        </div>

        <div id="comic-digitize-status" class="doom-digitize-bar hidden">
          <span id="comic-digitize-text">Digitalizando páginas en Latveria…</span>
          <div class="progress-track" style="height:7px; margin-top:6px;">
            <div id="comic-digitize-fill" class="progress-fill" style="width:25%;"></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="notes-toolbar" style="margin-bottom:12px;">
          <input type="search" id="comic-search" class="input" placeholder="Buscar cómic en tu biblioteca..." value="${app.escapeHtml(searchQuery)}" style="flex:1; min-width:180px;" />
          <div class="pill-tabs" style="margin:0;">
            <button type="button" class="pill-tab ${formatFilter === 'all' ? 'active' : ''}" data-cf="all">Todos (${comics.length})</button>
            <button type="button" class="pill-tab ${formatFilter === 'pdf' ? 'active' : ''}" data-cf="pdf">PDF</button>
            <button type="button" class="pill-tab ${formatFilter === 'word' ? 'active' : ''}" data-cf="word">Word</button>
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div style="text-align:center; padding:38px 18px;">
            <div style="font-size:2.4rem; margin-bottom:8px;">📗</div>
            <p class="muted" style="margin-bottom:14px;">Tu bóveda de cómics está lista. Sube tu primer PDF o Word para digitalizarlo.</p>
            <button type="button" class="btn-primary marvel-btn" id="comic-upload-empty">Subir Cómic Digital</button>
          </div>
        ` : `
          <div class="comics-grid">
            ${filtered.map(c => {
              const prog = getProgress(app, c.id);
              const badge = c.ext === 'pdf' ? 'PDF' : 'WORD';
              return `
                <article class="comic-card" data-comic-id="${c.id}">
                  <div class="comic-cover">
                    ${c.thumbnail
                      ? `<img src="${c.thumbnail}" alt="${app.escapeHtml(c.title)}" />`
                      : `<div class="comic-cover-placeholder"><span>${c.ext === 'pdf' ? '📕' : '📘'}</span><strong>${badge}</strong></div>`}
                    <span class="comic-ext-badge">${badge}</span>
                  </div>
                  <div class="comic-info">
                    <h4 class="comic-title">${app.escapeHtml(c.title)}</h4>
                    <div class="muted" style="font-size:0.78rem; margin:4px 0 8px;">
                      ${c.totalPages ? `${c.totalPages} págs • ` : ''}${formatBytes(c.size)}
                      ${c.ext === 'pdf' && prog.currentPage > 1 ? ` • Pág. ${prog.currentPage}` : ''}
                    </div>
                    <div style="display:flex; gap:6px; align-items:center;">
                      <button type="button" class="btn-primary marvel-btn btn-open-comic" data-id="${c.id}" style="flex:1; padding:8px 8px; font-size:0.82rem;">📖 Leer</button>
                      <button type="button" class="note-icon-btn btn-dl-comic" data-id="${c.id}" title="Descargar cómic">⬇️</button>
                      <button type="button" class="note-icon-btn btn-del-comic" data-id="${c.id}" title="Borrar cómic">🗑️</button>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    bindCastStrip(container, app);
    container.querySelector('#doom-replay-intro').onclick = () => showDoomSplash();

    const fileInput = container.querySelector('#comic-file-input');
    const triggerUpload = () => fileInput.click();
    container.querySelector('#comic-upload-btn').onclick = triggerUpload;
    const empBtn = container.querySelector('#comic-upload-empty');
    if (empBtn) empBtn.onclick = triggerUpload;

    fileInput.onchange = async () => {
      const customTitle = container.querySelector('#comic-title-inp').value.trim();
      await handleComicFiles(fileInput.files, customTitle, container, app, () => {
        fileInput.value = '';
        renderLibrary(container, app);
      });
    };

    container.querySelector('#comic-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderLibrary(container, app);
      const inp = container.querySelector('#comic-search');
      if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
    });

    container.querySelectorAll('[data-cf]').forEach(btn => {
      btn.addEventListener('click', () => { formatFilter = btn.dataset.cf; renderLibrary(container, app); });
    });

    container.querySelectorAll('.btn-open-comic').forEach(btn => {
      btn.addEventListener('click', () => {
        activeComicId = btn.dataset.id;
        useNativePdf = false;
        renderComicReader(container, app);
      });
    });

    container.querySelectorAll('.btn-dl-comic').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const found = comics.find(x => x.id === btn.dataset.id);
        if (found) downloadComicFile(found, app);
      });
    });

    container.querySelectorAll('.btn-del-comic').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const found = comics.find(x => x.id === btn.dataset.id);
        if (found) confirmDeleteComic(found, app, () => renderLibrary(container, app));
      });
    });
  }

  async function renderComicReader(container, app) {
    cleanupReader();
    const comic = await RNDB.idbGet('comics', activeComicId);
    if (!comic) { activeComicId = null; return renderLibrary(container, app); }

    const prog = getProgress(app, comic.id);
    const isPdf = comic.ext === 'pdf';
    const isDocx = comic.ext === 'docx';

    // Elige un personaje aleatorio de Marvel al entrar al cómic
    const entryPicked = RNCharacters.pickRandomMarvelCameo('');
    featuredCharKey = entryPicked.key || 'doom';

    container.innerHTML = `
      ${renderCastCardHtml(app, '🦸 Personajes Marvel acompañando tu lectura')}

      <div class="card comic-reader-toolbar" style="margin-top:14px;">
        <div class="comic-toolbar-left">
          <button type="button" class="btn-secondary" id="comic-back-btn">◀ Biblioteca</button>
          <div style="min-width:0;">
            <strong class="comic-reader-title">${app.escapeHtml(comic.title)}</strong>
            <div class="muted" style="font-size:0.78rem;" id="comic-page-status">
              ${isPdf ? 'PDF • Cargando páginas…' : isDocx ? 'Word (.docx) • Vista exacta' : 'Archivo Word clásico (.doc)'}
            </div>
          </div>
        </div>
        <div class="comic-toolbar-right">
          ${isPdf ? `
            <button type="button" class="btn-outline-magic" id="comic-scroll-toggle" title="Cambiar entre bajar continuo y página por página">${pdfScrollMode ? '📑 1 en 1' : '📜 Continuo'}</button>
            ${!pdfScrollMode ? `<button type="button" class="btn-outline-magic" id="comic-dual-btn" title="Doble página">${dualPage ? '1 Pág' : '2 Págs'}</button>` : ''}
            <button type="button" class="btn-outline-magic" id="comic-mode-toggle" title="Cambiar a visor nativo del navegador">${useNativePdf ? '📑 Páginas' : '🖥️ Nativo'}</button>
          ` : ''}
          <button type="button" class="btn-outline-magic" id="comic-zoom-out">−</button>
          <span id="comic-zoom-lbl" class="comic-zoom-lbl">${Math.round(viewerZoom * 100)}%</span>
          <button type="button" class="btn-outline-magic" id="comic-zoom-in">+</button>
          <button type="button" class="btn-outline-magic" id="comic-fs-btn" title="Pantalla completa">⛶</button>
          <input type="file" id="comic-reader-upload" accept=".pdf,.docx,.doc" multiple class="hidden" />
          <button type="button" class="btn-outline-magic" id="comic-add-another" title="Subir y digitalizar otro cómic">📥 Otro</button>
          <button type="button" class="btn-outline-magic" id="comic-dl-current" title="Descargar este cómic">⬇️ Bajar</button>
          <button type="button" class="btn-danger-sm" id="comic-del-current" title="Borrar este cómic">🗑️</button>
        </div>
      </div>

      <div id="comic-digitize-status" class="doom-digitize-bar hidden" style="margin-bottom:10px;">
        <span id="comic-digitize-text">Digitalizando…</span>
        <div class="progress-track" style="height:7px; margin-top:6px;">
          <div id="comic-digitize-fill" class="progress-fill" style="width:25%;"></div>
        </div>
      </div>

      <div id="comic-stage" class="card comic-stage">
        <div class="comic-stage-inner" id="comic-stage-inner">
          <p class="muted" style="padding:30px; text-align:center;">Renderizando cómic con fidelidad exacta…</p>
        </div>
      </div>

      ${isPdf && !pdfScrollMode && !useNativePdf ? `
        <div class="card comic-nav-bar" id="comic-nav-bar">
          <button type="button" class="btn-secondary" id="comic-prev-btn">◀ Anterior</button>
          <div style="display:flex; align-items:center; gap:8px;">
            <span>Pág.</span>
            <input type="number" id="comic-jump-inp" class="input" min="1" value="${prog.currentPage || 1}" style="width:74px; text-align:center;" />
            <span id="comic-total-lbl">/ ${comic.totalPages || '?'}</span>
          </div>
          <button type="button" class="btn-primary marvel-btn" id="comic-next-btn">Siguiente ▶</button>
        </div>
      ` : ''}
    `;

    bindCastStrip(container, app);

    container.querySelector('#comic-back-btn').onclick = () => {
      activeComicId = null;
      cleanupReader();
      renderLibrary(container, app);
    };
    container.querySelector('#comic-dl-current').onclick = () => downloadComicFile(comic, app);
    container.querySelector('#comic-del-current').onclick = () => {
      confirmDeleteComic(comic, app, () => {
        activeComicId = null;
        cleanupReader();
        renderLibrary(container, app);
      });
    };

    const addAnotherInp = container.querySelector('#comic-reader-upload');
    container.querySelector('#comic-add-another').onclick = () => addAnotherInp.click();
    addAnotherInp.onchange = async () => {
      await handleComicFiles(addAnotherInp.files, '', container, app, () => {
        addAnotherInp.value = '';
        activeComicId = null;
        cleanupReader();
        renderLibrary(container, app);
      });
    };

    const stageEl = container.querySelector('#comic-stage');
    const stageInner = container.querySelector('#comic-stage-inner');
    const statusEl = container.querySelector('#comic-page-status');

    container.querySelector('#comic-fs-btn').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (stageEl.requestFullscreen) stageEl.requestFullscreen().catch(() => {});
    };

    const blob = new Blob([comic.data], { type: comic.mime || 'application/octet-stream' });
    currentBlobUrl = URL.createObjectURL(blob);

    // ==================== RENDER PDF ====================
    if (isPdf) {
      const modeToggle = container.querySelector('#comic-mode-toggle');
      const scrollToggle = container.querySelector('#comic-scroll-toggle');
      const dualBtn = container.querySelector('#comic-dual-btn');

      if (modeToggle) modeToggle.onclick = () => { useNativePdf = !useNativePdf; renderComicReader(container, app); };
      if (scrollToggle) scrollToggle.onclick = () => { pdfScrollMode = !pdfScrollMode; useNativePdf = false; renderComicReader(container, app); };
      if (dualBtn) dualBtn.onclick = () => { dualPage = !dualPage; renderComicReader(container, app); };

      if (useNativePdf) {
        statusEl.textContent = 'PDF • Visor nativo del navegador';
        stageInner.innerHTML = `<iframe src="${currentBlobUrl}" class="comic-native-iframe" title="${app.escapeHtml(comic.title)}"></iframe>`;
        return;
      }

      try {
        configurePdfWorker();
        if (!window.pdfjsLib) throw new Error('pdf.js no disponible');
        const pdfDoc = await window.pdfjsLib.getDocument({
          data: comic.data.slice(0),
          disableWorker: location.protocol === 'file:'
        }).promise;
        currentPdfDoc = pdfDoc;
        const total = pdfDoc.numPages;
        comic.totalPages = total;

        const drawAllPagesScroll = async () => {
          statusEl.textContent = `PDF • ${total} páginas • Desliza hacia abajo para leer`;
          container.querySelector('#comic-zoom-lbl').textContent = `${Math.round(viewerZoom * 100)}%`;
          stageInner.innerHTML = `<div class="comic-pages-vertical" id="comic-pages-vertical"></div>`;
          const col = stageInner.querySelector('#comic-pages-vertical');
          const dpr = Math.min(2, window.devicePixelRatio || 1);

          for (let num = 1; num <= total; num++) {
            const wrap = document.createElement('div');
            wrap.className = 'comic-page-slot';
            wrap.innerHTML = `<div class="comic-page-num-pill">Pág. ${num} / ${total}</div>`;
            col.appendChild(wrap);

            const page = await pdfDoc.getPage(num);
            const baseVp = page.getViewport({ scale: 1 });
            const maxW = Math.max(280, stageEl.clientWidth - 48);
            const fitScale = Math.min(2.0, maxW / baseVp.width);
            const vp = page.getViewport({ scale: fitScale * viewerZoom * dpr });

            const canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            canvas.style.width = `${Math.round(vp.width / dpr)}px`;
            canvas.style.height = `${Math.round(vp.height / dpr)}px`;
            canvas.className = 'comic-pdf-canvas';
            wrap.appendChild(canvas);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          }
        };

        const drawPaged = async () => {
          const jumpInp = container.querySelector('#comic-jump-inp');
          const totalLbl = container.querySelector('#comic-total-lbl');
          if (totalLbl) totalLbl.textContent = `/ ${total}`;
          const pNum = Math.max(1, Math.min(total, prog.currentPage || 1));
          prog.currentPage = pNum;
          app.persist();

          if (jumpInp) { jumpInp.max = String(total); jumpInp.value = String(pNum); }
          statusEl.textContent = `PDF • Página ${pNum} de ${total}`;
          const prevBtn = container.querySelector('#comic-prev-btn');
          const nextBtn = container.querySelector('#comic-next-btn');
          if (prevBtn) prevBtn.disabled = pNum <= 1;
          if (nextBtn) nextBtn.disabled = dualPage ? (pNum + 1 >= total) : (pNum >= total);
          container.querySelector('#comic-zoom-lbl').textContent = `${Math.round(viewerZoom * 100)}%`;

          stageInner.innerHTML = `<div class="comic-pages-row ${dualPage ? 'dual' : ''}" id="comic-pages-row"></div>`;
          const row = stageInner.querySelector('#comic-pages-row');
          const pagesToRender = dualPage && pNum + 1 <= total ? [pNum, pNum + 1] : [pNum];

          for (const num of pagesToRender) {
            const page = await pdfDoc.getPage(num);
            const baseVp = page.getViewport({ scale: 1 });
            const maxW = Math.max(280, (stageEl.clientWidth - 40) / pagesToRender.length);
            const fitScale = Math.min(2.2, maxW / baseVp.width);
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const vp = page.getViewport({ scale: fitScale * viewerZoom * dpr });

            const canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            canvas.style.width = `${Math.round(vp.width / dpr)}px`;
            canvas.style.height = `${Math.round(vp.height / dpr)}px`;
            canvas.className = 'comic-pdf-canvas';
            row.appendChild(canvas);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          }
        };

        const redraw = () => (pdfScrollMode ? drawAllPagesScroll() : drawPaged());
        container.querySelector('#comic-zoom-in').onclick = () => { viewerZoom = Math.min(2.2, Number((viewerZoom + 0.15).toFixed(2))); redraw(); };
        container.querySelector('#comic-zoom-out').onclick = () => { viewerZoom = Math.max(0.6, Number((viewerZoom - 0.15).toFixed(2))); redraw(); };

        if (!pdfScrollMode) {
          const step = () => (dualPage ? 2 : 1);
          const prevBtn = container.querySelector('#comic-prev-btn');
          const nextBtn = container.querySelector('#comic-next-btn');
          const jumpInp = container.querySelector('#comic-jump-inp');
          if (prevBtn) prevBtn.onclick = () => { prog.currentPage = Math.max(1, (prog.currentPage || 1) - step()); drawPaged(); };
          if (nextBtn) nextBtn.onclick = () => { prog.currentPage = Math.min(total, (prog.currentPage || 1) + step()); drawPaged(); };
          if (jumpInp) jumpInp.onchange = () => { const v = parseInt(jumpInp.value, 10); if (!isNaN(v)) { prog.currentPage = v; drawPaged(); } };
        }

        await redraw();
      } catch (err) {
        console.warn('Fallback a visor nativo PDF:', err);
        statusEl.textContent = 'PDF • Visor nativo (fidelidad original)';
        stageInner.innerHTML = `<iframe src="${currentBlobUrl}" class="comic-native-iframe" title="${app.escapeHtml(comic.title)}"></iframe>`;
      }
      return;
    }

    // ==================== RENDER WORD (.docx) ====================
    if (isDocx) {
      try {
        if (!window.docx || !window.docx.renderAsync) throw new Error('docx-preview no está cargado');
        stageInner.innerHTML = `<div id="docx-render-target" class="docx-render-target" style="transform-origin:top center;"></div>`;
        const target = stageInner.querySelector('#docx-render-target');
        await window.docx.renderAsync(comic.data.slice(0), target, undefined, {
          inWrapper: true, ignoreWidth: false, ignoreHeight: false,
          breakPages: true, experimental: true, useBase64URL: true
        });
        const applyDocxZoom = () => {
          target.style.transform = `scale(${viewerZoom})`;
          container.querySelector('#comic-zoom-lbl').textContent = `${Math.round(viewerZoom * 100)}%`;
        };
        container.querySelector('#comic-zoom-in').onclick = () => { viewerZoom = Math.min(2.0, Number((viewerZoom + 0.15).toFixed(2))); applyDocxZoom(); };
        container.querySelector('#comic-zoom-out').onclick = () => { viewerZoom = Math.max(0.5, Number((viewerZoom - 0.15).toFixed(2))); applyDocxZoom(); };
        statusEl.textContent = 'Word (.docx) • Renderizado exacto con imágenes y páginas';
      } catch (err) {
        stageInner.innerHTML = `
          <div style="padding:28px; text-align:center;">
            <h4 style="color:#34d399; margin-bottom:8px;">No se pudo previsualizar este .docx</h4>
            <p class="muted" style="margin-bottom:14px;">${app.escapeHtml(err.message)}</p>
            <button type="button" class="btn-primary marvel-btn" id="docx-fallback-dl">⬇️ Descargar archivo</button>
          </div>
        `;
        stageInner.querySelector('#docx-fallback-dl').onclick = () => downloadComicFile(comic, app);
      }
      return;
    }

    // ==================== LEGACY .doc ====================
    stageInner.innerHTML = `
      <div style="padding:30px; text-align:center; max-width:520px; margin:0 auto;">
        <div style="font-size:2.4rem; margin-bottom:8px;">📘</div>
        <h4 style="color:#34d399; margin-bottom:8px;">Archivo Word clásico (.doc)</h4>
        <p class="muted" style="line-height:1.55; margin-bottom:16px;">
          El archivo está guardado en tu bóveda. Para verlo <strong>página por página exacto dentro de la app</strong>, ábrelo en Word y guárdalo como <strong>.DOCX</strong> o <strong>.PDF</strong> y súbelo aquí.
        </p>
        <button type="button" class="btn-primary marvel-btn" id="doc-fallback-dl">⬇️ Descargar archivo .doc</button>
      </div>
    `;
    stageInner.querySelector('#doc-fallback-dl').onclick = () => downloadComicFile(comic, app);
  }

  return { render, showDoomSplash };
})();
