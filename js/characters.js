/* ==========================================================================
   Yanne Diario — Personajes Harry Potter & Marvel (Avengers: Doomsday)
   ========================================================================== */

const RNCharacters = (() => {
  const SORTING_HAT_IMG = 'assets/characters/sorting_hat.jpg';

  const HP_DATA = {
    dashboard: {
      id: 'dashboard',
      name: 'Harry Potter',
      emoji: '⚡',
      img: 'assets/characters/harry.jpg',
      tag: 'El Niño Que Vivió • Inicio',
      quote: '“¡Hola, {name}! Sé que cuando hay mil cosas encima es fácil estresarse rápido, pero respira: desde aquí lo tienes todo bajo control.”',
      randomTips: [
        '¡Eh, {name}! Un paso valiente a la vez; no tienes que cargar todo en un solo segundo.',
        'Recuerda: incluso en los días más caóticos, siempre tienes un momento para tus libros o recuerdos.',
        'Me encanta esa decisión firme tuya. ¡Hoy también lo vas a lograr!'
      ],
      reminderLines: [
        '¡Eh, {name}! Saco la capa de invisibilidad un momento solo para recordarte que ya son las {time}: «{title}». ¡Tú puedes con esto, con calma y sin estresarte!',
        '¡{name}! Prometí avisarte como un buen amigo de Hogwarts: a las {time} te toca «{title}». Un paso a la vez, ¿vale?',
        '¡Expecto puntualidad! Mira el reloj ({time}), {name}: tienes pendiente «{title}». ¡Confío en ti!'
      ]
    },
    diary: {
      id: 'diary',
      name: 'Hermione Granger',
      emoji: '✒️',
      img: 'assets/characters/hermione.jpg',
      tag: 'Mente Brillante • Diario Personal',
      quote: '“¡De verdad, {name}, escribir lo que sientes libera la mente muchísimo! Guárdalo con título, fecha o ambas — tú mandas.”',
      randomTips: [
        '¡{name}! Anotar tus pensamientos cuando te estresas ayuda muchísimo a poner todo en orden.',
        'No hace falta seguir un formato estricto: un título bonito, una fecha o ambas bastan.',
        '¡Cinco puntos para Ravenclaw por tomarte un minuto solo para ti!'
      ],
      reminderLines: [
        '¡De verdad, {name}, no me digas que ibas a olvidar «{title}»! Son las {time} y lo dejaste anotado expresamente. ¡Ve ahora antes de que me dé algo!',
        'Consulté mi agenda y hasta usé el Giratiempo mental, {name}: a las {time} toca «{title}». Respira hondo, organízate y listo.',
        '¡Ah! Según tus propios apuntes, {name}, a las {time} tenías que hacer: «{title}». No lo dejes para después, ¿sí?'
      ]
    },
    notes: {
      id: 'notes',
      name: 'Ron Weasley',
      emoji: '📝',
      img: 'assets/characters/ron.jpg',
      tag: 'Compañero Leal • Notas Libres',
      quote: '“¡Ey, {name}! Aquí no hay reglas aburridas: solo dice Nota y tú anotas lo que te dé la gana. Lista del súper, pendientes o ideas locas.”',
      randomTips: [
        'Si se te olvida algo del supermercado, apúntalo aquí antes de salir corriendo.',
        'Entre nosotros: cuando te estreses, tómate un respiro y no te presiones tanto.',
        'Una cosa a la vez, como en una buena partida de ajedrez mágico.'
      ],
      reminderLines: [
        '¡Por las barbas de Merlín, {name}! Deja lo que estés haciendo: son las {time} y me pediste que no te dejara olvidar «{title}». ¡Ve ya!',
        '¡Ey, {name}! No sé si ya cenaste, pero el reloj marca las {time} y tienes pendiente «{title}». ¡Éxito!',
        '¡Uff! Casi se me olvida a mí también, {name}, pero aquí estoy cumpliendo: {time} — «{title}». ¡Ánimo!'
      ]
    },
    reminders: {
      id: 'reminders',
      name: 'Hedwig',
      emoji: '🦉',
      img: 'assets/characters/hedwig.jpg',
      tag: 'Mensajera Puntual • Recordatorios',
      quote: '“¡Uhu!” (Hedwig sacude sus plumas blancas con orgullo: ella o algún amigo de Hogwarts vendrá personalmente a avisarte cada hora.)',
      randomTips: [
        '¡Uhu! Cada aviso llega como una carta real de un personaje distinto de Hogwarts.',
        '¿Salir, lavar o una cita importante? Pon fecha y hora y deja que nosotros te avisemos.',
        'Ni la lluvia detiene una entrega puntual, {name}.'
      ],
      reminderLines: [
        '¡Uhu! *Hedwig aterriza junto a tu ventana, sacude sus plumas blancas y deja caer un sobre con sello púrpura:* «{time} — {title}». ¡Es hora, {name}!',
        '¡Uhu, uhu! *Un suave picotazo en el hombro para avisarte que ya son las {time}:* no olvides «{title}».',
        '¡Uhu! *Sostiene un pergamino brillante en el pico:* Entrega urgente para {name} ({time}): «{title}».'
      ]
    },
    memories: {
      id: 'memories',
      name: 'Luna Lovegood',
      emoji: '📸',
      img: 'assets/characters/luna.jpg',
      tag: 'Mirada Soñadora • Recuerdos',
      quote: '“Hola, {name}... Qué bonito guardar los momentos que te hacen sonreír. Ponles título, sepáralos en carpetas o déjalos todos juntos.”',
      randomTips: [
        'Las fotos que guardamos con cariño espantan a los Nargles y alegran los días grises.',
        'No hace falta organizar todo ahora; todas tus fotos viven seguras en «Todas las fotos».',
        'Querer bonito y sincero se nota hasta en los pequeños recuerdos que eliges guardar.'
      ],
      reminderLines: [
        'Hola, {name}... Los Nargles me susurraron que el reloj ya marcó las {time} para «{title}». Qué día tan peculiar, ¿verdad?',
        'Mis gafas Spectrespecs brillan un poco hoy, {name}. Eso significa que a las {time} tenías que hacer «{title}». No olvides respirar bonito.',
        '¡Oh! Antes de que se me escape volando como un Crumple-Horned Snorkack: son las {time}, {name}, y toca «{title}».'
      ]
    },
    'hp-books': {
      id: 'hp-books',
      name: 'Ginny Weasley',
      emoji: '📚',
      img: 'assets/characters/ginny.jpg',
      tag: 'Biblioteca Encantada • Los 7 Libros',
      quote: '“¡Ey, {name}! Para alguien osada y amante de los libros como tú, toda la saga está aquí lista... y tranquila, ninguno es un diario maldito.”',
      randomTips: [
        'Tu marcador de página se guarda solo: retoma la lectura cuando necesites desconectar.',
        'Atrevida, firme y lectora: Ravenclaw tiene mucha suerte de tenerte.',
        'Prueba el modo Nocturno cuando leas de noche bajo las sábanas.'
      ],
      reminderLines: [
        '¡Oye, {name}! Nada de distraerse ahora, que ya son las {time} y te toca «{title}». ¡Con esa actitud imparable tuya lo terminas en nada!',
        '¡Ey, {name}! Te lo digo directo porque sé que te gusta la sinceridad: son las {time} y tienes pendiente «{title}». ¡A por ello!',
        'Vengo volando en mi escoba para recordarte, {name}: a las {time} era «{title}». ¡Luego te mereces un buen descanso!'
      ]
    },
    books: {
      id: 'books',
      name: 'Albus Dumbledore',
      emoji: '📖',
      img: 'assets/characters/dumbledore.jpg',
      tag: 'Biblioteca Personal • Libros Digitalizados',
      quote: '“Las palabras son, en mi no tan humilde opinión, nuestra más inagotable fuente de magia, {name}. Sube tus libros en PDF o Word y los preservaremos tal cual.”',
      randomTips: [
        'Tu estantería personal en Mis Libros guarda cada página, portada y nota sin salir de la app.'
      ],
      reminderLines: [
        'Ah, querida {name}… ¿gustas un caramelo de limón? Mientras tanto, el reloj señala las {time} para: «{title}».'
      ]
    },
    dumbledore: {
      id: 'dumbledore',
      name: 'Albus Dumbledore',
      emoji: '🧙',
      img: 'assets/characters/dumbledore.jpg',
      tag: 'Director de Hogwarts',
      quote: '“Las palabras son nuestra más inagotable fuente de magia, {name}.”',
      randomTips: [
        'Un caramelo de limón y cinco respiraciones profundas hacen maravillas cuando el estrés aparece.'
      ],
      reminderLines: [
        'Ah, querida {name}… ¿gustas un caramelo de limón? Mientras tanto, el reloj de mi despacho señala las {time} para: «{title}».',
        'El tiempo es curioso, {name}, y suele volar. Permíteme recordarte con serenidad que a las {time} anotaste «{title}».',
        'Incluso en las horas más ocupadas, la calma ilumina la mente. Son las {time}, {name}: es momento de «{title}».'
      ]
    },
    mcgonagall: {
      id: 'mcgonagall',
      name: 'Minerva McGonagall',
      emoji: '🦅',
      img: 'assets/characters/mcgonagall.jpg',
      tag: 'Subdirectora de Hogwarts',
      quote: '“Su determinación es admirable, señorita {name}.”',
      randomTips: [
        'La firmeza en sus decisiones es una virtud formidable; combínela con calma.'
      ],
      reminderLines: [
        'Señorita {name}, son las {time} en punto. Tiene usted programado: «{title}». Le ruego puntualidad — ¡cinco puntos para Ravenclaw cuando lo cumpla!',
        'Ajustándose los anteojos: no se estrese, {name}, simplemente encárguese ahora de «{title}» ({time}). Sé perfectamente que es capaz.',
        'La disciplina y la claridad van de la mano, señorita {name}. El reloj indica las {time}: «{title}».'
      ]
    }
  };

  const HP_REMINDER_POOL = ['dashboard', 'diary', 'notes', 'reminders', 'memories', 'hp-books', 'dumbledore', 'mcgonagall'];
  const HP_CAMEO_POOL = ['dashboard', 'diary', 'notes', 'reminders', 'memories', 'hp-books', 'dumbledore', 'mcgonagall'];

  // Personajes de Marvel — Principalmente Avengers: Doomsday / DOOM
  const MARVEL_DATA = {
    doom: {
      id: 'doom',
      name: 'Doctor Doom',
      alias: 'Victor Von Doom',
      movie: 'Avengers: Doomsday',
      emoji: '🛡️',
      img: 'assets/marvel/doom.jpg',
      fallbackGradient: 'linear-gradient(135deg, #052e16 0%, #065f46 60%, #10b981 100%)',
      tag: 'Soberano de Latveria • Avengers: Doomsday',
      quote: '“Doom no tolera el caos en tu biblioteca. Sube tus cómics en PDF o Word: serán preservados exactamente como fueron concebidos.”'
    },
    mister_fantastic: {
      id: 'mister_fantastic',
      name: 'Mister Fantastic',
      alias: 'Reed Richards',
      movie: 'Avengers: Doomsday',
      emoji: '4️⃣',
      img: 'assets/marvel/mister_fantastic.jpg',
      fallbackGradient: 'linear-gradient(135deg, #082f49 0%, #064e3b 100%)',
      tag: 'Los 4 Fantásticos • Avengers: Doomsday',
      quote: '“Fascinante, {name}. He calibrado el lector para digitalizar cada viñeta y cada página sin perder un solo detalle visual.”'
    },
    invisible_woman: {
      id: 'invisible_woman',
      name: 'Invisible Woman',
      alias: 'Sue Storm',
      movie: 'Avengers: Doomsday',
      emoji: '💠',
      img: 'assets/marvel/invisible_woman.jpg',
      fallbackGradient: 'linear-gradient(135deg, #0f172a 0%, #065f46 100%)',
      tag: 'Los 4 Fantásticos • Avengers: Doomsday',
      quote: '“Me encanta esa firmeza tuya, {name}. Cuando necesites un escudo contra el estrés, piérdete un rato en un buen cómic.”'
    },
    thor: {
      id: 'thor',
      name: 'Thor',
      alias: 'Dios del Trueno',
      movie: 'Avengers: Doomsday',
      emoji: '⚡',
      img: 'assets/marvel/thor.jpg',
      fallbackGradient: 'linear-gradient(135deg, #0c4a6e 0%, #064e3b 100%)',
      tag: 'Vengadores • Avengers: Doomsday',
      quote: '“¡Por Asgard, {name}! Una guerrera atrevida y de corazón sincero merece una sala digna de sus mejores cómics.”'
    },
    loki: {
      id: 'loki',
      name: 'Loki',
      alias: 'Dios de las Historias',
      movie: 'Avengers: Doomsday',
      emoji: '🐍',
      img: 'assets/marvel/loki.jpg',
      fallbackGradient: 'linear-gradient(135deg, #052e16 0%, #14532d 60%, #84cc16 100%)',
      tag: 'Sostenedor del Multiverso • Avengers: Doomsday',
      quote: '“Ah, {name}… Negro y verde esmeralda. Por fin alguien con buen gusto en esta aplicación. ¿Qué historia leeremos hoy?”'
    },
    spiderman: {
      id: 'spiderman',
      name: 'Spider-Man',
      alias: 'Peter Parker',
      movie: 'Avengers: Doomsday',
      emoji: '🕷️',
      img: 'assets/marvel/spiderman.svg',
      fallbackGradient: 'linear-gradient(135deg, #111827 0%, #064e3b 60%, #991b1b 100%)',
      tag: 'Multiverso • Invitado Especial',
      quote: '“¡Ey, {name}! Increíble guarida de cómics. Y oye… si alguna vez te sientes abrumada, recuerda: un gran poder también merece un buen descanso.”'
    },
    human_torch: {
      id: 'human_torch',
      name: 'Human Torch',
      alias: 'Johnny Storm',
      movie: 'Avengers: Doomsday',
      emoji: '🔥',
      img: 'assets/marvel/human_torch.jpg',
      fallbackGradient: 'linear-gradient(135deg, #431407 0%, #065f46 100%)',
      tag: 'Los 4 Fantásticos • Avengers: Doomsday',
      quote: '“¡Llamas a mí! Aunque debo admitir que el verde de Doom y el negro se ven brutalmente épicos en tu colección, {name}.”'
    },
    the_thing: {
      id: 'the_thing',
      name: 'The Thing',
      alias: 'Ben Grimm',
      movie: 'Avengers: Doomsday',
      emoji: '🪨',
      img: 'assets/marvel/the_thing.svg',
      fallbackGradient: 'linear-gradient(135deg, #451a03 0%, #052e16 100%)',
      tag: 'Los 4 Fantásticos • Avengers: Doomsday',
      quote: '“¡Es hora de leer! Sube ese cómic que traes, {name}, que nadie se va a meter con tus marcadores.”'
    },
    captain_america: {
      id: 'captain_america',
      name: 'Captain America',
      alias: 'Sam Wilson',
      movie: 'Avengers: Doomsday',
      emoji: '🛡️',
      img: 'assets/marvel/captain_america.svg',
      fallbackGradient: 'linear-gradient(135deg, #0c4a6e 0%, #064e3b 100%)',
      tag: 'Líder de los Vengadores • Avengers: Doomsday',
      quote: '“Toma una decisión firme, mantén tu centro y sigue adelante, {name}. Estamos contigo en esta misión.”'
    },
    magneto: {
      id: 'magneto',
      name: 'Magneto',
      alias: 'Erik Lehnsherr',
      movie: 'Avengers: Doomsday',
      emoji: '🧲',
      img: 'assets/marvel/magneto.svg',
      fallbackGradient: 'linear-gradient(135deg, #3b0764 0%, #064e3b 100%)',
      tag: 'X-Men • Avengers: Doomsday',
      quote: '“Una mente firme que no se doblega fácilmente… Reconozco esa fuerza cuando la veo, {name}.”'
    }
  };

  let lastHPCameo = null;
  let lastMarvelKey = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatName(text, userName) {
    const clean = (userName && userName.trim()) ? userName.trim() : 'Yanne';
    return String(text || '').replace(/\{name\}/g, escapeHtml(clean));
  }

  function renderBanner(sectionId, userName = '') {
    if (sectionId === 'marvel') {
      const m = MARVEL_DATA.doom;
      return `
        <div class="character-avatar-wrap marvel-avatar-ring">
          ${renderMarvelAvatarInner(m)}
        </div>
        <div class="character-info">
          <span class="character-tag">${m.tag}</span>
          <h3 class="character-name">${m.name} <small style="opacity:0.75; font-size:0.75em;">(${m.alias})</small></h3>
          <p class="character-quote">${formatName(m.quote, userName)}</p>
        </div>
      `;
    }
    const ch = HP_DATA[sectionId] || HP_DATA.dashboard;
    return `
      <div class="character-avatar-wrap">
        <img src="${ch.img}" alt="${escapeHtml(ch.name)}" class="character-portrait-img" />
      </div>
      <div class="character-info">
        <span class="character-tag">${ch.tag}</span>
        <h3 class="character-name">${ch.name}</h3>
        <p class="character-quote">${formatName(ch.quote, userName)}</p>
      </div>
    `;
  }

  function renderMarvelAvatarInner(m) {
    if (m.img) {
      return `<img src="${m.img}" alt="${escapeHtml(m.name)}" class="character-portrait-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
              <div class="marvel-fallback-avatar" style="display:none; background:${m.fallbackGradient};">${m.emoji}</div>`;
    }
    return `<div class="marvel-fallback-avatar" style="background:${m.fallbackGradient};">${m.emoji}</div>`;
  }

  function pickRandomHPReminder(reminder, userName = '') {
    const key = HP_REMINDER_POOL[Math.floor(Math.random() * HP_REMINDER_POOL.length)];
    const ch = HP_DATA[key] || HP_DATA.reminders;
    const tpl = ch.reminderLines[Math.floor(Math.random() * ch.reminderLines.length)];
    const cleanName = (userName && userName.trim()) ? userName.trim() : 'campeona';
    const message = tpl
      .replace(/\{name\}/g, cleanName)
      .replace(/\{time\}/g, reminder.time || '')
      .replace(/\{title\}/g, reminder.title || 'tu recordatorio');
    return { key, char: ch, message };
  }

  function pickRandomHPCameo(excludeId) {
    const pool = HP_CAMEO_POOL.filter(k => k !== excludeId && k !== lastHPCameo);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || 'dumbledore';
    lastHPCameo = chosen;
    const ch = HP_DATA[chosen];
    const tips = ch.randomTips || [ch.quote];
    const tip = tips[Math.floor(Math.random() * tips.length)];
    return { key: chosen, char: ch, tip };
  }

  function pickRandomMarvelCameo(excludeKey = '') {
    const keys = Object.keys(MARVEL_DATA);
    const pool = keys.filter(k => k !== excludeKey && k !== lastMarvelKey);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || 'loki';
    lastMarvelKey = chosen;
    return { key: chosen, char: MARVEL_DATA[chosen] };
  }

  function renderRandomCameo(sectionId, userName = '') {
    if (sectionId === 'marvel') {
      const { char } = pickRandomMarvelCameo('doom');
      return `
        <div class="cameo-card marvel-cameo">
          <div class="cameo-avatar-ring marvel-avatar-ring">
            ${char.img
              ? `<img src="${char.img}" alt="${escapeHtml(char.name)}" class="cameo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                 <div class="marvel-fallback-avatar small" style="display:none; background:${char.fallbackGradient};">${char.emoji}</div>`
              : `<div class="marvel-fallback-avatar small" style="background:${char.fallbackGradient};">${char.emoji}</div>`}
          </div>
          <div class="cameo-body">
            <div class="cameo-header-row">
              <span class="cameo-badge marvel-badge">⚡ ${escapeHtml(char.movie)}</span>
              <strong class="cameo-name">${escapeHtml(char.name)} (${escapeHtml(char.alias)})</strong>
            </div>
            <p class="cameo-tip">${formatName(char.quote, userName)}</p>
          </div>
          <div class="cameo-actions">
            <button type="button" class="btn-outline-magic cameo-shuffle" title="Otro personaje de Marvel">🎲 Otro</button>
          </div>
        </div>
      `;
    }

    const { char, tip } = pickRandomHPCameo(sectionId);
    return `
      <div class="cameo-card">
        <div class="cameo-avatar-ring">
          <img src="${char.img}" alt="${escapeHtml(char.name)}" class="cameo-img" />
        </div>
        <div class="cameo-body">
          <div class="cameo-header-row">
            <span class="cameo-badge">✨ Aparición Mágica</span>
            <strong class="cameo-name">${escapeHtml(char.name)}</strong>
          </div>
          <p class="cameo-tip">${formatName(tip, userName)}</p>
        </div>
        <div class="cameo-actions">
          <button type="button" class="btn-outline-magic cameo-shuffle" title="Ver otro personaje">🎲</button>
        </div>
      </div>
    `;
  }

  const RAVENCLAW_CREST_SVG = `<img src="assets/icons/ravenclaw-crest.png" alt="Escudo de Ravenclaw" class="ravenclaw-crest-img" />`;

  const DOOM_MASK_SVG = `
    <svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg" class="doom-mask-svg" aria-hidden="true">
      <defs>
        <linearGradient id="doomSteel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e2e8f0"/>
          <stop offset="45%" stop-color="#64748b"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
        <filter id="doomGlow">
          <feGaussianBlur stdDeviation="3.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <!-- Capucha -->
      <path d="M60 4 C16 4 6 42 8 92 L22 134 C38 122 82 122 98 134 L112 92 C114 42 104 4 60 4 Z" fill="#052e16" stroke="#10b981" stroke-width="2.2"/>
      <!-- Máscara -->
      <path d="M60 22 C35 22 25 40 27 72 C29 98 42 118 60 120 C78 118 91 98 93 72 C95 40 85 22 60 22 Z" fill="url(#doomSteel)" stroke="#0f172a" stroke-width="2"/>
      <!-- Línea central y ceño -->
      <path d="M60 24 L60 72 M32 52 L54 58 M88 52 L66 58" stroke="#0f172a" stroke-width="2.2" fill="none"/>
      <!-- Ojos verdes brillantes -->
      <path d="M36 58 L54 62 L51 67 L38 64 Z" fill="#00ff88" filter="url(#doomGlow)"/>
      <path d="M84 58 L66 62 L69 67 L82 64 Z" fill="#00ff88" filter="url(#doomGlow)"/>
      <!-- Respirador / mandíbula -->
      <rect x="40" y="82" width="40" height="26" rx="6" fill="#334155" stroke="#0f172a" stroke-width="2"/>
      <line x1="47" y1="84" x2="47" y2="106" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="54" y1="84" x2="54" y2="106" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="60" y1="84" x2="60" y2="106" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="66" y1="84" x2="66" y2="106" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="73" y1="84" x2="73" y2="106" stroke="#0f172a" stroke-width="2.2"/>
    </svg>
  `;

  function renderMarvelCastStrip(activeKey = 'doom') {
    return Object.keys(MARVEL_DATA).map(k => {
      const m = MARVEL_DATA[k];
      return `
        <button type="button" class="marvel-cast-chip ${k === activeKey ? 'active' : ''}" data-marvel-key="${k}" title="${escapeHtml(m.name)} (${escapeHtml(m.alias)})">
          <span class="marvel-cast-ring">
            <img src="${m.img}" alt="${escapeHtml(m.name)}" />
          </span>
          <span class="marvel-cast-name">${escapeHtml(m.name)}</span>
        </button>
      `;
    }).join('');
  }

  return {
    SORTING_HAT_IMG,
    HP_DATA,
    MARVEL_DATA,
    RAVENCLAW_CREST_SVG,
    DOOM_MASK_SVG,
    escapeHtml,
    formatName,
    renderBanner,
    renderRandomCameo,
    renderMarvelCastStrip,
    buildRandomHPReminder: pickRandomHPReminder,
    pickRandomMarvelCameo
  };
})();
