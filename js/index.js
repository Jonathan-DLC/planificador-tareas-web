/* =========================================================
   ESCAMPA · Lógica de la página
   - Sprint 4, Tarea FINAL: cuentas. Sin sesión las tareas se guardan
     en localStorage como antes; con sesión van a la API (api.js) y
     quedan en la base de datos. Al entrar se pueden subir las del navegador.
   - Extra: editar una tarea en un diálogo y confirmar antes de eliminarla.
   - Sprint 3, Tareas 7 y 8: actualizar el estado a DONE con
     getTaskById(), y load() y render() al iniciar.
   - Sprint 2, Tarea 6: eliminar tareas y guardarlas en
     localStorage para que sigan ahí al recargar.
   - Sprint 2, Tarea 5: el formulario registra tareas con
     taskManager.addTask() y las muestra en el cuaderno.
   - Sprint 2, Tarea 4: instancia de TaskManager y botón para
     marcar o desmarcar una tarea como completada.
   - Sprint 1, Tarea 3: validación del formulario de nueva tarea
     con una alerta de Bootstrap que dice qué corregir.
   ========================================================= */

// TaskManager viene de taskManager.js, que se carga antes que este archivo
const taskManager = new TaskManager();

// Fecha de hoy en el encabezado: "Martes, 24 de noviembre", y en el celular "Mar, 24 nov"
function conMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const hoy = new Date();
document.querySelector('.fecha-larga').textContent = conMayuscula(hoy.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }));
document.querySelector('.fecha-corta').textContent = conMayuscula(hoy.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }));

// ---------------------------------------------------------
// Cargar las tareas guardadas
// ---------------------------------------------------------

// Fecha en formato "2026-11-30" a una cantidad de días de hoy
function fechaDentroDe(dias) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

// La primera visita no tiene nada guardado: se cargan cinco tareas de ejemplo.
// Si el usuario las borra, se guardan borradas y no vuelven a aparecer
function cargarTareasDeEjemplo() {
  taskManager.addTask('Diseñar el wireframe en Figma', 'Encabezado, formulario, lista de tareas y botones principales.', '2026-11-02', 'DONE', 'alta', 'trabajo');
  taskManager.addTask('Maquetar el layout con Bootstrap', 'Encabezado y dos columnas, formulario y lista, que se apilan en el celular.', '2026-11-03', 'DONE', 'alta', 'trabajo');
  taskManager.addTask('Crear la tarjeta de tarea', 'Card de Bootstrap con nombre, descripción, fecha de entrega y estado.', '2026-11-03', 'DONE', 'media', 'trabajo');
  taskManager.addTask('Repasar Box Model y Flexbox', 'Volver al laboratorio práctico antes de seguir maquetando.', fechaDentroDe(-1), 'PORHACER', 'baja', 'estudio');
  // Va de última para que quede arriba de la lista: es lo primero que ve un visitante
  taskManager.addTask('Te damos la bienvenida a Escampa', 'Cada tarea pendiente es una nube. Márcala con la casilla, edítala con el lápiz o bórrala. Crea una cuenta para guardar tus tareas en la nube.', '2026-12-31', 'PORHACER', 'media', 'personal');
  taskManager.save();
}

const resumenCielo = document.querySelector('.cielo-resumen');
const conteoTexto = document.querySelector('.conteo-texto');
const rayitas = document.querySelector('.rayitas');

// El texto bajo el título del cielo y el conteo de la lista
function actualizarResumen() {
  const total = taskManager.tasks.length;
  const hechas = taskManager.tasks.filter((task) => task.status === 'DONE').length;
  const pendientes = total - hechas;

  if (pendientes === 0) {
    resumenCielo.textContent = 'No quedan tareas pendientes por hoy.';
  } else if (pendientes === 1) {
    resumenCielo.textContent = 'Queda 1 tarea pendiente. Termínala y escampa.';
  } else {
    resumenCielo.textContent = `Quedan ${pendientes} tareas pendientes. Cada una que termines despeja su nube.`;
  }

  conteoTexto.textContent = `${hechas} de ${total} hechas`;
  // Una rayita por tarea hecha; desde la décima no se dibujan más para no desbordar el encabezado
  rayitas.innerHTML = '<span class="rayita"></span>'.repeat(Math.min(hechas, 10));
}

// Cada cambio en las tareas vuelve a dibujar la lista, las nubes y el conteo
function dibujarTareas() {
  taskManager.render();
  actualizarNubes(taskManager.tasks);
  actualizarResumen();
}

// true: las tareas vienen de la cuenta (API); false: de localStorage
let modoCuenta = false;

