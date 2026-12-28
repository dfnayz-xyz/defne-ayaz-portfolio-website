// Shared parts of the world: the aura, color separation, the rainbow, pages. Rooms are in rooms.js.
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const work = slug => WORKS.find(w => w.slug === slug);
const roomOf = slug => ROOMS.find(r => r.works.includes(slug));
const isVideo = p => /\.(mp4|mov|webm)$/i.test(p);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const inkOn = hex => { const [r, g, b] = rgb(hex); return .299 * r + .587 * g + .114 * b > .55 ? "#000" : "#fff"; };
const media = (p, alt = "", lazy = true) => isVideo(p)
  ? `<video src="${p}" muted loop playsinline preload="none" data-play aria-label="${esc(alt)}"></video>`
  : `<img src="${p}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""} draggable="false" onerror="(this.closest('figure')||this).remove()">`;
// letters with their own aura
const rings = t => ROOMS.slice().reverse().map((r, i) =>
  `<span aria-hidden="true" style="position:absolute;inset:0;padding:inherit;color:${r.color};-webkit-text-stroke:${((7 - i) * .042).toFixed(3)}em ${r.color};stroke-linejoin:round">${esc(t)}</span>`).join("") + `<span style="position:relative">${esc(t)}</span>`;

/* ---------- which colors have been found ---------- */
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem("rainbow") || "[]")); } catch (e) {}
const open7 = () => ROOMS.every(r => found.has(r.id));
function find(id) {
  if (found.has(id)) return;
  found.add(id);
  try { localStorage.setItem("rainbow", JSON.stringify([...found])); } catch (e) {}
}

/* ---------- one animation loop per page ---------- */
let stops = [];
function loop(fn) {
  let id, last = performance.now(), dead = false;
  const step = t => { if (dead) return; const dt = Math.min(.05, (t - last) / 1000); last = t; fn(t / 1000, dt); id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  stops.push(() => { dead = true; cancelAnimationFrame(id); });
}
function on(el, type, fn, opt) { el.addEventListener(type, fn, opt); stops.push(() => el.removeEventListener(type, fn, opt)); }

/* ---------- color separation ----------
   Seven copies of a picture, one per color. The weights add up to 1 in red, green and blue,
   so at distance 0 you see the untouched original, and apart you see what it was made of. */
const PLATES = (() => {
  const c = [[1, 0, 0], [1, .5, 0], [1, 1, 0], [0, 1, .1], [0, .7, 1], [.25, .1, 1], [.8, 0, 1]];
  const sum = [0, 1, 2].map(i => c.reduce((a, k) => a + k[i], 0));
  return c.map(k => k.map((v, i) => v / sum[i]));
})();
const Split = (() => {
  const defs = $("#defs");
  defs.innerHTML = `<filter id="split" x="-45%" y="-45%" width="190%" height="190%" color-interpolation-filters="sRGB">` +
    PLATES.map((p, i) => `<feColorMatrix in="SourceGraphic" result="c${i}" values=""/><feOffset in="c${i}" result="o${i}"/>`).join("") +
    PLATES.slice(1).map((p, i) => `<feComposite in="${i ? "s" + i : "o0"}" in2="o${i + 1}" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="s${i + 1}"/>`).join("") + `</filter>`;
  const mats = defs.querySelectorAll("feColorMatrix"), offs = defs.querySelectorAll("feOffset");
  let el = null, amt = 0, goal = 0, ang = 0, raf = 0, flip = 0;
  function draw(t) {
    amt += (goal - amt) * .13;
    if (!goal && amt < .004) { if (el) el.style.filter = ""; el = null; amt = 0; raf = 0; return; }
    const far = Math.min(46, Math.max(20, el.offsetWidth * .085)), g = 1 + amt * .4, a = still ? .6 : t / 1400;
    PLATES.forEach((p, i) => {
      const m = Math.max(...p), k = i - 3, turn = a + i * Math.PI * 2 / 7;
      // the plates open like a fan, then drift around the picture
      const dx = amt * (k * far * .62 + Math.cos(turn) * far * .5), dy = amt * (-Math.abs(k) * far * .16 + Math.sin(turn) * far * .5);
      mats[i].setAttribute("values", `${p[0] / m} 0 0 0 0 0 ${p[1] / m} 0 0 0 0 0 ${p[2] / m} 0 0 0 0 0 ${m * g} 0`);
      offs[i].setAttribute("dx", dx.toFixed(2)); offs[i].setAttribute("dy", dy.toFixed(2));
    });
    el.style.filter = `url(#split) opacity(${(flip ^= 1) ? 1 : .9999})`; // the tiny change makes Safari repaint
    raf = requestAnimationFrame(draw);
  }
  return {
    open(e) { if (el && el !== e) { el.style.filter = ""; amt = 0; } el = e; goal = 1; if (!raf) raf = requestAnimationFrame(draw); },
    close(e) { if (!e || e === el) goal = 0; },
    drop() { if (el) el.style.filter = ""; el = null; goal = amt = 0; }
  };
})();
function splits(el, target = el) {
  el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") Split.open(target); });
  el.addEventListener("pointerleave", () => Split.close(target));
  el.addEventListener("focus", () => { if (el.matches(":focus-visible")) Split.open(target); });
  el.addEventListener("blur", () => Split.close(target));
}

/* ---------- small WebGL helper: one full-screen shader ---------- */
function shader(canvas, frag) {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, `#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0,1);}`));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;precision highp sampler2DArray;out vec4 o;\n" + frag));
  gl.linkProgram(p); gl.useProgram(p);
  const loc = {};
  stops.push(() => gl.getExtension("WEBGL_lose_context")?.loseContext());
  const u = n => loc[n] ??= gl.getUniformLocation(p, n);
  let dpr = 1;
  return {
    gl, u,
    fit() { dpr = Math.min(1.5, devicePixelRatio || 1); const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); return dpr; },
    draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
}
const texSetup = (gl, target) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(target, k, v); };

