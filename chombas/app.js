import {CHOMBAS, TALLES, REGALO, WHATSAPP, pesos} from './datos.js';
import {crearVisor, CUADROS} from './visor.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const porId = id => CHOMBAS.find(c => c.id === id), claro = c => c.oscuro || '#fff';

// ---------- estado ----------
let actual = 0, talle = 'M', regalo = false, cant = 1, pedido = [];
try { pedido = (JSON.parse(localStorage.getItem('helguera')) || []).filter(i => porId(i.id)); } catch {}
const hot = window.claude?.hot;
const guardar = () => { try { localStorage.setItem('helguera', JSON.stringify(pedido)); } catch {} };
const unidad = i => porId(i.id).precio + (i.regalo ? REGALO : 0);

// ---------- dibujo de la página ----------
const vars = c => `--f:${c.fondo};--l:${c.luz};--t:${claro(c)};--a:${c.acento};--s:${c.sobre}`;
$('puntos').innerHTML = CHOMBAS.map((c, i) => `<button data-i="${i}" aria-label="${c.nombre}" style="--c:${c.tela};--d:${c.tela}"><i></i></button>`).join('');
$('grilla').innerHTML = CHOMBAS.map((c, i) => `<article class="tarjeta" style="${vars(c)}"><div class="foto"><img src="img/${c.id}.jpg" alt="Chomba lisa ${c.nombre} con Helguera bordado en el pecho" width="760" height="860" loading="lazy"></div><div class="linea"><h3>${c.nombre}</h3><b>${pesos(c.precio)}</b></div><p>${c.lema}</p><div class="botones"><button data-armar="${i}">Verla</button><button class="lleno" data-sumar="${c.id}">Agregar M</button></div></article>`).join('');
$('mosaico').innerHTML = [['bordado', 'francia', 'Marca bordada', 'Helguera en hilo, chica, en el pecho. No se despega ni se borra.'], ['cuello', 'blanco', 'Cuello', 'Acanalado, del mismo color que la chomba.'], ['botones', 'ladrillo', 'Tres botones', 'Cosidos en cruz sobre tapeta reforzada.'], ['tejido', 'mostaza', 'Piqué', 'Trama fina que deja pasar el aire.'], ['espalda', 'rosa', 'Espalda', 'Lisa de punta a punta, sin estampas.'], ['ruedo', 'celeste', 'Ruedo', 'Doble costura para que no se ondule.']]
  .map(([f, id, t, d]) => `<figure style="${vars(porId(id))}"><img src="img/d-${f}.jpg" alt="Detalle: ${t.toLowerCase()}" width="900" height="675" loading="lazy"><figcaption><h3>${t}</h3>${d}</figcaption></figure>`).join('');
$('cosas').innerHTML = ['hilo0', 'boton0', 'percha0', 'boton1', 'hilo1', 'boton2'].map((n, i) => `<img class="c${i}" src="img/c-${n}.webp" alt="" width="520" height="520">`).join('');
$('medidas').innerHTML = [['S', 50, 70, 20], ['M', 53, 72, 21], ['L', 56, 74, 22], ['XL', 59, 76, 23], ['XXL', 62, 78, 24]].map(f => `<tr><td>${f[0]}</td>${f.slice(1).map(n => `<td>${n} cm</td>`).join('')}</tr>`).join('');
$('pReg').textContent = '+' + pesos(REGALO);

const ops = (caja, lista, val) => { // conserva los botones para no perder el foco
  if (!caja.children.length) caja.innerHTML = lista.map(o => `<button type="button" data-v="${o}">${o}</button>`).join('');
  for (const b of caja.children) b.setAttribute('aria-pressed', b.dataset.v === val);
};
function pintarPanel() {
  const c = CHOMBAS[actual];
  ops($('oTalle'), TALLES, talle);
  $('cant').textContent = cant; $('regalo').checked = regalo;
  $('total').textContent = pesos(cant * unidad({id: c.id, regalo}));
}
function mostrar(i, dir = i > actual ? 1 : -1, primera) {
  i = (i + CHOMBAS.length) % CHOMBAS.length; if (i === actual && !primera) return;
  actual = i; const c = CHOMBAS[i], r = document.documentElement.style;
  r.setProperty('--fondo', c.fondo); r.setProperty('--luz', c.luz); r.setProperty('--acento', c.acento); r.setProperty('--sobre', c.sobre); r.setProperty('--texto', claro(c));
  r.setProperty('--dir', dir);
  $('ficha').innerHTML = `<h2>${c.nombre}</h2><p class="lema">${c.lema}</p><p class="precio">${pesos(c.precio)}</p>`;
  $('poster').src = `img/${c.id}.jpg`;
  for (const b of $('puntos').children) b.setAttribute('aria-pressed', b.dataset.i == i);
  pintarPanel(); mundo?.cambiar(dir, primera);
}
let mundo = null;

