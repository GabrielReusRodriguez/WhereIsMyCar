# specs.md — WhereIsMyCar

Especificación funcional y técnica de la web app **WhereIsMyCar**: registrar dónde está aparcado el coche, con un único registro activo, almacenamiento 100 % local y uso mobile-first.

## 1. Visión

El usuario aparca el coche, abre la app, registra la ubicación (parking o calle), opcionalmente hace una foto del coche y guarda. Mientras el coche sigue aparcado, la app muestra el registro activo con un enlace a Google Maps si hay coordenadas. Al recoger el coche, pulsa "He recogido el coche" y se registra un evento de recogida; el registro y la foto se conservan.

## 2. Requisitos funcionales

### RF-01 — Registrar aparcamiento en parking

- Campos obligatorios: **planta** y **plaza**.
- Campo opcional: **zona**.
- **Ubicación opcional y oculta por defecto**: un enlace "Añadir ubicación del parking (opcional)" despliega la sección. Dentro se elige **o bien** dirección postal (calle + número obligatorios, ciudad opcional) **o bien** coordenadas GPS (`navigator.geolocation`), nunca ambas.
- Si la sección está desplegada al guardar, el dato elegido es obligatorio. Un enlace "Quitar ubicación" vuelve a ocultarla y el registro se guarda sin ubicación.
- La **hora de aparcamiento** es la del momento de guardar el registro (automática, no editable).
- Requiere una pantalla de entrada con selector de tipo: "Parking" o "Calle".

### RF-02 — Registrar aparcamiento en la calle

Un aparcamiento en la calle se puede registrar en **tres modos** de entrada, elegidos con un selector previo:

| Modo | Datos requeridos | Datos ocultos |
|---|---|---|
| `gps` — solo ubicación | coordenadas GPS + pago | calle, número, ciudad |
| `direccion` — solo dirección | calle + número (+ ciudad opcional) + pago | GPS, enlace a Maps |
| `completo` | GPS + calle + número (+ ciudad opcional) + pago | — |

- El modo preseleccionado al abrir el formulario es `direccion` ("Solo calle y número").

- **Calle** y **número** son obligatorios cuando el modo incluye dirección; **ciudad** es opcional.
- **Coordenadas GPS**: botón que solicita `navigator.geolocation` y guarda `lat`/`lng`. Debe mostrar estado de carga y errores (permiso denegado, no disponible, timeout). Obligatorias en los modos `gps` y `completo`.
- **Enlace a Google Maps**: visible en el registro activo solo si hay GPS, abre `https://www.google.com/maps?q=<lat>,<lng>` en pestaña nueva.
- **Aparcamiento de pago**: selector sí/no (obligatorio en los tres modos, por defecto "no").
- La **hora de aparcamiento** es la del momento de guardar el registro (automática, no editable).

### RF-03 — Foto del coche

- Disponible en ambos tipos (parking y calle), **opcional**.
- Captura mediante `<input type="file" accept="image/*" capture="environment">` para abrir la cámara del teléfono.
- Preview antes de guardar; posibilidad de reemplazar o eliminar la foto.
- Se guarda como `Blob` en IndexedDB (no en `localStorage`), con `id` = `fotoId` del registro.

### RF-04 — Vista del aparcamiento activo

- Si existe un registro, la app muestra directamente sus datos: tipo, hora, campos correspondientes, foto si la hay y, en su caso, la ubicación indicada (dirección o coordenadas) y el enlace a Google Maps cuando hay GPS.
- La hora se muestra formateada según el locale activo (`es` o `ca`).
- El **tiempo transcurrido** desde el aparcamiento se muestra junto a la hora y se actualiza en vivo (cada segundo) sin recargar la página, hasta el minuto con segundos y después con minutos, horas y días.

### RF-05 — Recoger el coche

- Botón "He recogido el coche" en la vista del registro activo.
- Pide confirmación antes de continuar.
- Al confirmar: se añade un **evento inmutable** `recogido` asociado al aparcamiento y se vuelve a la pantalla de entrada.
- El aparcamiento y su foto **no se borran**: quedan conservados en el dispositivo.

### RF-06 — Registros inmutables y un único activo

