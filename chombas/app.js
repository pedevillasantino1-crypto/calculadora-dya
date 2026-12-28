import {CHOMBAS, CUELLOS, TALLES, EXTRA, WHATSAPP, pesos} from './datos.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PATRONES = [['lisa', 'Lisa'], ['rayas', 'Rayas'], ['franja', 'Franja']];
const porId = id => CHOMBAS.find(c => c.id === id), claro = c => c.oscuro || '#fff';

// ---------- estado ----------
const elec = Object.fromEntries(CHOMBAS.map(c => [c.id, {cuello: c.cuello, patron: c.patron}])); // retoques por chomba
let actual = 0, talle = 'M', iniciales = '', regalo = false, cant = 1, pedido = [];
try { pedido = (JSON.parse(localStorage.getItem('tresbotones')) || []).filter(i => porId(i.id)); } catch {}
const hot = window.claude?.hot;
const guardar = () => { try { localStorage.setItem('tresbotones', JSON.stringify(pedido)); } catch {} };
const ropa = (c = CHOMBAS[actual]) => {
  const e = elec[c.id], propio = e.cuello === c.cuello;
  const bordado = e.patron === 'rayas' ? (c.bordado || c.boton) : e.cuello;
  return {tela: c.tela, cuello: e.cuello, patron: e.patron, boton: propio ? c.boton : (e.cuello === '#fff3d9' ? '#5c2410' : '#fff3d9'), iniciales, bordado};
};
const unidad = i => porId(i.id).precio + (i.iniciales ? EXTRA.iniciales : 0) + (i.regalo ? EXTRA.regalo : 0);
const nombreCuello = h => CUELLOS.find(c => c[1] === h)?.[0] || 'De la casa';

// ---------- dibujo de la página ----------
const vars = c => `--f:${c.fondo};--l:${c.luz};--t:${claro(c)};--a:${c.acento};--s:${c.sobre}`;
$('puntos').innerHTML = CHOMBAS.map((c, i) => `<button data-i="${i}" aria-label="${c.nombre}" style="--c:${c.tela};--d:${c.cuello}"><i></i></button>`).join('');
$('grilla').innerHTML = CHOMBAS.map((c, i) => `<article class="tarjeta" style="${vars(c)}"><img src="img/${c.id}.webp" alt="Chomba ${c.nombre}" width="700" height="700" loading="lazy"><div class="linea"><h3>${c.nombre}</h3><b>${pesos(c.precio)}</b></div><p>${c.texto}</p><div class="botones"><button data-armar="${i}">Armarla</button><button class="lleno" data-sumar="${c.id}">Agregar en M</button></div></article>`).join('');
$('tiras').innerHTML = CHOMBAS.map((c, i) => `<button data-armar="${i}" style="${vars(c)}"><img src="img/${c.id}.webp" alt="" width="700" height="700" loading="lazy">${c.corto}</button>`).join('');
$('mosaico').innerHTML = [['cuello', 'cancha', 'Cuello', 'Acanalado y con cuerpo: queda parado, no se enrula.'], ['botones', 'chicle', 'Tres botones', 'Ni dos ni cuatro. El de arriba es optativo.'], ['puno', 'ladrillo', 'Puño', 'Con vivo al tono del cuello, abraza el brazo sin apretar.'], ['bordado', 'electrica', 'Bordado', 'Tus iniciales en el pecho, hasta tres letras.'], ['tejido', 'limonada', 'Piqué', 'Trama de panalcito que deja pasar el aire.'], ['percha', 'noche', 'Percha', 'Colgala húmeda y casi no pide plancha.']]
  .map(([f, id, t, d]) => { const c = porId(id); return `<figure style="${vars(c)}${id === 'noche' ? ';--f:#5a2338' : ''}"><img src="img/d-${f}.jpg" alt="Detalle: ${t.toLowerCase()}" width="900" height="675" loading="lazy"><figcaption><h3>${t}</h3>${d}</figcaption></figure>`; }).join('');
