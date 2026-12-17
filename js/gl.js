// Живой фон и фарфоровый зуб. Чистый WebGL2, без библиотек.
// Фон: свет, прошедший сквозь воду, лежит бликами на фарфоре. Считается в половинном разрешении.
// Зуб: настоящее фото + карта глубины, сетка выдавлена по глубине, блик эмали идёт за светом.

const FULL_V = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;

const WATER_F = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uR;uniform float uT,uS,uK;
uniform vec3 uA,uB;
uniform vec4 uD1,uD2,uP,uTo;
uniform float uTd;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// световая сетка от ряби на поверхности воды
float caus(vec2 p,float t){
  p=p*6.2831853-250.;
  vec2 i=p;float c=1.;
  for(int n=0;n<4;n++){
    float k=t*(1.-3.5/float(n+1));
    i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+k)*200.),p.y/(cos(i.y+k)*200.)));
  }
  c/=4.;c=1.17-pow(c,1.4);
  return clamp(pow(abs(c),8.),0.,1.);
}
float zone(vec4 z,float y){return smoothstep(z.x-z.z,z.x+z.z,y)*(1.-smoothstep(z.y-z.z,z.y+z.z,y));}
void main(){
  vec2 f=gl_FragCoord.xy;float y=f.y/uR.y;vec2 uv=f/uR.y;
  vec3 col=mix(uB,uA,smoothstep(0.,1.,y));
  vec2 w=(f/uR-vec2(.12,1.08))*vec2(uR.x/uR.y,1.);
  col+=vec3(.030,.034,.033)*smoothstep(1.25,0.,length(w));
  vec2 q=uv*.75+vec2(0.,uS*.00016);
  float t=uT*.16;
  float c=caus(q,t)*.65+caus(q*.62+vec2(.31,.73),t*.8+11.)*.5;
  vec2 pd=(f-uP.xy)/uR.y;float pl=exp(-dot(pd,pd)*5.)*uP.z;
  float fall=.45+.55*y;
  // лучи света сверху слева, как сквозь толщу воды
  vec2 rd=uv-vec2(-.25*uR.x/uR.y,1.3);float an=atan(rd.y,rd.x);
  float ray=(.5+.5*sin(an*34.+uT*.13))*(.5+.5*sin(an*57.-uT*.09+1.3));
  ray=pow(ray,2.5)*smoothstep(2.3,.25,length(rd));
  vec3 lite=col+vec3(.96,1.,.99)*(c*(.15+.22*pl)*fall+ray*.07)+vec3(.02,.03,.028)*pl;
  // тень и собранный в пятно свет под зубом
  vec2 td=(f-uTo.xy)/max(uTo.z,1.);
  float sh=exp(-(td.x*td.x*2.6+(td.y+.92)*(td.y+.92)*26.))*uTo.w;
  lite*=1.-sh*.10;
  lite+=vec3(.9,1.,.97)*exp(-(td.x*td.x*14.+(td.y+.9)*(td.y+.9)*110.))*.07*uTo.w*(.6+.4*sin(uT*.9));
  // тёмная глубина: запись и подвал
  float dk=max(zone(uD1,f.y),zone(uD2,f.y));
  vec3 night=mix(vec3(.031,.090,.086),vec3(.058,.145,.137),y);
  vec3 deep=night+vec3(.22,.58,.52)*(c*(.13+.26*pl)*(.45+.55*y)+ray*.05);
  deep+=vec3(.16,.42,.38)*exp(-dot(td,td)*1.3)*.42*uTo.w*uTd;
  col=mix(lite,deep,dk);
  col+=(h(f+fract(uT))-.5)/255.;
  o=vec4(col,1.);
}`;

const TOOTH_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 aUv;
uniform mat4 uM,uVP;uniform vec3 uS;uniform sampler2D uD;
out vec2 vUv;out vec3 vW;
void main(){float z=texture(uD,aUv).r*uS.z-uS.z*.42;vec4 w=uM*vec4((aUv.x-.5)*uS.x,(.5-aUv.y)*uS.y,z,1.);vUv=aUv;vW=w.xyz;gl_Position=uVP*w;}`;

const TOOTH_F = `#version 300 es
precision highp float;
in vec2 vUv;in vec3 vW;out vec4 o;
uniform mat4 uM;uniform vec3 uS,uL,uCam,uRim;uniform sampler2D uC,uD;uniform float uGlow,uFade;
void main(){
  vec4 c=texture(uC,vUv);
  if(c.a<.01)discard;
  vec3 g=texture(uD,vUv).rgb;
  vec3 n=normalize(mat3(uM)*normalize(vec3(-g.g*uS.z/uS.x,g.b*uS.z/uS.y,1.)));
  vec3 V=normalize(uCam-vW),L=normalize(uL-vW),H=normalize(L+V);
  float nl=max(dot(n,L),0.),nh=max(dot(n,H),0.),nv=max(dot(n,V),0.);
  vec3 a=c.rgb/c.a;
  a*=.9+.15*nl;
  a+=(pow(nh,80.)*.6+pow(nh,16.)*.06)*vec3(1.,.99,.97);
  float fr=pow(1.-nv,2.6);
  a=mix(a,uRim,fr*.5);
  a+=uGlow*vec3(.5,.92,.85)*.10*(1.-fr*.5);
  a=min(a,1.);
  float al=c.a*uFade;
  o=vec4(a*al,al);
}`;

const D = 3.7320508; // камера при угле обзора 30°
const perspective = (asp, f = D, n = .1, r = 14) => [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0];
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const turn = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : ax === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}

