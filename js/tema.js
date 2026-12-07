/* =========================================================
   ESCAMPA · Tema claro y oscuro
   El botón cambia al tema contrario del que se ve. Si ese tema
   coincide con el del sistema, se borra la elección guardada y
   la página vuelve a seguir al sistema; si no, se guarda en
   localStorage con la clave color-scheme. El script en línea del
   <head> la aplica al cargar.
   ========================================================= */

const metaEsquema = document.querySelector('meta[name="color-scheme"]');
const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');

function temaDelSistema() {
  return sistemaOscuro.matches ? 'dark' : 'light';
}

function temaVisible() {
  const elegido = metaEsquema.content;
  return elegido === 'light' || elegido === 'dark' ? elegido : temaDelSistema();
}

// El cielo y las tarjetas tienen transiciones de color para cuando escampa.
// Al cambiar de tema se apagan un momento para que el cambio sea instantáneo
function cambiarSinTransiciones(cambio) {
  const raiz = document.documentElement;
  raiz.classList.add('sin-transiciones');
  cambio();
  // Leer un estilo obliga a aplicar los colores nuevos mientras las transiciones siguen apagadas
  void getComputedStyle(document.body).backgroundColor;
  requestAnimationFrame(() => raiz.classList.remove('sin-transiciones'));
}

document.querySelector('.boton-tema').addEventListener('click', () => {
  const destino = temaVisible() === 'dark' ? 'light' : 'dark';
  const vuelveAlSistema = destino === temaDelSistema();

  // Con localStorage bloqueado el tema cambia igual, solo que no se recuerda
  try {
    if (vuelveAlSistema) localStorage.removeItem('color-scheme');
    else localStorage.setItem('color-scheme', destino);
  } catch {}

  cambiarSinTransiciones(() => {
    metaEsquema.content = vuelveAlSistema ? 'light dark' : destino;
  });
});

// Si se cambia el tema en otra pestaña, esta lo sigue
window.addEventListener('storage', (evento) => {
  if (evento.key === 'color-scheme') {
    cambiarSinTransiciones(() => {
      metaEsquema.content = evento.newValue ?? 'light dark';
    });
  }
});

// Cuando la página sigue al sistema y este cambia de tema, el navegador avisa después de
// empezar las transiciones de color: se terminan en el acto para que el cambio sea instantáneo
sistemaOscuro.addEventListener('change', () => {
  if (metaEsquema.content !== 'light dark') return;
  for (const animacion of document.getAnimations()) {
    if (animacion instanceof CSSTransition) animacion.finish();
  }
});