// Avisos sobre la cuenta y la conexión, en una región que los lectores de pantalla anuncian
const avisoCuenta = document.querySelector('#avisoCuenta');

function mostrarAviso(texto) {
  avisoCuenta.textContent = texto;
}

function ocultarAviso() {
  avisoCuenta.textContent = '';
}

// Un aviso de que algo salió bien se borra solo después de unos segundos
function mostrarAvisoBreve(texto) {
  mostrarAviso(texto);
  setTimeout(() => {
    if (avisoCuenta.textContent === texto) ocultarAviso();
  }, 8000);
}

// Las tareas de este navegador, como en los sprints anteriores
function cargarTareasLocales() {
  modoCuenta = false;
  taskManager.setTasks([]);
  taskManager.currentId = 0;
  taskManager.load();
  // Sin la clave tasks es la primera visita: se cargan las tareas de ejemplo
  if (localStorage.getItem('tasks') === null) {
    cargarTareasDeEjemplo();
  }
}

// Mientras llegan las tareas de la cuenta no se puede crear ni cambiar nada:
// modoCuenta todavía es false y el cambio se guardaría en este navegador y no en la cuenta
let cargandoCuenta = false;

function marcarCargandoCuenta(cargando) {
  cargandoCuenta = cargando;
  newTaskSubmitButton.disabled = cargando;
  listaTareas.inert = cargando;
  listaTareas.setAttribute('aria-busy', String(cargando));
}

// Las tareas de la cuenta. Si el servidor no responde, se muestran las del navegador
async function cargarTareasDeLaCuenta() {
  mostrarAviso('Cargando las tareas de tu cuenta… Si el servidor estaba dormido, puede tardar hasta un minuto.');
  marcarCargandoCuenta(true);
  try {
    taskManager.setTasks(await api.listarTareas());
    modoCuenta = true;
    ocultarAviso();
  } catch (error) {
    if (error.status === 401) {
      cerrarSesionVencida();
      return;
    }
    cargarTareasLocales();
    mostrarAviso('No se pudo conectar con tu cuenta. Mientras tanto ves las tareas de este navegador; recarga la página para intentarlo de nuevo.');
  } finally {
    marcarCargandoCuenta(false);
  }
}

async function iniciar() {
  if (sesion.leer()) {
    await cargarTareasDeLaCuenta();
  } else {
    cargarTareasLocales();
  }
  actualizarBotonSesion();
  dibujarTareas();
  // Desde aquí la lista ya refleja lo guardado y el cielo puede escampar (ver styles.css)
  document.body.dataset.listo = '';
}

// ---------------------------------------------------------
// Guardar los cambios: en la cuenta (API) o en este navegador (localStorage)
// ---------------------------------------------------------

async function guardarTareaNueva(datos) {
  if (modoCuenta) {
    const creada = await api.crearTarea(datos);
    taskManager.addSavedTask(creada);
    return creada;
  }

  taskManager.addTask(datos.name, datos.description, datos.dueDate, datos.status, datos.priority, datos.category);
  taskManager.save();
  return taskManager.tasks[taskManager.tasks.length - 1];
}

async function guardarEstado(taskId, status) {
  const task = taskManager.getTaskById(taskId);
  if (modoCuenta) {
    taskManager.replaceTask(await api.actualizarTarea(taskId, { ...task, status }));
    return;
  }

  task.status = status;
  taskManager.save();
}

async function guardarEdicion(taskId, datos) {
  if (modoCuenta) {
    const task = taskManager.getTaskById(taskId);
    taskManager.replaceTask(await api.actualizarTarea(taskId, { ...task, ...datos }));
    return;
  }

  taskManager.updateTask(taskId, datos.name, datos.description, datos.dueDate, datos.priority, datos.category);
  taskManager.save();
}

async function borrarTarea(taskId) {
  if (modoCuenta) {
    await api.eliminarTarea(taskId);
    taskManager.deleteTask(taskId);
    return;
  }

  taskManager.deleteTask(taskId);
  taskManager.save();
}

// Un error de la API fuera de un formulario: si la sesión venció se vuelve a las tareas
// del navegador; si no, se explica qué pasó
function manejarErrorDeApi(error) {
  if (error.status === 401) {
    cerrarSesionVencida();
    return;
  }
  mostrarAviso(error.message);
}

// ---------------------------------------------------------
// Acciones de las tarjetas: completar, editar y eliminar
// ---------------------------------------------------------

const listaTareas = document.querySelector('#tasksList');
const filtroTodas = document.querySelector('#filtro-todas');
const filtroPendientes = document.querySelector('#filtro-pendientes');
const filtroCompletadas = document.querySelector('#filtro-completadas');

