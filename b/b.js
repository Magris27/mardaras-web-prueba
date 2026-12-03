// Grupo Mardaras · propuesta B
(() => {
  const raiz = document.documentElement;
  const $ = (s, d = document) => d.querySelector(s);
  const $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const ahorro = () => Boolean(navigator.connection && navigator.connection.saveData);
  const acotar = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  let quiere = !calma.matches && !ahorro();

  /* ── Telón: el círculo se abre sobre la portada ───────────────────────── */
  const telon = $('.telon');
  const abrir = () => raiz.classList.add('abierta');
  if (telon && !calma.matches && !location.hash) {
    telon.classList.add('abre');
    setTimeout(abrir, 1050);
    const quitar = () => telon.classList.add('fuera');
    telon.addEventListener('animationend', e => { if (e.animationName === 'telon') quitar(); });
    setTimeout(quitar, 2600); // por si la pestaña no pinta
    for (const gesto of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(gesto, () => { quitar(); abrir(); }, { once: true, passive: true });
  } else { if (telon) telon.classList.add('fuera'); abrir(); }

  /* ── Portada por capítulos ────────────────────────────────────────────
     Cada área tiene su plano del vídeo corporativo y su palabra en el titular.
     vueltas: veces que se repite el plano para que el capítulo dure lo suficiente.
     zoom: amplía desde la esquina superior izquierda para dejar fuera el rótulo del vídeo original. */
  const CAPITULOS = [
    { archivo: 'camion-frente',        inicio: 0.1, fin: 3.5, vueltas: 1, movil: '32% 50%', zoom: 1.2 },
    { archivo: 'portada-4-autogrua',   inicio: 0.1, fin: 2.5, vueltas: 2, movil: '34% 50%', zoom: 1.2 },
    { archivo: 'portada-3-carga',      inicio: 0.1, fin: 3.5, vueltas: 1, movil: '30% 50%', zoom: 1.2 },
    { archivo: 'obras',                inicio: 0.1, fin: 1.5, vueltas: 2, movil: '40% 50%', zoom: 1.2 },
    { archivo: 'portada-5-plataforma', inicio: 0.1, fin: 2.5, vueltas: 2, movil: '38% 50%', zoom: 1.2 },
  ];
  const cine = $('.hero__cine'), caps = $$('.cap'), palabras = $$('.hero__palabra'), pausa = $('.hero__pausa');
  const estrecho = matchMedia('(max-width: 760px)');
  const films = CAPITULOS.map((c, i) => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = i === 0 ? 'auto' : 'metadata';
    if (estrecho.matches) v.style.objectPosition = c.movil;
    else if (c.zoom) { v.style.objectPosition = '0% 0%'; v.style.transformOrigin = '0% 0%'; v.style.transform = `scale(${c.zoom})`; }
    v.src = `../assets/${c.archivo}.mp4`;
    cine.append(v);
    return v;
  });
  let actual = -1, vuelta = 0, visible = true, cuadro = 0;
  const largo = c => (c.fin - c.inicio) * c.vueltas;
  function pintar() {
    cuadro = 0;
    const c = CAPITULOS[actual], v = films[actual];
    const hecho = (vuelta * (c.fin - c.inicio) + acotar(v.currentTime - c.inicio, 0, c.fin - c.inicio)) / largo(c);
    caps.forEach((b, i) => b.style.setProperty('--p', i === actual ? acotar(hecho).toFixed(4) : 0));
    if (quiere && visible && !document.hidden) cuadro = requestAnimationFrame(pintar);
  }
  function mover() {
    const v = films[actual];
    films.forEach((f, i) => { if (i !== actual) f.pause(); });
    if (quiere && visible && !document.hidden) { v.play().catch(() => { quiere = false; estado(); }); if (!cuadro) cuadro = requestAnimationFrame(pintar); }
    else v.pause();
    estado();
  }
  function estado() {
    pausa.setAttribute('aria-pressed', String(!quiere));
    pausa.setAttribute('aria-label', quiere ? 'Pausar el vídeo' : 'Reproducir el vídeo');
  }
  function capitulo(i) {
    const antes = actual;
    actual = (i + CAPITULOS.length) % CAPITULOS.length; vuelta = 0;
    films.forEach((f, n) => f.classList.toggle('ve', n === actual));
    caps.forEach((b, n) => n === actual ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    palabras.forEach((p, n) => { p.classList.toggle('es', n === actual); p.classList.toggle('fue', n === antes && n !== actual); });
    setTimeout(() => palabras.forEach((p, n) => { if (n !== actual) p.classList.remove('fue'); }), 520);
    const v = films[actual], c = CAPITULOS[actual];
    const alInicio = () => { try { v.currentTime = c.inicio; } catch {} };
    if (v.readyState >= 1) alInicio(); else v.addEventListener('loadedmetadata', alInicio, { once: true });
    mover();
  }
  films.forEach((v, i) => {
    const sigue = () => {
      if (i !== actual) return;
      const c = CAPITULOS[i];
      if (++vuelta < c.vueltas) { v.currentTime = c.inicio; v.play().catch(() => {}); }
      else capitulo(i + 1);
    };
    v.addEventListener('timeupdate', () => { if (i === actual && !v.paused && v.currentTime >= Math.min(CAPITULOS[i].fin, (v.duration || 99) - .08)) sigue(); });
    v.addEventListener('ended', sigue);
  });
  caps.forEach((b, i) => b.addEventListener('click', () => { quiere = true; capitulo(i); }));
  pausa.addEventListener('click', () => { quiere = !quiere; mover(); });
  document.addEventListener('visibilitychange', mover);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; mover(); }, { threshold: .05 }).observe($('.hero'));
  capitulo(0);

  /* ── Cabecera: transparente sobre la portada, sólida después ──────────── */
  const cab = $('.cab'), hero = $('.hero');
  const alBajar = () => cab.classList.toggle('solida', scrollY > hero.offsetHeight - cab.offsetHeight - 2);
  addEventListener('scroll', alBajar, { passive: true }); addEventListener('resize', alBajar); alBajar();

  /* ── Menú a pantalla completa ─────────────────────────────────────────── */
  const boton = $('.cab__menu'), menu = $('#menu');
  const ponMenu = abierto => {
    menu.hidden = !abierto; boton.setAttribute('aria-expanded', String(abierto));
    boton.setAttribute('aria-label', abierto ? 'Cerrar el menú' : 'Abrir el menú');
    raiz.classList.toggle('menu-abierto', abierto); document.body.style.overflow = abierto ? 'hidden' : '';
  };
  boton.addEventListener('click', () => ponMenu(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => ponMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { ponMenu(false); boton.focus(); } });

  /* ── Vídeos de las secciones: solo corren a la vista ──────────────────── */
  const cargar = v => {
    if (v.src) return;
    v.muted = true; v.src = `../assets/${v.dataset.film}.mp4`;
    v.addEventListener('playing', () => v.classList.add('con-imagen'), { once: true });
  };
  const alVer = new IntersectionObserver(entradas => entradas.forEach(({ target, isIntersecting }) => {
    if (isIntersecting && quiere && !document.hidden && target.offsetParent !== null) { cargar(target); target.play().catch(() => {}); } else target.pause();
  }), { threshold: .3 });
  $$('video[data-al-ver]').forEach(v => alVer.observe(v));

  /* ── Cifras: cuentan al entrar en pantalla ────────────────────────────── */
  const formato = (n, miles) => miles ? Math.round(n).toLocaleString('es-ES').replace(/ /g, '.') : String(Math.round(n));
  if (!calma.matches && 'IntersectionObserver' in window) {
    const contar = new IntersectionObserver(entradas => entradas.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return; contar.unobserve(target);
      const fin = Number(target.dataset.cuenta), miles = 'miles' in target.dataset, desde = 'fijo' in target.dataset ? fin - 40 : 0, t0 = performance.now(), dur = 1100;
      const paso = t => { const k = acotar((t - t0) / dur), e = 1 - Math.pow(1 - k, 4); target.textContent = formato(desde + (fin - desde) * e, miles); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    }), { threshold: .6 });
    $$('[data-cuenta]').forEach(n => contar.observe(n));
  }

  /* ── Servicios: el índice abre la ficha ───────────────────────────────── */
  const lineas = $$('.linea'), ancho = matchMedia('(min-width: 961px)'), fino = matchMedia('(hover: hover) and (pointer: fine)');
  function activar(linea, alternar) {
    const yaEstaba = linea.classList.contains('activa');
    lineas.forEach(l => { const on = l === linea && !(alternar && yaEstaba); l.classList.toggle('activa', on); $('.linea__titulo', l).setAttribute('aria-expanded', String(on)); });
    lineas.forEach(l => { const v = $('video', l); if (!v) return; if (l.classList.contains('activa') && quiere) { cargar(v); v.play().catch(() => {}); } else v.pause(); });
  }
  lineas.forEach(l => {
    const t = $('.linea__titulo', l);
    t.addEventListener('click', () => activar(l, !ancho.matches));
    t.addEventListener('pointerenter', () => { if (ancho.matches && fino.matches) activar(l, false); });
    t.addEventListener('focus', () => { if (ancho.matches) activar(l, false); });
  });

  /* ── Clientes: la pista se duplica para que la cinta no tenga costura ─── */
  $$('.cinta__pista').forEach(p => { p.innerHTML += p.innerHTML; });

  /* ── Contacto: las fichas escriben el correo ──────────────────────────── */
  const casillas = $$('#pedido input[name=s]'), detalle = $('#pedido-detalle'), resumen = $('#pedido-resumen'), enviar = $('#pedido-enviar');
  const lista = p => p.length < 2 ? p.join('') : p.slice(0, -1).join(', ') + ' y ' + p.at(-1);
  function redactar() {
    const elegidos = casillas.filter(c => c.checked).map(c => c.value), texto = detalle.value.trim();
    resumen.textContent = elegidos.length ? `Tu consulta: ${lista(elegidos).toLowerCase()}.` : 'Marca los servicios que te interesan o escríbenos directamente.';
    const asunto = elegidos.length ? `Consulta: ${lista(elegidos)}` : 'Consulta desde la web';
    const cuerpo = ['Hola:', '', elegidos.length ? `Me interesan estos servicios: ${lista(elegidos).toLowerCase()}.` : 'Quiero haceros una consulta.', texto ? `\n${texto}` : '', '', 'Mis datos de contacto:', ''].join('\n');
    enviar.href = `mailto:jlmardaras@jlmardaras.es?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  }
  [detalle, ...casillas].forEach(c => c.addEventListener('input', redactar));
  $('#pedido').addEventListener('submit', e => e.preventDefault());
  $$('[data-pide]').forEach(a => a.addEventListener('click', () => { casillas.forEach(c => { if (c.value === a.dataset.pide) c.checked = true; }); redactar(); }));
  redactar();
})();
