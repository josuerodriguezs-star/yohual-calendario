// Agrega a cada ficha abierta el resumen de la convocatoria y la vista previa de la página.
(async () => {
  const lee = (f, d) => fetch(f, { cache: 'no-cache' }).then(r => r.ok ? r.json() : d).catch(() => d);
  const [conv, vistas, datos, capturas] = await Promise.all([Promise.resolve({}), lee('vistas.json', {}), lee('awards.json', { awards: [] }), lee('capturas.json', {})]);
  const porId = new Map(datos.awards.map(a => [String(a.id), a]));
  const nodo = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
  const liga = (href, texto, clase) => nodo('a', { href, textContent: texto, className: clase || '', target: '_blank', rel: 'noopener noreferrer' });

  function completa(body) {
    const a = porId.get(body.id.replace('aw-body-', ''));
    if (!a || !body.firstChild || body.querySelector('.ficha')) return;
    const caja = nodo('div', { className: 'ficha' });
    const c = conv[a.name];
    if (c) {
      const s = nodo('section', { className: 'aw-box' }, nodo('h3', { textContent: 'Convocatoria' }));
      if (c.aviso) s.append(nodo('p', { className: 'aviso', textContent: c.aviso }));
      const dl = nodo('dl', { className: 'facts' });
      c.puntos.forEach(([k, v]) => dl.append(nodo('div', {}, nodo('dt', { textContent: k }), nodo('dd', { textContent: v }))));
      s.append(dl, nodo('p', { className: 'fuente' }, `Resumen revisado el ${c.revisado}. `, liga(c.fuente, 'Ver texto oficial ↗')));
      caja.append(s);
    }
    body.append(caja);
    inscripcion(body, a);
  }
  // El botón principal sube al inicio de la ficha y abre la página aquí mismo.
  function inscripcion(body, a) {
    const boton = body.querySelector('.aw-actions .main');
    if (!boton) return;
    const barra = nodo('div', { className: 'inscripcion' }, boton);
    body.prepend(barra);
    boton.className = 'principal';
    const cap = capturas[a.url];
    const registro = cap?.registro || a.url;
    const incrusta = u => /^https:/.test(u) && vistas[u] === true;
    if (!cap && !incrusta(a.url)) return; // sin nada que mostrar aquí: abre en otra pestaña
    const texto = 'Ver convocatoria';
    boton.textContent = texto;
    boton.setAttribute('aria-expanded', 'false');
    let panel;
    const marco = url => {
      const m = nodo('iframe', { title: 'Página de ' + a.name, className: 'marco', referrerPolicy: 'no-referrer' });
      m.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin allow-popups');
      m.src = url;
      return m;
    };
    function abre() {
      const p = nodo('div', { className: 'visor' });
      const ir = liga(registro, 'Ir a postular', 'ir');
      if (incrusta(registro)) {
        // El formulario sí permite mostrarse aquí.
        ir.onclick = e => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          p.replaceChildren(marco(registro), nodo('p', { className: 'fuente' }, liga(registro, 'Abrir en otra pestaña ↗')));
        };
      } else {
        ir.textContent = 'Ir a postular ↗';
      }
      p.append(ir);
      if (cap) {
        const img = nodo('img', { src: cap.img, alt: 'Captura de la página de ' + a.name, loading: 'lazy' });
        p.append(nodo('div', { className: 'captura', tabIndex: 0 }, img),
          nodo('p', { className: 'fuente' }, `Captura del ${cap.fecha}. `, liga(a.url, 'Página original ↗')));
      } else {
        p.append(marco(a.url));
      }
      return p;
    }
    boton.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (panel) { panel.remove(); panel = null; boton.textContent = texto; }
      else { panel = abre(); barra.append(panel); boton.textContent = 'Cerrar vista'; }
      boton.setAttribute('aria-expanded', String(!!panel));
    });
  }
  const revisa = () => document.querySelectorAll('.aw-body').forEach(completa);
  new MutationObserver(revisa).observe(document.body, { childList: true, subtree: true });
  revisa();
})();
