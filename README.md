# Escampa: planificador de tareas

Aplicación web para organizar tareas, desarrollada como proyecto individual del bootcamp **Full Stack Java de Generation Colombia**. Se construye por sprints: primero la interfaz con HTML, CSS y Bootstrap; después JavaScript y consumo de APIs; al final un backend con Java, Spring Boot y SQL.

El diseño es una ciudad bajo la lluvia que ocupa todo el ancho de la página. Cada tarea pendiente es una nube que llueve sobre los edificios, y debajo hay un cuaderno cuadriculado de dos hojas: el formulario y la lista. Cuando no queda ninguna tarea pendiente, escampa: las nubes se van, sale el sol y la ciudad amanece.

## Enlaces

| | |
|---|---|
| Demo (GitHub Pages) | [jonathan-dlc.github.io/planificador-tareas-web](https://jonathan-dlc.github.io/planificador-tareas-web/) |
| Copia en Vercel | [planificador-tareas-web.vercel.app](https://planificador-tareas-web.vercel.app) |
| Tablero de Trello | [Planificador de Tareas](https://trello.com/b/EjGkYPzF/planificador-de-tareas) |
| Diseño en Figma | [Planificador de tareas](https://www.figma.com/design/SLYZeWm8oUjhDzlQZXs8tU/Planificador-de-tareas?node-id=4-564) |
| Backend (API REST) | [Jonathan-DLC/planificador-tareas-api](https://github.com/Jonathan-DLC/planificador-tareas-api) |
| Documentación de la API (Swagger) | [escampa-api.onrender.com/swagger-ui.html](https://escampa-api.onrender.com/swagger-ui.html) |

## Funcionalidades

JavaScript valida el formulario y crea, completa, edita y elimina tareas. Sin cuenta, las tareas se guardan en `localStorage`; con una cuenta, se guardan en una base de datos PostgreSQL a través de la API del backend. Los filtros, los mensajes de lista vacía y el amanecer se resuelven con CSS (`:has()`) a partir de las clases que pone JavaScript en las tarjetas.

### Tareas

- **Formulario de nueva tarea**: nombre, descripción, fecha de entrega, estado, categoría (trabajo, estudio o personal) y prioridad (baja, media o alta).
- **Validación con JavaScript** (`js/index.js`): al enviar, la función `validFormFieldInput(data)` revisa que el nombre tenga al menos 3 caracteres, que la descripción no esté vacía, que haya una fecha de entrega y que se haya elegido un estado. Si falta algo, una alerta de Bootstrap lista lo que hay que corregir y los campos con error se marcan en rojo; si todo está bien, la alerta se oculta. Antes de enviar, un campo que se deja sin completar también muestra su error al salir de él (`:user-invalid`), y un lector de pantalla lo anuncia.
- **Clase `TaskManager`** (`js/taskManager.js`): guarda las tareas en `tasks` y lleva un contador `currentId`.
  - `addTask(name, description, dueDate, status)` sube el contador y agrega con `push()` una tarea con `id` consecutivo y el estado elegido en el formulario (`PORHACER` si no llega ninguno). Acepta además la prioridad y la categoría.
  - `deleteTask(taskId)` arma un array `newTasks` con todas las tareas menos la del id recibido y lo asigna a `tasks`.
  - `getTaskById(taskId)` recorre `tasks` y devuelve la tarea con ese id.
  - `updateTask(taskId, name, description, dueDate, priority, category)` cambia los datos de una tarea.
  - `setTasks()`, `addSavedTask()` y `replaceTask()` sirven para el modo cuenta, donde las tareas llegan de la API con el id que les dio la base de datos.
  - `save()` guarda las tareas con `JSON.stringify()` en la clave `tasks` y el contador como texto en `currentId`; `load()` las recupera con `JSON.parse()` y `Number()`.
  - `render()` dibuja la lista con `createTaskHtml(id, name, description, dueDate, status, …)`, que arma el HTML de cada tarjeta con su `data-task-id`.
- **Tarjetas de tarea** con el componente Card de Bootstrap: nombre, descripción, estado (*Por hacer* o *Completada*), prioridad, categoría, fecha de entrega y cuántos días faltan o pasaron.
- **Agregar tareas**: con datos válidos, el formulario llama a `addTask()`, guarda, vuelve a dibujar la lista con la tarea nueva arriba, confirma con una alerta verde y queda limpio.
- **Marcar como hecha** (Mark As Done): cada tarjeta tiene un botón `done-button`. Al tocarlo se lee el `data-task-id`, se busca la tarea con `getTaskById()`, su `status` cambia a `DONE` y la lista se vuelve a dibujar con `render()`. Funciona como interruptor: tocarlo otra vez la devuelve a `PORHACER`. El título se tacha con una línea que se dibuja de izquierda a derecha y el estado queda guardado.
- **Editar tareas**: el botón con el lápiz (`edit-button`) abre un diálogo con el formulario lleno con los datos de la tarea. Usa las mismas reglas de validación que *Nueva tarea*; una tarea vencida puede conservar su fecha. Al guardar se llama a `updateTask()`.
- **Eliminar tareas**: cada tarjeta tiene un botón con el ícono de papelera (`delete-button`). Al tocarlo se lee el `data-task-id` de la tarjeta y un diálogo (`<dialog>`) pide confirmar; al aceptar se llaman `deleteTask()`, `save()` y `render()`. La tarea eliminada no vuelve al recargar.
- **Tareas guardadas**: sin cuenta, todo se conserva en `localStorage`. En la primera visita aparecen cinco tareas de ejemplo; si se borran, no vuelven.
- **Filtros** *Todas*, *Pendientes* y *Completadas*, un conteo de tareas hechas con rayitas como las que se hacen a mano y un mensaje cuando la lista queda vacía.
- **Selects personalizados**: estado y categoría usan `appearance: base-select`, con íconos en las opciones. En los navegadores que todavía no lo tienen, como Firefox, se ve el select del sistema con solo el texto.

### Cuentas

- **Iniciar sesión o crear una cuenta** desde el botón del encabezado. El diálogo pide nombre, correo, contraseña y su confirmación al crear la cuenta, y solo correo y contraseña al entrar. Con la sesión iniciada, el botón muestra tu nombre y permite cerrarla.
- **Dos modos de guardar**: los visitantes siguen usando `localStorage`, como en los sprints anteriores. Con una cuenta, cada acción (crear, completar, editar y eliminar) se envía a la API y las tareas se ven desde cualquier dispositivo.
- **Conexión con la API** (`js/api.js`): concentra las llamadas con `fetch` a la API de Spring Boot publicada en Render. Agrega el token JWT en el encabezado `Authorization`, guarda la sesión en `localStorage` y convierte las respuestas de error de la API (`ErrorResponse`) en mensajes junto a cada campo del formulario.
- **Subir las tareas del navegador**: al entrar, si hay tareas guardadas en `localStorage`, Escampa ofrece pasarlas a la cuenta de una vez.
- **Sin conexión o con la sesión vencida**: la página vuelve a las tareas del navegador y explica qué pasó. El servidor gratuito de Render se duerme si nadie lo usa: la primera petición puede tardar hasta un minuto, y la página lo avisa mientras espera.

### Ambiente

- **Escampa** (`js/cielo.js`): la ciudad se dibuja con edificios generados a partir de una semilla, así sale igual en cada visita. Cada tarea pendiente tiene su nube: más grande, oscura y con lluvia más tupida cuanto más alta es su prioridad, y con un brillo rosado si ya venció. Al completar una tarea su nube se va; cuando no queda ninguna, el cielo amanece.
- **Walkman** (`js/walkman.js`):
  - Sonidos de fondo de lluvia, tormenta, café y chimenea, y una lista de 6 canciones lo-fi con botón para pasar a la siguiente. Todos empiezan apagados; cada deslizador enciende su sonido y ajusta el volumen. Los deslizadores están en el panel que abre el botón **Sonido** del encabezado (un `popover` anclado al botón), que además dice qué está sonando.
  - Temporizador pomodoro de 25 minutos de enfoque y 5 de descanso, con una campanita al cambiar. Sus controles están en el cielo.
- **Tema claro y oscuro** (`js/tema.js`): la página sigue el tema del sistema. El botón del encabezado cambia al contrario y lo recuerda en `localStorage` con la clave `color-scheme`; si el elegido coincide con el del sistema, borra la preferencia y vuelve a seguirlo. El cambio es instantáneo y no parpadea al cargar. De día el cielo es una tarde gris de lluvia; de noche, la ciudad iluminada.
- **Fecha de hoy** en el encabezado.
- **Diseño adaptable**: desde 992 px el formulario y la lista van lado a lado. En tableta y celular, el temporizador, el sonido y el botón **Nueva tarea** pasan a una barra fija abajo, y el formulario sube desde abajo (offcanvas de Bootstrap). Con *reducir movimiento* activado en el sistema, la lluvia se detiene.

## Tecnologías

- HTML5, CSS3 y JavaScript
- `localStorage` para guardar las tareas sin cuenta, y `fetch` para hablar con la API
- Backend en su propio repositorio: Java 25, Spring Boot 4, PostgreSQL en Supabase, publicado en Render (ver [planificador-tareas-api](https://github.com/Jonathan-DLC/planificador-tareas-api))
- [Bootstrap 5.3](https://getbootstrap.com/) por CDN
- Íconos de [Lucide](https://lucide.dev/) (licencia ISC), copiados como sprite SVG al inicio de `index.html` para no cargar la librería completa
- Fuentes de Google Fonts: Atkinson Hyperlegible Next y Shantell Sans
- Git y GitHub, publicado en [GitHub Pages](https://pages.github.com/) y [Vercel](https://vercel.com/)

## Cómo ejecutarlo

No necesita instalar nada: Bootstrap y las fuentes se cargan desde internet.

1. Clona el repositorio:

   ```bash
   git clone https://github.com/Jonathan-DLC/planificador-tareas-web.git
   ```

2. Abre `index.html` con la extensión **Live Server** de VS Code (clic derecho → *Open with Live Server*). También funciona abriendo el archivo directo en el navegador, aunque algunos navegadores bloquean el audio en archivos locales, y las cuentas necesitan Live Server: la API solo acepta peticiones de `http://127.0.0.1:5500`, `http://localhost:5500`, GitHub Pages y Vercel.

Las cuentas usan la API publicada en Render, así que no hace falta correr el backend en tu equipo. Para correrlo de todas formas, sigue las instrucciones de su [repositorio](https://github.com/Jonathan-DLC/planificador-tareas-api) y cambia `API_URL` en `js/api.js` por `http://localhost:8080`.

## Avance por sprints

- [x] **Planificación**: repositorio en GitHub, tablero de Trello y diseño en Figma.
- [x] **Tarea 1**: estructura de la interfaz con Bootstrap (encabezado, formulario y lista).
- [x] **Tarea 2**: tarjeta de tarea con Card de Bootstrap, lista de tareas y cinco ejemplos.
- [x] **Tarea 3**: validación de las entradas del formulario con JavaScript y alerta de Bootstrap.
- [x] **Tarea 4**: clase `TaskManager` en `js/taskManager.js` y botón para marcar o desmarcar una tarea como completada.
- [x] **Tarea 5**: método `addTask()` con `currentId` y formulario conectado para registrar y mostrar tareas nuevas.
- [x] **Tarea 6**: botón Eliminar con `deleteTask()`, y tareas guardadas en `localStorage` con `save()` y dibujadas con `render()`.
- [x] **Tarea 7**: botón `done-button` con `getTaskById()` para cambiar el estado de una tarea a `DONE` y volver a dibujar la lista.
- [x] **Tarea 8**: `save()` y `load()` con las claves `tasks` y `currentId` de `localStorage`; las tareas, su estado y la numeración se conservan al recargar.
- [x] **Extras**: editar una tarea, confirmar antes de eliminar y no permitir fechas de entrega pasadas.
- [x] **Tarea final (Sprint 4)**: API REST con Spring Boot y PostgreSQL ([repositorio](https://github.com/Jonathan-DLC/planificador-tareas-api)), documentada con Swagger en lugar de Postman, con cuentas protegidas con JWT, CORS y conexión del frontend con `fetch`.

## Créditos de los sonidos

Todos los sonidos son de [Pixabay](https://pixabay.com/) y se usan bajo su licencia de contenido.

| Archivo | Sonido | Autor |
|---|---|---|
| `audio/lluvia.mp3` | [Calming Rain Loop](https://pixabay.com/sound-effects/nature-calming-rain-loop-398653/) | DRAGON-STUDIO |
| `audio/tormenta.mp3` | [Thunderstorm with Rain](https://pixabay.com/sound-effects/film-special-effects-thunderstorm-with-rain-516367/) | loswin23 |
| `audio/cafe.mp3` | [Ambience Coffee Shop 5](https://pixabay.com/sound-effects/city-ambience-coffee-shop-5-17059/) | freesound_community |
| `audio/chimenea.mp3` | [Fireplace Fire Crackling - Loop](https://pixabay.com/sound-effects/nature-fireplace-fire-crackling-loop-123930/) | SoundsForYou |
| `audio/lofi-1.mp3` | [Chill — Lamp Light](https://pixabay.com/music/lofi-chill-lamp-light-553405/) | Ornave |
| `audio/lofi-2.mp3` | [Lofi Study Rainy Night](https://pixabay.com/music/lofi-lofi-study-rainy-night-568166/) | alex-morgan |
| `audio/lofi-3.mp3` | [Chillhop Jazz Coffee Shop](https://pixabay.com/music/lofi-chillhop-jazz-coffee-shop-552792/) | alex-morgan |
| `audio/lofi-4.mp3` | [Lofi — Moon Light](https://pixabay.com/music/lofi-lofi-moon-light-553399/) | Ornave |
| `audio/lofi-5.mp3` | [Good Night - Lofi Cozy Chill Music](https://pixabay.com/music/beats-good-night-lofi-cozy-chill-music-160166/) | FASSounds |
| `audio/lofi-6.mp3` | [Ink & Rain (Zen Lofi)](https://pixabay.com/music/lofi-ink-amp-rain-zen-lofi-469329/) | Turning_Pages |

## Autor

Jonathan Lozano, proyecto individual del bootcamp Full Stack Java de Generation Colombia.
