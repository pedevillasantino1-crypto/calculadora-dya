// Visor 360°: fotos de la chomba en tela blanca, teñidas en vivo con el color elegido.
export const CUADROS = 36;
const lineal = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const VS = 'attribute vec2 p;uniform vec4 r;uniform float g;uniform float a;varying vec2 u;void main(){u=vec2(p.x+.5,.5-p.y);float c=cos(g),s=sin(g);vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*r.zw;gl_Position=vec4(r.x+q.x/a,r.y+q.y,0,1);}';
// arriba la foto, abajo la máscara (rojo: bordado, verde: botones)
const FS = `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec3 tela,logo,boton;uniform float sombra;
void main(){
  if(sombra>0.){float s=0.;for(int i=0;i<5;i++)for(int j=0;j<5;j++)s+=texture2D(t,u+(vec2(float(i),float(j))-2.)*.0208).a;gl_FragColor=vec4(0.,0.,0.,s/25.*sombra);return;}
  vec4 f=texture2D(t,vec2(u.x,clamp(u.y,.001,.998)*.5));if(f.a<.004)discard;
  vec3 m=texture2D(t,vec2(u.x,.5+clamp(u.y,.002,.999)*.5)).rgb;
  vec3 L=pow(f.rgb/f.a,vec3(2.2))*2.05;float l=dot(L,vec3(.3,.6,.1));L*=pow(max(l,.02),.75);l=pow(l,1.75);
  vec3 c=mix(mix(tela,logo,smoothstep(.15,.7,m.r)),boton,smoothstep(.2,.7,m.g));
  L=mix(L,vec3(.62+.55*sqrt(l)),smoothstep(.15,.7,m.r));  // el hilo brilla más que la tela
  float hondo=clamp(1.-l,0.,1.);                       // en los pliegues el color rebota y se satura
  vec3 o=pow(c,vec3(1.+hondo*.28))*L*mix(1.05,1.,l)+.011*L*L;
  o=(o*(1.+o/2.2))/(1.+o);o*=1.17;                     // curva de película
  gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2))*f.a,f.a);}`;

export function crearVisor(lienzo) {
  const gl = lienzo.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: true}); if (!gl) throw Error('sin WebGL');
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), u = Object.fromEntries(['r', 'g', 'a', 'tela', 'logo', 'boton', 'sombra'].map(n => [n, U(n)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const tex = [], som = [];
  // silueta chica con margen: al ampliarla queda una sombra difusa
  const sombra = m => { const c = document.createElement('canvas'), n = 48; c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, m.width, m.width, n / 6, n / 6, n / 1.5, n / 1.5); const t = gl.createTexture(); textura(t, c); return t; };
  const textura = (t, m) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const cargar = i => new Promise((ok, mal) => { const m = new Image(); m.onload = () => { const t = gl.createTexture(); textura(t, m); tex[i] = t; som[i] = sombra(m); ok(); }; m.onerror = mal; m.src = `img/360/${String(i).padStart(2, '0')}.webp`; });
  const cerca = i => { for (let d = 0; d <= CUADROS / 2; d++) for (const s of [d, -d]) { const k = ((i + s) % CUADROS + CUADROS) % CUADROS; if (tex[k]) return k; } };
  return {
    cargar,
    async resto(alCargar) { const orden = [...Array(CUADROS).keys()].slice(1).sort((a, b) => (a % 4 > 0) - (b % 4 > 0)); for (let i = 0; i < orden.length; i += 4) { await Promise.all(orden.slice(i, i + 4).map(k => cargar(k).catch(() => {}))); alCargar?.(); } },
    limpiar(w, h) { if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    // x, y y tam en unidades de media altura de pantalla
    dibujar(c, giro, x, y, tam, inclina) {
      const a = lienzo.width / lienzo.height, k = cerca(Math.round(giro / (Math.PI * 2) * CUADROS)); if (k === undefined) return;
      gl.bindTexture(gl.TEXTURE_2D, som[k]); gl.uniform1f(u.a, a); gl.uniform1f(u.g, inclina);
      gl.uniform1f(u.sombra, .34); gl.uniform4f(u.r, (x + .1 * tam) / a, y - .1 * tam, tam * 1.56, tam * 1.56); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1f(u.sombra, 0); gl.uniform4f(u.r, x / a, y, tam, tam); gl.uniform3fv(u.tela, lineal(c.tela)); gl.uniform3fv(u.logo, lineal(c.logo)); gl.uniform3fv(u.boton, lineal(c.boton)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
