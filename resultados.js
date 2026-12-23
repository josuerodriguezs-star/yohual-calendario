// Resultados publicados de las convocatorias (resultados.json).
(async () => {
  const lista = await fetch('resultados.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).catch(() => []);
  const marca = document.querySelector('.tools');
  if (!lista.length || !marca) return;
  const nodo = (tag, props = {}, ...h) => { const n = Object.assign(document.createElement(tag), props); n.append(...h); return n; };
  const tarjetas = [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(p => nodo('article', {}, nodo('div', {},
    nodo('small', { textContent: `${p.premio} · ${p.fecha}` }), nodo('h3', { textContent: p.titulo }), nodo('p', { textContent: p.texto }),
    ...(/^https:/.test(p.liga) ? [nodo('a', { href: p.liga, textContent: 'Ver la fuente ↗', target: '_blank', rel: 'noopener noreferrer' })] : []))));
  marca.before(nodo('section', { className: 'logros', id: 'resultados' }, nodo('h2', { textContent: 'Resultados de las convocatorias' }),
    nodo('p', { className: 'intro', textContent: 'Quién ganó, con la liga a la fuente. No incluye todas las premiaciones.' }), nodo('div', { className: 'rejilla' }, ...tarjetas)));
})();