$('medidas').innerHTML = [['S', 50, 70, 20], ['M', 53, 72, 21], ['L', 56, 74, 22], ['XL', 59, 76, 23], ['XXL', 62, 78, 24]].map(f => `<tr><td>${f[0]}</td>${f.slice(1).map(n => `<td>${n} cm</td>`).join('')}</tr>`).join('');
$('pIni').textContent = '+' + pesos(EXTRA.iniciales); $('pReg').textContent = '+' + pesos(EXTRA.regalo);

const ops = (caja, lista, val) => { // conserva los botones para no perder el foco
  const k = lista.map(o => o[0]).join();
  if (caja.dataset.k !== k) { caja.dataset.k = k; caja.innerHTML = lista.map(o => `<button type="button" data-v="${o[0]}" ${o[2] ? `aria-label="${o[1]}" title="${o[1]}" style="--c:${o[0]}"` : ''}>${o[2] ? '<i></i>' : o[1]}</button>`).join(''); }
  for (const b of caja.children) b.setAttribute('aria-pressed', b.dataset.v === val);
};
function pintarPanel() {
  const c = CHOMBAS[actual], e = elec[c.id];
  ops($('oTalle'), TALLES.map(t => [t, t]), talle);
  const cu = CUELLOS.slice(); if (!cu.some(x => x[1] === c.cuello)) cu.splice(-1, 1, ['De la casa', c.cuello]);
  ops($('oCuello'), cu.map(([n, h]) => [h, n, 1]), e.cuello);
  ops($('oPatron'), PATRONES, e.patron);
  $('cant').textContent = cant; $('iniciales').value = iniciales; $('regalo').checked = regalo;
  $('total').textContent = pesos(cant * unidad({id: c.id, iniciales, regalo}));
}
function mostrar(i, dir = i > actual ? 1 : -1, primera) {
  i = (i + CHOMBAS.length) % CHOMBAS.length; if (i === actual && !primera) return;
  actual = i; const c = CHOMBAS[i], r = document.documentElement.style;
  r.setProperty('--fondo', c.fondo); r.setProperty('--luz', c.luz); r.setProperty('--acento', c.acento); r.setProperty('--sobre', c.sobre); r.setProperty('--texto', claro(c));
  r.setProperty('--lema', c.id === 'electrica' ? '#fff' : c.oscuro ? '#96001f' : c.acento); r.setProperty('--dir', dir);
  $('ficha').innerHTML = `<h2>${c.nombre}</h2><p class="lema">${c.lema}</p><p class="texto">${c.texto}</p><p class="precio">${pesos(c.precio)}</p>`;
  $('fantasma').innerHTML = `<span>${c.corto}</span>`; $('poster').src = `img/${c.id}.webp`;
  for (const b of $('puntos').children) b.setAttribute('aria-pressed', b.dataset.i == i);
  pintarPanel(); mundo?.cambiar(dir, primera);
}
let mundo = null;
const retoque = () => { pintarPanel(); mundo?.vestir(); };

