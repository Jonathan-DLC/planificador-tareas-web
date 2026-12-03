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

// Fecha de hoy en el encabezado, por ejemplo "Martes, 24 de noviembre"
const fechaHoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
document.querySelector('.barra-fecha').textContent = fechaHoy.charAt(0).toUpperCase() + fechaHoy.slice(1);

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

taskManager.load();
// Sin la clave tasks es la primera visita: se cargan las tareas de ejemplo
if (localStorage.getItem('tasks') === null) {
  cargarTareasDeEjemplo();
}
taskManager.render();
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
    taskManager.render();
    animarCambioDeEstado(taskId, task.status === 'DONE');
    console.log('Tarea actualizada:', task);
  }

  if (botonEliminar) {
    // La tarjeta (el elemento con data-task-id) está varios niveles arriba del botón
    const parentTask = botonEliminar.closest('[data-task-id]');
    // dataset entrega el id como texto: se pasa a número para compararlo con task.id
    const taskId = Number(parentTask.dataset.taskId);

    pedirConfirmacionParaEliminar(taskId, botonEliminar);
  }
});

// ---------------------------------------------------------
// Confirmar antes de eliminar
// ---------------------------------------------------------

// Un clic por error podría borrar una tarea: el modal pide confirmarlo antes
const modalEliminar = new bootstrap.Modal('#modalEliminar');
const modalEliminarNombre = document.querySelector('#modalEliminarNombre');
const confirmarEliminar = document.querySelector('#confirmarEliminar');
let tareaPorEliminar = null;
let botonQueAbrioElModal = null;

function pedirConfirmacionParaEliminar(taskId, boton) {
  tareaPorEliminar = taskId;
  botonQueAbrioElModal = boton;
  // textContent y no innerHTML: el nombre lo escribió el usuario
  modalEliminarNombre.textContent = taskManager.getTaskById(taskId).name;
  modalEliminar.show();
}

confirmarEliminar.addEventListener('click', () => {
  taskManager.deleteTask(tareaPorEliminar);
  taskManager.save();
  taskManager.render();
  console.log('Tarea eliminada:', tareaPorEliminar, taskManager.tasks);

  tareaPorEliminar = null;
  modalEliminar.hide();
});

// Al cerrar el modal, el foco vuelve a un lugar útil para quien usa el teclado:
// al botón Eliminar si se canceló, o a la primera tarea si se borró
document.querySelector('#modalEliminar').addEventListener('hidden.bs.modal', () => {
  if (botonQueAbrioElModal && botonQueAbrioElModal.isConnected) {
    botonQueAbrioElModal.focus();
  } else {
    listaTareas.querySelector('.done-button')?.focus();
  }
  botonQueAbrioElModal = null;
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

function marcarCampos(errores) {
  const datosConError = errores.map((error) => error.dato);

  for (const [dato, campo] of Object.entries(camposPorDato)) {
    const tieneError = datosConError.includes(dato);
    campo.classList.toggle('is-invalid', tieneError);
    campo.setAttribute('aria-invalid', tieneError);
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
    taskManager.render();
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

// Al corregir un campo se quita su marca roja; la alerta se actualiza en el siguiente envío
for (const campo of Object.values(camposPorDato)) {
  const evento = campo.tagName === 'SELECT' || campo.type === 'date' ? 'change' : 'input';
  campo.addEventListener(evento, () => {
    campo.classList.remove('is-invalid');
    campo.setAttribute('aria-invalid', false);
    newTaskSuccessAlert.classList.add('d-none');
  });
}
