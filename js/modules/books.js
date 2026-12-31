/* ==========================================================================
   Yanne Diario — Sección Mis Libros (Temática Harry Potter • PDF & Word)
   ========================================================================== */

const RNBooks = (() => {
  let activeBookId = null;
  let searchQuery = '';
  let formatFilter = 'all'; // 'all' | 'pdf' | 'word'
  let currentPdfDoc = null;
  let currentBlobUrl = null;
  let viewerZoom = 1.0;
  let pdfScrollMode = true;
  let dualPage = false;
  let useNativePdf = false;
  let keyListenerAttached = false;
  let activeContainer = null;
  let activeApp = null;

  function configurePdfWorker() {
    if (window.pdfjsLib) {
      if (location.protocol === 'http:' || location.protocol === 'https:') {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
      } else {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = '';
      }
    }
  }

  function getProgress(app, bookId) {
    if (!app.state.customBooks) app.state.customBooks = { progress: {} };
    if (!app.state.customBooks.progress[bookId]) {
      app.state.customBooks.progress[bookId] = { currentPage: 1, notes: '' };
    }
    return app.state.customBooks.progress[bookId];
  }

  function formatBytes(bytes) {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function downloadBookFile(book, app) {
    const blob = new Blob([book.data], { type: book.mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = book.fileName || `${book.title}.${book.ext || 'pdf'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    app.toast(`⬇️ Descargando «${book.title}»`);
  }

  function confirmDeleteBook(book, app, onDeleted) {
    app.openModal(`
      <h3 class="card-title" style="margin-bottom:8px;">🗑️ Borrar Libro</h3>
      <p class="muted" style="line-height:1.5; margin-bottom:14px;">
        ¿Seguro que deseas quitar <strong>${app.escapeHtml(book.title)}</strong> de tu biblioteca personal? Podrás volver a subir o digitalizar otro libro cuando quieras.
      </p>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" id="bdel-cancel">Cancelar</button>
        <button type="button" class="btn-danger-sm" id="bdel-confirm">Sí, borrar</button>
      </div>
    `);
    document.getElementById('bdel-cancel').onclick = app.closeModal;
    document.getElementById('bdel-confirm').onclick = async () => {
      await RNDB.idbDelete('books', book.id);
      if (app.state.customBooks && app.state.customBooks.progress) {
        delete app.state.customBooks.progress[book.id];
      }
      app.persist();
      app.closeModal();
      app.toast(`🗑️ «${book.title}» eliminado`);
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

  async function handleBookFiles(files, customTitle, customAuthor, container, app, onComplete) {
    const valid = Array.from(files || []).filter(f => {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      return ['pdf', 'docx', 'doc'].includes(ext);
    });
    if (valid.length === 0) {
      app.toast('Selecciona archivos .PDF o Word (.DOCX / .DOC).');
      return;
    }

    const statusBox = container.querySelector('#book-digitize-status');
    const statusTxt = container.querySelector('#book-digitize-text');
    const statusFill = container.querySelector('#book-digitize-fill');
    if (statusBox) statusBox.classList.remove('hidden');

    for (let i = 0; i < valid.length; i++) {
      const f = valid[i];
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (statusTxt) statusTxt.textContent = `✨ Digitalizando «${f.name}» (${i + 1}/${valid.length})…`;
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

      await RNDB.idbPut('books', {
        id: RNDB.makeId('book'),
        title,
        author: customAuthor || '',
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

    app.toast(`📖 ${valid.length} libro${valid.length > 1 ? 's' : ''} digitalizado${valid.length > 1 ? 's' : ''}`);
    if (onComplete) onComplete();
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
        if (!activeBookId || !currentPdfDoc || pdfScrollMode || !activeContainer || !activeApp) return;
        if (e.target.matches('input, textarea, select')) return;
        if (e.key === 'ArrowRight') {
          const btn = activeContainer.querySelector('#book-next-btn');
          if (btn && !btn.disabled) btn.click();
        } else if (e.key === 'ArrowLeft') {
          const btn = activeContainer.querySelector('#book-prev-btn');
          if (btn && !btn.disabled) btn.click();
        }
      });
    }

    if (activeBookId) {
      await renderBookReader(container, app);
    } else {
      cleanupReader();
      await renderLibrary(container, app);
    }
  }

  async function renderLibrary(container, app) {
    let books = [];
    try { books = await RNDB.idbGetAll('books'); } catch (e) { console.warn(e); }
    books.sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));

    const filtered = books.filter(b => {
      if (formatFilter === 'pdf' && b.ext !== 'pdf') return false;
      if (formatFilter === 'word' && b.ext !== 'docx' && b.ext !== 'doc') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${b.title || ''} ${b.author || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h3 class="card-title">📖 Mi Biblioteca Encantada — Subir y Digitalizar Libros</h3>
            <p class="muted" style="font-size:0.84rem; margin-top:4px;">
              Sube tus libros en <strong>.PDF</strong> o <strong>Word (.DOCX / .DOC)</strong>. Se digitalizan tal cual como el original, para <strong>leer bajando páginas</strong>, guardar tus <strong>notas</strong>, <strong>descargarlos</strong> o <strong>borrarlos</strong> cuando desees.
            </p>
          </div>
          <button type="button" class="btn-outline-magic" id="books-go-hp">📚 Ir a Libros HP</button>
        </div>

        <div class="form-row" style="align-items:flex-end; margin-top:12px;">
          <div class="form-group">
            <label class="form-label" for="book-title-inp">Título (opcional)</label>
            <input type="text" id="book-title-inp" class="input" placeholder="Ej. El nombre del viento, Orgullo y prejuicio..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="book-author-inp">Autor (opcional)</label>
            <input type="text" id="book-author-inp" class="input" placeholder="Ej. Jane Austen..." />
          </div>
          <div class="form-group" style="flex:0 0 auto;">
            <input type="file" id="book-file-input" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" multiple class="hidden" />
            <button type="button" class="btn-primary" id="book-upload-btn">📥 Subir y Digitalizar Libro</button>
          </div>
        </div>

        <div id="book-digitize-status" class="hp-digitize-bar hidden">
          <span id="book-digitize-text">✨ Digitalizando libro en la biblioteca…</span>
          <div class="progress-track" style="height:7px; margin-top:6px;">
            <div id="book-digitize-fill" class="progress-fill" style="width:25%;"></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="notes-toolbar" style="margin-bottom:12px;">
          <input type="search" id="book-search" class="input" placeholder="Buscar por título o autor..." value="${app.escapeHtml(searchQuery)}" style="flex:1; min-width:180px;" />
          <div class="pill-tabs" style="margin:0;">
            <button type="button" class="pill-tab ${formatFilter === 'all' ? 'active' : ''}" data-bf="all">Todos (${books.length})</button>
            <button type="button" class="pill-tab ${formatFilter === 'pdf' ? 'active' : ''}" data-bf="pdf">PDF</button>
            <button type="button" class="pill-tab ${formatFilter === 'word' ? 'active' : ''}" data-bf="word">Word</button>
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div style="text-align:center; padding:38px 18px;">
            <div style="font-size:2.4rem; margin-bottom:8px;">📖</div>
            <p class="muted" style="margin-bottom:14px;">Tu estantería personal está esperando su primer libro. Sube un PDF o Word para digitalizarlo.</p>
            <button type="button" class="btn-primary" id="book-upload-empty">Subir mi primer Libro</button>
          </div>
        ` : `
          <div class="comics-grid hp-custom-books-grid">
            ${filtered.map(b => {
              const prog = getProgress(app, b.id);
              const badge = b.ext === 'pdf' ? 'PDF' : 'WORD';
              return `
                <article class="comic-card hp-uploaded-book-card" data-book-id="${b.id}">
                  <div class="comic-cover">
                    ${b.thumbnail
                      ? `<img src="${b.thumbnail}" alt="${app.escapeHtml(b.title)}" />`
                      : `<div class="comic-cover-placeholder hp-book-placeholder"><span>${b.ext === 'pdf' ? '📕' : '📘'}</span><strong>${badge}</strong></div>`}
                    <span class="comic-ext-badge hp-ext-badge">${badge}</span>
                  </div>
                  <div class="comic-info">
                    <h4 class="comic-title">${app.escapeHtml(b.title)}</h4>
                    ${b.author ? `<div class="accent-text" style="font-size:0.78rem; margin-top:2px;">${app.escapeHtml(b.author)}</div>` : ''}
                    <div class="muted" style="font-size:0.78rem; margin:4px 0 8px;">
                      ${b.totalPages ? `${b.totalPages} págs • ` : ''}${formatBytes(b.size)}
                      ${b.ext === 'pdf' && prog.currentPage > 1 ? ` • Pág. ${prog.currentPage}` : ''}
                    </div>
                    <div style="display:flex; gap:6px; align-items:center;">
                      <button type="button" class="btn-primary btn-open-book" data-id="${b.id}" style="flex:1; padding:8px 8px; font-size:0.82rem;">📖 Leer</button>
                      <button type="button" class="note-icon-btn btn-dl-book" data-id="${b.id}" title="Descargar libro">⬇️</button>
                      <button type="button" class="note-icon-btn btn-del-book" data-id="${b.id}" title="Borrar libro">🗑️</button>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    container.querySelector('#books-go-hp').onclick = () => app.navigate('hp-books');

    const fileInput = container.querySelector('#book-file-input');
    const triggerUpload = () => fileInput.click();
    container.querySelector('#book-upload-btn').onclick = triggerUpload;
    const empBtn = container.querySelector('#book-upload-empty');
    if (empBtn) empBtn.onclick = triggerUpload;

    fileInput.onchange = async () => {
      const customTitle = container.querySelector('#book-title-inp').value.trim();
      const customAuthor = container.querySelector('#book-author-inp').value.trim();
      await handleBookFiles(fileInput.files, customTitle, customAuthor, container, app, () => {
        fileInput.value = '';
        renderLibrary(container, app);
      });
    };

    container.querySelector('#book-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderLibrary(container, app);
      const inp = container.querySelector('#book-search');
      if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
    });

    container.querySelectorAll('[data-bf]').forEach(btn => {
      btn.addEventListener('click', () => { formatFilter = btn.dataset.bf; renderLibrary(container, app); });
    });

    container.querySelectorAll('.btn-open-book').forEach(btn => {
      btn.addEventListener('click', () => {
        activeBookId = btn.dataset.id;
        useNativePdf = false;
        renderBookReader(container, app);
      });
    });

    container.querySelectorAll('.btn-dl-book').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const found = books.find(x => x.id === btn.dataset.id);
        if (found) downloadBookFile(found, app);
      });
    });

    container.querySelectorAll('.btn-del-book').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const found = books.find(x => x.id === btn.dataset.id);
        if (found) confirmDeleteBook(found, app, () => renderLibrary(container, app));
      });
    });
  }

  async function renderBookReader(container, app) {
    cleanupReader();
    const book = await RNDB.idbGet('books', activeBookId);
    if (!book) { activeBookId = null; return renderLibrary(container, app); }

    const prog = getProgress(app, book.id);
    const isPdf = book.ext === 'pdf';
    const isDocx = book.ext === 'docx';

    container.innerHTML = `
      <div class="card comic-reader-toolbar">
        <div class="comic-toolbar-left">
          <button type="button" class="btn-secondary" id="book-back-btn">◀ Biblioteca</button>
          <div style="min-width:0;">
            <strong class="book-reader-title">${app.escapeHtml(book.title)}</strong>
            <div class="muted" style="font-size:0.78rem;" id="book-page-status">
              ${book.author ? `${app.escapeHtml(book.author)} • ` : ''}${isPdf ? 'PDF • Cargando páginas…' : isDocx ? 'Word (.docx) • Vista exacta' : 'Archivo Word clásico (.doc)'}
            </div>
          </div>
        </div>
        <div class="comic-toolbar-right">
          ${isPdf ? `
            <button type="button" class="btn-outline-magic" id="book-scroll-toggle">${pdfScrollMode ? '📑 1 en 1' : '📜 Continuo'}</button>
            ${!pdfScrollMode ? `<button type="button" class="btn-outline-magic" id="book-dual-btn">${dualPage ? '1 Pág' : '2 Págs'}</button>` : ''}
            <button type="button" class="btn-outline-magic" id="book-mode-toggle">${useNativePdf ? '📑 Páginas' : '🖥️ Nativo'}</button>
          ` : ''}
          <button type="button" class="btn-outline-magic" id="book-zoom-out">−</button>
          <span id="book-zoom-lbl" class="comic-zoom-lbl">${Math.round(viewerZoom * 100)}%</span>
          <button type="button" class="btn-outline-magic" id="book-zoom-in">+</button>
          <button type="button" class="btn-outline-magic" id="book-fs-btn" title="Pantalla completa">⛶</button>
          <button type="button" class="btn-outline-magic" id="book-notes-toggle" title="Mis notas de este libro">✒️ Notas</button>
          <input type="file" id="book-reader-upload" accept=".pdf,.docx,.doc" multiple class="hidden" />
          <button type="button" class="btn-outline-magic" id="book-add-another" title="Subir otro libro">📥 Otro</button>
          <button type="button" class="btn-outline-magic" id="book-dl-current" title="Descargar este libro">⬇️ Bajar</button>
          <button type="button" class="btn-danger-sm" id="book-del-current" title="Borrar este libro">🗑️</button>
        </div>
      </div>

      <div id="book-digitize-status" class="hp-digitize-bar hidden" style="margin-bottom:10px;">
        <span id="book-digitize-text">✨ Digitalizando…</span>
        <div class="progress-track" style="height:7px; margin-top:6px;">
          <div id="book-digitize-fill" class="progress-fill" style="width:25%;"></div>
        </div>
      </div>

      <div id="book-notes-panel" class="card hidden" style="margin-bottom:12px;">
        <h4 class="card-title" style="margin-bottom:8px;">✒️ Mis Notas de «${app.escapeHtml(book.title)}»</h4>
        <textarea id="book-notes-ta" class="textarea" rows="4" placeholder="Escribe frases, citas o reflexiones de este libro...">${app.escapeHtml(prog.notes || '')}</textarea>
        <div style="display:flex; justify-content:flex-end; margin-top:8px;">
          <button type="button" class="btn-primary" id="book-notes-save">💾 Guardar Nota</button>
        </div>
      </div>

      <div id="book-stage" class="card comic-stage hp-book-stage">
        <div class="comic-stage-inner" id="book-stage-inner">
          <p class="muted" style="padding:30px; text-align:center;">Abriendo páginas con fidelidad exacta…</p>
        </div>
      </div>

      ${isPdf && !pdfScrollMode && !useNativePdf ? `
        <div class="card comic-nav-bar" id="book-nav-bar">
          <button type="button" class="btn-secondary" id="book-prev-btn">◀ Anterior</button>
          <div style="display:flex; align-items:center; gap:8px;">
            <span>Pág.</span>
            <input type="number" id="book-jump-inp" class="input" min="1" value="${prog.currentPage || 1}" style="width:74px; text-align:center;" />
            <span id="book-total-lbl">/ ${book.totalPages || '?'}</span>
          </div>
          <button type="button" class="btn-primary" id="book-next-btn">Siguiente ▶</button>
        </div>
      ` : ''}
    `;

    container.querySelector('#book-back-btn').onclick = () => {
      activeBookId = null;
      cleanupReader();
      renderLibrary(container, app);
    };
    container.querySelector('#book-dl-current').onclick = () => downloadBookFile(book, app);
    container.querySelector('#book-del-current').onclick = () => {
      confirmDeleteBook(book, app, () => {
        activeBookId = null;
        cleanupReader();
        renderLibrary(container, app);
      });
    };

    const notesPanel = container.querySelector('#book-notes-panel');
    container.querySelector('#book-notes-toggle').onclick = () => notesPanel.classList.toggle('hidden');
    container.querySelector('#book-notes-save').onclick = () => {
      prog.notes = container.querySelector('#book-notes-ta').value;
      app.persist();
      app.toast('✒️ Notas del libro guardadas');
    };

    const addAnotherInp = container.querySelector('#book-reader-upload');
    container.querySelector('#book-add-another').onclick = () => addAnotherInp.click();
    addAnotherInp.onchange = async () => {
      await handleBookFiles(addAnotherInp.files, '', '', container, app, () => {
        addAnotherInp.value = '';
        activeBookId = null;
        cleanupReader();
        renderLibrary(container, app);
      });
    };

    const stageEl = container.querySelector('#book-stage');
    const stageInner = container.querySelector('#book-stage-inner');
    const statusEl = container.querySelector('#book-page-status');

    container.querySelector('#book-fs-btn').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (stageEl.requestFullscreen) stageEl.requestFullscreen().catch(() => {});
    };

    const blob = new Blob([book.data], { type: book.mime || 'application/octet-stream' });
    currentBlobUrl = URL.createObjectURL(blob);

    if (isPdf) {
      const modeToggle = container.querySelector('#book-mode-toggle');
      const scrollToggle = container.querySelector('#book-scroll-toggle');
      const dualBtn = container.querySelector('#book-dual-btn');

      if (modeToggle) modeToggle.onclick = () => { useNativePdf = !useNativePdf; renderBookReader(container, app); };
      if (scrollToggle) scrollToggle.onclick = () => { pdfScrollMode = !pdfScrollMode; useNativePdf = false; renderBookReader(container, app); };
      if (dualBtn) dualBtn.onclick = () => { dualPage = !dualPage; renderBookReader(container, app); };

      if (useNativePdf) {
        statusEl.textContent = 'PDF • Visor nativo del navegador';
        stageInner.innerHTML = `<iframe src="${currentBlobUrl}" class="comic-native-iframe" title="${app.escapeHtml(book.title)}"></iframe>`;
        return;
      }

      try {
        configurePdfWorker();
        if (!window.pdfjsLib) throw new Error('pdf.js no disponible');
        const pdfDoc = await window.pdfjsLib.getDocument({
          data: book.data.slice(0),
          disableWorker: location.protocol === 'file:'
        }).promise;
        currentPdfDoc = pdfDoc;
        const total = pdfDoc.numPages;
        book.totalPages = total;

        const drawAllPagesScroll = async () => {
          statusEl.textContent = `${book.author ? book.author + ' • ' : ''}PDF • ${total} páginas • Desliza hacia abajo para leer`;
          container.querySelector('#book-zoom-lbl').textContent = `${Math.round(viewerZoom * 100)}%`;
          stageInner.innerHTML = `<div class="comic-pages-vertical"></div>`;
          const col = stageInner.querySelector('.comic-pages-vertical');
          const dpr = Math.min(2, window.devicePixelRatio || 1);

          for (let num = 1; num <= total; num++) {
            const wrap = document.createElement('div');
            wrap.className = 'comic-page-slot';
            wrap.innerHTML = `<div class="comic-page-num-pill hp-page-pill">Pág. ${num} / ${total}</div>`;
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
          const jumpInp = container.querySelector('#book-jump-inp');
          const totalLbl = container.querySelector('#book-total-lbl');
          if (totalLbl) totalLbl.textContent = `/ ${total}`;
          const pNum = Math.max(1, Math.min(total, prog.currentPage || 1));
          prog.currentPage = pNum;
          app.persist();

          if (jumpInp) { jumpInp.max = String(total); jumpInp.value = String(pNum); }
          statusEl.textContent = `${book.author ? book.author + ' • ' : ''}PDF • Página ${pNum} de ${total}`;
          const prevBtn = container.querySelector('#book-prev-btn');
          const nextBtn = container.querySelector('#book-next-btn');
          if (prevBtn) prevBtn.disabled = pNum <= 1;
          if (nextBtn) nextBtn.disabled = dualPage ? (pNum + 1 >= total) : (pNum >= total);
          container.querySelector('#book-zoom-lbl').textContent = `${Math.round(viewerZoom * 100)}%`;

          stageInner.innerHTML = `<div class="comic-pages-row ${dualPage ? 'dual' : ''}"></div>`;
          const row = stageInner.querySelector('.comic-pages-row');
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
        container.querySelector('#book-zoom-in').onclick = () => { viewerZoom = Math.min(2.2, Number((viewerZoom + 0.15).toFixed(2))); redraw(); };
        container.querySelector('#book-zoom-out').onclick = () => { viewerZoom = Math.max(0.6, Number((viewerZoom - 0.15).toFixed(2))); redraw(); };

        if (!pdfScrollMode) {
          const step = () => (dualPage ? 2 : 1);
          const prevBtn = container.querySelector('#book-prev-btn');
          const nextBtn = container.querySelector('#book-next-btn');
          const jumpInp = container.querySelector('#book-jump-inp');
          if (prevBtn) prevBtn.onclick = () => { prog.currentPage = Math.max(1, (prog.currentPage || 1) - step()); drawPaged(); };
          if (nextBtn) nextBtn.onclick = () => { prog.currentPage = Math.min(total, (prog.currentPage || 1) + step()); drawPaged(); };
          if (jumpInp) jumpInp.onchange = () => { const v = parseInt(jumpInp.value, 10); if (!isNaN(v)) { prog.currentPage = v; drawPaged(); } };
        }

        await redraw();
      } catch (err) {
        statusEl.textContent = 'PDF • Visor nativo (fidelidad original)';
        stageInner.innerHTML = `<iframe src="${currentBlobUrl}" class="comic-native-iframe" title="${app.escapeHtml(book.title)}"></iframe>`;
      }
      return;
    }

    if (isDocx) {
      try {
        if (!window.docx || !window.docx.renderAsync) throw new Error('docx-preview no está cargado');
        stageInner.innerHTML = `<div id="book-docx-target" class="docx-render-target" style="transform-origin:top center;"></div>`;
        const target = stageInner.querySelector('#book-docx-target');
        await window.docx.renderAsync(book.data.slice(0), target, undefined, {
          inWrapper: true, ignoreWidth: false, ignoreHeight: false,
          breakPages: true, experimental: true, useBase64URL: true
        });
        const applyDocxZoom = () => {
          target.style.transform = `scale(${viewerZoom})`;
          container.querySelector('#book-zoom-lbl').textContent = `${Math.round(viewerZoom * 100)}%`;
        };
        container.querySelector('#book-zoom-in').onclick = () => { viewerZoom = Math.min(2.0, Number((viewerZoom + 0.15).toFixed(2))); applyDocxZoom(); };
        container.querySelector('#book-zoom-out').onclick = () => { viewerZoom = Math.max(0.5, Number((viewerZoom - 0.15).toFixed(2))); applyDocxZoom(); };
        statusEl.textContent = 'Word (.docx) • Renderizado exacto con imágenes y páginas';
      } catch (err) {
        stageInner.innerHTML = `
          <div style="padding:28px; text-align:center;">
            <h4 class="accent-text" style="margin-bottom:8px;">No se pudo previsualizar este .docx</h4>
            <p class="muted" style="margin-bottom:14px;">${app.escapeHtml(err.message)}</p>
            <button type="button" class="btn-primary" id="book-docx-dl">⬇️ Descargar archivo</button>
          </div>
        `;
        stageInner.querySelector('#book-docx-dl').onclick = () => downloadBookFile(book, app);
      }
      return;
    }

    stageInner.innerHTML = `
      <div style="padding:30px; text-align:center; max-width:520px; margin:0 auto;">
        <div style="font-size:2.4rem; margin-bottom:8px;">📘</div>
        <h4 class="accent-text" style="margin-bottom:8px;">Archivo Word clásico (.doc)</h4>
        <p class="muted" style="line-height:1.55; margin-bottom:16px;">
          El archivo está guardado en tu biblioteca. Para verlo <strong>página por página exacto dentro de la app</strong>, ábrelo en Word y guárdalo como <strong>.DOCX</strong> o <strong>.PDF</strong> y súbelo aquí.
        </p>
        <button type="button" class="btn-primary" id="book-doc-dl">⬇️ Descargar archivo .doc</button>
      </div>
    `;
    stageInner.querySelector('#book-doc-dl').onclick = () => downloadBookFile(book, app);
  }

  return { render };
})();