export class Water {
  constructor(canvas, scale) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('нет WebGL2');
    this.c = canvas; this.scale = scale; this.pr = program(gl, FULL_V, WATER_F); this.vao = gl.createVertexArray();
    this.lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
  }
  resize(w, h) {
    this.k = this.scale; const W = Math.max(2, Math.round(w * this.k)), H = Math.max(2, Math.round(h * this.k));
    if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    this.h = h;
  }
  // s: время, прокрутка, цвета, тёмные зоны (в css-пикселях окна), указатель, зуб
  frame(s) {
    if (this.lost) return;
    const gl = this.gl, { p, u } = this.pr, k = this.k, H = this.h, fy = y => (H - y) * k;
    gl.viewport(0, 0, this.c.width, this.c.height); gl.useProgram(p); gl.bindVertexArray(this.vao);
    gl.uniform2f(u.uR, this.c.width, this.c.height); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uS, s.scroll); gl.uniform1f(u.uK, k);
    gl.uniform3fv(u.uA, s.a); gl.uniform3fv(u.uB, s.b);
    const z = (r, e) => r ? [fy(r.bottom), fy(r.top), e * k, 0] : [-1e5, -1e5, 1, 0];
    gl.uniform4fv(u.uD1, z(s.dark1, 90)); gl.uniform4fv(u.uD2, z(s.dark2, 90));
    gl.uniform4f(u.uP, s.px * k, fy(s.py), s.pk, 0);
    gl.uniform4f(u.uTo, s.tx * k, fy(s.ty), s.tr * k, s.to); gl.uniform1f(u.uTd, s.td);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

export class Tooth {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('нет WebGL2');
    this.c = canvas; this.pr = program(gl, TOOTH_V, TOOTH_F); this.ready = false; this.q = 1;
    const G = 110, v = new Float32Array((G + 1) * (G + 1) * 2), ix = new Uint32Array(G * G * 6); let k = 0;
    for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) { v[k++] = x / G; v[k++] = y / G; }
    k = 0; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const a = y * (G + 1) + x; ix.set([a, a + G + 1, a + 1, a + 1, a + G + 1, a + G + 2], k); k += 6; }
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.ni = ix.length;
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    this.lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
  }
  async load(color, depth) {
    const img = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
    const [c, d] = await Promise.all([img(color), img(depth)]), gl = this.gl;
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.dep = this.relief(d); this.ready = true;
  }
  // глубина: сглаживаю и сразу считаю наклон поверхности, чтобы блик шёл ровно, без ступенек
  relief(img) {
    const gl = this.gl, w = img.naturalWidth, h = img.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const s = x.getImageData(0, 0, w, h).data, n = w * h; const a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = s[i * 4] / 255;
    for (let q = 0; q < 2; q++) {
      for (let y = 0, i = 0; y < h; y++) for (let k = 0; k < w; k++, i++) b[i] = (a[k > 1 ? i - 2 : i] + a[k ? i - 1 : i] + a[i] + a[k < w - 1 ? i + 1 : i] + a[k < w - 2 ? i + 2 : i]) / 5;
      for (let y = 0, i = 0; y < h; y++) for (let k = 0; k < w; k++, i++) a[i] = (b[y > 1 ? i - 2 * w : i] + b[y ? i - w : i] + b[i] + b[y < h - 1 ? i + w : i] + b[y < h - 2 ? i + 2 * w : i]) / 5;
    }
    const o = new Float32Array(n * 4);
    for (let y = 0, i = 0; y < h; y++) for (let k = 0; k < w; k++, i++) { o[i * 4] = a[i]; o[i * 4 + 1] = (a[k < w - 1 ? i + 1 : i] - a[k ? i - 1 : i]) * w / 2; o[i * 4 + 2] = (a[y < h - 1 ? i + w : i] - a[y ? i - w : i]) * h / 2; o[i * 4 + 3] = 1; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, o);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  resize(css, dpr) {
    this.css = css; const W = Math.round(css * Math.min(dpr, 2) * this.q);
    if (this.c.width !== W) { this.c.width = this.c.height = W; }
    this.c.style.width = this.c.style.height = css + 'px';
  }
  // s: поворот (yaw, pitch, roll), подъём, свет (lx, ly в -1..1), тёмная сцена 0..1, прозрачность
  frame(s) {
    if (!this.ready || this.lost) return;
    const gl = this.gl, { p, u } = this.pr;
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    let M = move(0, s.bob, 0); M = mul(M, turn('z', s.roll)); M = mul(M, turn('x', s.pitch)); M = mul(M, turn('y', s.yaw));
    const k = s.scale; M = mul(M, [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]);
    const VP = mul(perspective(1), move(0, 0, -D));
    gl.useProgram(p); gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uC, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.dep); gl.uniform1i(u.uD, 1);
    gl.uniformMatrix4fv(u.uM, false, M); gl.uniformMatrix4fv(u.uVP, false, VP);
    gl.uniform3f(u.uS, 1.62, 1.62, .62);
    gl.uniform3f(u.uL, s.lx * 1.6, .9 + s.ly * .9, 2.4); gl.uniform3f(u.uCam, 0, 0, D);
    const dk = s.dark; gl.uniform3f(u.uRim, .80 - .42 * dk, .90 - .15 * dk, .88 - .2 * dk);
    gl.uniform1f(u.uGlow, dk); gl.uniform1f(u.uFade, s.fade);
    gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }
}