// Devuelve el id de la tarea a la que pertenece un botón de su tarjeta
function idDeLaTarjeta(boton) {
  // La tarjeta (el elemento con data-task-id) está varios niveles arriba del botón
  const parentTask = boton.closest('[data-task-id]');
  // dataset entrega el id como texto: se pasa a número para compararlo con task.id
  return Number(parentTask.dataset.taskId);
}

// render() dibuja la tarjeta ya en su estado final, y así no se vería el tachado.
// Se le pone un instante el estado anterior y se vuelve al nuevo para que la transición se anime
function animarCambioDeEstado(taskId, hecha) {
  const tarjeta = listaTareas.querySelector(`[data-task-id="${taskId}"]`);
  tarjeta.classList.toggle('completada', !hecha);
  void tarjeta.offsetWidth; // obliga al navegador a aplicar el estado anterior antes del cambio
  tarjeta.classList.toggle('completada', hecha);

  // render() reemplazó el botón: se le devuelve el foco a quien usa el teclado
  tarjeta.querySelector('.done-button').focus();
}

// Un solo listener en la lista sirve para todas las tarjetas,
// también para las que se dibujan después con render()
listaTareas.addEventListener('click', async (event) => {
  // closest() encuentra el botón aunque el clic caiga sobre su ícono
  const botonHecha = event.target.closest('.done-button');
  const botonEditar = event.target.closest('.edit-button');
  const botonEliminar = event.target.closest('.delete-button');

  if (botonHecha) {
    const taskId = idDeLaTarjeta(botonHecha);
    const task = taskManager.getTaskById(taskId);

    // Funciona como interruptor: marca la tarea como DONE o la devuelve a PORHACER
    const nuevoEstado = task.status === 'DONE' ? 'PORHACER' : 'DONE';
    // Con cuenta, la API tarda un momento: el botón no acepta otro clic mientras tanto
    botonHecha.disabled = true;
    try {
      await guardarEstado(taskId, nuevoEstado);
    } catch (error) {
      botonHecha.disabled = false;
      manejarErrorDeApi(error);
      return;
    }

    dibujarTareas();
    animarCambioDeEstado(taskId, nuevoEstado === 'DONE');
  }

  if (botonEditar) {
    abrirEdicion(idDeLaTarjeta(botonEditar));
  }

  if (botonEliminar) {
    pedirConfirmacionParaEliminar(idDeLaTarjeta(botonEliminar));
  }
});

// ---------------------------------------------------------
// Confirmar antes de eliminar
// ---------------------------------------------------------

// Un clic por error podría borrar una tarea: el diálogo pide confirmarlo antes
const dialogoEliminar = document.querySelector('#dialogo-eliminar');
const dialogoEliminarNombre = document.querySelector('#dialogo-eliminar-nombre');
let tareaPorEliminar = null;

function pedirConfirmacionParaEliminar(taskId) {
  tareaPorEliminar = taskId;
  // textContent y no innerHTML: el nombre lo escribió el usuario
  dialogoEliminarNombre.textContent = taskManager.getTaskById(taskId).name;
  // returnValue conserva el botón de la vez anterior: se vacía para que cerrar con Esc cuente como cancelar
  dialogoEliminar.returnValue = '';
  dialogoEliminar.showModal();
}

// Al cancelar, el navegador devuelve el foco al botón Eliminar que abrió el diálogo
dialogoEliminar.addEventListener('close', async () => {
  const taskId = tareaPorEliminar;
  tareaPorEliminar = null;
  if (dialogoEliminar.returnValue !== 'eliminar') return;

  try {
    await borrarTarea(taskId);
  } catch (error) {
    manejarErrorDeApi(error);
    return;
  }
  dibujarTareas();

  // El botón que abrió el diálogo ya no existe: el foco pasa a la primera tarea
  listaTareas.querySelector('.done-button')?.focus();
});

// ---------------------------------------------------------
// Validación, compartida por Nueva tarea y Editar tarea
// ---------------------------------------------------------

