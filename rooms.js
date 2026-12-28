// The seven rooms and the mirror. Each room is one function and works in its own way.
// loop(), on(), shader(), Split and the other shared parts are in world.js.
const ROOM = {};
const HINT = {
  feet: "Pick things up and throw them.", hips: "Touch the water.", belly: "Turn the sun.", heart: "Scroll to go further in.",
  throat: "Play the strings.", eye: "Every eye opens something.", crown: "Spin the petals."
};
function showRoom(r) {
  const el = document.getElementById("v-room");
  el.className = "view room-" + r.id;
  ROOM[r.id](el, r);
  const size = 150, t = `x="22" y="112" font-size="${size}" font-family="Modak" stroke-linejoin="round"`;
  el.insertAdjacentHTML("beforeend", `<div class="sign"><h1 aria-label="${r.name}"><svg viewBox="0 0 400 ${size}" preserveAspectRatio="xMinYMax meet" aria-hidden="true">${
    ROOMS.slice().reverse().map((k, i) => `<text ${t} fill="${k.color}" stroke="${k.color}" stroke-width="${(7 - i) * 6}">${r.name}</text>`).join("")}<text ${t} fill="#fff">${r.name}</text></svg></h1>
    <p>${HINT[r.id]}</p><ul>${r.works.map(s => `<li><a href="#${s}">${esc(work(s).title)}</a></li>`).join("")}</ul></div>`);
  player(el);
}
const go = (slug, e) => { wipeAt = e ? [e.clientX, e.clientY] : null; location.hash = slug; };
// tells a tap from a drag
function tap(el, fn) { let x, y; el.addEventListener("pointerdown", e => { x = e.clientX; y = e.clientY; }); el.addEventListener("click", e => { if (Math.hypot(e.clientX - x, e.clientY - y) < 8 || !e.detail) fn(e); }); }

/* FEET: gravity. Objects drop to the ground and can be thrown. */
ROOM.feet = (el, r) => {
  el.style.background = "#fff";
  const things = [["shoes", "take-off-your-shoes", .3], ["turtle", "turtle-talk", .28], ["candle", "caldera-candle", .25], ["eagles", "take-off-your-shoes", .34],
    ["turtle-talk/03.jpg", "turtle-talk", .24], ["caldera-candle/w03.jpg", "caldera-candle", .3], ["take-off-your-shoes/04.jpg", "take-off-your-shoes", .3], ["take-off-your-shoes/13.jpg", "take-off-your-shoes", .28], ["turtle-talk/02.jpg", "turtle-talk", .22], ["take-off-your-shoes/09.jpg", "take-off-your-shoes", .3]];
  const M = Matter, engine = M.Engine.create({ positionIterations: 8 }), W = () => el.clientWidth, H = () => el.clientHeight;
  const cv = document.createElement("canvas"); el.append(cv); const c = cv.getContext("2d");
  // the ground is seven layers deep
  const ground = () => Math.max(120, H() * .27);
  const opt = { isStatic: true, friction: 1 };
  let walls = [];
  const box = () => { M.Composite.remove(engine.world, walls); const g = H() - ground(); walls = [M.Bodies.rectangle(W() / 2, g + 200, W() * 4, 400, opt), M.Bodies.rectangle(-100, g - 2000, 200, 5000, opt), M.Bodies.rectangle(W() + 100, g - 2000, 200, 5000, opt)]; M.Composite.add(engine.world, walls); };
  box(); on(window, "resize", box);
  const S = Math.min(W() * .82, H()), list = [];
  things.forEach(([n, slug, s], i) => {
    const cut = !n.includes("/"), a = document.createElement("a");
    a.href = "#" + slug; a.className = "toy" + (cut ? " cut" : ""); a.tabIndex = -1; a.setAttribute("aria-hidden", "true");
    a.innerHTML = `<img src="${cut ? `world/obj/${n}.webp` : "img/" + n}" alt="" draggable="false">`;
    const img = a.firstChild;
    const add = () => {
      if (!el.contains(cv) || a.isConnected) return;
      const k = S * s * (W() < 700 ? 1.25 : 1.15) / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      const x = W() * (.14 + .72 * ((i * .382 + .1) % 1)), y = -h - i * 170, o = { restitution: .25, friction: .7, density: .001, angle: (i % 3 - 1) * .4 };
      const b = M.Bodies.rectangle(x, y, w, h, o);
      a.style.width = w + "px"; a.style.height = h + "px"; el.insertBefore(a, el.querySelector(".sign"));
      M.Composite.add(engine.world, b); list.push({ a, b, w, h });
      splits(a, img);
      a.addEventListener("pointerenter", e => e.pointerType === "mouse" && tip(work(slug).title)); a.addEventListener("pointerleave", () => tip());
      let held = null, moved = 0, sx, sy, link;
      a.addEventListener("dragstart", e => e.preventDefault());
      a.addEventListener("pointerdown", e => { held = true; moved = 0; sx = e.clientX; sy = e.clientY; a.setPointerCapture(e.pointerId); link = M.Constraint.create({ pointA: { x: e.clientX, y: e.clientY }, bodyB: b, pointB: { x: e.clientX - b.position.x, y: e.clientY - b.position.y }, stiffness: .12, damping: .1, length: 0 }); M.Composite.add(engine.world, link); a.style.zIndex = 5; });
      a.addEventListener("pointermove", e => { if (held) { link.pointA = { x: e.clientX, y: e.clientY }; moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy)); } });
      const up = () => { if (held) { held = null; M.Composite.remove(engine.world, link); a.style.zIndex = ""; } };
      a.addEventListener("pointerup", up); a.addEventListener("pointercancel", up);
      a.addEventListener("click", e => { if (moved > 8) e.preventDefault(); });
    };
    img.complete && img.naturalWidth ? add() : img.addEventListener("load", add);
  });
  let bump = 0;
  loop((t, dt) => {
    M.Engine.update(engine, 1000 / 60);
    let press = 0;
    for (const o of list) {
      if (o.b.position.y > H() + 400) M.Body.setPosition(o.b, { x: W() / 2, y: -200 });
      o.a.style.transform = `translate(${o.b.position.x - o.w / 2}px,${o.b.position.y - o.h / 2}px) rotate(${o.b.angle}rad)`; press += Math.min(20, o.b.speed);
    }
    bump += (press / 12 - bump) * .06;
    const w = W(), h = H(), g = ground(); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    c.clearRect(0, 0, w, h);
    ["#ffd3d3", "#ffa3a3", "#ff7070", "#ff2d2d", "#e01230", "#b8052f", "#7d0030"].forEach((k, i) => {
      c.fillStyle = k; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, h - g + i * g / 7 + (i ? Math.sin(x / (170 - i * 9) + i * 1.7) * (g * .022) * (1 + bump) + Math.sin(t * 3 + i + x / 90) * bump * 2 : 0));
      c.lineTo(w, h); c.fill();
    });
  });
};

