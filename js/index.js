/* =========================================================
   ESCAMPA · Lógica de la página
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
// Completar y eliminar tareas
// ---------------------------------------------------------

const listaTareas = document.querySelector('#tasksList');
const filtroTodas = document.querySelector('#filtro-todas');
const filtroCompletadas = document.querySelector('#filtro-completadas');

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
  const botonEliminar = event.target.closest('.delete-button');

  if (botonHecha) {
    // La tarjeta (el elemento con data-task-id) está varios niveles arriba del botón
    const parentTask = botonHecha.closest('[data-task-id]');
    // dataset entrega el id como texto: se pasa a número para compararlo con task.id
    const taskId = Number(parentTask.dataset.taskId);
    const task = taskManager.getTaskById(taskId);

    // Funciona como interruptor: marca la tarea como DONE o la devuelve a PORHACER
    task.status = task.status === 'DONE' ? 'PORHACER' : 'DONE';
    taskManager.save();
    dibujarTareas();
    animarCambioDeEstado(taskId, task.status === 'DONE');
    console.log('Tarea actualizada:', task);
  }

  if (botonEliminar) {
    // La tarjeta (el elemento con data-task-id) está varios niveles arriba del botón
    const parentTask = botonEliminar.closest('[data-task-id]');
    // dataset entrega el id como texto: se pasa a número para compararlo con task.id
    const taskId = Number(parentTask.dataset.taskId);

    pedirConfirmacionParaEliminar(taskId);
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
// Validación del formulario
// ---------------------------------------------------------

// Campos del formulario
const newTaskForm = document.querySelector('#newTaskForm');
const newTaskNameInput = document.querySelector('#newTaskNameInput');
const newTaskDescriptionInput = document.querySelector('#newTaskDescriptionInput');
const newTaskDateInput = document.querySelector('#newTaskDateInput');
const newTaskStatusSelect = document.querySelector('#newTaskStatusSelect');
const newTaskCategorySelect = document.querySelector('#newTaskCategorySelect');

// El calendario no deja elegir días anteriores a hoy
newTaskDateInput.min = fechaDentroDe(0);

// Alertas
const newTaskErrorAlert = document.querySelector('#newTaskErrorAlert');
const newTaskErrorList = document.querySelector('#newTaskErrorList');
const newTaskSuccessAlert = document.querySelector('#newTaskSuccessAlert');

// Relaciona cada dato con su campo, para marcar en rojo el que tenga error
const camposPorDato = {
  nombre: newTaskNameInput,
  descripcion: newTaskDescriptionInput,
  fechaEntrega: newTaskDateInput,
  estado: newTaskStatusSelect
};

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

/**
 * Revisa los datos del formulario y devuelve si son válidos
 * junto con la lista de errores encontrados.
 */
function validFormFieldInput(data) {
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
  } else if (data.fechaEntrega < fechaDentroDe(0)) {
    errores.push({ dato: 'fechaEntrega', mensaje: 'La fecha de entrega no puede ser anterior a hoy.' });
  }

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
// sin completarlo) o si validFormFieldInput() lo marcó con .is-invalid al enviar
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

function marcarCampos(errores) {
  const datosConError = errores.map((error) => error.dato);

  for (const [dato, campo] of Object.entries(camposPorDato)) {
    campo.classList.toggle('is-invalid', datosConError.includes(dato));
  }

  // El mensaje del nombre y el de la fecha cambian según el error
  const errorNombre = errores.find((error) => error.dato === 'nombre');
  if (errorNombre) {
    document.querySelector('#error-nombre').textContent = errorNombre.mensaje;
  }

  const errorFecha = errores.find((error) => error.dato === 'fechaEntrega');
  if (errorFecha) {
    document.querySelector('#error-fecha').textContent = errorFecha.mensaje;
  }

  // Tras enviar no se anuncia: el foco va al primer campo con error y su mensaje se lee con él
  for (const campo of Object.values(camposPorDato)) {
    if (campo.classList.contains('is-invalid')) camposAnunciados.add(campo);
    sincronizarError(campo);
  }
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
  marcarCampos(errores);

  if (esValido) {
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
    console.log(taskManager.tasks);

    newTaskSuccessAlert.textContent = `Tarea agregada: ${tareaNueva.name}.`;
    newTaskSuccessAlert.classList.remove('d-none');

    // El formulario queda limpio para la siguiente tarea
    newTaskForm.reset();
    newTaskNameInput.focus();
  } else {
    mostrarErrores(errores);
    // Lleva el foco al primer campo con error para corregirlo directo
    camposPorDato[errores[0].dato].focus();
    console.log('Formulario con errores:', errores);
  }
});

// Al corregir un campo se quita su marca roja; la alerta se actualiza en el siguiente envío.
// Al salir de un campo sin completarlo, el navegador lo marca y aquí se anuncia el error
for (const campo of Object.values(camposPorDato)) {
  const evento = campo.tagName === 'SELECT' || campo.type === 'date' ? 'change' : 'input';
  sincronizarError(campo);

  campo.addEventListener(evento, () => {
    campo.classList.remove('is-invalid');
    sincronizarError(campo, evento === 'change');
    newTaskSuccessAlert.classList.add('d-none');
  });
  campo.addEventListener('blur', () => sincronizarError(campo, true));
}

// reset() quita :user-invalid después del evento reset: los campos se revisan un instante más tarde
newTaskForm.addEventListener('reset', () => {
  setTimeout(() => {
    Object.values(camposPorDato).forEach((campo) => sincronizarError(campo));

    // Chrome 156 no redibuja <selectedcontent> al reiniciar un select cuya opción por
    // defecto está deshabilitada ("Elige un estado"); asignar selectedIndex lo obliga
    for (const select of newTaskForm.querySelectorAll('select')) {
      select.selectedIndex = select.selectedIndex;
    }
  });
});
