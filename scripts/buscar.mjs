// Novedades de la web vía Google Alerts (feeds RSS gratuitos). Solo manda correo; no guarda nada.
// ALERTAS_RSS: las URLs de tus feeds, separadas por espacios o saltos de línea.
const { ALERTAS_RSS = '', RESEND_API_KEY: resend, ALERT_TO: to, FORZAR } = process.env;
const salir = m => { console.log(m); process.exit(0); };
const feeds = ALERTAS_RSS.split(/\s+/).filter(Boolean);
if (!feeds.length || !resend || !to) salir('Búsqueda omitida: faltan ALERTAS_RSS, RESEND_API_KEY o ALERT_TO.');

const texto = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
// Diario: solo lo publicado en las últimas 25 h. Al lanzarlo a mano: últimos 7 días.
const desde = Date.now() - (FORZAR === 'true' ? 7 * 24 : 25) * 3600e3;
const vistos = new Set(), lineas = [];
let fallas = 0;
for (const feed of feeds) {
  try {
    const r = await fetch(feed, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    for (const [, e] of (await r.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      if (!(Date.parse(e.match(/<published>(.*?)<\/published>/)?.[1]) >= desde)) continue;
      let url = texto(e.match(/<link[^>]*href="([^"]+)"/)?.[1] || '');
      try { url = new URL(url).searchParams.get('url') || url; } catch { continue; }
      if (/linkedin\.com|lnkd\.in/.test(url) || vistos.has(url)) continue;
      vistos.add(url);
      lineas.push(`• ${texto(e.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] || url)}\n  ${url}`);
    }
  } catch { fallas++; }
}
console.log(`${feeds.length} alertas, ${fallas} con error`);
if (fallas === feeds.length) process.exit(1);
if (!lineas.length) salir('Sin novedades.');
const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + resend, 'Content-Type': 'application/json' },
  body: JSON.stringify({ from: 'Calendario EdTech <avisos@yohual.com>', to: [to], subject: `Calendario EdTech · ${lineas.length} posible(s) convocatoria(s)`, text: 'Verifica cada dato en la página oficial antes de publicarlo.\n\n' + lineas.slice(0, 80).join('\n') }) });
if (!r.ok) { console.error('Resend falló:', r.status); process.exit(1); }
console.log('Correo enviado.');