// Reglas de los datos que tienen los dos formularios.
// fechaOriginal: al editar se acepta conservar la fecha que la tarea ya tenía, aunque haya pasado
function validarDatosTarea(data, fechaOriginal = '') {
  const errores = [];
  const nombre = data.nombre.trim();

  if (nombre === '') {
    errores.push({ dato: 'nombre', mensaje: 'Escribe el nombre de la tarea.' });
  } else if (nombre.length < 3) {
    errores.push({ dato: 'nombre', mensaje: 'El nombre necesita al menos 3 caracteres.' });
  }

  if (data.descripcion.trim() === '') {
    errores.push({ dato: 'descripcion', mensaje: 'Escribe una descripción.' });
  }

  // El atributo min solo limita el calendario: una fecha escrita a mano también se revisa aquí.
  // Las fechas "AAAA-MM-DD" se pueden comparar como texto
  if (data.fechaEntrega === '') {
    errores.push({ dato: 'fechaEntrega', mensaje: 'Elige la fecha de entrega.' });
  } else if (data.fechaEntrega < fechaDentroDe(0) && data.fechaEntrega !== fechaOriginal) {
    errores.push({ dato: 'fechaEntrega', mensaje: 'La fecha de entrega no puede ser anterior a hoy.' });
  }

  return errores;
}

/**
 * Revisa los datos del formulario Nueva tarea y devuelve si son válidos
 * junto con la lista de errores encontrados.
 */
function validFormFieldInput(data) {
  const errores = validarDatosTarea(data);

  if (data.estado === '') {
    errores.push({ dato: 'estado', mensaje: 'Elige el estado de la tarea.' });
  }

  return { esValido: errores.length === 0, errores };
}

// ---------------------------------------------------------
// Estado de error de cada campo para lectores de pantalla
// ---------------------------------------------------------

// El mensaje de error se enlaza con aria-describedby solo mientras se ve:
// un texto enlazado se lee aunque esté oculto
function enlazarError(campo, visible) {
  const idError = campo.dataset.error;
  const ids = (campo.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== idError);
  if (visible) ids.push(idError);

  if (ids.length) campo.setAttribute('aria-describedby', ids.join(' '));
  else campo.removeAttribute('aria-describedby');
}

// Una sola región polite para toda la página anuncia el error que aparece al salir de un campo
const avisoErrores = document.createElement('div');
avisoErrores.setAttribute('aria-live', 'polite');
avisoErrores.classList.add('visually-hidden');
document.body.append(avisoErrores);
const camposAnunciados = new WeakSet();
let campoAnunciado = null;
let temporizadorAviso;

function anunciarError(campo) {
  const etiqueta = campo.labels[0].textContent.trim();
  const mensaje = document.getElementById(campo.dataset.error).textContent.trim();
  clearTimeout(temporizadorAviso);
  avisoErrores.textContent = '';
  campoAnunciado = campo;
  // Espera a que el lector de pantalla termine de anunciar el campo que recibe el foco
  temporizadorAviso = setTimeout(() => {
    avisoErrores.textContent = `${etiqueta}: ${mensaje}`;
  }, 500);
}

// Un campo está en error si el navegador lo marca con :user-invalid (al salir de él
// sin completarlo) o si la validación lo marcó con .is-invalid al enviar
function sincronizarError(campo, anunciar = false) {
  const invalido = campo.matches(':user-invalid') || campo.classList.contains('is-invalid');
  campo.setAttribute('aria-invalid', invalido);
  enlazarError(campo, invalido);

  if (invalido) {
    if (anunciar && !camposAnunciados.has(campo)) {
      camposAnunciados.add(campo);
      anunciarError(campo);
    }
    return;
  }

  camposAnunciados.delete(campo);
  if (campoAnunciado === campo) {
    clearTimeout(temporizadorAviso);
    avisoErrores.textContent = '';
  }
}

// Marca en rojo los campos con error y escribe su mensaje debajo.
// campos relaciona cada dato con su input; el mensaje va en el elemento de su data-error
function marcarCampos(campos, errores) {
  for (const [dato, campo] of Object.entries(campos)) {
    const error = errores.find((item) => item.dato === dato);
    campo.classList.toggle('is-invalid', Boolean(error));
    if (error) document.getElementById(campo.dataset.error).textContent = error.mensaje;

    // Tras enviar no se anuncia: el foco va al primer campo con error y su mensaje se lee con él
    if (error) camposAnunciados.add(campo);
    sincronizarError(campo);
  }
}

// Al corregir un campo se le quita la marca roja; al salir de un campo sin completarlo,
// el navegador lo marca y aquí se anuncia el error
function vigilarCampos(campos, alCorregir) {
  for (const campo of Object.values(campos)) {
    const evento = campo.tagName === 'SELECT' || campo.type === 'date' ? 'change' : 'input';
    sincronizarError(campo);

    campo.addEventListener(evento, () => {
      campo.classList.remove('is-invalid');
      sincronizarError(campo, evento === 'change');
      if (alCorregir) alCorregir();
    });
    campo.addEventListener('blur', () => sincronizarError(campo, true));
  }
}