// ---------- controles ----------
const ancho = matchMedia('(min-width:900px)'), ubicar = () => $(ancho.matches ? 'ranuraA' : 'ranuraB').append($('panel'));
ancho.addEventListener('change', ubicar); ubicar();
$('puntos').onclick = e => { const b = e.target.closest('button'); if (b) mostrar(+b.dataset.i); };
$('antes').onclick = () => mostrar(actual - 1, -1); $('sigue').onclick = () => mostrar(actual + 1, 1);
$('oTalle').onclick = e => { const b = e.target.closest('button'); if (b) { talle = b.dataset.v; pintarPanel(); } };
$('oCuello').onclick = e => { const b = e.target.closest('button'); if (b) { elec[CHOMBAS[actual].id].cuello = b.dataset.v; retoque(); } };
$('oPatron').onclick = e => { const b = e.target.closest('button'); if (b) { elec[CHOMBAS[actual].id].patron = b.dataset.v; retoque(); } };
$('iniciales').oninput = e => { iniciales = e.target.value.toUpperCase().replace(/[^\p{L}\d]/gu, '').slice(0, 3); retoque(); mundo?.frente(); };
$('regalo').onchange = e => { regalo = e.target.checked; pintarPanel(); };
$('mas').onclick = () => { cant = Math.min(20, cant + 1); pintarPanel(); }; $('menos').onclick = () => { cant = Math.max(1, cant - 1); pintarPanel(); };
const irAlTope = () => scrollTo({top: $('escenario').offsetHeight, behavior: quieto ? 'auto' : 'smooth'});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-armar]'), s = e.target.closest('[data-sumar]');
  if (a) { mostrar(+a.dataset.armar); irAlTope(); }
  if (s) { const c = porId(s.dataset.sumar); sumar({id: c.id, talle: 'M', cuello: c.cuello, patron: c.patron, iniciales: '', regalo: false}, 1); }
});
$('panel').onsubmit = e => { e.preventDefault(); const c = CHOMBAS[actual]; sumar({id: c.id, talle, ...elec[c.id], iniciales, regalo}, cant); cant = 1; pintarPanel(); };
addEventListener('scroll', () => {
  const p = Math.min(1, Math.max(0, scrollY / $('escenario').offsetHeight));
  $('escenario').style.setProperty('--p', p); mundo?.scroll(p);
  $('capa').inert = p < .5; document.querySelector('header').classList.toggle('solido', scrollY > $('escenario').offsetHeight + 12);
}, {passive: true});

// ---------- pedido ----------
const clave = i => [i.id, i.talle, i.cuello, i.patron, i.iniciales, i.regalo].join('|');
let reloj; const avisar = t => { $('toast').textContent = t; $('toast').classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => $('toast').classList.remove('ver'), 2200); };
function sumar(item, n) {
  const ya = pedido.find(i => clave(i) === clave(item)); if (ya) ya.n += n; else pedido.push({...item, n});
  pintarPedido(); avisar(`${porId(item.id).nombre}, talle ${item.talle}: agregada`);
}
const detalle = i => [`Talle ${i.talle}`, `cuello ${nombreCuello(i.cuello).toLowerCase()}`, PATRONES.find(p => p[0] === i.patron)?.[1].toLowerCase(), i.iniciales && `iniciales ${i.iniciales}`, i.regalo && 'caja de regalo'].filter(Boolean).join(', ');
const totalPedido = () => pedido.reduce((a, i) => a + i.n * unidad(i), 0);
const texto = () => ['Hola, quiero este pedido:', ...pedido.map(i => `${i.n} × ${porId(i.id).nombre} (${detalle(i)}) ${pesos(i.n * unidad(i))}`), `Total: ${pesos(totalPedido())}`].join('\n');
function pintarPedido() {
  guardar(); $('cuenta').textContent = pedido.reduce((a, i) => a + i.n, 0); $('suma').textContent = pesos(totalPedido()); $('aviso').textContent = '';
  $('items').innerHTML = pedido.length ? pedido.map((i, k) => `<li><div class="foto" style="--f:${porId(i.id).fondo}"><img src="img/${i.id}.webp" alt=""></div><div><b>${porId(i.id).nombre}</b><p>${esc(detalle(i))}</p><div class="linea"><span class="cant"><button data-k="${k}" data-d="-1" aria-label="Una menos">−</button><output>${esc(i.n)}</output><button data-k="${k}" data-d="1" aria-label="Una más">+</button></span><b>${pesos(i.n * unidad(i))}</b></div></div></li>`).join('') : '<li class="vacio">Todavía no elegiste ninguna. Armá la tuya y aparece acá.</li>';
  $('accion').innerHTML = WHATSAPP && pedido.length ? `<a href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto())}" target="_blank" rel="noopener">Pedir por WhatsApp</a>` : `<button id="copiar" ${pedido.length ? '' : 'disabled'}>Copiar pedido</button>`;
}
$('items').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const i = pedido[b.dataset.k]; i.n += +b.dataset.d; if (i.n < 1) pedido.splice(b.dataset.k, 1); pintarPedido(); };
$('accion').onclick = async e => { if (e.target.id !== 'copiar') return; try { await navigator.clipboard.writeText(texto()); $('aviso').textContent = 'Copiado. Pegalo en el chat del local.'; } catch { $('aviso').textContent = 'No se pudo copiar desde este navegador.'; } };
$('abrir').onclick = () => $('carrito').showModal(); $('cerrar').onclick = () => $('carrito').close();
$('carrito').onclick = e => { if (e.target === $('carrito')) $('carrito').close(); };

