# Yanne Diario

Aplicación web / PWA personal con temática mágica de **Harry Potter** (morado con contraste negro), **Sombrero Seleccionador** interactivo con cuestionario de 6 preguntas (Casa **Ravenclaw**), **Diario**, **Notas**, **Recordatorio** con personajes aleatorios de Harry Potter, **Recuerdos**, los **7 libros de Harry Potter**, **`Mis Libros`** (subir y digitalizar libros en PDF/Word con temática HP) y sección **Marvel • DOOM** (negro y verde esmeralda, intro DOOM de 5s omitible, los 10 personajes de *Avengers: Doomsday* y digitalizador/lector exacto de cómics en PDF/Word).

---

## 🚀 Cómo subirlo a GitHub y publicar la App Web + APK

Este proyecto incluye un flujo automático de **GitHub Actions** ([`.github/workflows/main.yml`](.github/workflows/main.yml)) que:
1. Publica la app web (PWA offline) en **GitHub Pages**.
2. Compila automáticamente el instalador **`yanne-diario.apk`** para Android y lo deja listo en **`descargar.html`** y en los Artifacts de Actions.

### Pasos para subirlo:
1. Crea un repositorio nuevo en tu cuenta de **GitHub** (por ejemplo: `yanne-diario`).
2. Sube el contenido de esta carpeta a la rama **`main`** usando **GitHub Desktop** (recomendado) o subiendo los archivos desde la web de GitHub.
   - *Tip:* Si usas la web de GitHub, asegúrate de subir también las carpetas ocultas/especiales como **`.github/workflows/main.yml`** y **`.nojekyll`**. Con **GitHub Desktop** se suben automáticamente.
3. En GitHub, ve a **Settings → Pages**:
   - En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Ve a la pestaña **Actions** y espera ~3–5 minutos a que termine **Compilar APK y Publicar Yanne Diario**.
5. ¡Listo! Tendrás dos enlaces funcionando:
   - **App Web / PWA:** `https://TU-USUARIO.github.io/yanne-diario/`
   - **Descarga directa del APK:** `https://TU-USUARIO.github.io/yanne-diario/descargar.html`

> **Nota sobre privacidad y datos:** Todos los datos personales (diario, notas, recordatorios, fotos de Recuerdos, libros y cómics subidos) se guardan **únicamente en el dispositivo** de cada persona (`localStorage` + `IndexedDB`), nunca se suben a GitHub.

---

## 💻 Uso local en PC
- Doble clic en `Iniciar Yanne Diario.bat` o abre `index.html`.
- Incluye las librerías locales en `js/vendor/` (`pdf.min.js`, `pdf.worker.min.js`, `jszip.min.js`, `docx-preview.min.js`) para funcionar 100% offline.

## 📱 Compilación local Android (opcional)
Si en el futuro instalas Node.js, Java 17 y Android Studio:
```bash
npm install
npm run prepare:www
npx cap add android
npx cap sync android
```