// ---------- controles ----------
const ancho = matchMedia('(min-width:900px)'), ubicar = () => $(ancho.matches ? 'ranuraA' : 'ranuraB').append($('panel'));
ancho.addEventListener('change', ubicar); ubicar();
$('puntos').onclick = e => { const b = e.target.closest('button'); if (b) mostrar(+b.dataset.i); };
$('antes').onclick = () => mostrar(actual - 1, -1); $('sigue').onclick = () => mostrar(actual + 1, 1);
$('oTalle').onclick = e => { const b = e.target.closest('button'); if (b) { talle = b.dataset.v; pintarPanel(); } };
$('regalo').onchange = e => { regalo = e.target.checked; pintarPanel(); };
$('mas').onclick = () => { cant = Math.min(20, cant + 1); pintarPanel(); }; $('menos').onclick = () => { cant = Math.max(1, cant - 1); pintarPanel(); };
const irAlTope = () => scrollTo({top: $('escenario').offsetHeight, behavior: quieto ? 'auto' : 'smooth'});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-armar]'), s = e.target.closest('[data-sumar]');
  if (a) { mostrar(+a.dataset.armar); irAlTope(); }
  if (s) { const c = porId(s.dataset.sumar); sumar({id: c.id, talle: 'M', regalo: false}, 1); }
});
$('panel').onsubmit = e => { e.preventDefault(); const c = CHOMBAS[actual]; sumar({id: c.id, talle, regalo}, cant); cant = 1; pintarPanel(); };
addEventListener('scroll', () => {
  const p = Math.min(1, Math.max(0, scrollY / $('escenario').offsetHeight));
  $('escenario').style.setProperty('--p', p); mundo?.scroll(p);
  $('capa').inert = p < .5; document.querySelector('header').classList.toggle('sobre', p > .92); document.querySelector('header').classList.toggle('solido', scrollY > $('escenario').offsetHeight + 12);
}, {passive: true});

// ---------- pedido ----------
const clave = i => [i.id, i.talle, i.regalo].join('|');
let reloj; const avisar = t => { $('toast').textContent = t; $('toast').classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => $('toast').classList.remove('ver'), 2200); };
function sumar(item, n) {
  const ya = pedido.find(i => clave(i) === clave(item)); if (ya) ya.n += n; else pedido.push({...item, n});
  pintarPedido(); avisar(`${porId(item.id).nombre}, talle ${item.talle}: agregada`);
}
const detalle = i => `Talle ${i.talle}${i.regalo ? ', con caja de regalo' : ''}`;
const totalPedido = () => pedido.reduce((a, i) => a + i.n * unidad(i), 0);
const texto = () => ['Hola Helguera, quiero este pedido:', ...pedido.map(i => `${i.n} × Chomba ${porId(i.id).nombre} (${detalle(i)}) ${pesos(i.n * unidad(i))}`), `Total: ${pesos(totalPedido())}`].join('\n');
function pintarPedido() {
  guardar(); $('cuenta').textContent = pedido.reduce((a, i) => a + i.n, 0); $('suma').textContent = pesos(totalPedido()); $('aviso').textContent = '';
  $('items').innerHTML = pedido.length ? pedido.map((i, k) => `<li><div class="foto" style="--f:${porId(i.id).fondo}"><img src="img/${i.id}.jpg" alt=""></div><div><b>${porId(i.id).nombre}</b><p>${esc(detalle(i))}</p><div class="linea"><span class="cant"><button data-k="${k}" data-d="-1" aria-label="Una menos">−</button><output>${esc(i.n)}</output><button data-k="${k}" data-d="1" aria-label="Una más">+</button></span><b>${pesos(i.n * unidad(i))}</b></div></div></li>`).join('') : '<li class="vacio">Todavía no elegiste ninguna. Elegí un color y aparece acá.</li>';
  $('accion').innerHTML = WHATSAPP && pedido.length ? `<a href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto())}" target="_blank" rel="noopener">Pedir por WhatsApp</a>` : `<button id="copiar" ${pedido.length ? '' : 'disabled'}>Copiar pedido</button>`;
}
$('items').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const i = pedido[b.dataset.k]; i.n += +b.dataset.d; if (i.n < 1) pedido.splice(b.dataset.k, 1); pintarPedido(); };
$('accion').onclick = async e => { if (e.target.id !== 'copiar') return; try { await navigator.clipboard.writeText(texto()); $('aviso').textContent = 'Copiado. Pegalo en el chat del local.'; } catch { $('aviso').textContent = 'No se pudo copiar desde este navegador.'; } };
$('abrir').onclick = () => $('carrito').showModal(); $('cerrar').onclick = () => $('carrito').close();
$('carrito').onclick = e => { if (e.target === $('carrito')) $('carrito').close(); };