/* ---------- home ---------- */
const AURA = `
uniform sampler2DArray f;uniform vec2 res;uniform float dpr,t,unit;uniform vec4 ob[7];uniform float rot[7];uniform float wide[7];uniform vec3 col[7];
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;float D=1e5;
  for(int i=0;i<7;i++){
    vec2 q=p-ob[i].xy;float c=cos(rot[i]),s=sin(rot[i]);q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y)/ob[i].z;
    float l=length(q);vec2 k=l>.485?q/l*.485:q;
    float d=(texture(f,vec3(k+.5,float(i))).r*.5+max(l-.485,0.))*ob[i].z;
    D=sm(D,d,unit*1.3);
  }
  float a=atan(p.y-res.y/dpr*.5,p.x-res.x/dpr*.5);
  D+=unit*(.10*sin(D/unit*1.3-t*1.1)+.07*sin(a*5.+t*.5)*smoothstep(0.,unit*2.,D));
  float px=1.2/dpr,e=unit*.12;vec3 c=vec3(1);           // a thin white skin around the body
  for(int i=0;i<7;i++){c=mix(c,col[i],smoothstep(-px,px,D-e));e+=wide[i]*unit;}
  // past violet the rainbow starts again, further away and paler
  for(int k=1;k<4;k++)for(int i=0;i<7;i++){c=mix(c,mix(col[i],vec3(1),.28*float(k)),smoothstep(-px,px,D-e));e+=unit*.8;}
  o=vec4(c,1);
}`;
function fields(gl) {
  const n = FIELD_SIZE, all = new Float32Array(n * n * 7);
  ROOMS.forEach((r, i) => {
    const b = atob(FIELDS[r.object]), u = Uint8Array.from(b, c => c.charCodeAt(0)), v = new Int16Array(u.buffer);
    for (let j = 0; j < v.length; j++) all[i * n * n + j] = v[j] / 32767;
  });
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R16F, n, n, 7, 0, gl.RED, gl.FLOAT, all);
  texSetup(gl, gl.TEXTURE_2D_ARRAY);
}
// where each object sits in the body: x and y from the center, longest side, tilt. In units of body height.
const POSE = [[.0, .385, .29, -.07], [-.012, .222, .245, .1], [.012, .078, .215, 0], [-.008, -.062, .2, -.09], [.012, -.192, .2, 0], [-.004, -.318, .235, .03], [.02, -.43, .19, -.12]];