// Chrome 156 no redibuja <selectedcontent> al reiniciar un select cuya opción por
// defecto está deshabilitada ("Elige un estado"); asignar selectedIndex lo obliga
function redibujarSelects(formulario) {
  for (const select of formulario.querySelectorAll('select')) {
    select.selectedIndex = select.selectedIndex;
  }
}

// ---------------------------------------------------------
// Formulario Nueva tarea
// ---------------------------------------------------------

const newTaskForm = document.querySelector('#newTaskForm');
const newTaskNameInput = document.querySelector('#newTaskNameInput');
const newTaskDescriptionInput = document.querySelector('#newTaskDescriptionInput');
const newTaskDateInput = document.querySelector('#newTaskDateInput');
const newTaskStatusSelect = document.querySelector('#newTaskStatusSelect');
const newTaskCategorySelect = document.querySelector('#newTaskCategorySelect');

const newTaskErrorAlert = document.querySelector('#newTaskErrorAlert');
const newTaskErrorList = document.querySelector('#newTaskErrorList');
const newTaskSuccessAlert = document.querySelector('#newTaskSuccessAlert');

// Relaciona cada dato con su campo, para marcar en rojo el que tenga error
const camposNuevaTarea = {
  nombre: newTaskNameInput,
  descripcion: newTaskDescriptionInput,
  fechaEntrega: newTaskDateInput,
  estado: newTaskStatusSelect
};

// El calendario no deja elegir días anteriores a hoy
newTaskDateInput.min = fechaDentroDe(0);

function leerFormulario() {
  return {
    nombre: newTaskNameInput.value,
    descripcion: newTaskDescriptionInput.value,
    fechaEntrega: newTaskDateInput.value,
    estado: newTaskStatusSelect.value,
    categoria: newTaskCategorySelect.value,
    prioridad: newTaskForm.querySelector('input[name="prioridad"]:checked').value
  };
}

function mostrarErrores(errores) {
  newTaskErrorList.innerHTML = '';
  for (const error of errores) {
    const item = document.createElement('li');
    item.textContent = error.mensaje;
    newTaskErrorList.append(item);
  }

  newTaskSuccessAlert.classList.add('d-none');
  newTaskErrorAlert.classList.remove('d-none');
}

function ocultarErrores() {
  newTaskErrorAlert.classList.add('d-none');
  newTaskErrorList.innerHTML = '';
}

const newTaskSubmitButton = newTaskForm.querySelector('button[type="submit"]');

newTaskForm.addEventListener('submit', async (evento) => {
  // Sin esto el navegador recargaría la página al enviar
  evento.preventDefault();
  if (cargandoCuenta) return;

  const data = leerFormulario();

  const { esValido, errores } = validFormFieldInput(data);
  marcarCampos(camposNuevaTarea, errores);

  if (!esValido) {
    mostrarErrores(errores);
    // Lleva el foco al primer campo con error para corregirlo directo
    camposNuevaTarea[errores[0].dato].focus();
    return;
  }

  ocultarErrores();

  // Solo con datos válidos se registra la tarea: en TaskManager y localStorage, o en la cuenta
  let tareaNueva;
  newTaskSubmitButton.disabled = true;
  try {
    tareaNueva = await guardarTareaNueva({
      name: data.nombre.trim(),
      description: data.descripcion.trim(),
      dueDate: data.fechaEntrega,
      status: data.estado,
      priority: data.prioridad,
      category: data.categoria
    });
  } catch (error) {
    if (error.status === 400) {
      // La API repite las validaciones: sus mensajes se muestran como los del formulario
      const erroresApi = erroresDeFormulario(error);
      marcarCampos(camposNuevaTarea, erroresApi);
      mostrarErrores(erroresApi);
    } else {
      manejarErrorDeApi(error);
    }
    return;
  } finally {
    newTaskSubmitButton.disabled = false;
  }

  // Si el filtro activo ocultaría la tarea nueva, se vuelve a "Todas" para que se vea
  const nuevaHecha = tareaNueva.status === 'DONE';
  if ((nuevaHecha && filtroPendientes.checked) || (!nuevaHecha && filtroCompletadas.checked)) {
    filtroTodas.checked = true;
  }
  dibujarTareas();

  newTaskSuccessAlert.textContent = `Tarea agregada: ${tareaNueva.name}.`;
  newTaskSuccessAlert.classList.remove('d-none');

  // El formulario queda limpio para la siguiente tarea
  newTaskForm.reset();
  newTaskNameInput.focus();
});

vigilarCampos(camposNuevaTarea, () => newTaskSuccessAlert.classList.add('d-none'));

