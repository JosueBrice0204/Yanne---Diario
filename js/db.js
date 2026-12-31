/* ==========================================================================
   Yanne Diario — Persistencia (localStorage + IndexedDB)
   ========================================================================== */

const RNDB = (() => {
  const STORAGE_KEY = 'ravenclaw_notes_state_v1';
  const IDB_NAME = 'ravenclaw_notes_idb';
  const IDB_VERSION = 2;

  let idbPromise = null;

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function makeId(prefix = 'id') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function defaultState() {
    const today = todayISO();
    return {
      profile: {
        name: '',
        house: '',
        sortingDone: false,
        tutorialDone: false,
        pinEnabled: false,
        pinCode: '',
        quizAnswers: {
          musicGenre: '',
          readingScore: 8,
          favoriteActivity: '',
          favoriteMarvel: '',
          favoriteHP: '',
          favoriteBook: ''
        }
      },
      // Lista flexible: cada entrada puede tener título, fecha, o ambas
      diaryEntries: [
        {
          id: 'diary-welcome',
          title: 'Primera página de mi diario',
          date: today,
          mood: '✨ Inspirada',
          content: 'Hoy comienza mi espacio personal. Aquí puedo guardar mis pensamientos con título, fecha o ambos, sin reglas rígidas.',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      // Notas libres: cada tarjeta solo dice "Nota" y ella decide qué anotar
      notes: [
        {
          id: 'note-welcome',
          content: 'Supermercado:\n- Agua\n- Frutas\n- Café\n\nPor hacer:\n- Ordenar el cuarto',
          asChecklist: false,
          checkedLines: {},
          pinned: true,
          tone: 'violet',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      // Recordatorios con fecha, hora y notificación de personaje HP aleatorio
      reminders: [
        {
          id: 'rem-sample-1',
          title: 'Tomar agua y estirar un momento',
          date: today,
          time: '18:00',
          days: [],
          note: '',
          sound: 'hedwig',
          enabled: true,
          completed: false,
          lastTriggered: ''
        }
      ],
      // Carpetas creadas por ella en Recuerdos (opcionales)
      memoryFolders: [],
      // Progreso en Libros de Harry Potter
      hpBooks: {
        progress: {}
      },
      // Progreso y metadatos ligeros de Cómics Marvel (los archivos viven en IndexedDB)
      comics: {
        progress: {} // comicId: { currentPage: 1, zoom: 1.0, dualPage: false }
      },
      // Progreso y notas de Libros subidos por ella (los archivos viven en IndexedDB)
      customBooks: {
        progress: {} // bookId: { currentPage: 1, notes: '' }
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = defaultState();
        saveState(init);
        return init;
      }
      const parsed = JSON.parse(raw);
      const def = defaultState();
      return {
        ...def,
        ...parsed,
        profile: {
          ...def.profile,
          ...(parsed.profile || {}),
          quizAnswers: {
            ...def.profile.quizAnswers,
            ...((parsed.profile && parsed.profile.quizAnswers) || {})
          }
        },
        diaryEntries: Array.isArray(parsed.diaryEntries) ? parsed.diaryEntries : def.diaryEntries,
        notes: Array.isArray(parsed.notes) ? parsed.notes : def.notes,
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : def.reminders,
        memoryFolders: Array.isArray(parsed.memoryFolders) ? parsed.memoryFolders : [],
        hpBooks: {
          progress: { ...((parsed.hpBooks && parsed.hpBooks.progress) || {}) }
        },
        comics: {
          progress: { ...((parsed.comics && parsed.comics.progress) || {}) }
        },
        customBooks: {
          progress: { ...((parsed.customBooks && parsed.customBooks.progress) || {}) }
        }
      };
    } catch (e) {
      console.error('Error cargando estado:', e);
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Error guardando estado:', e);
    }
  }

  function openIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('comics')) {
          db.createObjectStore('comics', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('books')) {
          db.createObjectStore('books', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          idbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        idbPromise = null;
        reject(req.error);
      };
    });
    return idbPromise;
  }

  async function idbGetAll(storeName) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(storeName, key) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(storeName, item) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(item);
      req.onsuccess = () => resolve(item);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(storeName, key) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  return {
    todayISO,
    makeId,
    loadState,
    saveState,
    idbGetAll,
    idbGet,
    idbPut,
    idbDelete
  };
})();
