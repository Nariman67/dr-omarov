// Живой фон и фарфоровый зуб. Чистый WebGL2, без библиотек.
// Фон: зимняя ночь, северное сияние зеркально от центра, мерцающие звёзды, тёплый свет гирлянды. Считается в половинном разрешении.
// Зуб: настоящее фото + карта глубины, сетка выдавлена по глубине, блик эмали идёт за светом.

const FULL_V = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;

const BG_F = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uR;uniform float uT,uS;
uniform vec3 uA,uB;
uniform vec4 uP,uTo;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(3.1,1.7);a*=.5;}return s;}
// звёзды в сетке: в каждой клетке не больше одной, мерцают каждая в своём ритме
float stars(vec2 f,float cell,float th,float rad){
  vec2 sp=f/cell,id=floor(sp),fr=fract(sp)-.5;
  float r=h(id);
  if(r<th)return 0.;
  vec2 off=(vec2(h(id+7.1),h(id+3.3))-.5)*.62;
  float d=length(fr-off);
  float tw=.5+.5*sin(uT*(.7+2.2*h(id+1.3))+r*60.);
  return smoothstep(rad,0.,d)*(.35+.65*tw)*(.45+.55*h(id+9.7));
}
void main(){
  vec2 f=gl_FragCoord.xy;vec2 uv=f/uR;float asp=uR.x/uR.y;
  vec2 p=vec2((uv.x-.5)*asp,uv.y);
  vec3 col=mix(uB,uA,smoothstep(0.,1.,uv.y));
  // северное сияние: мягкие ленты, зеркально от центра экрана
  float t=uT*.03;
  vec2 q=vec2(sqrt(p.x*p.x+.02),p.y+uS*.14)*1.2;
  vec2 w=vec2(fbm(q+vec2(t,-.5*t)),fbm(q+vec2(-.6*t,t)+4.7));
  float s0=fbm(q*.9+w*1.5+vec2(0.,.4*t));
  float band=smoothstep(.5,.64,s0)*(1.-smoothstep(.64,.84,s0));
  vec3 aur=mix(vec3(.10,.36,.72),vec3(.34,.27,.74),smoothstep(.3,.7,fbm(q*1.4-t*2.)));
  col+=aur*band*(.07+.11*uv.y);
  col+=vec3(.05,.09,.2)*smoothstep(.35,.8,s0)*.4;
  // звёзды: мелкие и редкие крупные, плывут медленнее страницы
  vec2 fs=f/uR.y*900.;
  float st=stars(fs-vec2(0.,uS*120.),26.,.9,.1)*.7+stars(fs-vec2(0.,uS*70.)+vec2(13.,7.),61.,.9,.075)*1.2;
  col+=vec3(.84,.9,1.)*st*(.3+.7*smoothstep(0.,.7,uv.y));
  // тёплый свет гирлянды сверху и морозная дымка снизу
  vec2 g=p-vec2(0.,1.08);
  col+=vec3(1.,.76,.42)*.07*exp(-dot(g,g)*2.8)+vec3(.3,.46,1.)*.05*exp(-dot(g,g)*.9);
  col+=vec3(.5,.64,.95)*.045*smoothstep(.34,0.,uv.y);
  col*=1.-.28*smoothstep(.3,1.08,abs(p.x)/asp*2.);
  // свет за указателем и тёплое сияние вокруг зуба-игрушки
  vec2 pd=(f-uP.xy)/uR.y;float pl=exp(-dot(pd,pd)*7.)*uP.z;
  col+=vec3(.25,.36,.7)*.07*pl;
  vec2 td=(f-uTo.xy)/max(uTo.z,1.);
  col+=vec3(1.,.84,.58)*exp(-dot(td,td)*.9)*.085*uTo.w+vec3(.4,.55,1.)*exp(-dot(td,td)*.35)*.05*uTo.w;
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
  a+=uGlow*vec3(.55,.68,1.)*.10*(1.-fr*.5);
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

export class Bg {
  constructor(canvas, scale) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('нет WebGL2');
    this.c = canvas; this.scale = scale; this.pr = program(gl, FULL_V, BG_F); this.vao = gl.createVertexArray();
    this.lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
  }
  resize(w, h) {
    this.k = this.scale; const W = Math.max(2, Math.round(w * this.k)), H = Math.max(2, Math.round(h * this.k));
    if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    this.h = h;
  }
  // s: время, прокрутка, цвета неба (верх, низ), указатель, зуб (в css-пикселях окна)
  frame(s) {
    if (this.lost) return;
    const gl = this.gl, { p, u } = this.pr, k = this.k, H = this.h, fy = y => (H - y) * k;
    gl.viewport(0, 0, this.c.width, this.c.height); gl.useProgram(p); gl.bindVertexArray(this.vao);
    gl.uniform2f(u.uR, this.c.width, this.c.height); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uS, s.scroll / Math.max(1, H));
    gl.uniform3fv(u.uA, s.a); gl.uniform3fv(u.uB, s.b);
    gl.uniform4f(u.uP, s.px * k, fy(s.py), s.pk, 0);
    gl.uniform4f(u.uTo, s.tx * k, fy(s.ty), s.tr * k, s.to);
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
    const dk = s.dark; gl.uniform3f(u.uRim, .86 - .36 * dk, .9 - .26 * dk, 1);
    gl.uniform1f(u.uGlow, dk); gl.uniform1f(u.uFade, s.fade);
    gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }
}
