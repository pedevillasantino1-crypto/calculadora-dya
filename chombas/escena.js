// Todo lo 3D: la chomba, sus colores y estampados, y los objetos que flotan alrededor.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export {T};

function lienzo(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c;
}
// Relieve de tejido: alto(x,y) en 0..1 → mapa de normales repetible.
function normales(n, alto, fuerza) {
  const c = lienzo(n, n, g => {
    const d = g.createImageData(n, n), H = (x, y) => alto(((x + n) % n) / n, ((y + n) % n) / n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = new T.Vector3((H(x - 1, y) - H(x + 1, y)) * fuerza, (H(x, y - 1) - H(x, y + 1)) * fuerza, 1).normalize(), i = (y * n + x) * 4;
      d.data[i] = v.x * 127 + 128; d.data[i + 1] = v.y * 127 + 128; d.data[i + 2] = v.z * 127 + 128; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  });
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const TAU = Math.PI * 2;
const pique = normales(128, (x, y) => { // panal: dos ondas cruzadas
  const a = x * 4, b = y * 4 + (Math.floor(a) % 2) * .5;
  return Math.pow(Math.abs(Math.sin(a * Math.PI) * Math.sin(b * Math.PI)), .6);
}, 2.2);
pique.repeat.set(62, 62);
const canale = normales(64, x => Math.abs(Math.sin(x * TAU)), 2.5);
canale.repeat.set(110, 110);

export const PATRON = {lisa: 0, rayas: 1, franja: 2};

export async function cargar() {
  const b64 = (await import('./modelos.js')).default;
  const g = await new GLTFLoader().parseAsync(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer, '');
  g.scene.updateMatrixWorld(true);
  const partes = {}, cosas = {};
  for (const top of g.scene.children[0]?.name === 'chomba' ? g.scene.children : g.scene.children.flatMap(c => c.children.length ? [c] : [])) {
    if (top.name !== 'chomba') { cosas[top.name] = top; continue; }
    top.traverse(m => {
      if (!m.isMesh) return;
      // posiciones a coordenadas reales, para poder dibujar rayas y bordado
      const src = m.geometry, p = src.attributes.position, q = src.attributes.normal, u = src.attributes.uv, k = p.count;
      const P = new Float32Array(k * 3), N = new Float32Array(k * 3), U = new Float32Array(k * 2), v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < k; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3);
        v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, i * 3);
        U[i * 2] = u.getX(i); U[i * 2 + 1] = u.getY(i);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.BufferAttribute(U, 2)); geo.setIndex(src.index);
      if (m.material.name === 'boton') geo.computeVertexNormals();
      partes[m.material.name] = geo;
    });
  }
  return {partes, cosas};
}

