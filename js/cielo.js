/* =========================================================
   ESCAMPA · Cielo
   Dibuja la ciudad una sola vez y una nube por tarea. Una tarea
   hecha despeja su nube; cuando no queda ninguna pendiente, el
   CSS hace amanecer (ver .pagina[data-listo] en styles.css).
   ========================================================= */

// Generador con semilla: la ciudad y la lluvia salen iguales en cada visita
function crearAleatorio(semilla) {
  let s = semilla;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function estiloEdificio(x, ancho, alto) {
  return `--x:${x.toFixed(2)};--ancho:${ancho.toFixed(2)};--alto:${alto.toFixed(0)}`;
}

// Capas del fondo: bloques lisos. A la izquierda, detrás del título, los edificios
// son más bajos para que se lea
function construirCapa(selector, semilla, { anchoMin, anchoMax, bajoMin, bajoMax, altoMin, altoMax, paso }) {
  const azar = crearAleatorio(semilla);
  const html = [];

  for (let x = -1; x < 101;) {
    const ancho = anchoMin + azar() * (anchoMax - anchoMin);
    const alto = x < 42 ? bajoMin + azar() * (bajoMax - bajoMin) : altoMin + azar() * (altoMax - altoMin);
    html.push(`<div class="edificio" style="${estiloEdificio(x, ancho, alto)}"></div>`);
    x += ancho + paso;
  }

  document.querySelector(selector).innerHTML = html.join('');
}

// Capa del frente: edificios con ventanas, algunos con tanque de agua, escalón o antena
function construirCapaCercana() {
  const azar = crearAleatorio(57);
  const html = [];

  for (let x = -0.5; x < 100.5;) {
    const ancho = 3.6 + azar() * 3.4;
    const alto = x < 42 ? 60 + azar() * 70 : 100 + azar() * 130;
    const tirada = azar();
    let tipo = '';
    if (tirada < 0.14 && ancho > 4.4) tipo = 'torre';
    else if (tirada < 0.3) tipo = 'escalon';
    else if (tirada < 0.4 && x > 42) tipo = 'antena';

    // Columnas y filas calculadas para 1440 px de ancho; en pantallas más chicas sobran y se recortan
    const columnas = Math.max(2, Math.floor((ancho * 14.4 - 12) / 12));
    const filas = Math.max(3, Math.floor((alto - 14) / 12));
    const densidad = 0.04 + azar() * 0.2;
    const ventanas = [];

    for (let k = 0; k < columnas * filas; k++) {
      const luz = azar();
      const clases = [luz < densidad && 'encendida', luz < 0.03 && 'alba', azar() < 0.8 && 'calida']
        .filter(Boolean)
        .join(' ');
      ventanas.push(`<span class="${clases}"></span>`);
    }

    html.push(`
      <div class="edificio${tipo ? ` edificio-${tipo}` : ''}" style="${estiloEdificio(x, ancho, alto)};--columnas:${columnas}">
        <div class="ventanas">${ventanas.join('')}</div>
        ${tipo === 'antena' ? '<span class="antena-luz"></span>' : ''}
      </div>`);
    x += ancho + 0.3;
  }

  document.querySelector('.ciudad-cerca').innerHTML = html.join('');
}

function construirCiudad() {
  construirCapa('.ciudad-lejos', 13, { anchoMin: 4.5, anchoMax: 9, bajoMin: 190, bajoMax: 290, altoMin: 220, altoMax: 340, paso: -0.8 });
  construirCapa('.ciudad-media', 77, { anchoMin: 3.6, anchoMax: 7.2, bajoMin: 110, bajoMax: 200, altoMin: 150, altoMax: 290, paso: -0.4 });
  construirCapaCercana();
}

// ---------------------------------------------------------
// Nubes
// ---------------------------------------------------------

// Lugar de las primeras nubes: x en % del ancho, y en px sobre un cielo de 640 px.
// Quedan a la derecha del título; las demás se reparten con una fórmula
const RANURAS = {
  1: [70, 120], 2: [80, 214], 3: [90, 120], 4: [66, 176], 5: [84, 128],
  6: [74, 104], 7: [90, 236], 8: [65, 252], 9: [78, 168], 10: [86, 262]
};

// Más prioridad, nube más grande y oscura, y lluvia más tupida y rápida
const NUBE = {
  baja: { gotas: 9, largo: [12, 18], velocidad: [0.95, 1.25], alto: 52 },
  media: { gotas: 14, largo: [16, 24], velocidad: [0.7, 0.95], alto: 64 },
  alta: { gotas: 20, largo: [20, 32], velocidad: [0.5, 0.68], alto: 78 }
};

function ranura(id) {
  return RANURAS[id] || [64 + (id * 17) % 28, 104 + (id * 53) % 160];
}

function crearNube(task) {
  const [x, y] = ranura(task.id);
  const config = NUBE[task.priority] || NUBE.media;
  const azar = crearAleatorio(task.id * 31 + task.priority.length * 7);

  const gotas = [];
  for (let i = 0; i < config.gotas; i++) {
    const largo = config.largo[0] + azar() * (config.largo[1] - config.largo[0]);
    const duracion = config.velocidad[0] + azar() * (config.velocidad[1] - config.velocidad[0]);
    gotas.push(`<span class="gota" style="--gx:${(azar() * 94 + 3).toFixed(1)}%;--gl:${largo.toFixed(0)};--gd:${duracion.toFixed(2)}s;--gr:${(-azar() * 1.6).toFixed(2)}s"></span>`);
  }

  const ondas = [0, 1, 2].map((i) => {
    const retraso = (-i * 0.6 - (task.id % 3) * 0.3).toFixed(1);
    return `<span class="onda" style="--ox:${0.05 + i * 0.22};--ob:${34 - i * 8};--ow:${28 + i * 6};--or:${retraso}s"></span>`;
  }).join('');

  const grupo = document.createElement('div');
  grupo.className = `nube-grupo nube-${task.priority}`;
  grupo.dataset.taskId = task.id;

  // En tableta y celular el título ocupa casi todo el ancho: con --x-angosto y --y-angosto
  // las nubes se reparten a lo ancho, en la franja de cielo que queda sobre él
  const xAngosto = 4 + ((x - 64) / 28) * 70;
  const yAngosto = 9 + ((y - 104) / 158) * 11;
  grupo.style.cssText = `--h:${config.alto};--x:${x};--y:${(y / 6.4).toFixed(1)};` +
    `--x-angosto:${xAngosto.toFixed(1)};--y-angosto:${yAngosto.toFixed(1)}`;

  grupo.innerHTML = `
    <div class="nube-lluvia">${gotas.join('')}</div>
    ${ondas}
    <div class="nube">
      <span class="nube-base"></span>
      <span class="nube-bola nube-bola-1"></span>
      <span class="nube-bola nube-bola-2"></span>
      <span class="nube-bola nube-bola-3"></span>
    </div>`;
  return grupo;
}

// Pone una nube por tarea, quita las de tareas borradas y despeja las de tareas hechas.
// Las nubes que ya están no se vuelven a crear, para que el cambio se anime
function actualizarNubes(tasks) {
  const contenedor = document.querySelector('.nubes');
  const ids = new Set(tasks.map((task) => String(task.id)));
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  for (const grupo of contenedor.querySelectorAll('.nube-grupo')) {
    if (!ids.has(grupo.dataset.taskId)) grupo.remove();
  }

  for (const task of tasks) {
    let grupo = contenedor.querySelector(`[data-task-id="${task.id}"]`);
    if (!grupo) {
      grupo = crearNube(task);
      contenedor.append(grupo);
    }

    const hecha = task.status === 'DONE';
    grupo.classList.toggle('nube-ida', hecha);
    grupo.classList.toggle('nube-vencida', !hecha && leerFecha(task.dueDate) < hoy);
  }
}

construirCiudad();