pintarPedido(); mostrar(0, 1, true); dispatchEvent(new Event('scroll'));
// si la página se actualiza sola, no se pierde lo elegido
hot?.snapshot?.(() => ({actual, talle, iniciales, regalo, cant, elec}));
const volver = d => { if (!d || d.talle === undefined) return; ({talle, iniciales, regalo, cant} = d); Object.assign(elec, d.elec); mostrar(d.actual, 1, true); };
hot?.ready ? hot.ready(volver) : volver(hot?.data);

// ---------- 3D ----------
try {
  const E = await import('./escena.js'), {T} = E;
  const {r, s, cam, sol, borde} = E.crearEscena($('lienzo'));
  const [{partes, cosas}] = await Promise.all([E.cargar(), document.fonts.load('40px Chango').catch(() => {})]);
  const mk = () => { const g = new T.Group(), ch = E.crearChomba(partes), cinta = E.crearCinta(), adornos = new T.Group(); g.add(ch, cinta); s.add(g, adornos); return {g, ch, cinta, adornos, x: 0}; };
  let A = mk(), B = mk(); B.g.visible = B.adornos.visible = false;
  const intro = new T.Group(); s.add(intro);
  const cosa = (gr, [t, x, y, z, e, c], k) => { const o = E.crearCosa(cosas, t, c); o.userData = {x, y, z, e, k, r: k * 1.7}; gr.add(o); };
  [['pelota', -.72, .62, 0, .62], ['boton', .68, .66, 0, .5, '#f04fb4'], ['limon', .8, -.52, .4, .85], ['hilo', -.8, -.5, .3, .6, '#e0142c'], ['boton', -.24, -.78, .6, .36, '#ffc917'], ['lentes', .28, -.76, .4, .7], ['hilo', .4, .66, 0, .38, '#4c62ff'], ['boton', -.4, .84, -.3, .3, '#a9e4f5']].forEach((c, k) => cosa(intro, c, k));

  let vw = 1, vh = 1, alto = 0, aire = 1, p = 0, t0 = performance.now(), cambio = 1, dir = 1, giro = 0, vel = 0, arrastra = false, tam = 1;
  const medir = () => {
    const w = $('escenario').clientWidth, h = $('escenario').clientHeight; if (!w || !h) return;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(w, h, false);
    const tan = Math.tan(14 * Math.PI / 180), grande = w >= 900; cam.aspect = w / h;
    cam.position.z = Math.max(grande ? 5.9 : 6.6, 2.5 / cam.aspect / 2 / tan); cam.updateProjectionMatrix();
    vh = 2 * cam.position.z * tan; vw = vh * cam.aspect; aire = grande ? 1 : .42; alto = grande ? .04 * vh : -.07 * vh; tam = Math.min(1, .55 + vw / 9);
  };
  const vestirTodo = (X, c) => {
    X.ch.vestir(ropa(c)); X.cinta.material.color.set(c.cinta); X.cinta.material.sheenColor.set(c.cinta);
    X.adornos.clear(); c.cosas.forEach((d, k) => cosa(X.adornos, d, k)); borde.color.set(c.luz);
  };
  mundo = {
    vestir: () => A.ch.vestir(ropa()), scroll: v => { p = v; }, frente: () => { giro = 0; vel = 0; quietoHasta = performance.now() + 4000; },
    cambiar(d, primera) { if (primera || quieto) { vestirTodo(A, CHOMBAS[actual]); cambio = 1; B.g.visible = B.adornos.visible = false; return; } [A, B] = [B, A]; vestirTodo(A, CHOMBAS[actual]); A.g.visible = A.adornos.visible = B.g.visible = B.adornos.visible = true; cambio = 0; dir = d; giro = 0; }
  };
  let quietoHasta = 0, px = 0;
  const z = $('giro');
  z.onpointerdown = e => { arrastra = true; px = e.clientX; z.setPointerCapture(e.pointerId); };
  z.onpointermove = e => { if (arrastra) { vel = (e.clientX - px) * .011; giro += vel; px = e.clientX; } };
  z.onpointerup = z.onpointercancel = () => { arrastra = false; };

  const colocar = (gr, t, x0, y0) => gr.children.forEach(o => {
    const d = o.userData, f = 1 - d.z / cam.position.z; // corrige perspectiva para que x,y sean fracciones de pantalla
    o.position.set((d.x * vw / 2 + x0) * f, (d.y * (gr !== intro && d.y > 0 ? aire : 1) * vh / 2 + y0) * f + Math.sin(t * .9 + d.k * 2) * .06, d.z);
    o.scale.setScalar(d.e * tam); o.rotation.set(d.r + t * .22, d.r * .6 + t * .3, d.r * .3);
  });
  function cuadro(ahora) {
    const dt = Math.min(.05, (ahora - t0) / 1000), t = quieto ? 0 : ahora / 1000; t0 = ahora;
    if (cambio < 1) cambio = Math.min(1, cambio + dt / .95);
    const k = 1 - Math.pow(1 - cambio, 3), sube = -(1 - p) * vh, W = vw * 1.05 + 1.2;
    if (!arrastra) { giro += vel; vel *= .94; if (Math.abs(vel) < .001 && ahora > quietoHasta) giro += (Math.round(giro / (Math.PI * 2)) * Math.PI * 2 - giro) * .012; }
    const poner = (X, x, spin) => {
      X.g.position.set(x, sube + alto + Math.sin(t * 1.1) * .035, 0); X.ch.rotation.set(.07, Math.sin(t * .55) * .28 + giro + spin, 0);
      X.cinta.rotation.y = Math.sin(t * .4) * .25 + giro * .5 + spin * .6; colocar(X.adornos, t, x * 1.25, sube);
    };
    poner(A, dir * W * (1 - k), dir * (1 - k) * 4);
    if (B.g.visible) { poner(B, -dir * W * k, -dir * k * 3); if (cambio >= 1) B.g.visible = B.adornos.visible = false; }
    sol.target.position.copy(A.g.position); sol.position.set(A.g.position.x - 2.6, A.g.position.y + 3.6, 4.2); sol.target.updateMatrixWorld();
    intro.visible = p < 1; colocar(intro, t, 0, p * vh); r.render(s, cam);
  }
  new ResizeObserver(() => { medir(); cuadro(performance.now()); }).observe($('escenario'));
  medir(); p = Math.min(1, scrollY / $('escenario').offsetHeight); mundo.cambiar(1, true);
  document.documentElement.classList.add('con3d');
  new IntersectionObserver(([e]) => r.setAnimationLoop(e.isIntersecting ? cuadro : null)).observe($('escenario'));
  window.listo = true;
} catch (e) { mundo = null; document.documentElement.classList.remove('con3d'); console.warn('Sin 3D, quedan las fotos:', e); }
