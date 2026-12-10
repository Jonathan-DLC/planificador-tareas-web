/* =========================================================
   ESCAMPA · Lógica de la página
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
  taskManager.addTask('Diseñar el wireframe en Figma', 'Encabezado, formulario, lista de tareas y botones principales.', '2026-11-02', 'PORHACER', 'alta', 'trabajo');
  taskManager.addTask('Maquetar el layout con Bootstrap', 'Encabezado y dos columnas, formulario y lista, que se apilan en el celular.', '2026-11-03', 'PORHACER', 'alta', 'trabajo');
  taskManager.addTask('Crear la tarjeta de tarea', 'Card de Bootstrap con nombre, descripción, fecha de entrega y estado.', '2026-11-03', 'PORHACER', 'media', 'trabajo');
  taskManager.addTask('Validar el formulario', 'Nombre, descripción, fecha de entrega y estado obligatorios, con alerta de Bootstrap.', fechaDentroDe(2), 'PORHACER', 'media', 'trabajo');
  taskManager.addTask('Repasar Box Model y Flexbox', 'Volver al laboratorio práctico antes de seguir maquetando.', fechaDentroDe(-1), 'PORHACER', 'baja', 'estudio');

  // Las tres primeras ya están hechas
  [1, 2, 3].forEach((id) => {
    taskManager.getTaskById(id).status = 'DONE';
  });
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

taskManager.load();
// Sin la clave tasks es la primera visita: se cargan las tareas de ejemplo
if (localStorage.getItem('tasks') === null) {
  cargarTareasDeEjemplo();
}
dibujarTareas();
// Desde aquí la lista ya refleja lo guardado y el cielo puede escampar (ver styles.css)
document.body.dataset.listo = '';
console.log(taskManager.tasks);

// ---------------------------------------------------------
// Acciones de las tarjetas: completar, editar y eliminar
// ---------------------------------------------------------

const listaTareas = document.querySelector('#tasksList');
const filtroTodas = document.querySelector('#filtro-todas');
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
listaTareas.addEventListener('click', (event) => {
  // closest() encuentra el botón aunque el clic caiga sobre su ícono
  const botonHecha = event.target.closest('.done-button');
  const botonEditar = event.target.closest('.edit-button');
  const botonEliminar = event.target.closest('.delete-button');

  if (botonHecha) {
    const taskId = idDeLaTarjeta(botonHecha);
    const task = taskManager.getTaskById(taskId);

    // Funciona como interruptor: marca la tarea como DONE o la devuelve a PORHACER
    task.status = task.status === 'DONE' ? 'PORHACER' : 'DONE';
    taskManager.save();
    dibujarTareas();
    animarCambioDeEstado(taskId, task.status === 'DONE');
    console.log('Tarea actualizada:', task);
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
dialogoEliminar.addEventListener('close', () => {
  if (dialogoEliminar.returnValue === 'eliminar') {
    taskManager.deleteTask(tareaPorEliminar);
    taskManager.save();
    dibujarTareas();
    console.log('Tarea eliminada:', tareaPorEliminar, taskManager.tasks);

    // El botón que abrió el diálogo ya no existe: el foco pasa a la primera tarea
    listaTareas.querySelector('.done-button')?.focus();
  }
  tareaPorEliminar = null;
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

newTaskForm.addEventListener('submit', (evento) => {
  // Sin esto el navegador recargaría la página al enviar
  evento.preventDefault();

  const data = leerFormulario();
  console.log('Datos del formulario:', data);

  const { esValido, errores } = validFormFieldInput(data);
  marcarCampos(camposNuevaTarea, errores);

  if (!esValido) {
    mostrarErrores(errores);
    // Lleva el foco al primer campo con error para corregirlo directo
    camposNuevaTarea[errores[0].dato].focus();
    console.log('Formulario con errores:', errores);
    return;
  }

  ocultarErrores();

  // Solo con datos válidos se registra la tarea en TaskManager
  taskManager.addTask(
    data.nombre.trim(),
    data.descripcion.trim(),
    data.fechaEntrega,
    data.estado,
    data.prioridad,
    data.categoria
  );
  const tareaNueva = taskManager.tasks[taskManager.tasks.length - 1];
  taskManager.save();

  // Si está activo el filtro "Completadas", la tarea nueva (por hacer) quedaría oculta
  if (filtroCompletadas.checked) filtroTodas.checked = true;
  dibujarTareas();
  console.log('Tarea agregada:', tareaNueva);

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

editTaskForm.addEventListener('submit', (event) => {
  event.preventDefault();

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

  taskManager.updateTask(
    tareaEnEdicion,
    data.nombre.trim(),
    data.descripcion.trim(),
    data.fechaEntrega,
    data.prioridad,
    data.categoria
  );
  taskManager.save();
  dibujarTareas();
  console.log('Tarea editada:', taskManager.getTaskById(tareaEnEdicion));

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