function showHome() {
  const view = $("#v-home"), body = $("#body"), canvas = $("#aura").cloneNode();
  $("#aura").replaceWith(canvas);
  body.innerHTML = ROOMS.map((r, i) => `<a href="#${r.id}" aria-label="${r.name}" style="z-index:${i + 1}"><img src="world/obj/${r.object}.webp" alt="" draggable="false"></a>`).join("");
  const els = [...body.children], g = shader(canvas, AURA);
  if (g) {
    fields(g.gl);
    g.gl.uniform3fv(g.u("col"), ROOMS.flatMap(r => rgb(r.color)));
  } else canvas.remove();
  const st = ROOMS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, held: false }));
  const at = i => {
    const H = view.clientHeight, W = view.clientWidth, h = W < 700 ? Math.min(H - 330, W * 1.4) : Math.min(H * .9, W * 1.75), p = POSE[i];
    return { x: W / 2 + p[0] * h, y: H / 2 + p[1] * h + (W < 700 ? -22 : 0), s: p[2] * h, r: p[3] };
  };
  els.forEach((el, i) => {
    let sx, sy, moved = 0;
    splits(el, el.firstChild);
    el.addEventListener("pointerenter", e => e.pointerType === "mouse" && tip(ROOMS[i].name, ROOMS[i].color));
    el.addEventListener("pointerleave", () => tip());
    el.addEventListener("focus", () => el.matches(":focus-visible") && tip(ROOMS[i].name, ROOMS[i].color, el));
    el.addEventListener("blur", () => tip());
    el.addEventListener("dragstart", e => e.preventDefault());
    el.addEventListener("pointerdown", e => { sx = e.clientX - st[i].x; sy = e.clientY - st[i].y; moved = 0; st[i].held = true; st[i].ox = e.clientX; st[i].oy = e.clientY; el.setPointerCapture(e.pointerId); if (e.pointerType !== "mouse") Split.open(el.firstChild); });
    el.addEventListener("pointermove", e => { if (!st[i].held) return; moved = Math.max(moved, Math.hypot(e.clientX - st[i].ox, e.clientY - st[i].oy)); st[i].x = e.clientX - sx; st[i].y = e.clientY - sy; });
    const up = () => { st[i].held = false; Split.close(el.firstChild); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("click", e => { if (moved > 8) e.preventDefault(); });
  });
  const wide = ROOMS.map(() => .82);
  let mx = 0, my = 0;
  on(view, "pointermove", e => {
    mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
    if (e.target === canvas && e.pointerType === "mouse") { const b = band(e.clientX, e.clientY); over = b; tip(b < 0 ? "" : ROOMS[b].name, b < 0 ? "" : ROOMS[b].color); }
  });
  on(view, "pointerleave", () => { over = -1; tip(); });
  let over = -1, want = null, got = -1;
  const read = () => {
    if (!want || !g) return;
    const px = new Uint8Array(4), d = canvas.width / canvas.clientWidth;
    g.gl.readPixels(want[0] * d, canvas.height - want[1] * d, 1, 1, g.gl.RGBA, g.gl.UNSIGNED_BYTE, px);
    let best = 1e9; got = -1;
    if (px[0] + px[1] + px[2] > 750) return;
    ROOMS.forEach((r, i) => [0, .28, .56, .84].forEach(m => { const c = rgb(r.color).map(v => (v + (1 - v) * m) * 255), q = Math.hypot(c[0] - px[0], c[1] - px[1], c[2] - px[2]); if (q < best) { best = q; got = i; } }));
  };
  const frame = (t, dt) => {
    const H = view.clientHeight, W = view.clientWidth, unit = Math.max(W / 14.5, 34), ob = [], ro = [];
    els.forEach((el, i) => {
      const s = st[i], a = at(i);
      if (!s.held) { s.vx += (-s.x * 60 - s.vx * 7) * dt; s.vy += (-s.y * 60 - s.vy * 7) * dt; s.x += s.vx * dt; s.y += s.vy * dt; } else s.vx = s.vy = 0;
      const sway = still ? 0 : Math.sin(t * .9 + i * .8), x = a.x + s.x + (sway * .006 + mx * (i - 3) * .012) * H, y = a.y + s.y + (still ? 0 : Math.sin(t * 1.1 + i) * .003 * H);
      const r = a.r + sway * .035 + s.x / 900 + (i === 4 && !still ? t * .5 : 0), z = OBJ_SIZE[ROOMS[i].object], k = a.s / Math.max(...z), w = z[0] * k, h = z[1] * k;
      if (el._s !== a.s) { el.style.width = w + "px"; el.style.height = h + "px"; el._s = a.s; }
      el.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(${r}rad)`;
      ob.push(x, y, a.s / FIELD_FIT, 0); ro.push(r);
      wide[i] += ((over === i ? 1.25 : found.has(ROOMS[i].id) ? .95 : .78) - wide[i]) * .1;
    });
    if (!g) return;
    const d = g.fit(), gl = g.gl;
    gl.uniform2f(g.u("res"), canvas.width, canvas.height); gl.uniform1f(g.u("dpr"), d); gl.uniform1f(g.u("t"), still ? 0 : t); gl.uniform1f(g.u("unit"), unit);
    gl.uniform4fv(g.u("ob"), ob); gl.uniform1fv(g.u("rot"), ro); gl.uniform1fv(g.u("wide"), wide);
    g.draw(); read();
  };
  const band = (x, y) => { want = [x, y]; return got; };
  loop(frame);
  on(canvas, "click", e => {
    want = [e.clientX, e.clientY - view.getBoundingClientRect().top]; frame(performance.now() / 1000, 0);
    if (got >= 0) { wipeAt = [e.clientX, e.clientY]; location.hash = ROOMS[got].id; }
  });
}

function tip(text, color, el) {
  const t = $("#tip");
  t.classList.toggle("on", !!text);
  if (!text) return;
  t.textContent = text;
  if (el) { const b = el.getBoundingClientRect(); move(b.right, b.top + b.height / 2); }
}
const move = (x, y) => { const t = $("#tip"); t.style.transform = `translate(${Math.min(x + 18, innerWidth - t.offsetWidth - 8)}px,${Math.max(8, y - 40)}px)`; };
addEventListener("pointermove", e => move(e.clientX, e.clientY), { passive: true });

/* ---------- the rainbow in the corner ---------- */
function bow(here) {
  const arcs = ROOMS.map((r, i) => {
    const R = 24 + i * 10.4; // red inside, violet outside, like the aura
    return `<a href="#${r.id}" aria-label="${r.name}${found.has(r.id) ? ", found" : ""}" data-n="${r.name}" class="${found.has(r.id) ? "got" : ""}${here === r.id ? " here" : ""}" style="--k:${r.color}"><path d="M${94 - R} 98A${R} ${R} 0 0 1 ${94 + R} 98"/></a>`;
  }).join("");
  $("#bow").innerHTML = `<svg viewBox="0 0 188 98"><path class="bed" d="M-4 98A98 98 0 0 1 192 98"/>${arcs}<a href="#mirror" aria-label="Mirror" data-n="${open7() ? "Mirror" : 7 - found.size + " to go"}" class="${open7() ? "open" : ""}"><circle class="door" cx="94" cy="98" r="15"/></a></svg>`;
  $("#bow").querySelectorAll("a").forEach(a => { a.onpointerenter = e => e.pointerType === "mouse" && tip(a.dataset.n); a.onpointerleave = () => tip(); });
}

/* ---------- one project ---------- */
function showProject(w) {
  const r = roomOf(w.slug), el = $("#v-project"), i = r.works.indexOf(w.slug), other = r.works[(i + 1) % r.works.length];
  const fig = p => `<figure>${media(p, w.title)}</figure>`;
  const all = [w.cover, ...w.media].filter(Boolean);
  const wall = w.sections.length
    ? w.sections.map(([t, kind, files]) => `<h2>${esc(t)}</h2>` + (kind === "set" ? `<div class="set" tabindex="0" role="group" aria-label="${esc(t)}">${files.map(fig).join("")}</div>` : files.map(f => files.length === 1 ? fig(f).replace("<figure", '<figure class="w"') : fig(f)).join(""))).join("")
    : all.map(fig).join("");
  el.style.setProperty("--c", r.color); el.style.setProperty("--on", inkOn(r.color));
  el.innerHTML = `<div class="ptop"><h1 style="position:relative">${rings(w.title)}</h1>
    <div><p>${esc(w.text)}</p><p>${w.year}. ${esc(w.ctx)}${w.made ? `. ${esc(w.made)}` : ""}.</p>
    ${w.links.length ? `<p class="lk">${w.links.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(" ")}</p>` : ""}</div></div>
    <div class="wall">${wall}</div>
    <p class="next"><a href="#${r.id}">Back to ${r.name}</a>${other !== w.slug ? `<a href="#${other}">${esc(work(other).title)}</a>` : ""}<a href="#home">Home</a></p>`;
  el.querySelectorAll("figure").forEach(f => {
    const m = f.firstElementChild;
    splits(f, m);
    f.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") Split.open(m); });
    for (const t of ["pointerup", "pointercancel"]) f.addEventListener(t, e => { if (e.pointerType !== "mouse") Split.close(m); });
  });
  player(el);
}
function player(el) {
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !still) v.play().catch(() => {}); else v.pause(); if (still) { v.controls = true; v.preload = "metadata"; } }), { rootMargin: "200px" });
  el.querySelectorAll("video[data-play]").forEach(v => io.observe(v));
  stops.push(() => { io.disconnect(); el.querySelectorAll("video").forEach(v => v.pause()); });
}

/* ---------- the plain list ---------- */
function showIndex() {
  document.querySelectorAll("#rows li").forEach(li => { const r = roomOf(li.id.slice(2)); if (r) li.style.setProperty("--k", r.color); });
  const u = $("#updates");
  if (!u.children.length) {
    u.innerHTML = UPDATES.map(([t, kind, y, p, link, text]) => { const m = `<span class="m">${media(p, t)}</span>`; return `<li>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${m}</a>` : m}<p>${esc(t)}, ${esc(kind)}, ${y}${text ? `. ${esc(text)}` : ""}</p></li>`; }).join("");
    $("#awards").innerHTML = AWARDS.map(([n, y]) => `<li>${esc(n)}${n.includes(y) ? "" : `, ${y}`}</li>`).join("");
  }
  player($("#v-index"));
}

