/* ==========================================================================
   Yanne Diario — Controlador Principal
   ========================================================================== */

(() => {
  const SECTION_TITLES = {
    dashboard: 'Inicio Mágico',
    diary: 'Diario',
    notes: 'Notas',
    reminders: 'Recordatorio',
    memories: 'Recuerdos',
    'hp-books': 'Libros de Harry Potter',
    books: 'Mis Libros',
    marvel: 'Marvel • DOOM'
  };

  let currentSection = 'dashboard';
  let activeReminder = null;
  let hasEnteredMarvelOnce = false;

  const app = {
    state: RNDB.loadState(),

    persist() {
      RNDB.saveState(this.state);
      this.updateBadges();
    },

    escapeHtml(str) {
      return RNCharacters.escapeHtml(str);
    },

    toast(msg) {
      const box = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3400);
    },

    openModal(html) {
      document.getElementById('app-modal-content').innerHTML = html;
      document.getElementById('app-modal').classList.remove('hidden');
    },

    closeModal() {
      document.getElementById('app-modal').classList.add('hidden');
    },

    updateBadges() {
      const pendingRem = (this.state.reminders || []).filter(r => r.enabled && !r.completed).length;
      const badge = document.getElementById('nav-reminder-badge');
      if (badge) {
        badge.textContent = pendingRem;
        badge.classList.toggle('hidden', pendingRem === 0);
      }
      const pName = (this.state.profile && this.state.profile.name) || 'Yanne';
      const pBadge = document.getElementById('profile-name-badge');
      if (pBadge) pBadge.textContent = pName;
    },

    updateHouseCrests() {
      const sideCrest = document.getElementById('sidebar-house-crest');
      const brandSub = document.getElementById('brand-subtitle');
      const topCrest = document.getElementById('topbar-house-crest');
      if (sideCrest) {
        sideCrest.innerHTML = RNCharacters.RAVENCLAW_CREST_SVG;
        sideCrest.classList.add('is-house-crest');
      }
      if (brandSub) {
        brandSub.textContent = this.state.profile.house === 'Ravenclaw' ? 'Casa Ravenclaw 🦅' : 'Edición Mágica';
      }
      if (topCrest) {
        topCrest.innerHTML = `${RNCharacters.RAVENCLAW_CREST_SVG}<span>Ravenclaw</span>`;
        topCrest.classList.toggle('hidden', this.state.profile.house !== 'Ravenclaw');
      }
    },

    async navigate(sectionId, opts = {}) {
      const prevSection = currentSection;
      currentSection = sectionId;

      document.getElementById('sidebar').classList.remove('open');
      document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.section === sectionId);
      });

      // Cambiar temática: Morado/Negro (HP) ↔ Negro/Verde Esmeralda (Marvel DOOM)
      const isMarvel = sectionId === 'marvel';
      document.body.classList.toggle('theme-marvel-doom', isMarvel);
      document.body.classList.toggle('theme-hogwarts', !isMarvel);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', isMarvel ? '#059669' : '#7e22ce');

      // Mostrar pantalla DOOM 5 segundos (con botón Omitir) cada vez que entra a Marvel
      if (isMarvel && prevSection !== 'marvel' && !opts.skipSplash) {
        RNMarvel.showDoomSplash();
      } else if (isMarvel && !hasEnteredMarvelOnce && !opts.skipSplash) {
        hasEnteredMarvelOnce = true;
        RNMarvel.showDoomSplash();
      }
      if (isMarvel) hasEnteredMarvelOnce = true;

      document.getElementById('topbar-title').textContent = SECTION_TITLES[sectionId] || 'Yanne Diario';
      const userName = (this.state.profile && this.state.profile.name) || '';
      document.getElementById('character-banner').innerHTML = RNCharacters.renderBanner(sectionId, userName);

      const mainView = document.getElementById('main-view');
      if (sectionId === 'dashboard') await RNDashboard.render(mainView, this);
      else if (sectionId === 'diary') RNDiary.render(mainView, this);
      else if (sectionId === 'notes') RNNotes.render(mainView, this);
      else if (sectionId === 'reminders') RNReminders.render(mainView, this);
      else if (sectionId === 'memories') await RNMemories.render(mainView, this);
      else if (sectionId === 'hp-books') await RNHPLibrary.render(mainView, this);
      else if (sectionId === 'books') await RNBooks.render(mainView, this);
      else if (sectionId === 'marvel') await RNMarvel.render(mainView, this);

      this.renderCameo(sectionId);
    },

    renderCameo(sectionId) {
      const slot = document.getElementById('random-cameo-slot');
      if (!slot) return;
      const userName = (this.state.profile && this.state.profile.name) || '';
      slot.innerHTML = RNCharacters.renderRandomCameo(sectionId, userName);
      const shuf = slot.querySelector('.cameo-shuffle');
      if (shuf) shuf.addEventListener('click', () => this.renderCameo(sectionId));
    },

    async triggerReminder(reminder) {
      activeReminder = reminder;
      const userName = (this.state.profile && this.state.profile.name) || '';
      const picked = await RNNotifications.showCharacterReminder(reminder, userName);

      document.getElementById('ring-char-img').src = picked.char.img;
      document.getElementById('ring-char-img').alt = picked.char.name;
      document.getElementById('ring-char-name').textContent = `${picked.char.emoji} ${picked.char.name} te recuerda:`;
      document.getElementById('ring-title').textContent = reminder.title || 'Recordatorio';
      document.getElementById('ring-time').textContent = reminder.time || '';
      document.getElementById('ring-char-message').textContent = `“${picked.message}”`;
      document.getElementById('ring-desc').textContent = reminder.note || '';
      document.getElementById('reminder-ring-modal').classList.remove('hidden');

      RNAudio.startReminderLoop(reminder.sound || 'hedwig');
    }
  };

  function updateClock() {
    const now = new Date();
    document.getElementById('live-clock').textContent =
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    document.getElementById('topbar-subtitle').textContent = now.toLocaleDateString('es-ES', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  function setupEvents() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => app.navigate(btn.dataset.section));
    });

    document.getElementById('btn-mobile-menu').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    const togglePhoneMode = () => {
      const active = document.body.classList.toggle('phone-preview-active');
      document.getElementById('phone-mode-label').textContent = active ? 'Vista Escritorio' : 'Vista Teléfono';
      let fab = document.getElementById('phone-exit-fab');
      if (active && !fab) {
        fab = document.createElement('button');
        fab.id = 'phone-exit-fab';
        fab.className = 'phone-exit-fab';
        fab.textContent = '🖥️ Volver a Escritorio';
        fab.onclick = togglePhoneMode;
        document.body.appendChild(fab);
      }
    };
    document.getElementById('btn-toggle-phone').addEventListener('click', togglePhoneMode);

    document.getElementById('btn-open-hat').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      RNTutorial.start(app);
    });

    document.getElementById('btn-backup-data').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      RNBackup.openModal(app);
    });

    document.getElementById('btn-pin-settings').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      RNPin.openSettingsModal(app);
    });

    document.getElementById('btn-edit-profile').addEventListener('click', () => {
      app.openModal(`
        <h3 class="card-title" style="margin-bottom:12px;">✨ Tu Perfil</h3>
        <div class="form-group">
          <label class="form-label" for="prof-name-inp">Nombre o apodo</label>
          <input type="text" id="prof-name-inp" class="input" value="${app.escapeHtml(app.state.profile.name || '')}" placeholder="Escribe tu nombre..." />
        </div>
        <div class="modal-actions">
          <button class="btn-secondary" id="prof-cancel">Cancelar</button>
          <button class="btn-primary" id="prof-save">Guardar</button>
        </div>
      `);
      document.getElementById('prof-cancel').onclick = app.closeModal;
      document.getElementById('prof-save').onclick = () => {
        app.state.profile.name = document.getElementById('prof-name-inp').value.trim();
        app.persist();
        app.closeModal();
        app.navigate(currentSection, { skipSplash: true });
        app.toast('✨ Perfil actualizado');
      };
    });

    const notifSpan = document.getElementById('notif-status-text');
    const syncNotifLbl = () => {
      if (!('Notification' in window)) notifSpan.textContent = 'En app';
      else if (Notification.permission === 'granted') notifSpan.textContent = 'Avisos ON';
      else notifSpan.textContent = 'Activar avisos';
    };
    syncNotifLbl();
    document.getElementById('btn-notif-perm').addEventListener('click', async () => {
      const ok = await RNNotifications.requestPermission();
      syncNotifLbl();
      app.toast(ok ? '🔔 Notificaciones activadas' : '🔔 Los avisos se mostrarán dentro de la app');
    });

    // Botones del modal de recordatorio
    document.getElementById('btn-complete-reminder').onclick = () => {
      RNAudio.stopLoop();
      document.getElementById('reminder-ring-modal').classList.add('hidden');
      if (activeReminder && !activeReminder.isTest) {
        const r = app.state.reminders.find(x => x.id === activeReminder.id);
        if (r) r.completed = true;
        app.persist();
      }
      activeReminder = null;
      app.toast('✅ ¡Hecho! Un pendiente menos.');
      if (currentSection === 'reminders' || currentSection === 'dashboard') app.navigate(currentSection, { skipSplash: true });
    };

    document.getElementById('btn-snooze-reminder').onclick = () => {
      RNAudio.stopLoop();
      document.getElementById('reminder-ring-modal').classList.add('hidden');
      if (activeReminder) {
        const d = new Date(Date.now() + 5 * 60000);
        const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        app.state.reminders.push({
          id: RNDB.makeId('snooze'),
          title: activeReminder.title,
          date: RNDB.todayISO(),
          time: hhmm,
          days: [],
          note: activeReminder.note || '',
          sound: activeReminder.sound || 'hedwig',
          enabled: true,
          completed: false,
          lastTriggered: ''
        });
        app.persist();
        app.toast(`🦉 Pospuesto para las ${hhmm}`);
      }
      activeReminder = null;
      if (currentSection === 'reminders') app.navigate('reminders', { skipSplash: true });
    };

    document.getElementById('btn-stop-reminder').onclick = () => {
      RNAudio.stopLoop();
      document.getElementById('reminder-ring-modal').classList.add('hidden');
      activeReminder = null;
    };

    document.getElementById('app-modal').addEventListener('click', (e) => {
      if (e.target.id === 'app-modal') app.closeModal();
    });
  }

  // Inicialización
  setupEvents();
  updateClock();
  app.updateBadges();
  app.updateHouseCrests();
  app.navigate('dashboard', { skipSplash: true });

  RNNotifications.init((action, extra) => {
    if (action === 'done' && extra && extra.id) {
      const r = app.state.reminders.find(x => x.id === extra.id);
      if (r) { r.completed = true; app.persist(); }
    } else if (action === 'snooze' && extra) {
      const d = new Date(Date.now() + 5 * 60000);
      const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      app.state.reminders.push({
        id: RNDB.makeId('snooze'),
        title: extra.title || 'Recordatorio',
        date: RNDB.todayISO(),
        time: hhmm,
        days: [],
        note: '',
        sound: 'hedwig',
        enabled: true,
        completed: false,
        lastTriggered: ''
      });
      app.persist();
    }
  });

  RNPin.init(app, () => {
    if (!app.state.profile.sortingDone) {
      setTimeout(() => RNTutorial.start(app), 220);
    }
  });

  setInterval(updateClock, 1000);
  setInterval(() => RNReminders.checkDue(app, (r) => app.triggerReminder(r)), 5000);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