- Cada guardado crea un **registro nuevo con `id` único** (`crypto.randomUUID()`); nunca se modifica ni se borra un registro existente.
- No hay historial visible en la UI, pero los registros se conservan y pueden consultarse.
- El **aparcamiento activo se deriva**: es el registro más reciente (por `guardadoEn`) que no tenga un evento `recogido` asociado.
- La UI solo permite guardar cuando no hay registro activo.
- No hay backend ni sincronización.

### RF-07 — Idiomas castellano y catalán

- Toda la interfaz está traducida a `es` y `ca`.
- Idioma inicial, por orden de prioridad:
  1. Parámetro de URL `?lang=es` o `?lang=ca` (cualquier otro valor se ignora).
  2. Idioma persistido en `localStorage`.
  3. Idioma del navegador si es `ca`, en caso contrario `es`.
- Si se llega con `?lang=` válido, ese idioma pasa a ser el persistido.
- Selector de idioma visible y persistido en `localStorage`; al cambiar de idioma se actualiza el parámetro `lang` de la URL (sin recargar ni añadir entradas al historial).

### RF-08 — Persistencia local y offline

- Todos los datos residen en el dispositivo.
- El registro sobrevive a recargas y reinicios del navegador.
- La app funciona sin conexión una vez cargada (PWA con service worker).

### RF-09 — Instalación de la PWA

- Mientras la app no esté instalada, se muestra un banner persistente con el título, una descripción y el botón "Instalar".
- Si el navegador dispara el evento `beforeinstallprompt`, el botón lanza el prompt de instalación nativo.
- Si no (p. ej. iOS Safari), el botón se sustituye por una guía manual en tres pasos («Compartir» → «Añadir a pantalla de inicio» → «Añadir»).
- La opción "Ahora no" oculta el banner; el descarte se persiste en `localStorage` bajo `whereismycar.instalar-descartado` y el banner no vuelve a mostrarse.
- En escritorio el banner no se muestra; el texto está traducido en `es` y `ca`.

## 3. Modelo de datos

Los registros viven en **IndexedDB** (base `whereismycar`, versión 2) y son **inmutables**: solo se añaden, nunca se actualizan ni se borran.

```ts
type UbicacionGps = { lat: number; lng: number };
type Direccion = { calle: string; numero: string; ciudad?: string };

type UbicacionParking =
  | { modo: "direccion"; direccion: Direccion }
  | { modo: "gps"; gps: UbicacionGps };

type AparcamientoBase = {
  id: string;                  // crypto.randomUUID(), único e inmutable
  guardadoEn: number;          // epoch ms, hora de aparcamiento
  fotoId?: string;             // clave del Blob en IndexedDB (= id del registro)
};

type AparcamientoParking = AparcamientoBase & {
  tipo: "parking";
  planta: string;
  zona?: string;
  plaza: string;
  ubicacion?: UbicacionParking; // dirección o GPS opcional del parking
};

type AparcamientoCalle = AparcamientoBase & {
  tipo: "calle";
  dePago: boolean;             // obligatorio en los tres modos
} & (
  | { modo: "gps";       gps: UbicacionGps }
  | { modo: "direccion"; direccion: Direccion }
  | { modo: "completo";  gps: UbicacionGps; direccion: Direccion }
);

type Aparcamiento = AparcamientoParking | AparcamientoCalle;

type EventoAparcamiento = {
  id: string;
  tipo: "recogido";
  aparcamientoId: string;
  ocurridoEn: number;
};
```

La unión discriminada por `modo` garantiza en tiempo de compilación que un aparcamiento en la calle siempre tiene GPS, dirección o ambos.

### Almacenes de IndexedDB

| Store | Clave | Índices | Contenido |
|---|---|---|---|
| `aparcamientos` | `id` | `porGuardadoEn` (`guardadoEn`) | Registros inmutables |
| `eventos` | `id` | `porAparcamiento` (`aparcamientoId`) | Eventos inmutables (`recogido`) |
| `fotos` | `id` | — | `{ id, blob, tipoMime }`, con `id` = `fotoId` del registro |

**Registro activo** = registro con mayor `guardadoEn` que no tenga un evento `recogido` con su `aparcamientoId` (`calcularActivo`).

### Migración desde el esquema anterior (v1)