/* ---------- moving between pages ---------- */
let wipeAt = null, first = true, current = null;
addEventListener("click", e => { if (e.target.closest("a")) wipeAt = [e.clientX || innerWidth / 2, e.clientY || innerHeight / 2]; }, true);
function wipe(color, then) {
  const w = $("#wipe");
  if (first || still || !w.animate) { first = false; return then(); }
  const [x, y] = wipeAt || [innerWidth / 2, innerHeight / 2], R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  // the seven colors arrive one behind another, ending on the color of the next page
  const list = ROOMS.map(r => r.color).filter(c => c !== color).slice(0, 4).concat(color);
  w.innerHTML = ""; w.style.visibility = "visible";
  let done = false; const go = () => { if (done) return; done = true; then(); w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 }).onfinish = () => { w.style.visibility = "hidden"; w.innerHTML = ""; }; };
  list.forEach((c, i) => {
    const d = document.createElement("div"); d.style.cssText = `position:absolute;left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:50%;background:${c};transform:scale(0)`;
    w.append(d);
    const a = d.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 420, delay: i * 55, easing: "cubic-bezier(.5,0,.4,1)", fill: "forwards" });
    if (i === list.length - 1) a.onfinish = go;
  });
  setTimeout(go, 1100);
}
function route() {
  const id = decodeURIComponent(location.hash.slice(1)) || "home";
  if (id === "main" || id === current) return;
  const room = ROOMS.find(r => r.id === id), w = work(id);
  current = id;
  const color = room ? room.color : w ? roomOf(w.slug).color : "#ffffff";
  wipe(color, () => {
    if (current !== id) return;
    stops.forEach(f => f()); stops = []; Split.drop(); tip();
    for (const v of ["home", "room", "project", "index"]) $("#v-" + v).hidden = true;
    $("#v-room").innerHTML = ""; $("#v-project").innerHTML = "";
    const show = v => ($("#v-" + v).hidden = false);
    document.body.className = "";
    let title = "Defne Ayaz";
    if (room) { find(room.id); show("room"); showRoom(room); title = room.name + ", " + title; }
    else if (w) { find(roomOf(w.slug).id); show("project"); showProject(w); title = w.title + ", " + title; }
    else if (id === "index") { show("index"); document.body.className = "is-index"; showIndex(); }
    else if (id === "mirror") { show("room"); showMirror(); title = "Mirror, " + title; }
    else { show("home"); document.body.className = "is-home"; showHome(); title = "Defne Ayaz, graphic designer in New York and Los Angeles"; }
    document.title = title;
    bow(room ? room.id : w ? roomOf(w.slug).id : id);
    scrollTo(0, 0); if (wipeAt) $("#main").focus({ preventScroll: true });
    wipeAt = null;
  });
}
addEventListener("hashchange", route);
route();