// reset() quita :user-invalid después del evento reset: los campos se revisan un instante más tarde
newTaskForm.addEventListener('reset', () => {
  setTimeout(() => {
    Object.values(camposNuevaTarea).forEach((campo) => sincronizarError(campo));
    redibujarSelects(newTaskForm);
  });
});

// ---------------------------------------------------------
// Editar una tarea
// ---------------------------------------------------------

const dialogoEditar = document.querySelector('#dialogo-editar');
const editTaskForm = document.querySelector('#editTaskForm');
const editTaskNameInput = document.querySelector('#editTaskNameInput');
const editTaskDescriptionInput = document.querySelector('#editTaskDescriptionInput');
const editTaskDateInput = document.querySelector('#editTaskDateInput');
const editTaskCategorySelect = document.querySelector('#editTaskCategorySelect');

const camposEditarTarea = {
  nombre: editTaskNameInput,
  descripcion: editTaskDescriptionInput,
  fechaEntrega: editTaskDateInput
};

let tareaEnEdicion = null;

// Llena el formulario con los datos actuales de la tarea y abre el diálogo
function abrirEdicion(taskId) {
  const task = taskManager.getTaskById(taskId);
  tareaEnEdicion = taskId;

  // reset() borra las marcas rojas y el :user-invalid que hayan quedado de una edición anterior
  editTaskForm.reset();
  marcarCampos(camposEditarTarea, []);
  editTaskErrorAlert.classList.add('d-none');

  editTaskNameInput.value = task.name;
  editTaskDescriptionInput.value = task.description;
  editTaskDateInput.value = task.dueDate;
  // Una tarea vencida puede conservar su fecha; por eso el mínimo del calendario baja hasta ella
  editTaskDateInput.min = task.dueDate < fechaDentroDe(0) ? task.dueDate : fechaDentroDe(0);
  editTaskCategorySelect.value = task.category;
  editTaskForm.querySelector(`input[name="editPrioridad"][value="${task.priority}"]`).checked = true;
  redibujarSelects(editTaskForm);

  dialogoEditar.showModal();
}

const editTaskErrorAlert = document.querySelector('#editTaskErrorAlert');
const editTaskSubmitButton = editTaskForm.querySelector('button[type="submit"]');

editTaskForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  editTaskErrorAlert.classList.add('d-none');

  const task = taskManager.getTaskById(tareaEnEdicion);
  const data = {
    nombre: editTaskNameInput.value,
    descripcion: editTaskDescriptionInput.value,
    fechaEntrega: editTaskDateInput.value,
    categoria: editTaskCategorySelect.value,
    prioridad: editTaskForm.querySelector('input[name="editPrioridad"]:checked').value
  };

  const errores = validarDatosTarea(data, task.dueDate);
  marcarCampos(camposEditarTarea, errores);

  if (errores.length > 0) {
    camposEditarTarea[errores[0].dato].focus();
    return;
  }

  editTaskSubmitButton.disabled = true;
  try {
    await guardarEdicion(tareaEnEdicion, {
      name: data.nombre.trim(),
      description: data.descripcion.trim(),
      dueDate: data.fechaEntrega,
      priority: data.prioridad,
      category: data.categoria
    });
  } catch (error) {
    if (error.status === 401) {
      dialogoEditar.close();
      manejarErrorDeApi(error);
      return;
    }
    // El diálogo sigue abierto con lo escrito, para no perder los cambios
    const erroresApi = erroresDeFormulario(error);
    marcarCampos(camposEditarTarea, erroresApi);
    editTaskErrorAlert.textContent = erroresApi.map((item) => item.mensaje).join(' ');
    editTaskErrorAlert.classList.remove('d-none');
    return;
  } finally {
    editTaskSubmitButton.disabled = false;
  }
  dibujarTareas();

  dialogoEditar.close('guardar');
});

document.querySelector('#cancelarEditar').addEventListener('click', () => dialogoEditar.close());

vigilarCampos(camposEditarTarea);

// Al cancelar (botón o Esc), el navegador devuelve el foco al botón Editar.
// Al guardar, render() reemplazó ese botón: se busca el nuevo por el id de la tarea
dialogoEditar.addEventListener('close', () => {
  if (dialogoEditar.returnValue === 'guardar') {
    listaTareas.querySelector(`[data-task-id="${tareaEnEdicion}"] .edit-button`)?.focus();
  }
  dialogoEditar.returnValue = '';
  tareaEnEdicion = null;
});

// ---------------------------------------------------------
// Cuenta: entrar, crear una cuenta y cerrar sesión
// ---------------------------------------------------------

