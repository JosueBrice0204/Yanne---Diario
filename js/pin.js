/* ==========================================================================
   Yanne Diario — Bloqueo Opcional con PIN (Desactivado por defecto)
   ========================================================================== */

const RNPin = (() => {
  let entered = '';
  let onUnlockedCb = null;

  function isEnabled(state) {
    return Boolean(state && state.profile && state.profile.pinEnabled && state.profile.pinCode);
  }

  function renderDots(overlay, targetLen = 4) {
    const box = overlay.querySelector('#pin-dots');
    if (!box) return;
    box.innerHTML = Array.from({ length: Math.max(4, targetLen) })
      .map((_, i) => `<span class="pin-dot ${i < entered.length ? 'filled' : ''}"></span>`)
      .join('');
  }

  function showLock(app, cb) {
    onUnlockedCb = cb || null;
    entered = '';
    const overlay = document.getElementById('pin-lock-overlay');
    if (!overlay) return;
    const pin = (app.state.profile && app.state.profile.pinCode) || '';
    const err = overlay.querySelector('#pin-error-msg');
    if (err) err.textContent = '';
    renderDots(overlay, pin.length || 4);
    overlay.classList.remove('hidden');
  }

  function hideLock() {
    const overlay = document.getElementById('pin-lock-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  function init(app, onReady) {
    const overlay = document.getElementById('pin-lock-overlay');
    if (!overlay) {
      if (onReady) onReady();
      return;
    }

    const handleKey = (key) => {
      const pin = (app.state.profile && app.state.profile.pinCode) || '';
      const err = overlay.querySelector('#pin-error-msg');
      if (key === 'back') {
        entered = entered.slice(0, -1);
        if (err) err.textContent = '';
        renderDots(overlay, pin.length || 4);
        return;
      }
      if (key === 'ok') {
        if (entered === pin) {
          hideLock();
          entered = '';
          if (onUnlockedCb) {
            const fn = onUnlockedCb;
            onUnlockedCb = null;
            fn();
          }
        } else {
          entered = '';
          if (err) err.textContent = 'PIN incorrecto. Intenta de nuevo.';
          const card = overlay.querySelector('#pin-lock-card');
          if (card) {
            card.classList.remove('shake');
            void card.offsetWidth;
            card.classList.add('shake');
          }
          renderDots(overlay, pin.length || 4);
        }
        return;
      }
      if (/^\d$/.test(key) && entered.length < Math.max(6, pin.length)) {
        entered += key;
        if (err) err.textContent = '';
        renderDots(overlay, pin.length || 4);
        if (entered === pin) {
          setTimeout(() => handleKey('ok'), 120);
        }
      }
    };

    overlay.querySelectorAll('.pin-key').forEach(btn => {
      btn.addEventListener('click', () => handleKey(btn.dataset.pinKey));
    });

    if (isEnabled(app.state)) {
      showLock(app, onReady);
    } else {
      hideLock();
      if (onReady) onReady();
    }
  }

  function openSettingsModal(app) {
    const enabled = isEnabled(app.state);
    app.openModal(`
      <h3 class="card-title" style="margin-bottom:10px;">🔐 Privacidad y PIN</h3>
      <p class="muted" style="font-size:0.88rem; margin-bottom:14px;">
        ${enabled
          ? 'Tu app está protegida con un PIN local guardado solo en este dispositivo.'
          : 'El bloqueo por PIN está desactivado. Puedes activarlo cuando quieras para mayor privacidad.'}
      </p>
      <div class="form-group">
        <label class="form-label" for="pin-new-inp">${enabled ? 'Nuevo PIN (4 a 6 números)' : 'Crear PIN (4 a 6 números)'}</label>
        <input type="password" inputmode="numeric" maxlength="6" id="pin-new-inp" class="input" placeholder="Ej. 1234" />
      </div>
      <div class="modal-actions" style="flex-wrap:wrap;">
        ${enabled ? `<button type="button" class="btn-secondary" id="pin-lock-now">🔒 Bloquear ahora</button>` : ''}
        ${enabled ? `<button type="button" class="btn-danger-sm" id="pin-disable-btn">Desactivar PIN</button>` : ''}
        <button type="button" class="btn-secondary" id="pin-cancel-btn">Cerrar</button>
        <button type="button" class="btn-primary" id="pin-save-btn">Guardar PIN</button>
      </div>
    `);

    document.getElementById('pin-cancel-btn').onclick = app.closeModal;
    const lockNow = document.getElementById('pin-lock-now');
    if (lockNow) lockNow.onclick = () => { app.closeModal(); showLock(app); };
    const disBtn = document.getElementById('pin-disable-btn');
    if (disBtn) disBtn.onclick = () => {
      app.state.profile.pinEnabled = false;
      app.state.profile.pinCode = '';
      app.persist();
      app.closeModal();
      app.toast('🔓 PIN desactivado');
    };
    document.getElementById('pin-save-btn').onclick = () => {
      const val = document.getElementById('pin-new-inp').value.trim();
      if (!/^\d{4,6}$/.test(val)) {
        app.toast('Ingresa entre 4 y 6 dígitos numéricos.');
        return;
      }
      app.state.profile.pinEnabled = true;
      app.state.profile.pinCode = val;
      app.persist();
      app.closeModal();
      app.toast('🔐 PIN guardado correctamente');
    };
  }

  return { init, isEnabled, showLock, openSettingsModal };
})();