/* HIPS: water. A height field you can push. */
ROOM.hips = (el, r) => {
  el.style.background = r.color;
  const cv = document.createElement("canvas"); el.append(cv);
  const N = 176, Q = 110; let a = new Float32Array(N * Q), b = new Float32Array(N * Q);
  const g = shader(cv, `uniform sampler2D h;uniform vec2 res;uniform float t;
    float H(vec2 u){return texture(h,u).r;}
    void main(){vec2 u=gl_FragCoord.xy/res;u.y=1.-u.y;vec2 e=vec2(1./${N}.,1./${Q}.);
      float v=H(u);vec2 d=vec2(H(u+vec2(e.x,0))-H(u-vec2(e.x,0)),H(u+vec2(0,e.y))-H(u-vec2(0,e.y)));
      vec2 p=(u-.5)*vec2(res.x/res.y,1.)+d*.22;
      float k=p.y*9.+.55*sin(p.x*4.2+t*.35)+.22*sin(p.x*9.7-t*.5)+t*.1,f=fract(k),w=fwidth(k);
      vec3 A=vec3(1.,.48,0.),B=vec3(1.,.6,.13),C=vec3(1.,.73,.4),W=vec3(1.,.93,.84);
      vec3 c=mix(A,B,smoothstep(-w,w,f-.5)-smoothstep(1.-w,1.,f)*1.);
      float s=d.x*.9-d.y*1.2,q=fwidth(s)+.002;
      c=mix(c,C,smoothstep(-q,q,s-.05));c=mix(c,W,smoothstep(-q,q,s-.14));c=mix(c,vec3(.88,.27,0.),smoothstep(-q,q,-s-.07));
      o=vec4(c,1);}`);
  if (g) { const gl = g.gl; gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, Q, 0, gl.RED, gl.FLOAT, a); texSetup(gl, gl.TEXTURE_2D); }
  const poke = (x, y, f, R = 4) => { const cx = x / el.clientWidth * N, cy = y / el.clientHeight * Q; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = Math.round(cx + i), Y = Math.round(cy + j), q = Math.hypot(i, j); if (X > 0 && Y > 0 && X < N - 1 && Y < Q - 1 && q < R) a[Y * N + X] += f * (1 + Math.cos(q / R * Math.PI)) / 2; } };
  let lx = 0, ly = 0;
  on(el, "pointermove", e => { const v = Math.min(1, Math.hypot(e.clientX - lx, e.clientY - ly) / 40); poke(e.clientX, e.clientY, -.28 * v); lx = e.clientX; ly = e.clientY; });
  on(el, "pointerdown", e => poke(e.clientX, e.clientY, -1.6, 7));
  const small = el.clientWidth < 700;
  const items = [["java-mixtape", "img/java-mixtape/00.jpg", .2, .3, .36], ["so-short", "img/so-short/1.mp4", .55, .34, .42], ["egon-schiele-semi-nude", "img/egon-schiele-semi-nude/2.jpg", .84, .44, .4]]
    .map(([slug, src, x, y, s], i) => {
      const n = document.createElement("a"); n.href = "#" + slug; n.className = "toy"; n.setAttribute("aria-label", work(slug).title); n.innerHTML = media(src, "", false);
      const S = Math.min(el.clientHeight, el.clientWidth * (small ? 1.25 : .62)) * s, w = i === 1 ? S * 1.25 : i === 2 ? S * .75 : S, h = i === 1 ? w * .75 : S;
      n.style.width = w + "px"; n.style.height = h + "px"; el.append(n); splits(n, n.firstElementChild);
      if (small) { x = [.3, .62, .34][i]; y = [.2, .4, .6][i]; }
      const o = { n, w, h, x: x * el.clientWidth, y: y * el.clientHeight, hx: x, hy: y, vx: 0, vy: 0, r: (i - 1) * .1, held: 0 };
      let moved = 0, sx, sy;
      n.addEventListener("dragstart", e => e.preventDefault());
      n.addEventListener("pointerdown", e => { o.held = 1; moved = 0; sx = e.clientX - o.x; sy = e.clientY - o.y; n.setPointerCapture(e.pointerId); });
      n.addEventListener("pointermove", e => { if (!o.held) return; const X = e.clientX - sx, Y = e.clientY - sy; moved += Math.hypot(X - o.x, Y - o.y); o.x = X; o.y = Y; });
      for (const t of ["pointerup", "pointercancel"]) n.addEventListener(t, () => (o.held = 0));
      n.addEventListener("click", e => { if (moved > 8) e.preventDefault(); });
      return o;
    });
  let next = 0, acc = 0;
  loop((t, dt) => {
    if (t > next && !still) { poke(Math.random() * el.clientWidth, Math.random() * el.clientHeight, -1.1, 6); next = t + 1.1 + Math.random() * 1.2; }
    acc += dt;
    for (let k = 0; acc > 1 / 75 && k < 3; k++, acc -= 1 / 75) {
      for (let y = 1; y < Q - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) b[i] = ((a[i - 1] + a[i + 1] + a[i - N] + a[i + N]) * .5 - b[i]) * .984;
      [a, b] = [b, a];
    }
    for (const o of items) {
      const X = Math.min(N - 3, Math.max(2, o.x / el.clientWidth * N | 0)), Y = Math.min(Q - 3, Math.max(2, o.y / el.clientHeight * Q | 0)), i = Y * N + X, gx = a[i + 2] - a[i - 2], gy = a[i + 2 * N] - a[i - 2 * N];
      if (!o.held) { o.vx += (-gx * 900 + (o.hx * el.clientWidth - o.x) * .5 - o.vx * 1.6) * dt; o.vy += (-gy * 900 + (o.hy * el.clientHeight - o.y) * .5 - o.vy * 1.6) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
      o.n.style.transform = `translate(${o.x - o.w / 2}px,${o.y - o.h / 2 - a[i] * 14}px) rotate(${o.r + gx * .5 + (still ? 0 : Math.sin(t * .8 + o.hx * 9) * .04)}rad)`;
    }
    if (g) { g.fit(); const gl = g.gl; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, Q, gl.RED, gl.FLOAT, a); gl.uniform2f(g.u("res"), cv.width, cv.height); gl.uniform1f(g.u("t"), still ? 0 : t); g.draw(); }
  });
};

