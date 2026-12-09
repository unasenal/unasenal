/* =========================================================
   UNA SEÑAL — comportamiento
   ========================================================= */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 1) Hero: imágenes que se pasan con transición suave ---------- */
  var slides = $$('.hero .slide');
  var current = 0;
  var SLIDE_MS = 6500;
  var timer = null;

  function show(i) {
    slides.forEach(function (s, n) { s.classList.toggle('is-on', n === i); });
    current = i;
  }
  function next() { show((current + 1) % slides.length); }
  function start() { if (!timer && slides.length > 1) timer = setInterval(next, SLIDE_MS); }
  function stop()  { clearInterval(timer); timer = null; }

  // precarga el resto de las imágenes cuando la página terminó de cargar
  window.addEventListener('load', function () {
    slides.forEach(function (s) { s.loading = 'eager'; });
    start();
  });
  // no gastar recursos si la pestaña está oculta
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

  /* ---------- 2) Menú: texto en el hero → pastillas al bajar + sección activa ---------- */
  var nav    = $('#nav');
  var links  = $$('a', nav);
  var hero   = $('#inicio');
  var fab    = $('#fab');
  var secs   = links.map(function (a) { return document.getElementById(a.dataset.sec); });
  var ticking = false;

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var heroBottom = hero.getBoundingClientRect().bottom;
    var pills = heroBottom < vh * 0.6;

    nav.classList.toggle('nav--pills', pills);
    fab.classList.toggle('is-visible', pills);

    var active = -1;
    if (pills) {
      secs.forEach(function (s, i) {
        var r = s.getBoundingClientRect();
        if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) active = i;
      });
      // al final de la página, forzar la última sección
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) active = secs.length - 1;
      if (active === -1) active = 0;
    }
    links.forEach(function (a, i) {
      var on = i === active;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ---------- 3) Botones que llevan al formulario (pueden preseleccionar el motivo) ---------- */
  var select = $('#f-interes');
  $$('a[data-interes]').forEach(function (a) {
    a.addEventListener('click', function () {
      var val = a.getAttribute('data-interes');
      $$('option', select).forEach(function (o) { if (o.textContent.trim() === val) select.value = o.value || o.textContent; });
    });
  });

  /* ---------- 4) Botón del tráiler (cuando haya link, completar data-url en el HTML) ---------- */
  var trailer = $('#btn-trailer');
  trailer.addEventListener('click', function () {
    var url = trailer.getAttribute('data-url');
    if (url) window.open(url, '_blank', 'noopener');
  });

  /* ---------- 5) Formulario → llega a unasenal26@gmail.com (vía FormSubmit) ---------- */
  var form   = $('#form');
  var status = $('#status');
  var send   = $('#send');
  var TO     = 'unasenal26@gmail.com';

  function setStatus(html, ok) {
    status.innerHTML = html;
    status.classList.toggle('is-ok', !!ok);
  }
  function mailtoFallback(data) {
    var body = 'Nombre: ' + data.nombre + '\nEmpresa / organización: ' + (data.empresa || '-') +
               '\nCorreo: ' + data.email + '\nMotivo: ' + data.interes + '\n\n' + (data.mensaje || '');
    return 'mailto:' + TO + '?subject=' + encodeURIComponent('Contacto desde la web de Una Señal') + '&body=' + encodeURIComponent(body);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    setStatus('', false);

    var data = {
      nombre:  form.nombre.value.trim(),
      empresa: form.empresa.value.trim(),
      email:   form.email.value.trim(),
      interes: form.interes.value,
      mensaje: form.mensaje.value.trim()
    };

    // validación mínima
    var bad = false;
    $$('.field', form).forEach(function (f) { f.classList.remove('is-invalid'); });
    if (!data.nombre) { form.nombre.parentNode.classList.add('is-invalid'); bad = true; }
    if (!/^\S+@\S+\.\S+$/.test(data.email)) { form.email.parentNode.classList.add('is-invalid'); bad = true; }
    if (bad) { setStatus('Completá tu nombre y un correo válido.', false); return; }

    // antispam: si el campo oculto tiene algo, es un bot
    if (form._honey.value) return;

    send.disabled = true;
    send.textContent = 'Enviando…';

    fetch('https://formsubmit.co/ajax/' + TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        nombre: data.nombre,
        empresa: data.empresa || '-',
        email: data.email,
        interes: data.interes,
        mensaje: data.mensaje || '-',
        _subject: 'Nuevo contacto desde la web de Una Señal',
        _replyto: data.email,
        _captcha: 'false',
        _template: 'table'
      })
    })
    .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(function (j) {
      if (j && (j.success === 'true' || j.success === true)) {
        form.reset();
        setStatus('¡Gracias! Tu mensaje llegó. Te escribimos pronto.', true);
      } else {
        throw new Error('respuesta inesperada');
      }
    })
    .catch(function () {
      setStatus('No pudimos enviarlo desde acá. <a href="' + mailtoFallback(data) + '">Escribinos por mail</a> o a ' + TO + '.', false);
    })
    .then(function () {
      send.disabled = false;
      send.textContent = 'Enviar formulario';
    });
  });
})();