Al arrancar, `migrarDesdeLocalStorage()` lee la clave antigua `whereismycar.aparcamiento` de `localStorage` (registro mutable con `id: "activo"` y `lat`/`lng` planos), la importa como primer registro inmutable (calle → modo `completo`), mueve el Blob de la clave `"activo"` al nuevo `id` y elimina la clave antigua. Es idempotente y tolera datos corruptos.

La preferencia de idioma se guarda en `localStorage` bajo `whereismycar.idioma`. El parámetro de URL `lang` (`es` o `ca`) tiene prioridad sobre ese valor y, si es válido, se persiste al cargar. El descarte del banner de instalación se guarda en `localStorage` bajo `whereismycar.instalar-descartado`.

### Pruebas

- **Unitarias (Vitest)**: ~77 tests de componentes, hooks, `i18n`, `storage` y `utils`, con `fake-indexeddb` y Testing Library.
- **E2E (Playwright)**: 18 tests en `e2e/` — aparcamiento (12: guardar, persistir, recoger, tiempo en vivo, validaciones, ubicaciones, enlace a Maps), idioma (5: cambio persistente, `?lang=`, atributo `lang`) y PWA offline (1). Se ejecutan con el dispositivo Pixel 7 contra el servidor de preview en `http://localhost:4173`.

## 4. Flujos de uso

### Guardar en parking

1. Pantalla de entrada → "Parking".
2. Rellenar planta, zona (opcional) y plaza.
3. Opcionalmente, pulsar "Añadir ubicación del parking" y elegir dirección (calle, número y ciudad opcional) o coordenadas GPS.
4. Adjuntar foto (opcional).
5. Guardar → se persiste el registro con `guardadoEn = Date.now()`.
6. Se muestra la vista del aparcamiento activo.

### Guardar en la calle

1. Pantalla de entrada → "Calle".
2. Elegir el modo: solo GPS, solo dirección (por defecto) o ambos.
3. Según el modo: pulsar "Usar mi ubicación" (GPS) y/o rellenar calle, número y ciudad (opcional).
4. Indicar si es de pago.
5. Adjuntar foto (opcional).
6. Guardar → se persiste un registro nuevo con `id` único y `guardadoEn = Date.now()`.
7. Vista activa con dirección y/o coordenadas y, si hay GPS, enlace "Abrir en Google Maps".

### Recoger el coche

1. Vista activa → "He recogido el coche".
2. Confirmación.
3. Se añade un evento `recogido`; el registro y su foto se conservan.
4. Vuelta a la pantalla de entrada.

## 5. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | Mobile-first: diseño desde 360 px de ancho, táctil, una mano, safe-areas. |
| RNF-02 | PWA instalable con manifest, iconos y service worker; funciona offline. |
| RNF-03 | Sin componentes ni APIs deprecadas (React moderno, APIs vigentes de MDN). |
| RNF-04 | Cero llamadas de red con datos del usuario. Sin backend. |
| RNF-05 | i18n completa en `es` y `ca`; sin strings hardcodeadas. |
| RNF-06 | Accesibilidad básica: labels asociados, foco visible, contraste AA, botones ≥ 44 px. |
| RNF-07 | TypeScript estricto; lint y build sin errores ni warnings. |
| RNF-08 | Rendimiento: carga inicial ligera, sin dependencias innecesarias. |

## 6. Entorno y despliegue

### Docker-only

- El host solo necesita Docker y git. **No se instala nada en el host.**
- Desarrollo: `docker compose up` (Vite en `0.0.0.0:5173`).
- Cualquier comando se ejecuta con `docker compose run --rm app <comando>`: instalación de dependencias, lint, tests, build y deploy.
- `node_modules` vive en un volumen nombrado; el código se monta con bind mount para hot-reload.
- Secretos solo por variables de entorno (`.env`, ignorado por git); se versiona `.env.example`.

### Tests E2E

- Playwright se ejecuta en el servicio `e2e` con la imagen oficial `mcr.microsoft.com/playwright`, que ya incluye los navegadores: **nada se instala en el host**.
- Los tests viven en `e2e/` y emulan un viewport móvil (Pixel 7), geolocalización, idioma y funcionamiento offline de la PWA.
- `scripts/test.sh` ejecuta lint, tests unitarios y build; `scripts/e2e.sh` ejecuta Playwright; `scripts/check.sh` ejecuta ambos.

