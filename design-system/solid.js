// SPDX-License-Identifier: Apache-2.0
// The symbol of a project as a solid block, printed like the diver: Flame faces, sides in white and ink, and lines that hang from it.
//   const s = solid(); s.draw(canvas, 'M8 4v23l6-6...', { yaw: .5 });
// One hidden WebGL canvas draws all of them. Each visible canvas has one pixel for each cell. Returns null where WebGL 2 is missing.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R, turn, at; uniform vec3 hush; uniform float zoom, deep, melt, run, tail, only, stop, paper; uniform sampler2D D; out vec4 O;
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float bayer(vec2 p){ ivec2 q=ivec2(p)&7; int x=q.x^q.y, y=q.y; int v=((x&1)<<5)|((y&1)<<4)|(((x>>1)&1)<<3)|(((y>>1)&1)<<2)|(((x>>2)&1)<<1)|((y>>2)&1); return (float(v)+.5)/64.; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float flat2(vec2 p){ vec2 q=clamp(p,-1.12,1.12); return texture(D,vec2(q.x,-q.y)/2.24+.5).r+length(p-q); }
float map(vec3 p){ p.yz=rot(turn.y)*p.yz; p.xz=rot(turn.x)*p.xz; vec2 w=vec2(flat2(p.xy),abs(p.z)-deep); return min(max(w.x,w.y),0.)+length(max(w,0.)); }
void main(){
  vec2 c=floor(gl_FragCoord.xy); float H=R.y-tail; vec2 foot=vec2(at.x*R.x,tail+at.y*H), uv=(c+.5-foot)/H*2./zoom; float a=bayer(c);
  float id=floor(c.x/2.), band=floor(id/5.), r1=hash(vec2(id,1.)), r2=hash(vec2(band,2.)), j=mix(r1,r2,.8), L=mix(-.62-.5*j,.75-.3*j,smoothstep(0.,1.,clamp(melt*1.5-.5*j,0.,1.)));
  if(uv.y<L){ uv=vec2((id*2.+1.-foot.x)/H*2./zoom,L); a=.12+.80*mix(hash(vec2(band,4.)),hash(vec2(id,4.)),.42); if(only==1.||c.y<tail*(.05+.9*r1)||fract((c.y+run*(.4+r2))/(30.+90.*r1))<.06||(only>1.5&&(hash(vec2(band,9.))>.7||c.y<stop+stop*.22*r1*r1))){ O=vec4(0); return; } } else if(only>1.5){ O=vec4(0); return; }
  vec3 ro=vec3(0,0,5.2), rd=normalize(vec3(uv*.36,-1.)); float t=3.1,h; bool hit=false;
  for(int i=0;i<64;i++){ h=map(ro+rd*t); if(h<.003){ hit=true; break; } t+=h*.9; if(t>7.6) break; }
  if(!hit){ O=vec4(0); return; }
  vec3 p=ro+rd*t; vec2 e=vec2(.006,0); vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))), q=n; q.yz=rot(turn.y)*q.yz; q.xz=rot(turn.x)*q.xz;
  vec3 ink=vec3(.0314,.0431,.0510), flame=vec3(1.,.4706,.2235), white=vec3(1); bool quiet=gl_FragCoord.y>=hush.x&&gl_FragCoord.y<hush.y&&gl_FragCoord.x<hush.z;
  // On Flame: white faces, sides in ink, and nothing at all behind words.
  if(paper>.5){ if(quiet){ O=vec4(0); return; } white=flame; flame=vec3(1); } else if(quiet) flame=white=vec3(.2275,.2549,.2784);
  if(abs(q.z)>.8){ O=vec4(flame,1.); return; }
  float l=.10+.85*max(dot(n,normalize(vec3(-.5,.8,.6))),0.)+.45*pow(max(dot(n,normalize(vec3(.95,.1,-.1))),0.),1.5); O=vec4(smoothstep(.05,.9,l)>a?white:ink,1.);
}`;
/** Signed distance to the strokes of a glyph, in units of half the glyph. The loop in line() is that of TinySDF, https://github.com/mapbox/tiny-sdf, Copyright (c) 2016-2024 Mapbox, Inc., BSD-2-Clause. THIRD-PARTY.txt has the text and travels with this file. */
function field(d, n = 160) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), k = n / (32 * 1.12);
  x.setTransform(k, 0, 0, k, n / 2 - 16 * k, n / 2 - 16 * k); x.lineWidth = 3.1; x.lineCap = 'square'; x.lineJoin = 'miter'; x.miterLimit = 10; x.stroke(new Path2D(d));
  const a = x.getImageData(0, 0, n, n).data, far = 1e9, pass = (inside) => {
    const f = new Float64Array(n * n), row = new Float64Array(n), out = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < n * n; i++) f[i] = (a[i * 4 + 3] > 127) === inside ? 0 : far;
    const line = () => { let k = 0; v[0] = 0; z[0] = -far; z[1] = far; for (let q = 1; q < n; q++) { let s = 0; do { const r = v[k]; s = (row[q] + q * q - row[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = far; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) ** 2 + row[v[k]]; } };
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) row[j] = f[j * n + i]; line(); for (let j = 0; j < n; j++) f[j * n + i] = out[j]; }
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) row[i] = f[j * n + i]; line(); for (let i = 0; i < n; i++) f[j * n + i] = out[i]; }
    return f;
  };
  const near = pass(true), hole = pass(false), s = new Float32Array(n * n); for (let i = 0; i < n * n; i++) s[i] = (Math.sqrt(near[i]) - Math.sqrt(hole[i])) * 2.24 / n; return { s, n };
}
export function solid() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
  // Some browsers answer with noise when a page reads a canvas back. An empty canvas reads as zeros, or no block can be made.
  if (!gl || document.createElement('canvas').getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 8, 8).data.some(Boolean)) return null;
  const shader = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let u; const made = new Map(), shown = new Map();
  const make = () => {
    made.clear(); const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}')); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray());
    u = Object.fromEntries(['R', 'turn', 'at', 'hush', 'zoom', 'deep', 'melt', 'run', 'tail', 'only', 'stop', 'paper'].map((n) => [n, gl.getUniformLocation(p, n)]));
  };
  const texture = (d) => { if (!made.has(d)) { const { s, n } = field(d), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, n, n, 0, gl.RED, gl.FLOAT, s); made.set(d, t); } return made.get(d); };
  /** yaw, pitch: the pose. deep: half the thickness. melt, run, tail, only, stop, hush: the lines and the words, as for the diver. paper: 1 to print on Flame. width, height: cells. */
  const draw = (to, d, o = {}) => { shown.set(to, [d, o]); paint(to, d, o); }, paint = (to, d, { width = to.width, height = to.height, yaw = .5, pitch = -.2, at = [.5, .55], zoom = 1.1, deep = .3, melt = 0, run = 0, tail = 0, only = 0, stop = 0, paper = 0, hush = [0, 0] }) => {
    if (canvas.width < width) canvas.width = width; if (canvas.height < height) canvas.height = height; if (to.width !== width || to.height !== height) { to.width = width; to.height = height; }
    gl.viewport(0, 0, width, height); gl.bindTexture(gl.TEXTURE_2D, texture(d)); gl.uniform2f(u.R, width, height); gl.uniform2f(u.turn, yaw, pitch); gl.uniform2f(u.at, ...at); gl.uniform3f(u.hush, hush[0], hush[1], hush[2] ?? 1e6);
    for (const [k, v] of Object.entries({ zoom, deep, melt, run, tail, only, stop, paper })) gl.uniform1f(u[k], v); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const x = to.getContext('2d'); x.clearRect(0, 0, width, height); x.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  };
  try { make(); } catch { return null; }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { make(); for (const [to, [d, o]] of shown) paint(to, d, o); });
  return { draw };
}
