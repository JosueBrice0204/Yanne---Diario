/* ==========================================================================
   Yanne Diario — Ceremonia del Sombrero Seleccionador (6 Preguntas → Ravenclaw)
   ========================================================================== */

const RNTutorial = (() => {
  let sortingTimer = null;

  function clearTimer() {
    if (sortingTimer) {
      clearInterval(sortingTimer);
      sortingTimer = null;
    }
  }

  function start(app) {
    clearTimer();
    renderIntroAndQuiz(app);
  }

  function renderIntroAndQuiz(app) {
    const overlay = document.getElementById('tutorial-modal');
    const card = document.getElementById('tutorial-modal-content');
    if (!overlay || !card) return;

    const p = app.state.profile || {};
    const q = p.quizAnswers || {};

    card.innerHTML = `
      <div class="tut-hero">
        <div class="tut-portrait-wrap hat-glow">
          <img src="${RNCharacters.SORTING_HAT_IMG}" alt="El Sombrero Seleccionador" class="tut-portrait-img" />
        </div>
        <div class="tut-header-text">
          <span class="character-tag">🎩 Ceremonia de Selección • Gran Comedor</span>
          <h3 class="tut-title">¡Silencio en el Gran Comedor! Acércate…</h3>
          <p class="tut-desc">
            Llevo siglos leyendo corazones y mentes, pero hoy quiero escucharte primero. Respóndeme estas <strong>6 preguntas</strong> con total sinceridad antes de decidir tu destino en Hogwarts…
          </p>
        </div>
      </div>

      <form id="sorting-quiz-form" class="sorting-quiz-form">
        <div class="form-group">
          <label class="form-label" for="sq-name">✨ Antes que nada, ¿cómo te llamas? (opcional)</label>
          <input type="text" id="sq-name" class="input" placeholder="Tu nombre o apodo..." value="${app.escapeHtml(p.name || '')}" />
        </div>

        <div class="quiz-grid">
          <div class="form-group">
            <label class="form-label" for="sq-music">1. 🎧 ¿Cuál es tu género de música favorito?</label>
            <input type="text" id="sq-music" class="input" placeholder="Ej. Pop, Rock, Indie, Reggaetón, Electrónica..." value="${app.escapeHtml(q.musicGenre || '')}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="sq-reading">2. 📚 Del 1 al 10, ¿cuánto te gusta leer? <strong id="sq-read-val" class="accent-text">${q.readingScore || 8}/10</strong></label>
            <div class="reading-scale-wrap">
              <input type="range" id="sq-reading" min="1" max="10" step="1" value="${q.readingScore || 8}" class="reading-slider" />
              <div class="reading-scale-nums"><span>1</span><span>5</span><span>10</span></div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="sq-activity">3. 🌟 ¿Cuál es tu cosa favorita por hacer?</label>
            <input type="text" id="sq-activity" class="input" placeholder="Ej. Leer, ver películas, dormir, salir, dibujar..." value="${app.escapeHtml(q.favoriteActivity || '')}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="sq-marvel">4. 🛡️ ¿Personaje favorito de Marvel?</label>
            <input type="text" id="sq-marvel" class="input" placeholder="Ej. Doctor Doom, Spider-Man, Wanda, Iron Man, Loki..." value="${app.escapeHtml(q.favoriteMarvel || '')}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="sq-hp">5. ⚡ ¿Personaje favorito de Harry Potter?</label>
            <input type="text" id="sq-hp" class="input" placeholder="Ej. Hermione, Luna, Harry, Draco, Dumbledore..." value="${app.escapeHtml(q.favoriteHP || '')}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="sq-book">6. 📖 ¿Cuál es tu libro favorito?</label>
            <input type="text" id="sq-book" class="input" placeholder="Escribe el título de ese libro especial..." value="${app.escapeHtml(q.favoriteBook || '')}" required />
          </div>
        </div>

        <div class="tut-footer">
          <button type="button" class="btn-ghost-magic" id="sq-skip">Omitir por ahora</button>
          <button type="submit" class="btn-primary">🎩 Ponerme el Sombrero Seleccionador</button>
        </div>
      </form>
    `;

    overlay.classList.remove('hidden');

    const slider = card.querySelector('#sq-reading');
    const readVal = card.querySelector('#sq-read-val');
    slider.addEventListener('input', () => {
      readVal.textContent = `${slider.value}/10`;
    });

    card.querySelector('#sq-skip').addEventListener('click', () => {
      clearTimer();
      app.state.profile.house = 'Ravenclaw';
      app.state.profile.sortingDone = true;
      app.state.profile.tutorialDone = true;
      app.persist();
      app.updateHouseCrests();
      overlay.classList.add('hidden');
      app.navigate('dashboard');
    });

    card.querySelector('#sorting-quiz-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const answers = {
        musicGenre: card.querySelector('#sq-music').value.trim(),
        readingScore: Number(slider.value) || 8,
        favoriteActivity: card.querySelector('#sq-activity').value.trim(),
        favoriteMarvel: card.querySelector('#sq-marvel').value.trim(),
        favoriteHP: card.querySelector('#sq-hp').value.trim(),
        favoriteBook: card.querySelector('#sq-book').value.trim()
      };
      const name = card.querySelector('#sq-name').value.trim();

      app.state.profile.name = name;
      app.state.profile.quizAnswers = answers;
      app.state.profile.house = 'Ravenclaw';
      app.persist();

      try { RNAudio.playPattern('chime'); } catch (_) {}
      renderDeliberation(app, card, overlay, name, answers);
    });
  }

  function renderDeliberation(app, card, overlay, name, ans) {
    const label = name ? `, <strong>${app.escapeHtml(name)}</strong>` : '';
    const esc = app.escapeHtml;

    const beats = [
      {
        tag: '🎩 Hmm… interesante, muy interesante…',
        line: `“¡Vaya carácter siento aquí${label}! Antes que nada percibo una chispa <strong>atrevida y osada</strong>… no te escondes cuando algo importa, ¿verdad? Y vaya que tienes <strong>firmeza en tus decisiones</strong>. Cuando decides algo, ¡no hay hechizo que te mueva! Eso gritaría Gryffindor… o hasta Slytherin.”`
      },
      {
        tag: '🎧 Escuchando tus gustos…',
        line: `“Escuchando <strong>${esc(ans.musicGenre)}</strong> mientras disfrutas <strong>${esc(ans.favoriteActivity)}</strong>… Y mira esa mezcla tan fascinante: admirando a <strong>${esc(ans.favoriteMarvel)}</strong> en Marvel y a <strong>${esc(ans.favoriteHP)}</strong> en nuestro mundo mágico.”`
      },
      {
        tag: '💗 Leyendo lo que guardas por dentro…',
        line: `“Espera… déjame mirar más hondo. Sí… también noto que <strong>te estresas rápido</strong> cuando te importa demasiado que todo salga bien. Pero debajo de ese carácter fuerte hay alguien que <strong>quiere bonito y de verdad, con total sinceridad</strong>. Hufflepuff también sabría valorar un corazón así…”`
      },
      {
        tag: '📚 Un momento… ¡AH! Ya lo veo claro…',
        line: `“Un <strong>${ans.readingScore}/10</strong> en lectura y un lugar especial en tu alma para <em>«${esc(ans.favoriteBook)}»</em>. Sí… ahora todo encaja. Entre tu osadía, tu firmeza, tu sensibilidad y tu forma sincera de querer, brilla sobre todo una <strong>mente aguda, intensa, curiosa e imparable</strong>. ¡¡Ya sé dónde perteneces!!”`
      }
    ];

    let idx = 0;
    let remaining = 20;
    const total = 20;

    const drawBeat = () => {
      const b = beats[Math.min(idx, beats.length - 1)];
      const pct = Math.round(((total - remaining) / total) * 100);
      card.innerHTML = `
        <div class="tut-hero">
          <div class="tut-portrait-wrap hat-glow hat-thinking">
            <img src="${RNCharacters.SORTING_HAT_IMG}" alt="Sombrero Seleccionador pensando" class="tut-portrait-img" />
          </div>
          <div class="tut-header-text">
            <span class="character-tag">${b.tag}</span>
            <h3 class="tut-title">El Sombrero Seleccionador está decidiendo…</h3>
          </div>
        </div>

        <div class="sorting-speech">
          <p class="sorting-quote-text">${b.line}</p>
          <div class="progress-track" style="height:8px; margin:14px 0 8px;">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;" class="muted">
            <span style="font-size:0.82rem;">Deliberando… ${remaining}s</span>
            <button type="button" class="btn-outline-magic" id="sort-reveal-now">Revelar decisión ahora ⏩</button>
          </div>
        </div>
      `;
      const btn = card.querySelector('#sort-reveal-now');
      if (btn) btn.addEventListener('click', revealRavenclaw);
    };

    const revealRavenclaw = () => {
      clearTimer();
      app.state.profile.house = 'Ravenclaw';
      app.state.profile.sortingDone = true;
      app.state.profile.tutorialDone = true;
      app.persist();
      app.updateHouseCrests();
      try { RNAudio.playPattern('hedwig'); } catch (_) {}

      card.innerHTML = `
        <div class="ravenclaw-reveal-hero">
          <div class="ravenclaw-reveal-crest">${RNCharacters.RAVENCLAW_CREST_SVG}</div>
          <div style="text-align:center;">
            <span class="character-tag" style="margin-bottom:6px; display:inline-block;">🎩 ¡El Sombrero Seleccionador ha hablado!</span>
            <h2 class="ravenclaw-shout">🦅 ¡¡RAVENCLAW!! 💙💜</h2>
            <p class="sorting-quote-text" style="margin:12px auto; max-width:540px;">
              “Atrevida y osada para ir de frente, firme en tus decisiones, sí — y aunque a veces te estreses rápido, tienes un corazón que <strong>quiere bonito y sincero</strong>. Una mente profunda que ama <em>«${esc(ans.favoriteBook)}»</em> solo tiene un hogar verdadero: <strong>¡RAVENCLAW!</strong>”
            </p>
          </div>
        </div>

        <div class="quiz-summary-strip">
          <div><span>🎧 Música</span><strong>${esc(ans.musicGenre)}</strong></div>
          <div><span>📚 Lectura</span><strong>${ans.readingScore}/10</strong></div>
          <div><span>🌟 Pasatiempo</span><strong>${esc(ans.favoriteActivity)}</strong></div>
          <div><span>🛡️ Marvel</span><strong>${esc(ans.favoriteMarvel)}</strong></div>
          <div><span>⚡ Harry Potter</span><strong>${esc(ans.favoriteHP)}</strong></div>
          <div><span>📖 Libro fav</span><strong>${esc(ans.favoriteBook)}</strong></div>
        </div>

        <div class="tut-footer" style="justify-content:center; gap:12px; margin-top:18px;">
          <button type="button" class="btn-secondary" id="rv-go-marvel">⚡ Ir a Marvel • DOOM</button>
          <button type="button" class="btn-primary" id="rv-enter-app">✨ Entrar a Yanne Diario</button>
        </div>
      `;

      card.querySelector('#rv-enter-app').addEventListener('click', () => {
        overlay.classList.add('hidden');
        app.navigate('dashboard');
        app.toast(`🦅 ¡Bienvenida a Ravenclaw${name ? ', ' + name : ''}!`);
      });
      card.querySelector('#rv-go-marvel').addEventListener('click', () => {
        overlay.classList.add('hidden');
        app.navigate('marvel');
      });
    };

    drawBeat();
    sortingTimer = setInterval(() => {
      remaining--;
      idx = Math.floor(((total - remaining) / total) * beats.length);
      if (remaining <= 0) {
        revealRavenclaw();
      } else {
        drawBeat();
      }
    }, 1000);
  }

  return { start };
})();