// Bordado del pecho: tres botones, o las iniciales que escriba la persona.
function bordar(c, texto, color) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h); g.fillStyle = color; g.strokeStyle = color;
  if (texto) {
    g.font = `${texto.length > 2 ? 120 : 150}px Chango, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, w / 2, h / 2 + 8, w - 16);
  } else for (let i = -1; i < 2; i++) { g.beginPath(); g.arc(w / 2 + i * 62, h / 2, 25, 0, TAU); g.fill(); }
  // puntadas
  g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
  for (let x = -h; x < w; x += 6) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * .5, 0); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
}

export function crearChomba(partes) {
  const grupo = new T.Group();
  const cb = lienzo(320, 200, () => {}), tb = new T.CanvasTexture(cb); tb.colorSpace = T.SRGBColorSpace; tb.anisotropy = 8;
  const u = {uPat: {value: 0}, uC2: {value: new T.Color()}, uBord: {value: tb}};
  const tela = (mapa, fuerza) => new T.MeshPhysicalMaterial({side: T.DoubleSide, roughness: .82, sheen: .35, sheenRoughness: .5, normalMap: mapa, normalScale: new T.Vector2(fuerza, fuerza)});
  const conDibujo = manga => {
    const m = tela(pique, .55);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;uniform float uPat;uniform vec3 uC2;uniform sampler2D uBord;')
        .replace('#include <color_fragment>', `
        float d=${manga ? '(abs(vP.x)-.5)*.72-(vP.y-.8)*.69' : '.62-vP.y'};float aa=fwidth(d)+.0005;float r=0.;
        if(uPat>.5&&uPat<1.5){float f=abs(fract(d/.17)-.5)*.17;r=1.-smoothstep(.028-aa,.028+aa,f);}
        if(uPat>1.5){${manga ? '' : 'r=smoothstep(.17-aa,.17+aa,d)*(1.-smoothstep(.47-aa,.47+aa,d));r*=1.-smoothstep(.205-aa,.205+aa,d)*(1.-smoothstep(.225-aa,.225+aa,d));r*=1.-smoothstep(.415-aa,.415+aa,d)*(1.-smoothstep(.435-aa,.435+aa,d));'}}
        diffuseColor.rgb=mix(diffuseColor.rgb,uC2,r);
        ${manga ? '' : 'vec2 b=(vP.xy-vec2(.17,.475))/vec2(.24,.15);if(vNo.z>.1&&vP.z>0.&&all(greaterThan(b,vec2(0.)))&&all(lessThan(b,vec2(1.)))){vec4 t=texture2D(uBord,b);diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a);}'}`);
    };
    m.customProgramCacheKey = () => 'tela' + manga;
    return m;
  };
  const mat = {cuerpo: conDibujo(false), manga: conDibujo(true), cuello: tela(canale, .5), puno: tela(canale, .5), tapeta: tela(pique, .4),
    boton: new T.MeshPhysicalMaterial({roughness: .25, clearcoat: 1, side: T.DoubleSide})};
  for (const k in partes) { const m = new T.Mesh(partes[k], mat[k]); m.castShadow = k !== 'boton'; m.receiveShadow = k !== 'boton'; grupo.add(m); }
  // o = {tela, cuello, boton, patron, raya, iniciales}
  grupo.vestir = o => {
    mat.cuerpo.color.set(o.tela); mat.manga.color.set(o.tela);
    for (const k of ['cuello', 'puno', 'tapeta']) mat[k].color.set(o.cuello);
    mat.boton.color.set(o.boton); u.uC2.value.set(o.raya || o.cuello); u.uPat.value = PATRON[o.patron];
    for (const k of ['cuerpo', 'manga']) mat[k].sheenColor.set(o.tela).lerp(new T.Color('#fff'), .3);
    bordar(cb, o.iniciales, o.bordado || o.cuello); tb.needsUpdate = true;
  };
  return grupo;
}

// Cinta de tela que envuelve la chomba.
export function crearCinta() {
  const N = 220, M = 8, pos = [], uv = [], idx = [], v = new T.Vector3(), c = new T.Vector3(), up = new T.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = Math.PI * 1.12 - t * TAU * 1.1, r = 1.22 + .12 * Math.sin(t * 9) + .3 * Math.pow(Math.abs(t - .5) * 2, 3), an = .105 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), .45);
    c.set(Math.cos(a) * r, -1.12 + 1.75 * Math.pow(t, 1.5) + .09 * Math.sin(t * 17), Math.sin(a) * r * .8);
    up.set(Math.cos(a) * 1.1 * Math.sin(t * 15 + 1), 1, Math.sin(a) * 1.1 * Math.sin(t * 15 + 1)).normalize();
    for (let j = 0; j <= M; j++) { const s = j / M * 2 - 1; v.copy(c).addScaledVector(up, s * an); v.x += Math.cos(a) * .03 * Math.cos(s * 3); v.z += Math.sin(a) * .03 * Math.cos(s * 3); pos.push(v.x, v.y, v.z); uv.push(t * 3, j / M * .13); }
    if (i < N) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j; idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshPhysicalMaterial({side: T.DoubleSide, roughness: .55, sheen: .5, normalMap: canale, normalScale: new T.Vector2(.3, .3)}));
  m.castShadow = true; return m;
}

function carretel(color) {
  const g = new T.Group(), madera = new T.MeshStandardMaterial({color: '#d9a066', roughness: .6}), pts = [];
  for (let i = 0; i <= 120; i++) pts.push(new T.Vector2(.3 + .012 * Math.abs(Math.sin(i * Math.PI / 4)) + .03 * Math.sin(i / 120 * Math.PI), -.36 + i / 120 * .72));
  g.add(new T.Mesh(new T.LatheGeometry(pts, 40), new T.MeshStandardMaterial({color, roughness: .5})));
  for (const y of [-.43, .43]) { const d = new T.Mesh(new T.CylinderGeometry(y > 0 ? .36 : .42, y > 0 ? .42 : .36, .14, 40), madera); d.position.y = y; g.add(d); }
  const h = new T.Mesh(new T.CylinderGeometry(.1, .1, .02, 24), new T.MeshStandardMaterial({color: '#4a2c14'})); h.position.y = .505; g.add(h);
  const c = new T.CatmullRomCurve3([[.33, -.1, 0], [.55, -.3, .1], [.6, -.6, 0], [.85, -.62, -.1], [.95, -.85, 0]].map(p => new T.Vector3(...p)));
  g.add(new T.Mesh(new T.TubeGeometry(c, 40, .014, 6), new T.MeshStandardMaterial({color, roughness: .5})));
  return g;
}
export function crearCosa(cosas, tipo, color) {
  if (tipo === 'hilo') return carretel(color);
  const o = cosas[tipo].clone(true);
  if (tipo === 'boton') o.traverse(m => { if (m.isMesh) m.material = new T.MeshPhysicalMaterial({color, roughness: .2, clearcoat: 1}); });
  const g = new T.Group(); g.add(o); return g;
}

export function crearEscena(canvas, opciones = {}) {
  const r = new T.WebGLRenderer({canvas, antialias: true, alpha: true, ...opciones});
  r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const s = new T.Scene(), pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .62;
  const sol = new T.DirectionalLight('#fff', 2.3); sol.position.set(-2.6, 3.6, 4.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.normalBias = .02; sol.shadow.bias = -.0006;
  Object.assign(sol.shadow.camera, {left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12});
  const borde = new T.DirectionalLight('#fff', 1.6); borde.position.set(3.5, 1.5, -3);
  s.add(sol, borde);
  const cam = new T.PerspectiveCamera(28, 1, .1, 60); cam.position.z = 6.2;
  return {r, s, cam, sol, borde};
}