const botonSesion = document.querySelector('#botonSesion');
const botonSesionTexto = document.querySelector('.boton-sesion-texto');

// Sin sesión dice "Iniciar sesión"; con sesión muestra el nombre y abre el diálogo de la cuenta
function actualizarBotonSesion() {
  const sesionActual = sesion.leer();
  botonSesionTexto.textContent = sesionActual ? sesionActual.usuario.nombre : 'Iniciar sesión';
  botonSesion.setAttribute('aria-label', sesionActual ? `Tu cuenta: ${sesionActual.usuario.nombre}` : 'Iniciar sesión');
}

botonSesion.addEventListener('click', () => {
  if (sesion.leer()) abrirCuenta();
  else abrirSesion('entrar');
});

// La sesión venció o el token ya no sirve: se vuelve a las tareas del navegador
function cerrarSesionVencida() {
  sesion.cerrar();
  cargarTareasLocales();
  actualizarBotonSesion();
  dibujarTareas();
  mostrarAviso('Tu sesión venció. Inicia sesión de nuevo para ver las tareas de tu cuenta.');
}

// Diálogo para entrar o crear una cuenta: es el mismo formulario, con el campo nombre solo al crearla
const dialogoSesion = document.querySelector('#dialogo-sesion');
const dialogoSesionTitulo = document.querySelector('#dialogo-sesion-titulo');
const sesionForm = document.querySelector('#sesionForm');
const sesionCampoNombre = document.querySelector('#sesionCampoNombre');
const sesionNombreInput = document.querySelector('#sesionNombreInput');
const sesionEmailInput = document.querySelector('#sesionEmailInput');
const sesionClaveInput = document.querySelector('#sesionClaveInput');
const sesionCampoConfirmar = document.querySelector('#sesionCampoConfirmar');
const sesionConfirmarInput = document.querySelector('#sesionConfirmarInput');
const sesionAyudaClave = document.querySelector('#sesion-ayuda-clave');
const sesionErrorAlert = document.querySelector('#sesionErrorAlert');
const sesionEsperaAlert = document.querySelector('#sesionEsperaAlert');
const sesionSubmitButton = document.querySelector('#enviarSesion');
const sesionPregunta = document.querySelector('#sesionPregunta');
const cambiarModoSesion = document.querySelector('#cambiarModoSesion');

const camposSesion = {
  nombre: sesionNombreInput,
  email: sesionEmailInput,
  clave: sesionClaveInput,
  confirmar: sesionConfirmarInput
};

let modoSesion = 'entrar';

function prepararModoSesion(modo) {
  modoSesion = modo;
  const crear = modo === 'crear';

  dialogoSesionTitulo.textContent = crear ? 'Crear una cuenta' : 'Iniciar sesión';
  sesionCampoNombre.hidden = !crear;
  sesionNombreInput.required = crear;
  sesionAyudaClave.hidden = !crear;
  sesionCampoConfirmar.hidden = !crear;
  sesionConfirmarInput.required = crear;
  sesionClaveInput.autocomplete = crear ? 'new-password' : 'current-password';
  sesionSubmitButton.textContent = crear ? 'Crear cuenta' : 'Entrar';
  sesionPregunta.textContent = crear ? '¿Ya tienes cuenta?' : '¿Todavía no tienes cuenta?';
  cambiarModoSesion.textContent = crear ? 'Inicia sesión' : 'Crea una';

  marcarCampos(camposSesion, []);
  sesionErrorAlert.classList.add('d-none');
}

function abrirSesion(modo) {
  sesionForm.reset();
  prepararModoSesion(modo);
  dialogoSesion.showModal();
}

cambiarModoSesion.addEventListener('click', () => {
  prepararModoSesion(modoSesion === 'crear' ? 'entrar' : 'crear');
  (modoSesion === 'crear' ? sesionNombreInput : sesionEmailInput).focus();
});

document.querySelector('#cancelarSesion').addEventListener('click', () => dialogoSesion.close());

function validarSesion(data) {
  const errores = [];

  if (modoSesion === 'crear' && data.nombre.trim().length < 2) {
    errores.push({ dato: 'nombre', mensaje: 'Escribe tu nombre, de al menos 2 caracteres.' });
  }
  if (!sesionEmailInput.checkValidity() || data.email.trim() === '') {
    errores.push({ dato: 'email', mensaje: 'Escribe un correo válido, como nombre@correo.com.' });
  }
  if (data.clave === '') {
    errores.push({ dato: 'clave', mensaje: 'Escribe tu contraseña.' });
  } else if (modoSesion === 'crear' && data.clave.length < 8) {
    errores.push({ dato: 'clave', mensaje: 'La contraseña necesita al menos 8 caracteres.' });
  }
  if (modoSesion === 'crear' && data.confirmar !== data.clave) {
    errores.push({ dato: 'confirmar', mensaje: data.confirmar === '' ? 'Escribe de nuevo la contraseña.' : 'Las contraseñas no coinciden.' });
  }

  return errores;
}

sesionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  sesionErrorAlert.classList.add('d-none');

  const data = {
    nombre: sesionNombreInput.value,
    email: sesionEmailInput.value,
    clave: sesionClaveInput.value,
    confirmar: sesionConfirmarInput.value
  };

  const errores = validarSesion(data);
  marcarCampos(camposSesion, errores);
  if (errores.length > 0) {
    camposSesion[errores[0].dato].focus();
    return;
  }

  const textoDelBoton = sesionSubmitButton.textContent;
  sesionSubmitButton.textContent = modoSesion === 'crear' ? 'Creando cuenta…' : 'Entrando…';
  sesionSubmitButton.disabled = true;
  sesionEsperaAlert.classList.remove('d-none');
  let respuesta;
  try {
    respuesta = modoSesion === 'crear'
      ? await api.registrar(data.nombre.trim(), data.email.trim(), data.clave)
      : await api.iniciarSesion(data.email.trim(), data.clave);
  } catch (error) {
    // Los campos de la API se llaman igual que los del formulario: nombre, email y clave
    const erroresApi = Object.entries(error.campos).map(([dato, mensaje]) => ({ dato, mensaje }));
    marcarCampos(camposSesion, erroresApi);
    sesionErrorAlert.textContent = erroresApi.length > 0 ? erroresApi.map((item) => item.mensaje).join(' ') : error.message;
    sesionErrorAlert.classList.remove('d-none');
    return;
  } finally {
    sesionSubmitButton.textContent = textoDelBoton;
    sesionSubmitButton.disabled = false;
    sesionEsperaAlert.classList.add('d-none');
  }

  sesion.guardar(respuesta);
  dialogoSesion.close();

  await cargarTareasDeLaCuenta();
  actualizarBotonSesion();
  dibujarTareas();
  if (modoCuenta) ofrecerImportar();
});

vigilarCampos(camposSesion, () => sesionErrorAlert.classList.add('d-none'));

// Diálogo de la cuenta, con el botón para cerrar sesión
const dialogoCuenta = document.querySelector('#dialogo-cuenta');

function abrirCuenta() {
  const { usuario } = sesion.leer();
  document.querySelector('#cuentaNombre').textContent = usuario.nombre;
  document.querySelector('#cuentaEmail').textContent = usuario.email;
  dialogoCuenta.returnValue = '';
  dialogoCuenta.showModal();
}

dialogoCuenta.addEventListener('close', () => {
  if (dialogoCuenta.returnValue !== 'salir') return;

  sesion.cerrar();
  cargarTareasLocales();
  actualizarBotonSesion();
  dibujarTareas();
  mostrarAviso('Cerraste sesión. Ahora ves las tareas guardadas en este navegador.');
  botonSesion.focus();
});

// ---------------------------------------------------------
// Subir a la cuenta las tareas que estaban en el navegador
// ---------------------------------------------------------

const dialogoImportar = document.querySelector('#dialogo-importar');

function tareasDelNavegador() {
  try {
    return JSON.parse(localStorage.getItem('tasks')) ?? [];
  } catch {
    return [];
  }
}

function ofrecerImportar() {
  const cantidad = tareasDelNavegador().length;
  if (cantidad === 0) return;

  document.querySelector('#importarCantidad').textContent = cantidad === 1 ? '1 tarea' : `${cantidad} tareas`;
  dialogoImportar.returnValue = '';
  dialogoImportar.showModal();
}

dialogoImportar.addEventListener('close', async () => {
  if (dialogoImportar.returnValue !== 'subir') return;

  const locales = tareasDelNavegador();
  mostrarAviso(`Subiendo ${locales.length} tareas a tu cuenta…`);
  try {
    const importadas = await api.importarTareas(locales);
    taskManager.setTasks([...taskManager.tasks, ...importadas]);
  } catch (error) {
    manejarErrorDeApi(error);
    return;
  }

  // Ya están en la cuenta: se vacían en el navegador para no subirlas dos veces
  localStorage.setItem('tasks', '[]');
  dibujarTareas();
  mostrarAvisoBreve(`Listo: ${locales.length === 1 ? 'se subió 1 tarea' : `se subieron ${locales.length} tareas`} a tu cuenta.`);
});

iniciar();