/* BELLY: a sun with six works around it. Turn it like a dial. */
ROOM.belly = (el, r) => {
  const it = [["generational-cursive-panera-bred", "img/generational-cursive-panera-bred/00.mp4"], ["last-shot", "img/last-shot/1.jpg"], ["press-color", "img/press-color/4.jpg"], ["generational-cursive-panera-bred", "img/generational-cursive-panera-bred/01.jpg"], ["last-shot", "img/last-shot/2.mp4"], ["press-color", "img/press-color/3.mp4"]];
  el.innerHTML = `<div class="wheel"></div>` + it.map(([s, p]) => `<a class="ray" href="#${s}" aria-label="${esc(work(s).title)}">${media(p, "", false)}</a>`).join("") + `<img class="sun" src="world/obj/spiral.webp" alt="">`;
  const wheel = el.querySelector(".wheel"), sun = el.querySelector(".sun"), rays = [...el.querySelectorAll(".ray")];
  let a = 0, v = still ? 0 : .12, last = null, moved = 0;
  const ang = e => { const b = sun.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
  rays.forEach((n, i) => { splits(n, n.firstElementChild); n.addEventListener("dragstart", e => e.preventDefault()); n.addEventListener("click", e => { if (moved > 8) e.preventDefault(); }); n.addEventListener("pointerenter", e => e.pointerType === "mouse" && tip(work(it[i][0]).title)); n.addEventListener("pointerleave", () => tip()); });
  on(el, "pointerdown", e => { last = ang(e); moved = 0; });
  on(window, "pointermove", e => { if (last === null) return; let d = ang(e) - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last += d; a += d; v = v * .6 + d * 60 * .4; moved += Math.abs(d) * 200; });
  on(window, "pointerup", () => (last = null)); on(window, "pointercancel", () => (last = null));
  on(el, "wheel", e => { v += e.deltaY * .003; e.preventDefault(); }, { passive: false });
  loop((t, dt) => {
    if (last === null) { a += v * dt; v += ((still ? 0 : .12) - v) * dt * .8; }
    wheel.style.transform = `rotate(${a * .5}rad)`; sun.style.transform = `rotate(${-a * 1.4}rad) scale(${1 + Math.min(.25, Math.abs(v) * .03)})`;
    const m = Math.min(el.clientWidth, el.clientHeight), wide = el.clientWidth > el.clientHeight, R = m * (wide ? .315 : .37), X = wide ? 1.45 : 1;
    rays.forEach((n, i) => { const q = a + i * Math.PI / 3; n.style.transform = `translate(${Math.cos(q) * R * X}px,${Math.sin(q) * R}px)`; });
  });
};

/* HEART: hearts inside hearts, without end. */
ROOM.heart = (el, r) => {
  const pics = [["twenty-love-poems", "img/twenty-love-poems/4.jpg"], ["in-conversation-artifacts", "img/in-conversation-artifacts/2.jpg"], ["twenty-love-poems", "img/twenty-love-poems/5.jpg"], ["in-conversation-artifacts", "img/in-conversation-artifacts/5.jpg"], ["twenty-love-poems", "img/twenty-love-poems/3.jpg"], ["in-conversation-artifacts", "img/in-conversation-artifacts/6.jpg"]];
  const flat = ["#1fd15a", "#ffffff", "#b8f5c9", "#0b9a3c"], n = 14, box = document.createElement("div"); box.className = "hearts";
  pics.forEach(([, p]) => (new Image().src = p));
  box.innerHTML = "<i></i>".repeat(n); el.append(box);
  const hs = [...box.children]; let z = 0, v = 0, mx = 0, my = 0;
  on(el, "wheel", e => { v += e.deltaY * .004; e.preventDefault(); }, { passive: false });
  let py = null; on(el, "pointerdown", e => (py = e.clientY)); on(window, "pointerup", () => (py = null));
  on(el, "pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (py !== null) { v += (e.clientY - py) * .012; py = e.clientY; } const s = e.target.dataset.s; el.style.cursor = s ? "pointer" : ""; if (e.pointerType === "mouse") tip(s ? work(s).title : ""); });
  tap(box, e => { const s = e.target.dataset?.s; if (s) go(s, e); });
  const beat = t => { const p = ((t % 1.3) + 1.3) % 1.3; return Math.exp(-p * 9) + .6 * Math.exp(-Math.abs(p - .28) * 14); };
  loop((t, dt) => {
    z += ((still ? 0 : .3) + v) * dt; v *= Math.exp(-dt * 2.2);
    const f = z - Math.floor(z), k0 = Math.floor(z), base = Math.max(el.clientWidth, el.clientHeight) / 1000 * 4.4;
    hs.forEach((h, i) => {
      // i = 0 is the largest and lowest heart
      const id = k0 + i, s = base * Math.pow(.66, i - f) * (1 + (still ? 0 : .035 * beat(t - i * .07)));
      if (h._id !== id) {
        h._id = id; const m = ((id % 4) + 4) % 4, p = ((Math.floor(id / 2) % pics.length) + pics.length) % pics.length;
        if (id % 2) { h.style.backgroundImage = `url(${pics[p][1]})`; h.dataset.s = pics[p][0]; } else { h.style.backgroundImage = "none"; h.style.backgroundColor = flat[(((id / 2) % 4) + 4) % 4]; delete h.dataset.s; }
      }
      h.style.transform = `translate(${mx * i * 26}px,${my * i * 20 - 10}px) scale(${s}) rotate(${Math.sin(id * 1.3) * .06}rad)`;
    });
  });
};

/* THROAT: fourteen strings. Each one you play turns over from one picture to the other. */
ROOM.throat = (el, r) => {
  el.style.background = r.color;
  const cv = document.createElement("canvas"); el.append(cv); const c = cv.getContext("2d");
  const n = el.clientWidth < 700 ? 9 : 14, pics = [["ambient-1", "world/tex/ambient.jpg"], ["silicon-stanford", "img/silicon-stanford/01.jpg"]].map(([s, p]) => { const i = new Image(); i.src = p; i.slug = s; return i; });
  const st = Array.from({ length: n }, () => ({ a: 0, side: 0, turn: 0, p: 0, y: .5 }));
  let ac = null, out; const scale = [0, 2, 4, 7, 9];
  const wake = () => { if (ac) return ac.resume?.(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = .32; const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = .38; fb.gain.value = .42; out.connect(ac.destination); out.connect(d); d.connect(fb); fb.connect(d); d.connect(ac.destination); };
  stops.push(() => ac?.close());
  const note = (i, f) => { if (!ac || ac.state !== "running") return; const hz = 174.6 * Math.pow(2, (scale[i % 5] + 12 * Math.floor(i / 5)) / 12), t = ac.currentTime; [[1, "sine", .5], [2, "triangle", .12], [3.01, "sine", .06]].forEach(([m, type, g]) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = hz * m; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * f, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + 2.6 / Math.sqrt(m)); o.connect(a); a.connect(out); o.start(t); o.stop(t + 2.7); }); };
  const pluck = (i, y = .5, f = 1) => { const s = st[i]; if (!s) return; s.a = 1; s.y = y; s.side ^= 1; note(i, f); };
  let was = -1;
  const hit = e => Math.floor(e.clientX / el.clientWidth * n);
  on(el, "pointermove", e => { const i = hit(e); if (i !== was && !e.target.closest("a")) { if (was >= 0) { const d = Math.sign(i - was); for (let k = was + d; k !== i + d; k += d) pluck(k, e.clientY / el.clientHeight, .8); } was = i; } });
  on(el, "pointerdown", e => { if (e.target.closest("a")) return; wake(); setTimeout(() => pluck(hit(e), e.clientY / el.clientHeight), 20); was = hit(e); });
  on(window, "keydown", e => { const i = "asdfghjkl;'qwe".indexOf(e.key); if (i >= 0 && !e.metaKey && !e.ctrlKey) { wake(); setTimeout(() => pluck(i), 20); } });
  loop((t, dt) => {
    const d = Math.min(1.5, devicePixelRatio || 1), W = Math.round(el.clientWidth * d), H = Math.round(el.clientHeight * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    c.fillStyle = r.color; c.fillRect(0, 0, W, H);
    const w = W / n, gap = 3 * d;
    st.forEach((s, i) => {
      s.a *= Math.exp(-dt * 1.7); s.turn += (s.side - s.turn) * Math.min(1, dt * 9);
      const im = pics[s.turn > .5 ? 1 : 0]; if (!im.naturalWidth) return;
      // cover the screen with the picture, then take this string's slice
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), ox = (im.naturalWidth - W / k) / 2, oy = (im.naturalHeight - H / k) / 2;
      const sq = Math.max(.02, Math.abs(1 - 2 * s.turn)), live = s.a > .004 && !still, rows = live ? Math.ceil(H / (7 * d)) : 1, rh = H / rows, ww = (w - gap) * sq, x0 = i * w + (w - ww) / 2;
      for (let y = 0; y < rows; y++) {
        const v = (y + .5) / rows, dx = live ? Math.sin(v * Math.PI) * Math.sin(v * Math.PI * 3 + s.y * 6) * Math.sin(t * (26 + i * 2)) * s.a * w * .42 : 0;
        c.drawImage(im, ox + i * w / k, oy + y * rh / k, w / k, rh / k, x0 + dx, y * rh, ww, rh + 1);
      }
    });
  });
  // a first strum, so the room shows what it does
  if (!still) st.forEach((s, i) => { const id = setTimeout(() => i % 2 && pluck(i), 700 + i * 70); stops.push(() => clearTimeout(id)); });
};

/* EYE: a wall of eyes. The works are in the irises. */
ROOM.eye = (el, r) => {
  const src = [["pilleater-show", "world/tex/pill.jpg"], ["time-capsule-posters", "img/time-capsule-posters/14.jpg"], ["opposite-posters", "world/tex/opposite.jpg"], ["pilleater-show", "img/pilleater-show/6.jpg"], ["time-capsule-posters", "img/time-capsule-posters/08.jpg"], ["time-capsule-posters", "img/time-capsule-posters/05.jpg"], ["pilleater-show", "img/pilleater-show/5.jpg"], ["time-capsule-posters", "img/time-capsule-posters/06.jpg"], ["time-capsule-posters", "img/time-capsule-posters/04.jpg"]];
  const tint = ["#fff", "#fff", "#ffe5f4", "#fff", "#e2f3ff", "#fff", "#fffbd6"];
  const wrap = document.createElement("div"); wrap.className = "eyes"; el.append(wrap);
  let eyes = [], mx = innerWidth / 2, my = innerHeight / 2;
  const lid = o => { const k = 62 * o; return `M4 50Q100 ${50 - k * 1.55} 196 50Q100 ${50 + k * 1.45} 4 50Z`; };
  function build() {
    const W = el.clientWidth, H = el.clientHeight, cols = Math.max(2, Math.round(W / 300)), w = W / (cols - .02), h = w * .56, rows = Math.ceil(H / h) + 1;
    let s = "", i = 0; eyes = [];
    for (let y = 0; y < rows; y++) for (let x = -(y % 2); x < cols; x++, i++) {
      const [slug, p] = src[(x + 9 + y * 4) % src.length], id = "e" + i;
      s += `<a href="#${slug}" ${i > 8 ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${esc(work(slug).title)}"`} data-t="${esc(work(slug).title)}" style="left:${(x + (y % 2) * .5) * w}px;top:${y * h - h * .1}px;width:${w}px;height:${h}px"><svg viewBox="0 0 200 104"><clipPath id="${id}"><path d="${lid(1)}"/></clipPath><clipPath id="${id}i"><circle r="33"/></clipPath><path class="l" d="${lid(1)}" fill="${tint[i % 7]}"/><g clip-path="url(#${id})"><g class="i"><g clip-path="url(#${id}i)"><image href="${p}" x="-46" y="-46" width="92" height="92" preserveAspectRatio="xMidYMid slice"/></g><circle r="33" fill="none" stroke="#000" stroke-width="2.5"/><circle class="p" r="12"/><circle cx="-5" cy="-6" r="4" fill="#fff"/></g></g><path class="l" d="${lid(1)}" fill="none" stroke="#000" stroke-width="4" stroke-linejoin="round"/></svg></a>`;
    }
    wrap.innerHTML = s;
    eyes = [...wrap.children].map((a, i) => { const e = { a, i: a.querySelector(".i"), p: a.querySelector(".p"), l: a.querySelectorAll(".l,clipPath:first-child path"), open: .1, last: -1, blink: Math.random() * 7, x: 0, y: 0, cx: a.offsetLeft + a.offsetWidth / 2, cy: a.offsetTop + a.offsetHeight / 2 };
      a.addEventListener("pointerenter", ev => { e.on = 1; if (ev.pointerType === "mouse") tip(a.dataset.t); }); a.addEventListener("pointerleave", () => { e.on = 0; tip(); }); return e; });
  }
  build(); let tm; on(window, "resize", () => { clearTimeout(tm); tm = setTimeout(build, 150); });
  on(el, "pointermove", e => { mx = e.clientX; my = e.clientY; });
  loop((t, dt) => {
    if (still && eyes[0]?.last > 0) dt = 1;
    for (const e of eyes) {
      const dx = mx - e.cx, dy = my - e.cy, q = Math.hypot(dx, dy) || 1, r = Math.min(1, q / 260);
      e.x += (dx / q * r * 46 - e.x) * Math.min(1, dt * 9); e.y += (dy / q * r * 17 - e.y) * Math.min(1, dt * 9);
      const b = (t + e.blink) % 6.5, shut = still ? 0 : b < .22 ? Math.sin(b / .22 * Math.PI) : 0;
      const want = (e.on ? 1.12 : .5 + .42 * Math.max(0, 1 - q / 620)) * (1 - shut * .96);
      e.open += (want - e.open) * Math.min(1, dt * (shut ? 40 : 10));
      e.i.setAttribute("transform", `translate(${100 + e.x} ${50 + e.y})scale(${e.on ? 1.25 : 1})`); e.p.setAttribute("r", e.on ? 5 : 12);
      if (Math.abs(e.open - e.last) > .004) { const d = lid(e.open); e.l.forEach(n => n.setAttribute("d", d)); e.last = e.open; }
    }
  });
};

/* CROWN: a flower. Each ring of petals turns by itself. */
ROOM.crown = (el, r) => {
  el.style.background = r.color;
  const cv = document.createElement("canvas"); el.append(cv); const c = cv.getContext("2d");
  const P = ["world/tex/hooked2.jpg", "img/grotesk/6.jpg", "world/tex/hooked1.jpg", "img/grotesk/2.jpg", "world/tex/hooked3.jpg", "img/grotesk/4.jpg"], slug = i => i % 2 ? "grotesk" : "hooked";
  const rim = ["#fff", "#ffdc00", "#fff", "#1fd15a", "#fff", "#ff7a00"], num = [22, 18, 16, 12, 10, 7], S = 1500;
  const rings = P.map((p, i) => ({ a: i * .3, v: (i % 2 ? -1 : 1) * (.05 + i * .02), o: 0, cv: null, k: 1 - i * .148 }));
  P.forEach((p, i) => {
    const im = new Image(); im.onload = () => {
      const q = document.createElement("canvas"), R = S / 2, m = num[i], x = q.getContext("2d"); q.width = q.height = S; x.translate(R, R);
      const wd = Math.PI * R / m * 1.28, crop = i % 2 ? [.18, .16, .62, .62] : [.05, .05, .9, .9];
      for (let k = 0; k < m; k++) {
        x.save(); x.rotate(k * 2 * Math.PI / m); x.beginPath(); x.moveTo(0, -R * .3); x.bezierCurveTo(wd, -R * .55, wd * .75, -R * .88, 0, -R * .985); x.bezierCurveTo(-wd * .75, -R * .88, -wd, -R * .55, 0, -R * .3); x.closePath();
        x.save(); x.clip(); const s = Math.max(wd * 1.7, R * .72); x.drawImage(im, im.width * crop[0], im.height * crop[1], im.width * crop[2], im.height * crop[3], -s * .66, -R, s * 1.33, s); x.restore();
        x.lineWidth = 11; x.lineJoin = "round"; x.strokeStyle = rim[i]; x.stroke(); x.restore();
      }
      rings[i].cv = q;
    }; im.src = p;
  });
  const face = new Image(); face.src = "world/obj/fish.webp";
  let hold = null, last = 0, moved = 0, over = -1;
  const mid = () => [el.clientWidth / 2, el.clientHeight * .5], size = () => Math.max(Math.min(el.clientWidth, el.clientHeight) * 1.12, Math.min(el.clientWidth * .8, el.clientHeight * 1.5));
  const which = e => { const [x, y] = mid(), q = Math.hypot(e.clientX - x, e.clientY - y) / (size() / 2); let k = -1; rings.forEach((g, i) => { if (q < g.k * .97) k = i; }); return q < .13 ? 4 : k; };
  const ang = e => { const [x, y] = mid(); return Math.atan2(e.clientY - y, e.clientX - x); };
  on(cv, "pointermove", e => { over = which(e); el.style.cursor = over < 0 ? "" : "pointer"; if (e.pointerType === "mouse") tip(over < 0 ? "" : work(slug(over)).title); });
  on(cv, "pointerdown", e => { hold = which(e); last = ang(e); moved = 0; });
  on(window, "pointermove", e => { if (hold === null || hold < 0) return; let d = ang(e) - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last += d; moved += Math.abs(d); rings.forEach((g, i) => { const f = Math.pow(.6, Math.abs(i - hold)); g.a += d * f; g.v = d * 60 * f; }); });
  on(window, "pointerup", () => (hold = null)); on(window, "pointercancel", () => (hold = null));
  on(el, "wheel", e => { rings.forEach((g, i) => (g.v += (i % 2 ? -1 : 1) * e.deltaY * .002)); e.preventDefault(); }, { passive: false });
  tap(cv, e => { const k = which(e); if (moved < .05 && k >= 0) go(slug(k), e); });
  const cols = ["#b14bff", "#c070ff", "#cf95ff", "#dfb9ff"];
  loop((t, dt) => {
    const d = Math.min(1.5, devicePixelRatio || 1), W = Math.round(el.clientWidth * d), H = Math.round(el.clientHeight * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const [mx, my] = mid(), s = size() * d; c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = cols[0]; c.fillRect(0, 0, W, H);
    c.translate(mx * d, my * d);
    cols.slice(1).forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(0, 0, s * (.79 - i * .09), 0, 7); c.fill(); });
    rings.forEach((g, i) => {
      if (!g.cv) return; const rest = still ? 0 : (i % 2 ? -1 : 1) * (.05 + i * .02);
      if (hold === null) { g.a += g.v * dt; g.v += (rest - g.v) * dt * 1.2; }
      g.o += ((over === i ? 1.05 : 1) - g.o) * Math.min(1, dt * (g.o < .9 ? 3.2 - i * .25 : 8));
      const q = s * g.k * g.o; c.save(); c.rotate(g.a); c.drawImage(g.cv, -q / 2, -q / 2, q, q); c.restore();
    });
    c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, s * .068, 0, 7); c.fill();
    if (face.naturalWidth) { const q = s * .15; c.save(); c.rotate(still ? 0 : Math.sin(t) * .12); c.drawImage(face, -q / 2, -q / 2 * face.naturalHeight / face.naturalWidth, q, q * face.naturalHeight / face.naturalWidth); c.restore(); }
  });
};

/* MIRROR: opens after all seven. Her objects in a kaleidoscope, or whoever is looking. */
function showMirror() {
  const el = document.getElementById("v-room"); el.className = "view mirror"; el.style.background = "#fff";
  if (!open7()) {
    const left = ROOMS.filter(r => !found.has(r.id));
    el.innerHTML = `<div class="shut"><b aria-hidden="true">${found.size}/7</b><p>This opens when you have all seven colors.</p><p>Still missing: ${left.map(r => `<a href="#${r.id}">${r.name}</a>`).join(", ")}</p></div>`;
    return;
  }
  el.innerHTML = `<canvas></canvas><div class="say"><p>A mirror to our reality, so clean and so colorful.</p></div>`;
  const cv = el.querySelector("canvas"), g = shader(cv, `uniform sampler2D s;uniform vec2 res,m,cam;uniform float t,live;uniform vec3 w[7];
    vec3 at(vec2 p,float k){
      if(live>.5){vec2 q=p/(1.+k*.0);q.x=abs(q.x+m.x*.25)-.0;q*=vec2(1.,cam.x/cam.y)*.72;return texture(s,clamp(vec2(.5+q.x,.5-q.y),0.,1.)).rgb;}
      float r=length(p),a=atan(p.y,p.x)+t*.05,n=6.2831853/7.;a=abs(mod(a,n)-n*.5);vec2 q=vec2(cos(a),sin(a))*r*(1.05+.12*sin(t*.2));q+=vec2(.38+m.x*.3+.12*sin(t*.13),.5+m.y*.3+.12*cos(t*.11));
      q=abs(mod(q,2.)-1.);return texture(s,q).rgb;}
    void main(){vec2 p=(gl_FragCoord.xy-.5*res)/min(res.x,res.y);vec3 c=vec3(0);float sp=.014+.05*length(m);
      for(int i=0;i<7;i++){float k=float(i)-3.,a=t*.4+float(i)*.8976;vec2 d=sp*(vec2(k*.5,0.)+vec2(cos(a),sin(a))*(live>.5?1.3:.5));c+=at(p+d*(live>.5?1.:length(p)*1.6),k)*w[i];}
      if(live>.5)c=clamp((c-.5)*1.25+.56,0.,1.);
      o=vec4(c,1);}`);
  if (!g) { cv.remove(); return; }
  const gl = g.gl; gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); texSetup(gl, gl.TEXTURE_2D);
  const sc = document.createElement("canvas"); sc.width = sc.height = 768; const c = sc.getContext("2d"), o = ["shoes", "bean", "spiral", "poems", "disc", "eyes", "fish", "live", "eagles", "pill", "decore", "grotesk2"].map(n => { const i = new Image(); i.src = `world/obj/${n}.webp`; return i; });
  let mx = .1, my = .1, X = .1, Y = .1, video = null, stream = null;
  on(el, "pointermove", e => { X = e.clientX / innerWidth - .5; Y = e.clientY / innerHeight - .5; });
  // The camera only works on the published site, not inside a preview frame.
  let framed = true; try { framed = window.self !== window.top; } catch (e) {}
  if (!framed && navigator.mediaDevices?.getUserMedia) {
    const say = el.querySelector(".say"), b = document.createElement("button"), p = document.createElement("p"); b.textContent = "See your own aura"; p.textContent = "Uses your camera. The picture stays on your device."; say.append(b, p);
    const off = () => { stream?.getTracks().forEach(k => k.stop()); stream = video = null; b.textContent = "See your own aura"; };
    b.onclick = async () => {
      if (stream) return off();
      try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }); if (!el.contains(b)) return s.getTracks().forEach(k => k.stop()); stream = s; const v = document.createElement("video"); v.muted = v.playsInline = true; v.srcObject = s; await v.play(); video = v; b.textContent = "Turn the camera off"; }
      catch (e) { p.textContent = "The camera did not start. Allow it in your browser's address bar, then press the button again."; }
    };
    stops.push(off);
  }
  const bg = ROOMS.map(r => r.color);
  loop(t => {
    if (still) t = 4;
    mx += (X - mx) * .05; my += (Y - my) * .05;
    if (!video) {
      c.fillStyle = "#fff"; c.fillRect(0, 0, 768, 768);
      bg.forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(384 + Math.cos(t * .2 + i) * 60, 384 + Math.sin(t * .17 + i) * 60, 520 - i * 62, 0, 7); c.fill(); });
      o.forEach((im, i) => { if (!im.naturalWidth) return; const a = i * 2.4 + t * .08, R = 90 + i * 26, q = 215 + (i % 3) * 40, k = q / Math.max(im.naturalWidth, im.naturalHeight); c.save(); c.translate(384 + Math.cos(a) * R, 384 + Math.sin(a) * R); c.rotate(t * .15 * (i % 2 ? 1 : -1) + i); c.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); c.restore(); });
    }
    const s = video && video.readyState > 1 ? video : sc;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    g.fit(); gl.uniform2f(g.u("res"), cv.width, cv.height); gl.uniform2f(g.u("m"), mx, my); gl.uniform2f(g.u("cam"), s.videoWidth || 1, s.videoHeight || 1); gl.uniform1f(g.u("live"), video ? 1 : 0); gl.uniform1f(g.u("t"), t); gl.uniform3fv(g.u("w"), PLATES.flat()); g.draw();
  });
}
