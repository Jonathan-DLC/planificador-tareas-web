/* =========================================================
   ESCAMPA · Conexión con la API (Sprint 4, Tarea FINAL)
   - Un solo lugar para llamar con fetch a la API de Spring Boot
     publicada en Render (https://escampa-api.onrender.com).
   - Guarda la sesión (el token JWT) en localStorage.
   - Traduce las tareas entre el formato del frontend
     (prioridad y categoría en minúscula) y el de la API (en mayúscula).
   ========================================================= */

const API_URL = 'https://escampa-api.onrender.com';
const CLAVE_SESION = 'escampa-sesion';
// En el plan gratis de Render el servidor se duerme: la primera petición puede tardar casi un minuto
const ESPERA_MAXIMA_MS = 90000;

// Error de la API con su código HTTP, el mensaje y, si los hay, los errores de cada campo
class ErrorDeApi extends Error {
  constructor(status, mensaje, campos = {}) {
    super(mensaje);
    this.status = status;
    this.campos = campos;
  }
}

// ---------------------------------------------------------
// Sesión: { token, expiraEn, usuario: { id, nombre, email } }
// ---------------------------------------------------------

const sesion = {
  leer() {
    try {
      const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION));
      // Un token vencido ya no sirve: es como no tener sesión
      if (guardada && new Date(guardada.expiraEn) > new Date()) return guardada;
    } catch {
      // Si lo guardado no es JSON válido, se descarta
    }
    localStorage.removeItem(CLAVE_SESION);
    return null;
  },

  guardar(respuestaDeLogin) {
    localStorage.setItem(CLAVE_SESION, JSON.stringify(respuestaDeLogin));
  },

  cerrar() {
    localStorage.removeItem(CLAVE_SESION);
  }
};

// ---------------------------------------------------------
// fetch con el token, el tiempo de espera y los errores de la API
// ---------------------------------------------------------

async function pedirApi(metodo, ruta, cuerpo) {
  const encabezados = {};
  if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';

  const sesionActual = sesion.leer();
  if (sesionActual) encabezados.Authorization = `Bearer ${sesionActual.token}`;

  let respuesta;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method: metodo,
      headers: encabezados,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS)
    });
  } catch {
    // Sin internet, servidor caído o se agotó la espera
    throw new ErrorDeApi(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
  }

  // 204 No Content (eliminar) no trae cuerpo
  if (respuesta.status === 204) return null;

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // La API responde los errores con ErrorResponse: { status, mensaje, campos }
    throw new ErrorDeApi(respuesta.status, datos?.mensaje ?? 'Algo salió mal en el servidor.', datos?.campos ?? {});
  }
  return datos;
}

// ---------------------------------------------------------
// Tareas: la API usa BAJA/MEDIA/ALTA y TRABAJO/ESTUDIO/PERSONAL
// ---------------------------------------------------------

function tareaDesdeApi(tarea) {
  return {
    id: tarea.id,
    name: tarea.name,
    description: tarea.description,
    dueDate: tarea.dueDate,
    status: tarea.status,
    priority: tarea.priority.toLowerCase(),
    category: tarea.category.toLowerCase()
  };
}

function tareaParaApi(tarea) {
  return {
    name: tarea.name,
    description: tarea.description,
    dueDate: tarea.dueDate,
    status: tarea.status,
    priority: tarea.priority.toUpperCase(),
    category: tarea.category.toUpperCase()
  };
}

// Los nombres de los campos de la API a los datos de los formularios de index.js
const CAMPO_DEL_FORMULARIO = { name: 'nombre', description: 'descripcion', dueDate: 'fechaEntrega' };

// Convierte los campos de un ErrorDeApi a la lista de errores que usan marcarCampos() y mostrarErrores()
function erroresDeFormulario(error) {
  const errores = Object.entries(error.campos)
    .filter(([campo]) => CAMPO_DEL_FORMULARIO[campo])
    .map(([campo, mensaje]) => ({ dato: CAMPO_DEL_FORMULARIO[campo], mensaje }));
  return errores.length > 0 ? errores : [{ dato: null, mensaje: error.message }];
}

const api = {
  registrar(nombre, email, clave) {
    return pedirApi('POST', '/api/auth/registro', { nombre, email, clave });
  },

  iniciarSesion(email, clave) {
    return pedirApi('POST', '/api/auth/login', { email, clave });
  },

  async listarTareas() {
    const tareas = await pedirApi('GET', '/api/tasks');
    return tareas.map(tareaDesdeApi);
  },

  async crearTarea(tarea) {
    return tareaDesdeApi(await pedirApi('POST', '/api/tasks', tareaParaApi(tarea)));
  },

  async actualizarTarea(id, tarea) {
    return tareaDesdeApi(await pedirApi('PUT', `/api/tasks/${id}`, tareaParaApi(tarea)));
  },

  eliminarTarea(id) {
    return pedirApi('DELETE', `/api/tasks/${id}`);
  },

  async importarTareas(tareas) {
    const importadas = await pedirApi('POST', '/api/tasks/importar', { tareas: tareas.map(tareaParaApi) });
    return importadas.map(tareaDesdeApi);
  }
};