pintarPedido(); mostrar(0, 1, true); dispatchEvent(new Event('scroll'));
// si la página se actualiza sola, no se pierde lo elegido
hot?.snapshot?.(() => ({actual, talle, regalo, cant}));
const volver = d => { if (!d || d.talle === undefined) return; ({talle, regalo, cant} = d); mostrar(d.actual, 1, true); };
hot?.ready ? hot.ready(volver) : volver(hot?.data);

// ---------- la chomba grande ----------
try {
  const v = crearVisor($('lienzo')), VUELTA = Math.PI * 2, esc = $('escenario');
  await v.cargar(0);
  let W = 1, H = 1, p = 0, t0 = 0, cambio = 1, dir = 1, giro = 0, vel = 0, arrastra = false, px = 0, A = CHOMBAS[actual], B = null, sucio = true, visible = true;
  const capas = [...$('cosas').children];
  const medir = () => { W = esc.clientWidth; H = esc.clientHeight; sucio = true; };
  mundo = {scroll: x => { p = x; sucio = true; }, cambiar(d, primera) { B = primera || quieto ? null : A; A = CHOMBAS[actual]; cambio = B ? 0 : 1; dir = d; giro = 0; vel = 0; sucio = true; }};
  const z = $('giro');
  z.onpointerdown = e => { arrastra = true; px = e.clientX; z.setPointerCapture(e.pointerId); };
  z.onpointermove = e => { if (arrastra) { vel = (e.clientX - px) * .012; giro += vel; px = e.clientX; sucio = true; } };
  z.onpointerup = z.onpointercancel = () => { arrastra = false; };
  z.onkeydown = e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) { giro += d * VUELTA / CUADROS; sucio = true; e.preventDefault(); } };
  function cuadro(ahora) {
    const dt = Math.min(.05, (ahora - t0) / 1000), t = quieto ? 0 : ahora / 1000; t0 = ahora;
    if (visible && p > 0 && W && (!quieto || sucio)) {
      if (cambio < 1) cambio = Math.min(1, cambio + dt / 1.05);
      if (!arrastra) { giro += vel; vel *= .93; }
      const k = 1 - Math.pow(1 - cambio, 3), grande = W >= 900, a = W / H, d = Math.min(devicePixelRatio, 2);
      const tam = grande ? Math.min(1.74, a * 1.02) : Math.min(1.3, a * 2.02), y = (grande ? .0 : -.1) - (1 - p) * 2 + Math.sin(t * 1.1) * .008, x0 = grande ? -.03 * a : 0, lejos = a + tam;
      v.limpiar(Math.round(W * d), Math.round(H * d));
      if (B) { v.dibujar(B, -dir * k * 2.4, x0 - dir * lejos * k, y, tam, 0); if (cambio >= 1) B = null; }
      v.dibujar(A, giro + dir * (1 - k) * 2.4, x0 + dir * lejos * (1 - k), y, tam, Math.sin(t * .7) * .008 - dir * (1 - k) * .12);
      capas.forEach((o, i) => { o.style.transform = `translateY(${(Math.sin(t * .8 + i * 2) * 9).toFixed(1)}px) rotate(${(Math.sin(t * .5 + i * 1.7) * 7 + giro * 6).toFixed(1)}deg)`; });
      sucio = false;
    }
    requestAnimationFrame(cuadro);
  }
  new ResizeObserver(medir).observe(esc); medir(); p = Math.min(1, scrollY / esc.offsetHeight);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(esc);
  document.documentElement.classList.add('con3d'); requestAnimationFrame(cuadro);
  await v.resto(() => { sucio = true; }); window.listo = true;
} catch (e) { mundo = null; document.documentElement.classList.remove('con3d'); console.warn('Sin visor, quedan las fotos:', e); }
