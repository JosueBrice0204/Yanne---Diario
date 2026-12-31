/* ==========================================================================
   Yanne Diario — Módulo Inicio (Dashboard)
   ========================================================================== */

const RNDashboard = (() => {
  async function render(container, app) {
    const state = app.state;
    const diaryEntries = state.diaryEntries || [];
    const notes = state.notes || [];
    const reminders = (state.reminders || []).filter(r => r.enabled && !r.completed);
    const quiz = (state.profile && state.profile.quizAnswers) || {};

    let photos = [];
    let comics = [];
    let customBooks = [];
    try { photos = await RNDB.idbGetAll('photos'); } catch (_) {}
    try { comics = await RNDB.idbGetAll('comics'); } catch (_) {}
    try { customBooks = await RNDB.idbGetAll('books'); } catch (_) {}

    const latestDiary = diaryEntries[0] || null;
    const randomPhoto = photos.length > 0 ? photos[Math.floor(Math.random() * photos.length)] : null;

    container.innerHTML = `
      <div class="stat-strip">
        <div class="stat-box" data-goto="diary">
          <div class="stat-num">${diaryEntries.length}</div>
          <div class="stat-lbl">Páginas en Diario</div>
        </div>
        <div class="stat-box" data-goto="notes">
          <div class="stat-num">${notes.length}</div>
          <div class="stat-lbl">Notas guardadas</div>
        </div>
        <div class="stat-box" data-goto="reminders">
          <div class="stat-num">${reminders.length}</div>
          <div class="stat-lbl">Recordatorios activos</div>
        </div>
        <div class="stat-box" data-goto="memories">
          <div class="stat-num">${photos.length}</div>
          <div class="stat-lbl">Fotos en Recuerdos</div>
        </div>
        <div class="stat-box" data-goto="books">
          <div class="stat-num">${customBooks.length}</div>
          <div class="stat-lbl">Mis Libros</div>
        </div>
        <div class="stat-box stat-box-marvel" data-goto="marvel">
          <div class="stat-num">${comics.length}</div>
          <div class="stat-lbl">Cómics DOOM</div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Esencia Ravenclaw (respuestas del Sombrero) -->
        <div class="card essence-card">
          <div class="card-header">
            <h3 class="card-title">🦅 Tu Perfil Ravenclaw</h3>
            <button class="btn-secondary" id="dash-redo-hat">Sombrero</button>
          </div>
          ${quiz.musicGenre ? `
            <div class="essence-grid">
              <div class="essence-item"><span>🎧 Música</span><strong>${app.escapeHtml(quiz.musicGenre)}</strong></div>
              <div class="essence-item"><span>📚 Lectura</span><strong>${quiz.readingScore || 8}/10</strong></div>
              <div class="essence-item"><span>🌟 Favorito</span><strong>${app.escapeHtml(quiz.favoriteActivity)}</strong></div>
              <div class="essence-item"><span>🛡️ Marvel</span><strong>${app.escapeHtml(quiz.favoriteMarvel)}</strong></div>
              <div class="essence-item"><span>⚡ Harry Potter</span><strong>${app.escapeHtml(quiz.favoriteHP)}</strong></div>
              <div class="essence-item"><span>📖 Libro</span><strong>${app.escapeHtml(quiz.favoriteBook)}</strong></div>
            </div>
          ` : `
            <p class="muted" style="line-height:1.55; margin-bottom:12px;">
              Responde las 6 preguntas del Sombrero Seleccionador para completar tu perfil mágico.
            </p>
            <button class="btn-primary" id="dash-start-hat">🎩 Hacer el cuestionario</button>
          `}
        </div>

        <!-- Recuerdo aleatorio -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📸 Recuerdo del Día</h3>
            <button class="btn-secondary" id="dash-open-memories">Ir a Recuerdos</button>
          </div>
          ${randomPhoto ? `
            <img src="${randomPhoto.dataUrl}" alt="${app.escapeHtml(randomPhoto.title || 'Recuerdo')}" class="memory-preview-img" />
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong>${app.escapeHtml(randomPhoto.title || 'Todas las fotos')}</strong>
              ${randomPhoto.folder ? `<span class="tag-badge">📁 ${app.escapeHtml(randomPhoto.folder)}</span>` : ''}
            </div>
          ` : `
            <p class="muted" style="line-height:1.55; margin-bottom:14px;">
              Sube tus fotos favoritas en <strong>Recuerdos</strong> con título o carpetas opcionales (o todas juntas).
            </p>
            <button class="btn-primary" id="dash-upload-mem">Subir recuerdos</button>
          `}
        </div>

        <!-- Última entrada del Diario -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">✒️ Tu Diario</h3>
            <button class="btn-primary" id="dash-open-diary">Escribir</button>
          </div>
          ${latestDiary ? `
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:6px;">
              <strong>${app.escapeHtml(latestDiary.title || 'Sin título')}</strong>
              ${latestDiary.date ? `<span class="tag-badge">${app.escapeHtml(latestDiary.date)}</span>` : ''}
            </div>
            <p class="muted" style="line-height:1.55; font-size:0.93rem;">
              ${app.escapeHtml((latestDiary.content || '').slice(0, 200))}${(latestDiary.content || '').length > 200 ? '…' : ''}
            </p>
          ` : `<p class="muted">Aún no tienes entradas en tu diario.</p>`}
        </div>

        <!-- Próximos recordatorios -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🦉 Próximos Recordatorios</h3>
            <button class="btn-secondary" id="dash-open-rem">Ver todos</button>
          </div>
          ${reminders.length === 0 ? `
            <p class="muted">Todo despejado. No tienes recordatorios pendientes.</p>
          ` : reminders.slice(0, 4).map(r => `
            <div class="quick-rem-row">
              <div>
                <strong>${app.escapeHtml(r.title)}</strong>
                <div class="muted" style="font-size:0.8rem;">${r.date ? r.date + ' • ' : ''}${r.time || ''}</div>
              </div>
              <span class="tag-badge">🦉 ${r.time || ''}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Accesos directos a Libros y Marvel DOOM -->
      <div class="grid-2" style="margin-top:18px;">
        <div class="portal-card hp-portal" data-goto="hp-books">
          <div>
            <span class="tag-badge">Biblioteca Mágica</span>
            <h3>📚 Los 7 Libros de Harry Potter</h3>
            <p class="muted">Lee la saga guardada dentro de la app con índice, modo nocturno y marcador automático.</p>
          </div>
          <span class="portal-arrow">→</span>
        </div>
        <div class="portal-card hp-portal" data-goto="books">
          <div>
            <span class="tag-badge">Subir PDF / Word</span>
            <h3>📖 Mis Libros Digitalizados</h3>
            <p class="muted">Sube y lee tus propios libros tal cual como el original, con notas, descarga y temática Harry Potter.</p>
          </div>
          <span class="portal-arrow">→</span>
        </div>
        <div class="portal-card doom-portal" data-goto="marvel" style="grid-column: 1 / -1;">
          <div>
            <span class="tag-badge marvel-badge">Tema Negro &amp; Verde</span>
            <h3>🛡️ Sala Marvel • DOOM</h3>
            <p class="muted">Digitaliza y lee tus cómics en PDF o Word tal cual como son, con personajes de Avengers: Doomsday.</p>
          </div>
          <span class="portal-arrow">→</span>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-goto]').forEach(el => {
      el.addEventListener('click', () => app.navigate(el.dataset.goto));
    });
    const redo = container.querySelector('#dash-redo-hat');
    if (redo) redo.onclick = () => RNTutorial.start(app);
    const startHat = container.querySelector('#dash-start-hat');
    if (startHat) startHat.onclick = () => RNTutorial.start(app);
    const memBtn = container.querySelector('#dash-open-memories');
    if (memBtn) memBtn.onclick = () => app.navigate('memories');
    const upBtn = container.querySelector('#dash-upload-mem');
    if (upBtn) upBtn.onclick = () => app.navigate('memories');
    const dBtn = container.querySelector('#dash-open-diary');
    if (dBtn) dBtn.onclick = () => app.navigate('diary');
    const rBtn = container.querySelector('#dash-open-rem');
    if (rBtn) rBtn.onclick = () => app.navigate('reminders');
  }

  return { render };
})();
