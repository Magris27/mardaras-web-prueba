// Grupo Mardaras · propuesta de web
// Solo hay movimiento al cargar la portada; nada aparece ni se desliza al desplazar.
(() => {
  const raiz = document.documentElement;
  // Orden de aparición de los bloques de la portada, tras el titular.
  document.querySelectorAll('.portada__texto .entra').forEach((bloque, n) => bloque.style.setProperty('--n', n));
  raiz.classList.add('lista');
})();
