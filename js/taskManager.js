/* =========================================================
   ESCAMPA · TaskManager
   La clase que guarda las tareas de la aplicación.
   - Sprint 2, Tarea 4: colección de tareas vacía.
   - Sprint 2, Tarea 5: contador currentId y método addTask().
   - Sprint 2, Tarea 6: deleteTask(), save() y load() con
     localStorage, y render() para dibujar las tarjetas.
   - Sprint 3, Tarea 7: getTaskById() para actualizar el estado
     de una tarea a DONE.
   - Sprint 3, Tarea 8: save() y load() con las claves tasks y
     currentId de localStorage.
   - Extra: updateTask() para editar los datos de una tarea.
   - Sprint 4, Tarea FINAL: setTasks(), addSavedTask() y replaceTask()
     para el modo cuenta, donde las tareas vienen de la API
     y es la base de datos la que les pone el id.
   ========================================================= */

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const TEXTO_PRIORIDAD = { baja: 'Baja', media: 'Media', alta: 'Alta' };
const TEXTO_CATEGORIA = { trabajo: 'Trabajo', estudio: 'Estudio', personal: 'Personal' };

// El nombre y la descripción los escribe el usuario: se escapan para que
// un texto como "<b>" se vea tal cual y no se interprete como HTML
function escaparHtml(texto) {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// El input date entrega "2026-11-30"; se arma la fecha local para que no se corra un día por la zona horaria
function leerFecha(textoFecha) {
  const [anio, mes, dia] = textoFecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

function textoRelativo(fecha) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dias = Math.round((fecha - hoy) / 86400000);

  if (dias === 0) return { texto: '(vence hoy)', clase: 'entrega-hoy' };
  if (dias === 1) return { texto: '(mañana)', clase: '' };
  if (dias > 1) return { texto: `(en ${dias} días)`, clase: '' };
  if (dias === -1) return { texto: '(venció ayer)', clase: 'entrega-atrasada' };
  return { texto: `(venció hace ${-dias} días)`, clase: 'entrega-atrasada' };
}

// Ícono de Lucide tomado del sprite que está al inicio de index.html
function icono(nombre) {
  return `<svg class="icono" aria-hidden="true"><use href="#i-${nombre}"></use></svg>`;
}

// Devuelve el HTML de la tarjeta de una tarea. data-task-id guarda su id
// para que los botones Mark As Done y Eliminar sepan sobre qué tarea actuar
function createTaskHtml(id, name, description, dueDate, status, priority, category) {
  const hecha = status === 'DONE';
  const nombre = escaparHtml(name);
  const fecha = leerFecha(dueDate);
  const relativo = textoRelativo(fecha);
  // Una tarea hecha ya no "vence": solo se muestra su fecha. Una atrasada lleva el ícono de alerta
  let textoRelativoHtml = '';
  if (!hecha && relativo.clase === 'entrega-atrasada') {
    textoRelativoHtml = `<span class="entrega-atrasada">${icono('triangle-alert')}${relativo.texto}</span>`;
  } else if (!hecha) {
    textoRelativoHtml = `<span class="${relativo.clase}">${relativo.texto}</span>`;
  }

  return `
    <li class="card tarea${hecha ? ' completada' : ''}" data-task-id="${id}">
      <div class="card-body tarea-cuerpo">
        <button class="btn-completar done-button" type="button" aria-pressed="${hecha}" aria-label="${hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${nombre}">
          <span class="casilla">${icono('check')}</span>
          <span class="visually-hidden">Mark As Done</span>
        </button>
        <div class="tarea-contenido">
          <h3 class="card-title tarea-titulo"><span>${nombre}</span></h3>
          <p class="card-text tarea-desc">${escaparHtml(description)}</p>
          <div class="tarea-etiquetas">
            <span class="badge estado"><span class="estado-pendiente">Por hacer</span><span class="estado-completada">Completada</span></span>
            <span class="prioridad prioridad-${priority}">${TEXTO_PRIORIDAD[priority]}</span>
            <span class="categoria">${TEXTO_CATEGORIA[category]}</span>
            <span class="tarea-entrega">${icono('calendar')}<span class="visually-hidden">Entrega:</span>
              <time datetime="${dueDate}">${fecha.getDate()} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}</time>${textoRelativoHtml}</span>
          </div>
        </div>
        <div class="tarea-acciones">
          <button class="edit-button btn-tarea btn-editar" type="button" aria-label="Editar: ${nombre}">
            ${icono('pencil')}
          </button>
          <button class="delete-button btn-tarea btn-eliminar" type="button" aria-label="Eliminar: ${nombre}">
            ${icono('trash-2')}
          </button>
        </div>
      </div>
    </li>`;
}

class TaskManager {
  constructor(currentId = 0) {
    this.tasks = [];
    this.currentId = currentId;
  }

  // priority y category son opcionales: los usa la tarjeta del cuaderno
  addTask(name, description, dueDate, status, priority = 'media', category = 'trabajo') {
    // El id sube antes de crear la tarea para que la primera sea la 1
    this.currentId++;

    // Por regla de la actividad, toda tarea nueva empieza en PORHACER
    // aunque llegue otro status; se completa después con el botón de la tarjeta
    this.tasks.push({
      id: this.currentId,
      name: name,
      description: description,
      dueDate: dueDate,
      status: 'PORHACER',
      priority: priority,
      category: category
    });
  }

  // Conserva todas las tareas menos la del id recibido
  deleteTask(taskId) {
    const newTasks = [];

    for (let task of this.tasks) {
      if (task.id !== taskId) {
        newTasks.push(task);
      }
    }

    this.tasks = newTasks;
  }

  // Busca una tarea por su id; devuelve undefined si no existe
  getTaskById(taskId) {
    let foundTask;

    for (let task of this.tasks) {
      if (task.id === taskId) {
        foundTask = task;
      }
    }

    return foundTask;
  }

  // Cambia los datos de una tarea. El estado no se toca aquí:
  // se cambia con el botón Mark As Done de la tarjeta
  updateTask(taskId, name, description, dueDate, priority, category) {
    const task = this.getTaskById(taskId);
    if (!task) return;

    task.name = name;
    task.description = description;
    task.dueDate = dueDate;
    task.priority = priority;
    task.category = category;
  }

  // Modo cuenta: reemplaza todas las tareas por las que devolvió la API
  setTasks(tasks) {
    this.tasks = tasks;
  }

  // Modo cuenta: agrega una tarea que ya viene guardada, con el id que le dio la base de datos
  addSavedTask(task) {
    this.tasks.push(task);
  }

  // Modo cuenta: cambia una tarea por la versión que devolvió la API después de editarla
  replaceTask(updatedTask) {
    this.tasks = this.tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task));
  }

  // localStorage solo guarda texto: las tareas se convierten a JSON
  // y el contador a String antes de guardarlos
  save() {
    const tasksJson = JSON.stringify(this.tasks);
    localStorage.setItem('tasks', tasksJson);

    const currentId = String(this.currentId);
    localStorage.setItem('currentId', currentId);
  }

  // Recupera las tareas y el contador guardados, si existen
  load() {
    // Hasta la Tarea 7 las claves tenían el prefijo escampa-: se pasan una vez a las nuevas
    if (localStorage.getItem('escampa-tasks') !== null) {
      localStorage.setItem('tasks', localStorage.getItem('escampa-tasks'));
      localStorage.setItem('currentId', localStorage.getItem('escampa-currentId') || '0');
      localStorage.removeItem('escampa-tasks');
      localStorage.removeItem('escampa-currentId');
    }

    const tasksJson = localStorage.getItem('tasks');

    if (tasksJson) {
      this.tasks = JSON.parse(tasksJson);
    }

    const currentId = localStorage.getItem('currentId');

    if (currentId) {
      this.currentId = Number(currentId);
    }

    // Antes de la Tarea 7 una tarea hecha se guardaba como COMPLETADA
    for (let task of this.tasks) {
      if (task.status === 'COMPLETADA') task.status = 'DONE';
    }
  }

  // Dibuja todas las tareas en la lista, la más reciente arriba
  render() {
    const tasksHtmlList = [];

    for (let task of this.tasks) {
      tasksHtmlList.unshift(createTaskHtml(task.id, task.name, task.description, task.dueDate, task.status, task.priority, task.category));
    }

    document.querySelector('#tasksList').innerHTML = tasksHtmlList.join('');
  }
}