### Servidor de pruebas manual

- `scripts/servidor.sh` construye la app y sirve el build de producción con la PWA real en el puerto **4173**, accesible desde el móvil mediante la IP de la red local.
- `scripts/servidor.sh --dev` arranca Vite con hot reload en el puerto **5173**.
- `scripts/servidor.sh --stop` detiene los contenedores.
- Limitación de plataforma: la API de geolocalización exige HTTPS o `localhost`. Al probar desde el móvil por HTTP, el GPS puede estar bloqueado; el flujo de calle debe probarse en `http://localhost:4173` (escritorio) o con un túnel HTTPS. La captura de foto con `<input capture>` no requiere HTTPS.

### Cloudflare Workers (Static Assets)

- Build de producción (`dist/`) generado dentro del contenedor.
- El despliegue es un **Worker con assets estáticos**, no un proyecto de Pages. `wrangler.jsonc` declara `assets.directory: "./dist"` y `not_found_handling: "single-page-application"`; no se usa `pages_build_output_dir`, así que `wrangler deploy` (y solo ese comando) es el correcto.
- Deploy manual desde el contenedor: `docker compose run --rm app npm run deploy`.
- El comando de deploy vive en el repositorio (`package.json`), no en la configuración del dashboard: no hay build ni deploy gestionados por Cloudflare desde Git, con lo que no puede desincronizarse.
- `public/_headers`: el service worker (`sw.js`) y los chunks de Workbox se sirven con `Cache-Control: no-cache`.
- El fallback SPA (`/* → /index.html`, 200) lo resuelve `not_found_handling: "single-page-application"`; no se versiona `_redirects`.

### Dependencias y auditoría

- `overrides` en `package.json` fija `minimatch@^11.0.4` y `glob@^14.0.3` para eliminar las alertas de DoS y prototype pollution de las cadenas de ESLint, TypeScript-ESLint y Workbox.
- Quedan 4 alertas `low` por `deepmerge` (transitiva de `workbox-build`, solo en tiempo de build) sin versión parcheada; se revisarán al actualizar `vite-plugin-pwa`/`workbox-build`.
- El runtime (`react`, `react-dom`, `i18next`, `react-i18next`) no tiene dependencias vulnerables.

## 7. Roadmap de ramas

| Rama | Alcance |
|---|---|
| `feat/setup-proyecto` | Vite + React 19 + TS, PWA, i18n base, Docker, estructura y pantalla inicial. |
| `feat/modelo-y-storage` | Tipos, servicio de registros inmutables en IndexedDB, migración desde `localStorage` y hook de estado. |
| `feat/form-parking` | Formulario de parking y guardado con hora automática. |
| `feat/form-calle` | Formulario de calle (modos GPS / dirección / completo), geolocalización, pago y enlace a Google Maps. |
| `feat/foto-coche` | Captura, preview, reemplazo y borrado de foto en IndexedDB. |
| `feat/vista-activo` | Vista del aparcamiento activo y acción "He recogido el coche". |
| `feat/estilos-mobile` | Pulido mobile-first, tema, accesibilidad y traducciones completas. |
| `feat/nueva-ui` | Nueva interfaz gráfica, botones de idioma ES/CA, nuevos iconos y banner de instalación de la PWA. |
| `feat/deploy-cloudflare` | `wrangler.jsonc`, `_headers`, verificación de PWA y despliegue en Workers. |

## 8. Definition of Done

Una funcionalidad solo se considera terminada —y su rama puede integrarse en `main`— cuando se cumple todo:

1. Implementada en su rama `feat/*` desde `main`, con commits `feat:`/`fix:` en español imperativo.
2. Cero dependencias, componentes o APIs deprecadas.
3. Todo ejecutado dentro de Docker; nada instalado en el host.
4. `npm run lint`, `npm run test`, `npm run test:e2e` y `npm run build` pasan dentro del contenedor sin errores ni warnings.
5. Todas las strings visibles traducidas en `es` y `ca`.
6. Verificada en viewport móvil y, cuando aplique, como PWA offline.
7. Datos solo en `localStorage`/`IndexedDB`; ninguna llamada de red con datos del usuario.
8. `specs.md` actualizado si la funcionalidad cambia algún requisito o flujo.
