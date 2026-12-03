(() => {
  const root = document.documentElement;
  const EN = root.lang === 'en';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const movil = matchMedia('(max-width: 760px)');
  const ahorro = () => Boolean(navigator.connection && navigator.connection.saveData);
  const acotar = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

  /* ── Metraje ───────────────────────────────────────────────────────────
     Ningún vídeo se descarga hasta que hace falta. Con movimiento reducido
     o ahorro de datos se queda la fotografía y el visitante decide. */
  function cargar(video) {
    if (video.src) return;
    const nombre = movil.matches && video.dataset.movil ? video.dataset.movil : video.dataset.film;
    video.muted = true;
    video.src = `assets/${nombre}.mp4`;
    video.addEventListener('playing', () => video.classList.add('con-imagen'), { once: true });
  }
  const reproducir = video => { cargar(video); video.play().catch(() => {}); };

  /* Montaje de la portada: una línea por vídeo, en el orden en que se ven.
     archivo: nombre en assets (sin .mp4) · inicio/fin: segundos que se usan
     movil: qué parte del plano se conserva al recortar en vertical.
     zoom: amplía el plano desde el borde izquierdo para dejar fuera el derecho (solo en horizontal). */
  const MONTAJE = [
    { archivo: 'atardecer',            inicio: 0.1, fin: 2.4, movil: '30% 50%' },
    { archivo: 'portada-2-pluma',      inicio: 0.1, fin: 2.5, movil: '62% 50%' },
    { archivo: 'portada-3-carga',      inicio: 0.1, fin: 3.5, movil: '30% 50%', zoom: 1.2, origen: '0% 0%' }, // el zoom deja fuera el rótulo del vídeo original
    { archivo: 'portada-4-autogrua',   inicio: 0.1, fin: 2.5, movil: '34% 50%', zoom: 1.2, origen: '0% 0%' },
    { archivo: 'portada-5-plataforma', inicio: 0.1, fin: 2.5, movil: '38% 50%', zoom: 1.2, origen: '0% 0%' },
  ];
  const cine = $('.portada__film'), barras = $('.planos'), antes = $('.film-pausa');
  MONTAJE.forEach((plano, i) => {
    const video = document.createElement('video');
    video.className = 'montaje-film'; video.muted = true; video.playsInline = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
    video.preload = i === 0 ? 'auto' : 'metadata';
    if (movil.matches && plano.movil) video.style.objectPosition = plano.movil;
    else if (plano.zoom) { video.style.objectPosition = plano.origen || '0% 50%'; video.style.transformOrigin = plano.origen || '0% 50%'; video.style.transform = `scale(${plano.zoom})`; }
    video.src = `assets/${plano.archivo}.mp4`;
    cine.append(video);
    const barra = document.createElement('button');
    barra.className = 'plano'; barra.type = 'button'; barra.dataset.plano = i;
    barra.setAttribute('aria-label', EN ? `Show video ${i + 1} of ${MONTAJE.length}` : `Ver el vídeo ${i + 1} de ${MONTAJE.length}`);
    barra.innerHTML = '<i aria-hidden="true"></i>';
    barras.insertBefore(barra, antes);
  });
  const films = $$('.montaje-film');
  const pausa = $('.film-pausa'), estado = $('#montaje-estado');
  const botones = $$('[data-plano]');
  const cortes = MONTAJE;
  let quiere = !calma.matches && !ahorro();
  let portadaVisible = true, abierta = root.classList.contains('abierta');
  let actual = 0, automatico = true, generacion = 0;
  function informar() {
    botones.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===actual)));
    estado.textContent = EN ? `Shot ${actual + 1} of ${cortes.length}` : `Plano ${actual + 1} de ${cortes.length}`;
    pausa.setAttribute('aria-label', EN ? (quiere ? 'Pause video' : 'Play video') : (quiere ? 'Pausar vídeo' : 'Reproducir vídeo'));
    pausa.setAttribute('aria-pressed',String(!quiere));
    if (quiere && !cuadroPlano) cuadroPlano = requestAnimationFrame(avanzarPlano);
  }
  // Cada plano tiene su barra: la del plano en curso se llena con el vídeo.
  let cuadroPlano = 0;
  function avanzarPlano() {
    cuadroPlano = 0;
    const v = films[actual], c = cortes[actual];
    const fin = Math.min(c.fin, (v.duration || c.fin) - .1);
    botones.forEach((b,i)=>b.style.setProperty('--lleno', i<actual ? 1 : i>actual ? 0 : acotar((v.currentTime-c.inicio)/(fin-c.inicio)).toFixed(4)));
    if (quiere && portadaVisible && !document.hidden) cuadroPlano = requestAnimationFrame(avanzarPlano);
  }
  function portada() {
    films.forEach((v,i)=>{if(i!==actual)v.pause();});
    const v=films[actual], token=generacion;
    if(quiere && portadaVisible && !document.hidden) {
      v.play().catch(()=>{if(token===generacion){quiere=false;informar();}});
    } else v.pause();
    informar();
  }
  function elegir(i) {
    generacion++; films[actual].pause(); actual=i;
    films.forEach((v,j)=>v.classList.toggle('con-imagen',j===i));
    const v=films[i];
    if(v.readyState>=1)v.currentTime=cortes[i].inicio;
    else v.addEventListener('loadedmetadata',()=>{v.currentTime=cortes[i].inicio;},{once:true});
    portada();
  }
  films.forEach((v,i)=>{
    v.muted=true;
    v.addEventListener('loadedmetadata',()=>{if(i===actual && v.currentTime===0)v.currentTime=cortes[i].inicio;});
    v.addEventListener('timeupdate',()=>{
      if(i!==actual || v.paused)return;
      if(v.currentTime>=Math.min(cortes[i].fin,v.duration-.1))elegir(automatico?(i+1)%films.length:i);
    });
    v.addEventListener('ended',()=>{if(i===actual && quiere)elegir(automatico?(i+1)%films.length:i);});
    v.addEventListener('error',()=>{if(i===actual){quiere=false;informar();estado.textContent=EN?'The video could not be loaded. Reload the page.':'No se pudo cargar el vídeo. Recarga la página.';}});
  });
  films[0].classList.add('con-imagen');
  pausa.hidden=false;
  pausa.addEventListener('click',()=>{quiere=!quiere;portada();});
  // Tocar un plano salta a él y el montaje sigue desde ahí.
  botones.forEach((b,i)=>b.addEventListener('click',()=>{automatico=true;quiere=true;elegir(i);avanzarPlano();}));
  document.addEventListener('visibilitychange',portada);
  new IntersectionObserver(([e])=>{portadaVisible=e.isIntersecting;portada();},{threshold:.05}).observe($('.portada'));

  // Los demás vídeos solo corren mientras están en pantalla.
  const alVer = new IntersectionObserver(entradas => {
    for (const { target, isIntersecting } of entradas) {
      if (isIntersecting && quiere && !document.hidden) reproducir(target); else target.pause();
    }
  }, { threshold: .25 });
  $$('video[data-al-ver]').forEach(video => alVer.observe(video));

  /* ── Entrada ───────────────────────────────────────────────────────────
     La placa del símbolo sobre el gris, con el canal en blanco. Tras 0,82 s el
     blanco se disuelve y la cámara atraviesa el canal hasta que el metraje
     ocupa la pantalla. Cualquier gesto la salta. */
  function abrir() {
    abierta = true;
    root.classList.remove('con-entrada');
    root.classList.add('abierta');
    portada();
  }

  const entrada = $('.entrada');
  if (root.classList.contains('con-entrada') && entrada) {
    const placa = $('.entrada__placa'), canal = $('.entrada__canal');
    const ancho = innerWidth, alto = innerHeight;
    entrada.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    // Punto del canal por el que se entra: el tramo que une las dos barras.
    // Punto de la M por el que se entra: el pie de su vértice central.
    const px = 100, py = 139;
    const e0 = Math.min(ancho * .3, alto * .42, 300) / 200;
    const e1 = Math.max(ancho / 14, alto / 12) * 1.3;
    const x0 = ancho / 2, x1 = ancho / 2, y0 = alto / 2 + (py - 100) * e0, y1 = alto / 2;
    const espera = 820, duracion = 1500;
    const corte = new AbortController();
    let inicio = 0, cuadro = 0;
    const colocar = t => {
      const k = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const escala = e0 * Math.pow(e1 / e0, k);
      placa.setAttribute('transform', `translate(${x0 + (x1 - x0) * k} ${y0 + (y1 - y0) * k}) scale(${escala}) translate(${-px} ${-py})`);
      // El canal empieza en blanco, como en el logotipo, y se disuelve para dejar ver el metraje.
      if (canal) canal.setAttribute('opacity', (1 - acotar(t / .32)).toFixed(3));
    };
    const terminar = () => { cancelAnimationFrame(cuadro); corte.abort(); abrir(); };
    const paso = ahora => {
      if (!inicio) inicio = ahora;
      const t = acotar((ahora - inicio - espera) / duracion);
      colocar(t);
      // El titular entra cuando la placa ya ha despejado media pantalla.
      if (t > .8 && !abierta) { abierta = true; root.classList.add('abierta'); portada(); }
      if (t < 1) cuadro = requestAnimationFrame(paso); else terminar();
    };
    colocar(0);
    try { sessionStorage.setItem('mardaras-entrada', '1'); } catch {}
    portada();
    for (const gesto of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(gesto, terminar, { once: true, passive: true, signal: corte.signal });
    addEventListener('resize', terminar, { once: true, signal: corte.signal });
    cuadro = requestAnimationFrame(paso);
    // Red de seguridad: si la pestaña no pinta cuadros, la portada no se queda tapada.
    setTimeout(terminar, espera + duracion + 1500);
  } else {
    abrir();
    portada();
  }

  /* ── Manifiesto: la frase se dice a medida que se recorre ─────────────── */
  const frase = $('[data-palabras]');
  let palabras = [];
  if (frase && !calma.matches) {
    frase.innerHTML = frase.textContent.trim().split(/\s+/).map(palabra => `<span class="palabra">${palabra}</span>`).join(' ');
    palabras = $$('.palabra', frase);
  }

  /* ── Recorrido ─────────────────────────────────────────────────────────
     Escritorio: el desplazamiento vertical mueve las etapas en horizontal.
     Móvil o movimiento reducido: se deslizan con el dedo. En ambos casos el
     símbolo viaja por la vía de origen a destino. */
  const recorrido = $('.recorrido'), etapas = $('.etapas'), via = $('.ruta__via');
  const fijado = matchMedia('(min-width: 900px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
  let tramo = 0;
  function medir() {
    recorrido.style.setProperty('--via', via.clientWidth + 'px');
    if (fijado.matches) {
      const margen = parseFloat(getComputedStyle(etapas).paddingLeft) || 0;
      tramo = Math.max(0, etapas.scrollWidth - etapas.clientWidth + margen);
      recorrido.style.setProperty('--tramo', tramo + 'px');
    }
    pintar();
  }
  function pintar() {
    if (fijado.matches) {
      const avance = tramo ? acotar((scrollY - recorrido.offsetTop) / tramo) : 0;
      recorrido.style.setProperty('--avance', avance.toFixed(4));
    }
    if (palabras.length) {
      const caja = frase.getBoundingClientRect();
      const dichas = acotar((innerHeight * .82 - caja.top) / (caja.height + innerHeight * .3)) * palabras.length;
      palabras.forEach((palabra, i) => palabra.classList.toggle('dicha', i < dichas));
    }
  }
  let pendiente = false;
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; pintar(); }); } }, { passive: true });
  etapas.addEventListener('scroll', () => {
    if (fijado.matches) return;
    const largo = etapas.scrollWidth - etapas.clientWidth;
    recorrido.style.setProperty('--avance', (largo ? acotar(etapas.scrollLeft / largo) : 0).toFixed(4));
  }, { passive: true });
  addEventListener('resize', medir);
  fijado.addEventListener('change', () => { recorrido.style.setProperty('--avance', '0'); medir(); });
  addEventListener('load', medir);
  document.fonts?.ready.then(medir);
  medir();

  /* ── Pie: las tiras del símbolo se estiran al llegar ─────────────────── */
  const firma = $('.pie__firma');
  if (firma) new IntersectionObserver(([entrada], vigia) => {
    if (entrada.isIntersecting) { firma.classList.add('vista'); vigia.disconnect(); }
  }, { threshold: .6 }).observe(firma);

  /* ── Documentación: cada trámite se traza y se da por resuelto al llegar ── */
  const papeles = $('.papeles');
  if (papeles && !calma.matches) {
    papeles.classList.add('animada');
    const vigiaPapeles = new IntersectionObserver(entradas => entradas.forEach(entrada => {
      if (entrada.isIntersecting) { entrada.target.classList.add('vista'); vigiaPapeles.unobserve(entrada.target); }
    }), { threshold: .45 });
    $$('.papeles__lista li').forEach(fila => vigiaPapeles.observe(fila));
  }

  /* ── Consulta: la frase se convierte en un correo ya escrito ──────────── */
  const mercancia = $('#mercancia'), detalle = $('#detalle'), resumen = $('#resumen'), correo = $('#abrir-correo');
  const casillas = $$('input[name=etapa]');
  const lista = palabras => palabras.length < 2 ? palabras.join('') : palabras.slice(0, -1).join(', ') + (EN ? ' and ' : ' y ') + palabras.at(-1);
  const NOMBRES = EN
    ? { carga: 'loading', transporte: 'transport', descarga: 'unloading', almacenamiento: 'storage', documentacion: 'documentation' }
    : { documentacion: 'documentación' };
  function redactar() {
    const elegidas = casillas.filter(casilla => casilla.checked).map(casilla => NOMBRES[casilla.value] || casilla.value);
    const todas = elegidas.length === casillas.length, que = mercancia.value, datos = detalle.value.trim();
    let asunto, frase;
    if (EN) {
      resumen.textContent = elegidas.length
        ? `Your enquiry: ${todas ? `the whole project (${lista(elegidas)})` : lista(elegidas)} of ${que}.`
        : 'Tick at least one phase, or write to us and we will define it with you.';
      asunto = elegidas.length ? `Enquiry: ${lista(elegidas)} of ${que}` : `Enquiry about ${que}`;
      frase = elegidas.length ? `I have ${que} and I need ${todas ? 'the whole project: ' : ''}${lista(elegidas)}.` : `I have ${que} and I would like to define the service with you.`;
    } else {
      resumen.textContent = elegidas.length
        ? `Tu consulta: ${todas ? `todos los servicios (${lista(elegidas)})` : lista(elegidas)} para ${que}.`
        : 'Marca al menos un servicio, o escríbenos y lo definimos contigo.';
      asunto = elegidas.length ? `Consulta: ${lista(elegidas)} para ${que}` : `Consulta sobre ${que}`;
      frase = elegidas.length ? `Tengo ${que} y necesito ${todas ? 'todos los servicios: ' : ''}${lista(elegidas)}.` : `Tengo ${que} y me gustaría definir el servicio con vosotros.`;
    }
    const cuerpo = [
      EN ? 'Hello,' : 'Hola:', '', frase,
      datos ? `\n${EN ? 'Place and dates' : 'Lugar y fechas'}: ${datos}` : '',
      '', EN ? 'My contact details:' : 'Mis datos de contacto:', '',
    ].join('\n');
    correo.href = `mailto:jlmardaras@jlmardaras.es?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  }
  [mercancia, detalle, ...casillas].forEach(campo => campo.addEventListener('input', redactar));

  /* ── Selector de mercancía con el estilo de la frase ───────────────────
     El <select> sigue en la página como respaldo y como dato; lo que se ve
     y se maneja es una lista propia, con teclado y lector de pantalla. */
  (function selector() {
    const hueco = mercancia.closest('.frase__hueco');
    const opciones = [...mercancia.options];
    const boton = document.createElement('button');
    boton.type = 'button'; boton.className = 'elige'; boton.id = 'elige-valor';
    boton.setAttribute('aria-haspopup', 'listbox'); boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-labelledby', 'mercancia-etiqueta elige-valor');
    const lista = document.createElement('ul');
    lista.className = 'elige__lista'; lista.id = 'elige-lista'; lista.hidden = true; lista.tabIndex = -1;
    lista.setAttribute('role', 'listbox'); lista.setAttribute('aria-labelledby', 'mercancia-etiqueta');
    boton.setAttribute('aria-controls', lista.id);
    const items = opciones.map((opcion, i) => {
      const item = document.createElement('li');
      item.id = 'elige-' + i; item.textContent = opcion.textContent; item.setAttribute('role', 'option');
      lista.append(item); return item;
    });
    let activa = mercancia.selectedIndex;
    const marcar = i => {
      activa = (i + items.length) % items.length;
      items.forEach((item, k) => item.classList.toggle('activa', k === activa));
      lista.setAttribute('aria-activedescendant', items[activa].id);
    };
    const pintar = () => {
      boton.textContent = opciones[mercancia.selectedIndex].textContent;
      items.forEach((item, k) => item.setAttribute('aria-selected', String(k === mercancia.selectedIndex)));
    };
    const abrir = () => { lista.hidden = false; hueco.classList.add('abierto'); boton.setAttribute('aria-expanded', 'true'); marcar(mercancia.selectedIndex); lista.focus(); };
    const cerrar = volver => { if (lista.hidden) return; lista.hidden = true; hueco.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); if (volver) boton.focus(); };
    const elegir = i => { mercancia.selectedIndex = i; mercancia.dispatchEvent(new Event('input', { bubbles: true })); pintar(); cerrar(true); };
    boton.addEventListener('click', () => lista.hidden ? abrir() : cerrar(true));
    boton.addEventListener('keydown', evento => { if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') { evento.preventDefault(); abrir(); } });
    items.forEach((item, i) => { item.addEventListener('click', () => elegir(i)); item.addEventListener('pointermove', () => marcar(i)); });
    lista.addEventListener('keydown', evento => {
      const tecla = evento.key;
      if (tecla === 'ArrowDown') marcar(activa + 1);
      else if (tecla === 'ArrowUp') marcar(activa - 1);
      else if (tecla === 'Home') marcar(0);
      else if (tecla === 'End') marcar(items.length - 1);
      else if (tecla === 'Enter' || tecla === ' ') elegir(activa);
      else if (tecla === 'Escape') cerrar(true);
      else if (tecla === 'Tab') { cerrar(false); return; }
      else if (tecla.length === 1) { const i = items.findIndex(item => item.textContent.toLowerCase().startsWith(tecla.toLowerCase())); if (i >= 0) marcar(i); return; }
      else return;
      evento.preventDefault();
    });
    document.addEventListener('pointerdown', evento => { if (!hueco.contains(evento.target)) cerrar(false); });
    mercancia.tabIndex = -1; mercancia.setAttribute('aria-hidden', 'true');
    hueco.classList.add('con-elige'); hueco.append(boton, lista);
    pintar();
  })();
  $('#frase').addEventListener('submit', evento => evento.preventDefault());
  // Los enlaces «Consultar solo…» llegan con esa etapa ya marcada.
  $$('[data-etapas]').forEach(enlace => enlace.addEventListener('click', () => {
    const pedidas = enlace.dataset.etapas.split(',');
    casillas.forEach(casilla => { casilla.checked = pedidas.includes(casilla.value); });
    redactar();
  }));
  redactar();
})();
