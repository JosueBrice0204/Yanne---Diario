/* ==========================================================================
   Yanne Diario — Respaldo (Exportar / Importar JSON)
   ========================================================================== */

const RNBackup = (() => {
  function exportData(app) {
    const payload = {
      app: 'yanne-diario',
      version: 2,
      exportedAt: new Date().toISOString(),
      state: app.state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yanne-diario-respaldo-${RNDB.todayISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    app.toast('💾 Respaldo exportado correctamente');
  }

  function importData(app, file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const newState = parsed && parsed.state ? parsed.state : parsed;
        if (!newState || typeof newState !== 'object') throw new Error('Formato inválido');
        app.state = {
          ...app.state,
          ...newState,
          profile: { ...app.state.profile, ...(newState.profile || {}) }
        };
        app.persist();
        app.updateHouseCrests();
        app.closeModal();
        app.navigate('dashboard');
        app.toast('✅ Respaldo restaurado');
      } catch (e) {
        app.toast('⚠️ No se pudo leer el archivo de respaldo');
      }
    };
    reader.readAsText(file);
  }

  function openModal(app) {
    app.openModal(`
      <h3 class="card-title" style="margin-bottom:10px;">💾 Respaldo de tus Datos</h3>
      <p class="muted" style="font-size:0.88rem; line-height:1.5; margin-bottom:14px;">
        Exporta tus entradas del Diario, Notas, Recordatorios, perfil del Sombrero y marcadores de lectura en un archivo seguro.
        <br><span style="font-size:0.8rem;">(Las fotos de Recuerdos y los archivos PDF/Word de cómics permanecen guardados localmente en este dispositivo.)</span>
      </p>
      <div style="display:flex; flex-direction:column; gap:10px;">
        <button type="button" class="btn-primary" id="bk-export-btn">⬇️ Exportar Respaldo (.json)</button>
        <input type="file" id="bk-import-file" accept=".json,application/json" class="hidden" />
        <button type="button" class="btn-secondary" id="bk-import-btn">⬆️ Importar Respaldo (.json)</button>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn-ghost-magic" id="bk-close-btn">Cerrar</button>
      </div>
    `);
    document.getElementById('bk-export-btn').onclick = () => exportData(app);
    const inp = document.getElementById('bk-import-file');
    document.getElementById('bk-import-btn').onclick = () => inp.click();
    inp.onchange = (e) => {
      if (e.target.files && e.target.files[0]) importData(app, e.target.files[0]);
    };
    document.getElementById('bk-close-btn').onclick = app.closeModal;
  }

  return { exportData, openModal };
})();
