// Toma una captura de cada página de evento y busca su liga directa de inscripción.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const DIAS = 14; // se renueva cada dos semanas para no inflar el repo
const FORMULARIOS = /(forms\.gle|docs\.google\.com\/forms|jotform\.com|eventtia\.com|forms\.office\.com|vivedeporte\.mx)/i;
const { awards } = JSON.parse(fs.readFileSync('awards.json', 'utf8'));
const previas = fs.existsSync('capturas.json') ? JSON.parse(fs.readFileSync('capturas.json', 'utf8')) : {};
fs.mkdirSync('capturas', { recursive: true });
const salida = {};
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
// Eventos: página completa. Noticias: solo el encabezado, con liga al original.
const noticias = fs.existsSync('publicados.json') ? JSON.parse(fs.readFileSync('publicados.json', 'utf8')) : [];
const paginas = [...awards, ...noticias.filter(p => !p.imagen).map(p => ({
  url: p.liga, noticia: true, id: 'nota-' + createHash('sha1').update(p.liga).digest('hex').slice(0, 10) }))];
for (const a of paginas) {
  if (!/^https?:/.test(a.url)) continue;
  const antes = previas[a.url];
  if (antes?.v === 2 && fs.existsSync(antes.img) && Date.now() - Date.parse(antes.fecha) < DIAS * 864e5) { salida[a.url] = antes; continue; }
  const pag = await nav.newPage({ viewport: { width: 420, height: 900 }, deviceScaleFactor: 2 });
  try {
    const r = await pag.goto(a.url, { waitUntil: 'load', timeout: 45000 });
    if (!r || !r.ok()) throw new Error('HTTP ' + r?.status());
    await pag.waitForTimeout(3000);
    const ligas = await pag.$$eval('a[href]', as => as.map(x => [x.href, x.textContent]));
    const forms = [...new Set(ligas.filter(([h, t]) => FORMULARIOS.test(h) && /inscr|regist|apúnt|apunt/i.test(t)).map(([h]) => h))];
    // Quita avisos de cookies y barras flotantes que taparían el contenido.
    await pag.evaluate(() => document.querySelectorAll('body *').forEach(e => {
      if (['fixed', 'sticky'].includes(getComputedStyle(e).position)) e.style.setProperty('display', 'none', 'important');
    }));
    const alto = await pag.evaluate(() => Math.min(document.documentElement.scrollHeight, 4000));
    const altura = a.noticia ? Math.min(alto, 640) : alto;
    const img = `capturas/${a.id}.jpg`;
    await pag.screenshot({ path: img, type: 'jpeg', quality: 70, fullPage: true, clip: { x: 0, y: 0, width: 420, height: altura } });
    // Solo se usa la liga si hay una; con varias (por perfil) es mejor que la persona elija.
    salida[a.url] = { v: 2, img, fecha: new Date().toISOString().slice(0, 10), registro: forms.length === 1 ? forms[0] : null };
  } catch (e) {
    console.log(`${a.url}: ${e.message.split('\n')[0]}`);
    if (antes) salida[a.url] = antes;
  }
  await pag.close();
}
await nav.close();
fs.writeFileSync('capturas.json', JSON.stringify(salida, null, 1) + '\n');
console.log(`capturas: ${Object.keys(salida).length} páginas`);
