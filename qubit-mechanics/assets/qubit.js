/* Interactive figures for Qubit Mechanics.
   Each figure is a <figure data-qm="kind">. qm_figures.py draws its initial state as static SVG; this script
   redraws the layer marked data-layer="dynamic" from the same formulas whenever a control changes, and runs the
   animations. Labels that need TeX are static groups (data-tag) that the script only moves. Readouts are plain
   text, as the site's rule for script-written numbers asks. */
(() => {
  const RAD = Math.PI / 180;
  const f = x => x.toFixed(1);
  const n3 = x => (Math.abs(x) < 5e-4 ? 0 : x).toFixed(3);
  const n2 = x => (Math.abs(x) < 5e-3 ? 0 : x).toFixed(2);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const lerp = (a, b, s) => a + (b - a) * s;
  const ease = s => s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) * (1 - s);

  function arrow(x1, y1, x2, y2, cls, head = 9) {
    const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy);
    if (n < 1) return '';
    const ux = dx / n, uy = dy / n, h = Math.min(head, n * 0.6);
    const bx = x2 - ux * h, by = y2 - uy * h, px = -uy * h * 0.45, py = ux * h * 0.45;
    return `<line class="qm-shaft ${cls}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(bx)}" y2="${f(by)}"/>` +
      `<polygon class="qm-head ${cls}" points="${f(x2)},${f(y2)} ${f(bx + px)},${f(by + py)} ${f(bx - px)},${f(by - py)}"/>`;
  }
  const line = (a, b, cls) => `<line class="${cls}" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`;
  const dot = (p, r, cls) => `<circle class="${cls}" cx="${f(p[0])}" cy="${f(p[1])}" r="${r}"/>`;
  const path = pts => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');

  function plane(cx, cy, s) {
    const P = (x, y) => [cx + s * x, cy - s * y];
    P.arrow = (a, b, cls, head) => arrow(...P(...a), ...P(...b), cls, head);
    P.o = [cx, cy];
    return P;
  }
  function push(pt, origin, dist) {
    const dx = pt[0] - origin[0], dy = pt[1] - origin[1], n = Math.hypot(dx, dy) || 1;
    return [pt[0] + dx / n * dist, pt[1] + dy / n * dist + 5];
  }

  /* A figure's controls, layer, labels and readout. */
  function kit(fig) {
    const layer = fig.querySelector('[data-layer="dynamic"]');
    const readout = fig.querySelector('[data-readout]');
    const input = name => fig.querySelector(`[name="${name}"]`);
    const num = name => Number(input(name).value);
    const set = (name, value) => { const el = input(name); el.value = value; show(el); };
    const show = el => {
      const out = fig.querySelector(`output[data-for="${el.name}"]`);
      if (out) out.value = Number(el.value).toFixed(out.dataset.unit === '°' || Number(el.step) >= 1 ? 0 : 2) + (out.dataset.unit || '');
    };
    fig.querySelectorAll('input[type="range"]').forEach(el => { el.addEventListener('input', () => show(el)); show(el); });
    const tag = (name, pt, hidden) => {
      const g = fig.querySelector(`[data-tag="${name}"]`);
      if (!g) return;
      if (pt) g.setAttribute('transform', `translate(${f(pt[0])} ${f(pt[1])})`);
      g.classList.toggle('qm-hidden', !!hidden);
    };
    const say = text => { if (readout) readout.textContent = text; };
    const draw = html => { layer.innerHTML = html; };
    const on = (action, fn) => fig.querySelectorAll(`[data-action^="${action}"]`).forEach(b => b.addEventListener('click', () => fn(b.dataset.action.split(':').slice(1))));
    return { input, num, set, tag, say, draw, on };
  }

  /* One animation per figure. step(s, dt) returns false to stop; s runs from 0 to 1 over `ms`, or forever without ms. */
  function animator(fig, button) {
    let raf = 0, last = 0, t0 = 0, opts = null;
    const label = button ? button.textContent : '';
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const s = opts.ms ? Math.min(1, (now - t0) / opts.ms) : 0;
      const more = opts.step(s, dt) !== false && (!opts.ms || s < 1);
      if (more) raf = requestAnimationFrame(frame); else stop(true);
    }
    function start(o) {
      stop(); opts = o; last = t0 = performance.now();
      if (button && !o.ms) { button.textContent = 'Pause'; button.setAttribute('aria-pressed', 'true'); }
      raf = requestAnimationFrame(frame);
    }
    function stop(done) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (button) { button.textContent = label; button.removeAttribute('aria-pressed'); }
      if (done && opts && opts.done) opts.done();
    }
    fig.closest('section')?.addEventListener('slideleave', () => stop());
    return { start, stop, get running() { return raf !== 0; } };
  }

  /* ---------- Bloch sphere camera, emitted by qm_figures.py from the Tools camera ---------- */
  function camera(fig) {
    const stage = fig.querySelector('.qm-stage');
    const b = stage.dataset.basis.split(',').map(Number);
    const [cx, cy] = stage.dataset.center.split(',').map(Number);
    const R = Number(stage.dataset.radius);
    const right = b.slice(0, 3), up = b.slice(3, 6), fwd = b.slice(6, 9);
    const dotp = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
    const proj = p => [cx + R * dotp(p, right), cy - R * dotp(p, up)];
    proj.front = p => dotp(p, fwd) < 0;
    proj.c = [cx, cy];
    proj.state = (v, cls = 'qm-a', withDot = true) => {
      const t = proj(v), foot = proj([v[0], v[1], 0]);
      return line(proj.c, foot, 'qm-guide') + line(t, foot, 'qm-guide') + arrow(...proj.c, ...t, cls) + (withDot ? dot(t, 4.5, `qm-tip ${cls}`) : '');
    };
    // Beside the tip, a right angle from the radial direction, clear of the axis labels (as tip_tag in Python).
    proj.tagAt = v => {
      const t = proj(v), dx = t[0] - cx, dy = t[1] - cy, n = Math.hypot(dx, dy);
      if (n < 8) return [t[0] + 18, t[1] - 12];
      const ux = dx / n, uy = dy / n;
      return [t[0] + ux * 6 - uy * 32, t[1] + uy * 6 + ux * 32 + 5];
    };
    return proj;
  }
  const bvec = (th, ph) => [Math.sin(th * RAD) * Math.cos(ph * RAD), Math.sin(th * RAD) * Math.sin(ph * RAD), Math.cos(th * RAD)];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vlen = a => Math.sqrt(vdot(a, a));
  function rotate(v, n, a) {
    const c = Math.cos(a), s = Math.sin(a), d = vdot(n, v);
    const cr = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
    return [0, 1, 2].map(i => v[i] * c + cr[i] * s + n[i] * d * (1 - c));
  }
  function slerp(a, b, s) {
    const d = clamp(vdot(a, b), -1, 1), w = Math.acos(d);
    if (w < 1e-6) return a.slice();
    if (Math.PI - w < 1e-3) {  // antipodal: go over a perpendicular great circle
      const p = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const axis = [a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]];
      const l = vlen(axis);
      return rotate(a, axis.map(x => x / l), s * Math.PI);
    }
    const k1 = Math.sin((1 - s) * w) / Math.sin(w), k2 = Math.sin(s * w) / Math.sin(w);
    return [0, 1, 2].map(i => k1 * a[i] + k2 * b[i]);
  }
  const vstr = v => `(${v.map(n3).join(', ')})`;

  /* ---------- Chapter 1: complex numbers ---------- */
  function arcPath(P, rad, a0, a1) {
    const n = Math.max(2, Math.floor(Math.abs(a1 - a0) / 4) + 2), pts = [];
    for (let i = 0; i < n; i++) { const a = (a0 + (a1 - a0) * i / (n - 1)) * RAD; pts.push(P(rad * Math.cos(a), rad * Math.sin(a))); }
    return path(pts);
  }
  function phasor(fig) {
    const k = kit(fig), P = plane(200, 200, 100);
    const anim = animator(fig, fig.querySelector('[data-action="play"]'));
    function render() {
      const r1 = k.num('r1'), a1 = k.num('a1'), r2 = k.num('r2'), a2 = k.num('a2');
      const z = [r1 * Math.cos(a1 * RAD), r1 * Math.sin(a1 * RAD)], w = [r2 * Math.cos(a2 * RAD), r2 * Math.sin(a2 * RAD)];
      const zw = [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]];
      k.draw(`<path class="qm-arc qm-a" d="${arcPath(P, 0.35, 0, a1)}"/>` + P.arrow([0, 0], [z[0], -z[1]], 'qm-faint') + P.arrow([0, 0], w, 'qm-b') + P.arrow([0, 0], zw, 'qm-c') + P.arrow([0, 0], z, 'qm-a'));
      k.tag('z', push(P(...z), P.o, 14)); k.tag('zbar', push(P(z[0], -z[1]), P.o, 14)); k.tag('w', push(P(...w), P.o, 14)); k.tag('zw', push(P(...zw), P.o, 14));
      let arg = a1 + a2; arg = ((arg + 540) % 360) - 180;
      k.say(`z = ${n3(z[0])} ${z[1] < 0 ? '−' : '+'} ${n3(Math.abs(z[1]))}i, length ${n2(r1)}, angle ${a1}°.  zw = ${n3(zw[0])} ${zw[1] < 0 ? '−' : '+'} ${n3(Math.abs(zw[1]))}i, length ${n2(r1)} × ${n2(r2)} = ${n2(r1 * r2)}, angle ${a1}° + ${a2}° = ${arg}°.`);
    }
    fig.addEventListener('input', render);
    k.on('play', () => anim.running ? anim.stop() : anim.start({ step: (s, dt) => { let a = k.num('a1') + 60 * dt; if (a > 180) a -= 360; k.set('a1', a.toFixed(1)); render(); } }));
    render();
  }

  /* ---------- Chapter 1: linear combinations ---------- */
  const BASES = { standard: [[1, 0], [0, 1]], skewed: [[1, 0.4], [0.5, 1.1]], narrow: [[1, 0.25], [0.9, 0.7]] };
  function combination(fig) {
    const k = kit(fig), P = plane(200, 210, 60), anim = animator(fig);
    const clip = fig.querySelector('clipPath').id;
    let basis = BASES.standard.map(b => b.slice()), c = [k.num('c1'), k.num('c2')];
    function lattice(b1, b2) {
      let out = '';
      for (let i = -6; i <= 6; i++) for (const [a, b] of [[b1, b2], [b2, b1]])
        out += line(P(i * a[0] - 8 * b[0], i * a[1] - 8 * b[1]), P(i * a[0] + 8 * b[0], i * a[1] + 8 * b[1]), 'qm-lattice');
      return out;
    }
    function render() {
      const [b1, b2] = basis, v = [c[0] * b1[0] + c[1] * b2[0], c[0] * b1[1] + c[1] * b2[1]], m = [c[0] * b1[0], c[0] * b1[1]];
      k.draw(`<g clip-path="url(#${clip})">${lattice(b1, b2)}</g>` + P.arrow([0, 0], m, 'qm-a') + P.arrow(m, v, 'qm-b') + P.arrow([0, 0], b1, 'qm-basis', 7) + P.arrow([0, 0], b2, 'qm-basis', 7) + P.arrow([0, 0], v, 'qm-c'));
      k.tag('b1', push(P(...b1), P.o, 13)); k.tag('b2', push(P(...b2), P.o, 13)); k.tag('v', push(P(...v), P.o, 14));
      k.say(`v = (${n2(v[0])}, ${n2(v[1])}) = ${n2(c[0])} b₁ + ${n2(c[1])} b₂, with b₁ = (${b1.map(n2).join(', ')}) and b₂ = (${b2.map(n2).join(', ')}).`);
    }
    fig.querySelectorAll('input[type="range"]').forEach(el => el.addEventListener('input', () => { anim.stop(); c = [k.num('c1'), k.num('c2')]; render(); }));
    k.input('basis').addEventListener('change', () => {
      const from = basis.map(b => b.slice()), to = BASES[k.input('basis').value];
      const v = [c[0] * from[0][0] + c[1] * from[1][0], c[0] * from[0][1] + c[1] * from[1][1]];
      anim.start({ ms: 900, step: s => {
        const e = ease(s);
        basis = [0, 1].map(i => [lerp(from[i][0], to[i][0], e), lerp(from[i][1], to[i][1], e)]);
        const [b1, b2] = basis, det = b1[0] * b2[1] - b2[0] * b1[1];
        c = [(v[0] * b2[1] - b2[0] * v[1]) / det, (b1[0] * v[1] - v[0] * b1[1]) / det];
        k.set('c1', clamp(c[0], -2, 2).toFixed(2)); k.set('c2', clamp(c[1], -2, 2).toFixed(2));
        render();
      } });
    });
    render();
  }

  /* ---------- Chapter 2: projection and Cauchy–Schwarz ---------- */
  function projection(fig) {
    const k = kit(fig), P = plane(200, 250, 110);
    function render() {
      const al = k.num('alpha') * RAD, be = k.num('beta') * RAD, ln = k.num('len');
      const u = [Math.cos(al), Math.sin(al)], v = [ln * Math.cos(be), ln * Math.sin(be)];
      const ip = u[0] * v[0] + u[1] * v[1], p = [ip * u[0], ip * u[1]];
      k.draw(line(P(-1.8 * u[0], -1.8 * u[1]), P(1.8 * u[0], 1.8 * u[1]), 'qm-span') + line(P(...v), P(...p), 'qm-perp') +
        P.arrow([0, 0], p, 'qm-c') + P.arrow([0, 0], u, 'qm-a') + P.arrow([0, 0], v, 'qm-b') +
        `<rect class="qm-bar qm-c" x="120" y="22" width="${f(Math.abs(ip) * 150)}" height="16"/><rect class="qm-bar qm-ink" x="120" y="54" width="${f(ln * 150)}" height="16"/>`);
      const mid = P(p[0] / 2, p[1] / 2), pv = P(...v), pp = P(...p);
      let dx = pv[0] - pp[0], dy = pv[1] - pp[1], n = Math.hypot(dx, dy);
      if (n < 4) { dx = u[1]; dy = u[0]; n = 1; }
      k.tag('u', push(P(...u), P.o, 14)); k.tag('v', push(pv, P.o, 14)); k.tag('p', [mid[0] - dx / n * 22, mid[1] - dy / n * 22 + 5]);
      const ang = Math.acos(clamp(ip / ln, -1, 1)) / RAD;
      k.say(`⟨u|v⟩ = ${n3(ip)},  ‖u‖‖v‖ = ${n3(ln)},  angle between u and v = ${ang.toFixed(0)}°.  Equality |⟨u|v⟩| = ‖u‖‖v‖ holds only when v lies on the line through u.`);
    }
    fig.addEventListener('input', render);
    render();
  }

  /* ---------- Chapter 2: Gram–Schmidt ---------- */
  function gram(fig) {
    const k = kit(fig), P = plane(130, 270, 100), anim = animator(fig);
    const V1 = [1.6, 0.5], L2 = 1.65;
    let step = 0;
    const steps = [...fig.querySelectorAll('[data-step]')];
    function render(s = 1) {
      const a = k.num('angle') * RAD, v2 = [L2 * Math.cos(a), L2 * Math.sin(a)];
      const n1 = Math.hypot(...V1), e1 = [V1[0] / n1, V1[1] / n1], ip = e1[0] * v2[0] + e1[1] * v2[1];
      const w2 = [v2[0] - ip * e1[0], v2[1] - ip * e1[1]], n2v = Math.hypot(...w2), e2 = [w2[0] / n2v, w2[1] / n2v];
      const mix = (x, y, t) => [lerp(x[0], y[0], t), lerp(x[1], y[1], t)];
      let out = '';
      const tags = { v1: push(P(...V1), P.o, 14), v2: push(P(...v2), P.o, 14) }, hide = { e1: true, w2: true, e2: true };
      if (step === 0) out += P.arrow([0, 0], V1, 'qm-a') + P.arrow([0, 0], v2, 'qm-b');
      if (step === 1) {
        const e = mix(V1, e1, s);
        out += P.arrow([0, 0], V1, 'qm-faint') + P.arrow([0, 0], v2, 'qm-b') + P.arrow([0, 0], e, 'qm-a');
        tags.e1 = push(P(...e), P.o, -30); hide.e1 = s < 1;
      }
      if (step >= 2) {
        out += P.arrow([0, 0], V1, 'qm-faint') + P.arrow([0, 0], e1, 'qm-a');
        tags.e1 = [P(...e1)[0] + 4, P(...e1)[1] + 20]; hide.e1 = false;
      }
      if (step === 2) {
        const w = mix(v2, w2, s), proj = [ip * e1[0], ip * e1[1]];
        out += line(P(...proj), P(...v2), 'qm-perp') + P.arrow([0, 0], proj, 'qm-span-arrow') + P.arrow([0, 0], v2, 'qm-faint') + line(P(...v2), P(...w), 'qm-perp') + P.arrow([0, 0], w, 'qm-c');
        tags.w2 = push(P(...w), P.o, 14); hide.w2 = s < 1;
      }
      if (step === 3) {
        const e = mix(w2, e2, s);
        out += P.arrow([0, 0], v2, 'qm-faint') + P.arrow([0, 0], w2, 'qm-faint') + P.arrow([0, 0], e, 'qm-c');
        if (s === 1) {
          const q = 0.12, c1 = P(e1[0] * q, e1[1] * q), c2 = P(e2[0] * q, e2[1] * q), c3 = P((e1[0] + e2[0]) * q, (e1[1] + e2[1]) * q);
          out += `<path class="qm-right" d="M${f(c1[0])} ${f(c1[1])}L${f(c3[0])} ${f(c3[1])}L${f(c2[0])} ${f(c2[1])}"/>`;
        }
        tags.e2 = push(P(...e), P.o, 14); hide.e2 = s < 1;
      }
      k.draw(out);
      for (const name of ['v1', 'v2', 'e1', 'w2', 'e2']) k.tag(name, tags[name], hide[name]);
      steps.forEach(p => { p.hidden = Number(p.dataset.step) !== step; });
      k.say(`⟨e₁|v₂⟩ = ${n3(ip)},  ‖w₂‖ = ${n3(n2v)},  ⟨e₁|e₂⟩ = ${n3(e1[0] * e2[0] + e1[1] * e2[1])}.`);
    }
    function go(to, then) {
      step = clamp(to, 0, 3);
      if (step === 0) { anim.stop(); render(); return; }
      anim.start({ ms: 800, step: s => render(ease(s)), done: then });
    }
    k.on('next', () => go(step + 1));
    k.on('prev', () => { anim.stop(); step = Math.max(0, step - 1); render(); });
    k.on('play', () => { step = 0; render(); go(1, () => setTimeout(() => go(2, () => setTimeout(() => go(3), 500)), 500)); });
    k.input('angle').addEventListener('input', () => { anim.stop(); render(); });
    render();
  }

  /* ---------- Chapter 3: a matrix acting on the plane ---------- */
  const MATRICES = { shear: [1, 1, 0, 1], rotation: [0.5, -0.866, 0.866, 0.5], reflection: [1, 0, 0, -1], stretch: [1.6, 0, 0, 0.5], projection: [1, 0, 0, 0], symmetric: [1.25, 0.75, 0.75, 1.25] };
  function imageCircle(P, [a, b, c, d]) {
    const pts = [];
    for (let i = 0; i < 72; i++) { const t = 2 * Math.PI * i / 72; pts.push(P(a * Math.cos(t) + b * Math.sin(t), c * Math.cos(t) + d * Math.sin(t))); }
    return path(pts) + 'Z';
  }
  function matrixMap(fig) {
    const k = kit(fig), P = plane(200, 200, 55), anim = animator(fig);
    const clip = fig.querySelector('clipPath').id;
    const A = () => ['a', 'b', 'c', 'd'].map(n => Number(k.input(n).value) || 0);
    function render() {
      const t = k.num('t'), [a0, b0, c0, d0] = A();
      const m = [lerp(1, a0, t), lerp(0, b0, t), lerp(0, c0, t), lerp(1, d0, t)], [a, b, c, d] = m;
      let grid = '';
      for (let i = -4; i <= 4; i++) for (const [x0, y0, x1, y1] of [[i, -4, i, 4], [-4, i, 4, i]])
        grid += line(P(a * x0 + b * y0, c * x0 + d * y0), P(a * x1 + b * y1, c * x1 + d * y1), i === 0 ? 'qm-axis' : 'qm-lattice');
      const sq = [P(0, 0), P(a, c), P(a + b, c + d), P(b, d)];
      k.draw(`<g clip-path="url(#${clip})">${grid}</g><polygon class="qm-cell" points="${sq.map(p => p.map(f).join(',')).join(' ')}"/>` +
        `<path class="qm-image" d="${imageCircle(P, m)}"/>` + P.arrow([0, 0], [a, c], 'qm-a') + P.arrow([0, 0], [b, d], 'qm-b'));
      k.tag('e1', push(P(a, c), P.o, 16)); k.tag('e2', push(P(b, d), P.o, 16));
      k.say(`det A = ${n2(a0 * d0 - b0 * c0)}, tr A = ${n2(a0 + d0)}.  Drawn: (1 − t)I + tA at t = ${t.toFixed(2)}, whose unit square has area |det| = ${n2(Math.abs(a * d - b * c))}.`);
    }
    k.input('preset').addEventListener('change', () => {
      MATRICES[k.input('preset').value].forEach((v, i) => { k.input('abcd'[i]).value = v; });
      play();
    });
    ['a', 'b', 'c', 'd'].forEach(n => k.input(n).addEventListener('input', render));
    k.input('t').addEventListener('input', () => { anim.stop(); render(); });
    const play = () => anim.start({ ms: 1600, step: s => { k.set('t', ease(s).toFixed(2)); render(); } });
    k.on('play', play);
    render();
  }

  /* ---------- Chapter 4: eigenvectors ---------- */
  const EIGEN = { symmetric: [2, 1, 1, 2], pauli: [0, 1, 1, 0], shear: [1, 1, 0, 1], rotation: [0, -1, 1, 0], diagonal: [2, 0, 0, 0.5] };
  function eigenlines([a, b, c, d]) {
    const tr = a + d, det = a * d - b * c, disc = tr * tr / 4 - det;
    if (disc < -1e-12) return { complex: [tr / 2, Math.sqrt(-disc)], lines: [] };
    if (Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9 && Math.abs(a - d) < 1e-9) return { lines: [[a, [1, 0]]] };
    const lams = [...new Set([tr / 2 - Math.sqrt(Math.max(disc, 0)), tr / 2 + Math.sqrt(Math.max(disc, 0))].map(x => +x.toFixed(9)))];
    return { lines: lams.map(l => {
      let v = Math.abs(b) > 1e-9 ? [b, l - a] : Math.abs(c) > 1e-9 ? [l - d, c] : (Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1]);
      const n = Math.hypot(...v); return [l, [v[0] / n, v[1] / n]];
    }) };
  }
  function eigen(fig) {
    const k = kit(fig), P = plane(200, 200, 55);
    const anim = animator(fig, fig.querySelector('[data-action="play"]'));
    function render() {
      const m = EIGEN[k.input('preset').value], [a, b, c, d] = m, t = k.num('t') * RAD;
      const x = [Math.cos(t), Math.sin(t)], ax = [a * x[0] + b * x[1], c * x[0] + d * x[1]];
      const info = eigenlines(m), nax = Math.hypot(...ax), cross = x[0] * ax[1] - x[1] * ax[0];
      const kept = nax < 1e-6 || Math.abs(cross) < 0.03 * Math.max(nax, 0.2);
      let out = `<path class="qm-image" d="${imageCircle(P, m)}"/>`;
      for (const [, v] of info.lines) out += line(P(-3.4 * v[0], -3.4 * v[1]), P(3.4 * v[0], 3.4 * v[1]), 'qm-eigenline');
      out += P.arrow([0, 0], ax, kept ? 'qm-c' : 'qm-b') + P.arrow([0, 0], x, kept ? 'qm-c' : 'qm-a');
      k.draw(out);
      k.tag('x', push(P(...x), P.o, 14)); k.tag('ax', push(P(...ax), P.o, nax > 0.05 ? 14 : 30));
      const lam = info.complex ? `eigenvalues ${n2(info.complex[0])} ± ${n2(info.complex[1])}i, so no real direction is kept`
        : `eigenvalue${info.lines.length > 1 ? 's' : ''} ${info.lines.map(([l]) => n2(l)).join(' and ')}`;
      const turn = nax < 1e-6 ? 'Ax = 0' : `angle from x to Ax = ${(Math.atan2(cross, x[0] * ax[0] + x[1] * ax[1]) / RAD).toFixed(0)}°`;
      k.say(`${kept ? 'x is an eigenvector here: Ax = ' + n2((x[0] * ax[0] + x[1] * ax[1])) + ' x.  ' : ''}${turn};  ${lam}.`);
    }
    fig.addEventListener('input', render);
    k.on('play', () => anim.running ? anim.stop() : anim.start({ step: (s, dt) => { k.set('t', ((k.num('t') + 40 * dt) % 360).toFixed(1)); render(); } }));
    render();
  }

  /* ---------- Chapter 5: the Bloch sphere ---------- */
  const AMP = [[440, 120], [570, 120]], AMP_R = 50;
  function blochFig(fig) {
    const k = kit(fig), C = camera(fig), anim = animator(fig);
    function render() {
      const th = k.num('theta'), ph = k.num('phi'), ga = k.num('gamma');
      const v = bvec(th, ph), anti = v.map(x => -x);
      const ra = Math.cos(th * RAD / 2), rb = Math.sin(th * RAD / 2), pa = ga * RAD, pb = (ga + ph) * RAD;
      let out = dot(C(anti), 4, 'qm-antipode') + C.state(v);
      for (const [[x, y], r, p, cls] of [[AMP[0], ra, pa, 'qm-a'], [AMP[1], rb, pb, 'qm-b']]) out += arrow(x, y, x + AMP_R * r * Math.cos(p), y - AMP_R * r * Math.sin(p), cls, 7);
      for (const [[x], p, cls] of [[AMP[0], ra * ra, 'qm-a'], [AMP[1], rb * rb, 'qm-b']]) out += `<rect class="qm-bar ${cls}" x="${x - 22}" y="${f(360 - 110 * p)}" width="44" height="${f(110 * p)}"/>`;
      k.draw(out);
      k.tag('psi', C.tagAt(v)); k.tag('perp', C.tagAt(anti));
      const deg = x => `${((x % 360) + 360) % 360}°`;
      k.say(`α = ${n3(ra)}·e^(i·${deg(ga)}),  β = ${n3(rb)}·e^(i·${deg(ga + ph)}).  p₀ = ${n3(ra * ra)}, p₁ = ${n3(rb * rb)}.  Bloch vector ${vstr(v)}.`);
    }
    fig.querySelectorAll('input').forEach(el => el.addEventListener('input', () => { anim.stop(); render(); }));
    k.on('preset', ([t, p]) => {
      const t0 = k.num('theta'), p0 = k.num('phi'), t1 = Number(t);
      let p1 = Number(p); if (t1 === 0 || t1 === 180) p1 = p0;
      let dp = p1 - p0; if (dp > 180) dp -= 360; if (dp < -180) dp += 360;
      anim.start({ ms: 700, step: s => { const e = ease(s); k.set('theta', lerp(t0, t1, e).toFixed(1)); k.set('phi', (((p0 + dp * e) % 360) + 360) % 360); render(); } });
    });
    render();
  }

  /* ---------- Chapter 6: measurement ---------- */
  const AXES = { z: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0] };
  const HIST = [440, 570];
  function measure(fig) {
    const k = kit(fig), C = camera(fig), anim = animator(fig);
    let shown = null, collapsed = null, plus = 0, minus = 0, note = '';
    const prepared = () => bvec(k.num('theta'), k.num('phi'));
    const axis = () => AXES[k.input('axis').value];
    function render() {
      const m = axis(), r = prepared(), cur = shown || r, p = (1 + vdot(r, m)) / 2;
      const P1 = C(m), P2 = C(m.map(x => -x));
      let out = line(P2, P1, 'qm-maxis') + dot(P1, 6, 'qm-pole qm-plus') + dot(P2, 6, 'qm-pole qm-minus') + C.state(cur);
      const n = plus + minus;
      for (const [x, cnt, q, cls] of [[HIST[0], plus, p, 'qm-a'], [HIST[1], minus, 1 - p, 'qm-b']]) {
        const h = 240 * (n ? cnt / n : 0);
        out += `<rect class="qm-bar ${cls}" x="${x - 30}" y="${f(340 - h)}" width="60" height="${f(h)}"/><line class="qm-expect" x1="${x - 40}" y1="${f(340 - 240 * q)}" x2="${x + 40}" y2="${f(340 - 240 * q)}"/><text class="qm-count" x="${x}" y="${f(334 - h)}" text-anchor="middle">${cnt}</text>`;
      }
      k.draw(out);
      k.tag('psi', C.tagAt(cur));
      k.say(`Born rule for |ψ⟩: P(+1) = (1 + r·m)/2 = ${n3(p)},  P(−1) = ${n3(1 - p)}.  ${n ? `Fresh copies: ${plus} of ${n} gave +1 (frequency ${n3(plus / n)}).  ` : ''}${note}`);
    }
    function measureOnce() {
      const m = axis(), cur = collapsed || prepared(), p = (1 + vdot(cur, m)) / 2;
      const out = Math.random() < p ? 1 : -1, to = m.map(x => x * out);
      note = `Outcome ${out > 0 ? '+1' : '−1'}; the state is now the ${out > 0 ? 'first' : 'second'} basis vector of the measurement. Measuring again along the same axis repeats it with certainty.`;
      const from = cur;
      anim.start({ ms: 600, step: s => { shown = slerp(from, to, ease(s)); render(); }, done: () => { collapsed = to; shown = to; render(); } });
    }
    function many() {
      collapsed = null; shown = null; note = '';
      const p = (1 + vdot(prepared(), axis())) / 2;
      let done = 0;
      anim.start({ ms: 2500, step: s => {
        const target = Math.round(200 * s);
        for (; done < target; done++) Math.random() < p ? plus++ : minus++;
        render();
      } });
    }
    const fresh = () => { anim.stop(); collapsed = null; shown = null; plus = minus = 0; note = ''; render(); };
    ['theta', 'phi'].forEach(n => k.input(n).addEventListener('input', fresh));
    k.input('axis').addEventListener('change', () => { plus = minus = 0; note = collapsed ? 'The state is still the one left by the last measurement, along the old axis.' : ''; render(); });
    k.on('once', measureOnce); k.on('many', many); k.on('reset', fresh);
    render();
  }

  /* ---------- Chapter 7: precession and Rabi oscillation ---------- */
  const PLOT = [400, 80, 620, 320];
  function precession(fig) {
    const k = kit(fig), C = camera(fig);
    const anim = animator(fig, fig.querySelector('[data-action="play"]'));
    let phase = 0;
    function render() {
      const a = k.num('tilt') * RAD, n = [Math.sin(a), 0, Math.cos(a)], v0 = bvec(k.num('start'), 0);
      const [x0, y0, x1, y1] = PLOT, orbit = [], curve = [];
      let maxp = 0;
      for (let i = 0; i <= 120; i++) {
        const v = rotate(v0, n, 4 * Math.PI * i / 120);
        if (i <= 60) orbit.push(C(v));
        curve.push([x0 + (x1 - x0) * i / 120, y1 - (y1 - y0) * (1 - v[2]) / 2]);
        maxp = Math.max(maxp, (1 - v[2]) / 2);
      }
      const v = rotate(v0, n, phase), px = x0 + (x1 - x0) * phase / (4 * Math.PI), py = y1 - (y1 - y0) * (1 - v[2]) / 2;
      k.draw(line(C(n.map(x => -x)), C(n), 'qm-naxis') + dot(C(n), 5, 'qm-npole') + `<path class="qm-orbit" d="${path(orbit)}"/><path class="qm-curve" d="${path(curve)}"/>` +
        C.state(v) + line([px, y0], [px, y1], 'qm-now') + dot([px, py], 5, 'qm-tip qm-a'));
      k.tag('psi', C.tagAt(v)); k.tag('n', C.tagAt(n));
      k.say(`Axis n̂ = ${vstr(n)}.  t = ${(phase / (2 * Math.PI)).toFixed(2)} T,  p₁(t) = ${n3((1 - v[2]) / 2)},  largest p₁ on this orbit = ${n3(maxp)}.`);
    }
    fig.querySelectorAll('input').forEach(el => el.addEventListener('input', () => { phase = 0; render(); }));
    k.on('play', () => anim.running ? anim.stop() : anim.start({ step: (s, dt) => { phase = (phase + Math.PI * dt) % (4 * Math.PI); render(); } }));
    k.on('reset', () => { anim.stop(); phase = 0; render(); });
    render();
  }

  /* ---------- Chapter 8: two qubits ---------- */
  const TQ = [70, 70, 110], DISCS = [[490, 180], [596, 180]], DISC_R = 42;
  const TWO = { '00': [1, 0, 0, 0], '0+': [Math.SQRT1_2, Math.SQRT1_2, 0, 0], phi: [Math.SQRT1_2, 0, 0, Math.SQRT1_2], psi: [0, Math.SQRT1_2, -Math.SQRT1_2, 0], part: [Math.sqrt(3) / 2, 0, 0, 0.5] };
  function svd2(a, b, c, d) {
    const s1 = a * a + b * b + c * c + d * d, det = a * d - b * c, disc = Math.sqrt(Math.max(s1 * s1 / 4 - det * det, 0));
    return [Math.sqrt(s1 / 2 + disc), Math.sqrt(Math.max(s1 / 2 - disc, 0))];
  }
  function twoQubit(fig) {
    const k = kit(fig), anim = animator(fig), names = ['a00', 'a01', 'a10', 'a11'];
    let last = [1, 0, 0, 0];
    function render() {
      let amps = names.map(k.num), n = Math.hypot(...amps);
      if (n < 1e-6) amps = last; else { amps = amps.map(x => x / n); last = amps; }
      const [a, b, c, d] = amps, [x, y, s] = TQ;
      let out = '';
      [[0, 0, a], [0, 1, b], [1, 0, c], [1, 1, d]].forEach(([i, j, v]) => {
        const side = (s - 26) * Math.abs(v), cx = x + j * s + s / 2, cy = y + i * s + s / 2 - 6;
        out += `<rect class="qm-amp ${v >= 0 ? 'qm-a' : 'qm-b'}" x="${f(cx - side / 2)}" y="${f(cy - side / 2)}" width="${f(side)}" height="${f(side)}"/>`;
      });
      const [s1, s2] = svd2(a, b, c, d);
      [s1 * s1, s2 * s2].forEach((l, i) => { out += `<rect class="qm-bar qm-c" x="${330 + 60 * i}" y="${f(290 - 220 * l)}" width="30" height="${f(220 * l)}"/>`; });
      const rA = [2 * (a * c + b * d), a * a + b * b - c * c - d * d], rB = [2 * (a * b + c * d), a * a + c * c - b * b - d * d];
      for (const [[cx, cy], [rx, rz], cls] of [[DISCS[0], rA, 'qm-a'], [DISCS[1], rB, 'qm-b']])
        out += arrow(cx, cy, cx + DISC_R * rx, cy - DISC_R * rz, cls, 7) + dot([cx + DISC_R * rx, cy - DISC_R * rz], 3.5, `qm-tip ${cls}`);
      k.draw(out);
      const det = a * d - b * c, product = Math.abs(det) < 5e-3;
      k.say(`Normalised amplitudes (${amps.map(n3).join(', ')}).  a₀₀a₁₁ − a₀₁a₁₀ = ${n3(det)}: ${product ? 'a product state, one Schmidt weight' : 'entangled, two Schmidt weights'} (${n3(s1 * s1)}, ${n3(s2 * s2)}).  Each part's Bloch vector has length ${n3(Math.abs(s1 * s1 - s2 * s2))}.`);
    }
    names.forEach(nm => k.input(nm).addEventListener('input', () => { anim.stop(); render(); }));
    const setAll = v => names.forEach((nm, i) => k.set(nm, v[i].toFixed(2)));
    k.on('preset', ([key]) => { anim.stop(); setAll(TWO[key]); render(); });
    k.on('play', () => anim.start({ ms: 1800, step: s => { const t = ease(s) * Math.PI / 4; setAll([Math.cos(t), 0, 0, Math.sin(t)]); render(); } }));
    render();
  }

  /* ---------- Chapter 9: the Bloch ball ---------- */
  const RHO = [430, 70, 80];
  const cx = (re, im) => Math.abs(im) < 5e-4 ? n3(re) : `${n3(re)}${im < 0 ? '−' : '+'}${n3(Math.abs(im))}i`;
  function ball(fig) {
    const k = kit(fig), C = camera(fig), anim = animator(fig);
    function render() {
      const r1 = bvec(k.num('t1'), k.num('p1')), r2 = bvec(k.num('t2'), k.num('p2')), p = k.num('p');
      const m = [0, 1, 2].map(i => p * r1[i] + (1 - p) * r2[i]), A = C(r1), B = C(r2), M = C(m), n = vlen(m);
      let out = line(A, B, 'qm-chord');
      if (n > 1e-6) { const u = m.map(x => x / n), E = C(u), F = C(u.map(x => -x)); out += line(E, F, 'qm-eigenchord') + dot(E, 4, 'qm-antipode') + dot(F, 4, 'qm-antipode'); }
      out += dot(A, 5, 'qm-tip qm-a') + dot(B, 5, 'qm-tip qm-b') + arrow(...C.c, ...M, 'qm-c') + dot(M, 6, 'qm-mix');
      const [x, y, s] = RHO;
      [n3((1 + m[2]) / 2), cx(m[0] / 2, -m[1] / 2), cx(m[0] / 2, m[1] / 2), n3((1 - m[2]) / 2)].forEach((t, i) => {
        out += `<text class="qm-entry-text" x="${f(x + (i % 2) * s + s / 2)}" y="${f(y + Math.floor(i / 2) * s + s / 2 + 5)}" text-anchor="middle">${t}</text>`;
      });
      [(1 + n) / 2, (1 - n) / 2, (1 + n * n) / 2].forEach((val, i) => { out += `<rect class="qm-bar ${i < 2 ? 'qm-c' : 'qm-ink'}" x="${440 + 70 * i}" y="${f(350 - 90 * val)}" width="34" height="${f(90 * val)}"/>`; });
      k.draw(out);
      k.tag('r1', C.tagAt(r1)); k.tag('r2', C.tagAt(r2));
      k.say(`Mixture Bloch vector r = ${vstr(m)}, length ${n3(n)}.  Eigenvalues (1 ± |r|)/2 = ${n3((1 + n) / 2)}, ${n3((1 - n) / 2)}.  Purity tr ρ² = ${n3((1 + n * n) / 2)}.`);
    }
    fig.querySelectorAll('input').forEach(el => el.addEventListener('input', () => { anim.stop(); render(); }));
    k.on('play', () => anim.start({ ms: 3000, step: s => { k.set('p', (0.5 - 0.5 * Math.cos(2 * Math.PI * s)).toFixed(2)); render(); } }));
    render();
  }

  /* ---------- Chapter 10: channels deform the ball ---------- */
  function channelMap(kind, p, [x, y, z]) {
    if (kind === 'dephasing') return [(1 - p) * x, (1 - p) * y, z];
    if (kind === 'depolarizing') return [(1 - p) * x, (1 - p) * y, (1 - p) * z];
    const s = Math.sqrt(1 - p); return [s * x, s * y, p + (1 - p) * z];
  }
  function hull(points) {
    const pts = [...new Map(points.map(([x, y]) => [`${x.toFixed(1)},${y.toFixed(1)}`, [+x.toFixed(1), +y.toFixed(1)]])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (pts.length < 3) return pts;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [], upper = [];
    for (const p of pts) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), p) <= 0) lower.pop(); lower.push(p); }
    for (const p of pts.slice().reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), p) <= 0) upper.pop(); upper.push(p); }
    return lower.slice(0, -1).concat(upper.slice(0, -1));
  }
  const FORMULA = { dephasing: '(x, y, z) ↦ ((1 − p)x, (1 − p)y, z)', depolarizing: '(x, y, z) ↦ (1 − p)(x, y, z)', damping: '(x, y, z) ↦ (√(1 − p) x, √(1 − p) y, p + (1 − p)z)' };
  function channel(fig) {
    const k = kit(fig), C = camera(fig), anim = animator(fig);
    function render() {
      const kind = k.input('kind').value, p = k.num('p'), sample = [];
      for (let t = 0; t <= 180; t += 10) for (let ph = 0; ph < 360; ph += 15) sample.push(C(channelMap(kind, p, bvec(t, ph))));
      let out = `<polygon class="qm-image-body" points="${hull(sample).map(q => q.join(',')).join(' ')}"/>`;
      for (const curve of [t => [Math.cos(t), Math.sin(t), 0], t => [Math.sin(t), 0, Math.cos(t)], t => [0, Math.sin(t), Math.cos(t)]]) {
        const pts = []; for (let i = 0; i <= 72; i++) pts.push(C(channelMap(kind, p, curve(2 * Math.PI * i / 72))));
        out += `<path class="qm-image-line" d="${path(pts)}"/>`;
      }
      const v = bvec(60, 30), w = channelMap(kind, p, v);
      k.draw(out + C.state(v, 'qm-faint', false) + C.state(w, 'qm-c'));
      k.say(`${FORMULA[kind]} with p = ${p.toFixed(2)}.  The sample state ${vstr(v)} goes to ${vstr(w)}, length ${n3(vlen(w))}.`);
    }
    fig.addEventListener('input', () => { anim.stop(); render(); });
    k.on('play', () => anim.start({ ms: 2500, step: s => { k.set('p', s.toFixed(2)); render(); } }));
    render();
  }

  function initChapterMindMaps() {
    const NS = 'http://www.w3.org/2000/svg';
    document.querySelectorAll('.chapter-header > .chapter-topic-map').forEach((nav) => {
      if (nav.classList.contains('is-obsidian')) return;
      const rootEl = nav.querySelector('.topic-map-root');
      const branchEls = [...nav.querySelectorAll('.topic-map-branch')];
      if (!rootEl || !branchEls.length) return;

      const truncate = (s, max) => (s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s);
      const hasTopics = branchEls.some((b) => b.querySelectorAll(':scope > ul > li > a').length > 0);
      const rootTitle = rootEl.textContent.trim();

      const sections = branchEls.map((branch, i) => {
        const secLink = branch.querySelector(':scope > a.topic-map-section');
        const numEl = secLink?.querySelector('span');
        const num = numEl ? numEl.textContent.trim() : '';
        const rawTitle = (() => {
          if (!secLink) return '';
          const cl = secLink.cloneNode(true);
          cl.querySelectorAll('span').forEach((sp) => sp.remove());
          return cl.textContent.replace(/^\d+(?:\.\d+)*\s*/, '').trim();
        })();
        const topics = [...branch.querySelectorAll(':scope > ul > li > a')].map((tLink, j) => ({
          id: `top-${i}-${j}`,
          kind: 'topic',
          title: tLink.textContent.trim(),
          label: truncate(tLink.textContent.trim(), 38),
          href: tLink.getAttribute('href') || '',
        }));
        return {
          id: `sec-${i}`,
          kind: 'section',
          num,
          title: rawTitle,
          label: truncate(num ? `${num} ${rawTitle}` : rawTitle, hasTopics ? 36 : 52),
          href: secLink ? secLink.getAttribute('href') || '' : '',
          topics,
        };
      });

      const padX = 6, padY = 12, rootW = 166, rootH = 34;
      const secW = hasTopics ? 278 : 390, secH = 26, topW = 260, topH = 22;
      const colGap = 40, rowGap = 6, secGap = 10;
      const xRoot = padX, xSec = xRoot + rootW + colGap, xTop = xSec + secW + colGap;

      const nodes = [], edges = [];
      let cursorY = padY;
      const secPositions = sections.map((sec) => {
        const nTop = sec.topics.length;
        const blockH = nTop > 0 ? Math.max(secH, nTop * topH + (nTop - 1) * rowGap) : secH;
        const secY = cursorY + (blockH - secH) / 2;
        const topYs = sec.topics.map((_, j) => {
          const totalTopH = nTop * topH + (nTop - 1) * rowGap;
          return cursorY + (blockH - totalTopH) / 2 + j * (topH + rowGap);
        });
        cursorY += blockH + secGap;
        return { secY, topYs };
      });

      const totalH = Math.max(120, cursorY - secGap + padY);
      const totalW = hasTopics ? xTop + topW + padX : xSec + secW + padX;
      const rootNode = {
        id: 'root', kind: 'root', label: truncate(rootTitle, 22), fullLabel: rootTitle,
        href: '#chapter-top', x: xRoot, y: (totalH - rootH) / 2, w: rootW, h: rootH,
        parentId: null, children: [],
      };
      nodes.push(rootNode);

      sections.forEach((sec, i) => {
        const { secY, topYs } = secPositions[i];
        const sNode = {
          id: sec.id, kind: 'section', num: sec.num, label: sec.label,
          fullLabel: sec.num ? `${sec.num} ${sec.title}` : sec.title,
          href: sec.href, x: xSec, y: secY, w: secW, h: secH,
          parentId: rootNode.id, children: [],
        };
        nodes.push(sNode);
        rootNode.children.push(sNode.id);
        edges.push({ source: rootNode, target: sNode });

        sec.topics.forEach((top, j) => {
          const tNode = {
            id: top.id, kind: 'topic', label: top.label, fullLabel: top.title,
            href: top.href, x: xTop, y: topYs[j], w: topW, h: topH,
            parentId: sNode.id, children: [],
          };
          nodes.push(tNode);
          sNode.children.push(tNode.id);
          edges.push({ source: sNode, target: tNode });
        });
      });

      const nodeById = new Map(nodes.map((n) => [n.id, n]));
      const relatedIds = (node) => {
        const set = new Set([node.id]);
        let cur = node;
        while (cur.parentId) { set.add(cur.parentId); cur = nodeById.get(cur.parentId); }
        const stack = [...node.children];
        while (stack.length) {
          const id = stack.pop();
          set.add(id);
          const child = nodeById.get(id);
          if (child) stack.push(...child.children);
        }
        return set;
      };

      nav.classList.add('is-obsidian');
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'qp-graph-svg');
      svg.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', `Chapter flowchart mind map for ${rootNode.fullLabel}`);
      const edgeLayer = document.createElementNS(NS, 'g');
      const nodeLayer = document.createElementNS(NS, 'g');
      svg.append(edgeLayer, nodeLayer);
      nav.appendChild(svg);

      const edgeEls = edges.map((e) => {
        const x1 = e.source.kind === 'root' ? e.source.x + e.source.w : e.source.x + e.source.w - 4;
        const y1 = e.source.y + e.source.h / 2;
        const x2 = e.target.x + 4;
        const y2 = e.target.y + e.target.h / 2;
        const mx = (x1 + x2) / 2;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('class', 'qp-graph-edge');
        p.setAttribute('d', `M${x1.toFixed(1)},${y1.toFixed(1)} C${mx.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`);
        edgeLayer.appendChild(p);
        return p;
      });

      const nodeEls = nodes.map((n) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', `qp-graph-node is-${n.kind}`);
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'link');
        g.setAttribute('aria-label', n.fullLabel);
        g.setAttribute('transform', `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);
        const title = document.createElementNS(NS, 'title');
        title.textContent = n.fullLabel;
        g.appendChild(title);

        if (n.kind === 'root') {
          const box = document.createElementNS(NS, 'rect');
          box.setAttribute('class', 'qp-node-box');
          box.setAttribute('width', String(n.w));
          box.setAttribute('height', String(n.h));
          box.setAttribute('rx', '17');
          const text = document.createElementNS(NS, 'text');
          text.setAttribute('class', 'qp-graph-label');
          text.setAttribute('x', String(n.w / 2));
          text.setAttribute('y', String(n.h / 2 + 4.5));
          text.setAttribute('text-anchor', 'middle');
          text.textContent = n.label;
          g.append(box, text);
        } else {
          const hit = document.createElementNS(NS, 'rect');
          hit.setAttribute('class', 'qp-node-hit');
          hit.setAttribute('width', String(n.w));
          hit.setAttribute('height', String(n.h));
          hit.setAttribute('rx', '5');
          const dot = document.createElementNS(NS, 'circle');
          dot.setAttribute('class', 'qp-node-dot');
          dot.setAttribute('cx', '6');
          dot.setAttribute('cy', String(n.h / 2));
          dot.setAttribute('r', n.kind === 'section' ? '3.4' : '2.4');
          const text = document.createElementNS(NS, 'text');
          text.setAttribute('class', 'qp-graph-label');
          text.setAttribute('x', '16');
          text.setAttribute('y', String(n.h / 2 + 4));
          text.textContent = n.label;
          g.append(hit, dot, text);
        }
        nodeLayer.appendChild(g);
        return g;
      });

      const setHighlight = (activeNode) => {
        if (!activeNode) {
          nodeEls.forEach((g) => g.classList.remove('is-dim', 'is-lit'));
          edgeEls.forEach((p) => p.classList.remove('is-dim', 'is-lit'));
          return;
        }
        const lit = relatedIds(activeNode);
        nodes.forEach((n, idx) => {
          const on = lit.has(n.id);
          nodeEls[idx].classList.toggle('is-lit', on);
          nodeEls[idx].classList.toggle('is-dim', !on);
        });
        edges.forEach((e, idx) => {
          const on = lit.has(e.source.id) && lit.has(e.target.id);
          edgeEls[idx].classList.toggle('is-lit', on);
          edgeEls[idx].classList.toggle('is-dim', !on);
        });
      };

      const jumpTo = (href) => {
        if (!href) return;
        const target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.location.hash = href;
      };

      nodes.forEach((n, idx) => {
        const g = nodeEls[idx];
        g.addEventListener('pointerenter', () => setHighlight(n));
        g.addEventListener('pointerleave', () => setHighlight(null));
        g.addEventListener('focus', () => setHighlight(n));
        g.addEventListener('blur', () => setHighlight(null));
        g.addEventListener('click', () => { g.blur(); jumpTo(n.href); });
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jumpTo(n.href); }
        });
      });
    });
  }

  // ================= LEVEL-3 CAUSAL FAILURE-MODE LABS & AUDIT DRILLS =================
  const NS_SVG = 'http://www.w3.org/2000/svg';
  const PAL = { blue: '#246593', teal: '#2b6e6d', violet: '#6b4c9a', emerald: '#2f7a5a', amber: '#a64d26', coral: '#b43b4e' };
  const elS = (tag, attrs, parent) => {
    const n = document.createElementNS(NS_SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
    if (parent) parent.appendChild(n);
    return n;
  };
  const txtS = (svg, x, y, text, attrs = {}) => {
    const t = elS('text', Object.assign({ x, y, 'font-family': 'var(--sans, system-ui, sans-serif)', 'font-size': 12, fill: 'var(--ink, #272c30)' }, attrs), svg);
    t.textContent = text;
    return t;
  };
  const texCache = new Map();
  function mathS(svg, x, y, tex, opts = {}) {
    const size = opts.size || 12.5, anchor = opts.anchor || 'middle', color = opts.color || 'var(--ink, #272c30)';
    const g = elS('g', { transform: `translate(${x}, ${y})`, style: `color:${color}` }, svg);
    const place = (eq) => {
      if (!eq) return;
      const vb = (eq.getAttribute('viewBox') || '0 0 1000 1000').split(/\s+/).map(Number);
      const scale = size / 820;
      const w = vb[2] * scale, h = vb[3] * scale;
      const ox = anchor === 'middle' ? -w / 2 : (anchor === 'end' ? -w : 0);
      const inner = elS('g', { transform: `translate(${ox.toFixed(1)}, ${(-h * 0.35).toFixed(1)}) scale(${scale.toFixed(5)})` });
      [...eq.childNodes].forEach(ch => inner.appendChild(ch.cloneNode(true)));
      g.innerHTML = '';
      g.appendChild(inner);
    };
    if (texCache.has(tex)) { place(texCache.get(tex)); return g; }
    const run = () => {
      if (!window.MathJax || !MathJax.tex2svgPromise) return;
      MathJax.tex2svgPromise(tex, { display: false }).then((node) => {
        const eq = node.querySelector('svg');
        if (eq) { texCache.set(tex, eq); place(eq); }
      }).catch(() => {});
    };
    if (window.MathJax && MathJax.startup && MathJax.startup.promise) MathJax.startup.promise.then(run);
    else setTimeout(run, 250);
    return g;
  }
  function setLabReadout(el, html) {
    if (!el) return;
    el.innerHTML = html;
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([el]).catch(() => {});
  }

  // L3 Lab 1 (Ch 2): Break Conjugate Linearity
  function initLabInnerBreak(fig) {
    const W = 720, H = 216;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    const bIn = fig.querySelector('[data-control="b"]');
    const bOut = fig.querySelector('[data-val="b"]');
    let mode = 'hermitian';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const b = Number(bIn ? bIn.value : 1);
      if (bOut) bOut.textContent = b.toFixed(2);
      btns.forEach(bt => bt.setAttribute('aria-pressed', String(bt.dataset.mode === mode)));

      const val = mode === 'hermitian' ? (1 + b * b) : (1 - b * b);
      const brokenZero = mode === 'broken' && Math.abs(val) < 1e-6;
      const brokenNeg = mode === 'broken' && val < -1e-6;
      const col = mode === 'hermitian' ? PAL.emerald : (val > 1e-6 ? PAL.amber : PAL.coral);

      elS('rect', { x: 14, y: 12, width: 692, height: 192, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      const formula = mode === 'hermitian'
        ? `\\braket{v}{v} = |1|^2 + |${b.toFixed(2)}i|^2 = 1 + ${(b * b).toFixed(2)} = ${val.toFixed(2)}`
        : `v\\cdot v = 1^2 + (${b.toFixed(2)}i)^2 = 1 - ${(b * b).toFixed(2)} = ${val.toFixed(2)}`;
      mathS(svg, 360, 40, formula, { size: 14, color: col });

      // Signed bar centered at x = 360
      const cx = 360, by = 92, bh = 32, scale = 55;
      elS('line', { x1: 60, y1: by + bh / 2, x2: 660, y2: by + bh / 2, stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.2 }, svg);
      elS('line', { x1: cx, y1: by - 12, x2: cx, y2: by + bh + 12, stroke: 'var(--ink, #272c30)', 'stroke-width': 1.5 }, svg);
      txtS(svg, cx, by + bh + 26, '0', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
      txtS(svg, cx - 220, by + bh + 26, 'Negative (impossible length!)', { 'text-anchor': 'middle', 'font-size': 11.5, fill: PAL.coral });
      txtS(svg, cx + 220, by + bh + 26, 'Positive squared norm', { 'text-anchor': 'middle', 'font-size': 11.5, fill: PAL.emerald });

      const w = Math.abs(val) * scale;
      if (w > 1) {
        elS('rect', { x: val >= 0 ? cx : cx - w, y: by, width: Math.min(280, w), height: bh, rx: 5, fill: col, 'fill-opacity': 0.85 }, svg);
      } else {
        elS('circle', { cx, cy: by + bh / 2, r: 8, fill: PAL.coral, stroke: '#ffffff', 'stroke-width': 2 }, svg);
      }

      const verdict = mode === 'hermitian'
        ? `\\text{Norm }\\|v\\| = \\sqrt{${val.toFixed(2)}} = ${Math.sqrt(val).toFixed(2)} > 0`
        : (brokenZero ? '\\text{COLLAPSE: } v \\neq 0 \\text{ has length } 0!' : (brokenNeg ? `\\text{BROKEN: } \\sqrt{${val.toFixed(2)}} \\text{ is imaginary!}` : `\\text{Accidentally positive only because } b < 1`));
      mathS(svg, 360, 178, verdict, { size: 12.5, color: col });

      setLabReadout(readout, mode === 'hermitian'
        ? `<strong>Valid Hermitian inner product:</strong> conjugating the first slot makes \\(\\bar v_2 v_2 = (-${b.toFixed(2)}i)(${b.toFixed(2)}i) = +${(b * b).toFixed(2)}\\), guaranteeing \\(\\|v\\| = ${Math.sqrt(val).toFixed(2)} &gt; 0\\).`
        : brokenZero
          ? `<strong>Failure at \\(b = 1\\):</strong> the nonzero vector \\(v = (1, i)\\) collapses to length \\(0\\)—normalization \\(v/\\|v\\|\\) divides by zero!`
          : brokenNeg
            ? `<strong>Failure at \\(b = ${b.toFixed(2)}\\):</strong> squared length is \\(${val.toFixed(2)} &lt; 0\\), giving an imaginary norm and negative probabilities.`
            : `<strong>Hidden trap:</strong> the broken bilinear rule only looks positive while \\(b &lt; 1\\). Slide \\(b \\ge 1\\) to watch positivity collapse.`);
    }
    btns.forEach(bt => bt.addEventListener('click', () => { mode = bt.dataset.mode; draw(); }));
    if (bIn) bIn.addEventListener('input', draw);
    draw();
  }

  // L3 Lab 2 (Ch 5): Global vs Relative Phase Invariance
  function initLabPhaseInvariance(fig) {
    const W = 720, H = 224;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const gIn = fig.querySelector('[data-control="gamma"]');
    const pIn = fig.querySelector('[data-control="phi"]');
    const gOut = fig.querySelector('[data-val="gamma"]');
    const pOut = fig.querySelector('[data-val="phi"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const gDeg = Number(gIn ? gIn.value : 0), pDeg = Number(pIn ? pIn.value : 0);
      if (gOut) gOut.textContent = `${gDeg}°`;
      if (pOut) pOut.textContent = `${pDeg}°`;
      const gRad = gDeg * Math.PI / 180, pRad = pDeg * Math.PI / 180;

      // Left: Complex plane arrows for alpha and beta
      elS('rect', { x: 14, y: 12, width: 256, height: 200, rx: 8, fill: PAL.blue, 'fill-opacity': 0.04, stroke: PAL.blue, 'stroke-opacity': 0.24 }, svg);
      mathS(svg, 142, 32, '\\text{Amplitudes in }\\mathbb{C}', { size: 12, color: PAL.blue });
      const cx = 142, cy = 122, R = 58;
      elS('circle', { cx, cy, r: R, fill: 'var(--card, #ffffff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.2 }, svg);
      elS('line', { x1: cx - R - 8, y1: cy, x2: cx + R + 8, y2: cy, stroke: 'var(--line-strong, #c4d1dc)' }, svg);
      elS('line', { x1: cx, y1: cy - R - 8, x2: cx, y2: cy + R + 8, stroke: 'var(--line-strong, #c4d1dc)' }, svg);
      const ax = cx + R * Math.cos(gRad), ay = cy - R * Math.sin(gRad);
      const bx = cx + R * Math.cos(gRad + pRad), by = cy - R * Math.sin(gRad + pRad);
      elS('line', { x1: cx, y1: cy, x2: ax, y2: ay, stroke: PAL.blue, 'stroke-width': 2.6 }, svg);
      elS('circle', { cx: ax, cy: ay, r: 4.5, fill: PAL.blue }, svg);
      elS('line', { x1: cx, y1: cy, x2: bx, y2: by, stroke: PAL.violet, 'stroke-width': 2.6 }, svg);
      elS('circle', { cx: bx, cy: by, r: 4.5, fill: PAL.violet }, svg);
      mathS(svg, 142, 198, `\\gamma=${gDeg}^\\circ\\;\\text{(both)},\\;\\;\\phi=${pDeg}^\\circ\\;\\text{(gap)}`, { size: 11.5, color: 'var(--muted)' });

      // Right: Measurement probabilities in Z, X, Y bases (strictly independent of gamma!)
      elS('rect', { x: 286, y: 12, width: 420, height: 200, rx: 8, fill: 'var(--card, #ffffff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 496, 32, '\\text{Observable probabilities across }Z,\\;X,\\;Y\\text{ bases}', { size: 12, color: 'var(--ink)' });

      const pZ0 = 0.5;
      const pXp = 0.5 * (1 + Math.cos(pRad));
      const pYp = 0.5 * (1 + Math.sin(pRad));
      const bars = [
        { lbl: '\\Pr[0]_Z', p: pZ0, col: PAL.blue },
        { lbl: '\\Pr[+]_X', p: pXp, col: PAL.emerald },
        { lbl: '\\Pr[+i]_Y', p: pYp, col: PAL.violet },
      ];
      bars.forEach((b, i) => {
        const y = 66 + i * 44;
        mathS(svg, 344, y + 10, b.lbl, { size: 12, anchor: 'end', color: b.col });
        elS('rect', { x: 358, y, width: 254, height: 22, rx: 5, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        elS('rect', { x: 358, y, width: Math.max(2, 254 * b.p), height: 22, rx: 5, fill: b.col, 'fill-opacity': 0.86 }, svg);
        txtS(svg, 622, y + 15, `${(b.p * 100).toFixed(1)}%`, { 'font-size': 12, 'font-weight': 700, fill: b.col });
      });

      setLabReadout(readout, `<strong>Physical invariance:</strong> at \\(\\gamma = ${gDeg}^\\circ,\\; \\phi = ${pDeg}^\\circ\\), \\(\\Pr[+]_X = ${(pXp * 100).toFixed(1)}\\%\\) and \\(\\Pr[+i]_Y = ${(pYp * 100).toFixed(1)}\\%\\). Scrub \\(\\gamma\\) freely—not a single bar moves!`);
    }
    if (gIn) gIn.addEventListener('input', draw);
    if (pIn) pIn.addEventListener('input', draw);
    draw();
  }

  // L3 Lab 3 (Ch 8): Entanglement Determinant & Schmidt Rank Threshold
  function initLabEntangleDet(fig) {
    const W = 720, H = 224;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const cIn = fig.querySelector('[data-control="c11"]');
    const cOut = fig.querySelector('[data-val="c11"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const c11 = Number(cIn ? cIn.value : 1);
      if (cOut) cOut.textContent = (c11 >= 0 ? '+' : '') + c11.toFixed(2);
      const norm2 = 3 + c11 * c11;
      const det = (c11 - 1) / norm2;
      const absDet = Math.abs(det);
      const disc = Math.sqrt(Math.max(0, 1 - 4 * absDet * absDet));
      const l1sq = 0.5 * (1 + disc), l2sq = 0.5 * (1 - disc);
      const purity = l1sq * l1sq + l2sq * l2sq;
      const sep = absDet < 1e-6;
      const col = sep ? PAL.emerald : PAL.violet;

      // Left: 2x2 matrix M
      elS('rect', { x: 14, y: 12, width: 280, height: 200, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      mathS(svg, 154, 34, '\\text{Amplitude matrix } M', { size: 12.5, color: col });
      mathS(svg, 154, 108, `M = \\frac{1}{\\sqrt{${norm2.toFixed(2)}}}\\begin{pmatrix} 1 & 1 \\\\ 1 & ${c11.toFixed(2)} \\end{pmatrix}`, { size: 14, color: 'var(--ink)' });
      mathS(svg, 154, 184, `\\det(M) = ${det.toFixed(3)}\\;\\;(${sep ? '\\text{Rank 1}' : '\\text{Rank 2}'})`, { size: 12.5, color: col });

      // Right: Schmidt weights & reduced purity
      elS('rect', { x: 310, y: 12, width: 396, height: 200, rx: 8, fill: 'var(--card, #ffffff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 508, 34, sep ? '\\text{Product state: }\\ket{+}\\ket{+}' : '\\text{Entangled state (non-factorable)}', { size: 12.5, color: col });

      const rows = [
        { lbl: '\\lambda_1^2', v: l1sq, c: PAL.blue },
        { lbl: '\\lambda_2^2', v: l2sq, c: PAL.violet },
        { lbl: '\\operatorname{tr}(\\rho_A^2)', v: purity, c: sep ? PAL.emerald : PAL.amber },
      ];
      rows.forEach((r, i) => {
        const y = 66 + i * 44;
        mathS(svg, 386, y + 10, r.lbl, { size: 12, anchor: 'end', color: r.c });
        elS('rect', { x: 398, y, width: 222, height: 22, rx: 5, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        elS('rect', { x: 398, y, width: Math.max(2, 222 * r.v), height: 22, rx: 5, fill: r.c, 'fill-opacity': 0.86 }, svg);
        txtS(svg, 630, y + 15, r.v.toFixed(3), { 'font-size': 12, 'font-weight': 700, fill: r.c });
      });

      setLabReadout(readout, sep
        ? `<strong>Product threshold (\\(c_{11} = +1\\)):</strong> \\(\\det(M) = 0\\), Schmidt rank is \\(1\\), and each qubit is pure (\\(\\tr(\\rho_A^2) = 1.000\\)).`
        : `<strong>Entangled (\\(c_{11} = ${c11.toFixed(2)}\\)):</strong> \\(\\det(M) = ${det.toFixed(3)} \\neq 0\\) forces Schmidt rank \\(2\\) and drops marginal purity to \\(\\tr(\\rho_A^2) = ${purity.toFixed(3)}\\).${Math.abs(c11 + 1) < 1e-6 ? ' At \\(c_{11}=-1\\) this is maximally entangled!' : ''}`);
    }
    if (cIn) cIn.addEventListener('input', draw);
    draw();
  }

  // Randomized MathJax + "Audit & Falsify" Practice Generators (powered by shared/qp-practice.js)
  function genQMCh2(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['ip', 'dirac', 'audit']) : mode;
    if (t === 'ip') {
      const a = pick([1, 2]), b = pick([1, 2, 3]);
      return {
        prompt: `Using the physics inner product (conjugate-linear in the first slot), compute \\(\\braket{u}{v}\\) for \\(u = (1, ${a}i)\\) and \\(v = (${b}, i)\\).`,
        choices: [
          { label: `\\(${b + a}\\)`, ok: true },
          { label: `\\(${b - a}\\)`, ok: false },
          { label: `\\(${b} + ${a}i\\)`, ok: false },
          { label: `\\(${b} - ${a}i\\)`, ok: false },
        ],
        explain: `Conjugating the first vector gives \\(\\bar 1\\cdot ${b} + (-${a}i)(i) = ${b} + ${a} = ${b + a}\\).`,
      };
    }
    if (t === 'dirac') {
      return {
        prompt: `For a unit vector \\(\\ket{u}\\), what kind of mathematical object is \\(\\ketbra{u}{u}\\), and what is \\((\\ketbra{u}{u})^2\\)?`,
        choices: [
          { label: 'An orthogonal projector satisfying \\(P_u^2 = P_u\\)', ok: true },
          { label: 'A complex scalar equal to \\(1\\)', ok: false },
          { label: 'A unitary gate satisfying \\(P_u^2 = I\\)', ok: false },
          { label: 'Always the zero matrix', ok: false },
        ],
        explain: `\\(\\ketbra{u}{u}\\) is a rank-1 operator; since \\(\\braket{u}{u} = 1\\), \\((\\ketbra{u}{u})(\\ketbra{u}{u}) = \\ket{u}\\braket{u}{u}\\bra{u} = \\ketbra{u}{u}\\).`,
      };
    }
    const audits = [
      { claim: '“Since \\(\\|u+v\\|^2 = \\|u\\|^2 + \\|v\\|^2\\) in \\(\\mathbb C^2\\), the vectors \\(u\\) and \\(v\\) must be orthogonal.”', ans: 'False — it only proves \\(\\operatorname{Re}\\braket{u}{v} = 0\\) (counterexample: \\(u=(1,0),\\;v=(i,0)\\))', wrong: ['True — Pythagoras holds if and only if \\(\\braket{u}{v}=0\\)', 'False — it only holds when \\(u=v\\)', 'True in \\(\\mathbb C^2\\) but false in \\(\\mathbb R^2\\)'], exp: 'In a complex inner product space, \\(\\|u+v\\|^2 = \\|u\\|^2 + 2\\operatorname{Re}\\braket{u}{v} + \\|v\\|^2\\). Purely imaginary \\(\\braket{u}{v} = i\\) still satisfies Pythagoras!' },
      { claim: '“For \\(v = (1, i)\\), the squared length is \\(1^2 + i^2 = 0\\), so \\(v\\) cannot be normalized.”', ans: 'False — omitting the conjugate broke positivity; \\(\\braket{v}{v} = |1|^2 + |i|^2 = 2\\)', wrong: ['True — complex vectors can have zero length', 'True — only real vectors can be normalized', 'False — its squared length is \\(1 - i\\)'], exp: 'The Hermitian norm uses \\(\\bar v_k v_k = |v_k|^2\\), giving \\(\\|v\\| = \\sqrt{2}\\), so \\(v/\\sqrt{2}\\) is a valid unit vector.' },
    ];
    const q = pick(audits);
    return { prompt: `<strong>Audit &amp; falsify:</strong> ${q.claim}`, choices: [{ label: q.ans, ok: true }, ...q.wrong.map(w => ({ label: w, ok: false }))], explain: q.exp };
  }

  function genQMCh5(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['phase', 'bloch', 'audit']) : mode;
    if (t === 'phase') {
      const pairs = [
        { a: '\\frac{1}{\\sqrt{2}}(\\ket{0}+i\\ket{1})', b: '\\frac{1}{\\sqrt{2}}(i\\ket{0}-\\ket{1})', same: true, exp: 'Multiplying the first state by global phase \\(i\\) gives \\(i\\ket{0} + i^2\\ket{1} = i\\ket{0} - \\ket{1}\\): identical physical state!' },
        { a: '\\frac{1}{\\sqrt{2}}(\\ket{0}+\\ket{1})', b: '\\frac{1}{\\sqrt{2}}(\\ket{0}-\\ket{1})', same: false, exp: 'The sign flips only on \\(\\ket{1}\\): that is a relative phase of \\(\\pi\\), turning \\(\\ket{+}\\) into the orthogonal state \\(\\ket{-}\\).' },
        { a: '\\ket{1}', b: '-\\ket{1}', same: true, exp: '\\(-1 = e^{i\\pi}\\) is a global phase on a single basis ket, so both represent the south pole.' },
      ];
      const p = pick(pairs);
      return {
        prompt: `Do \\(${p.a}\\) and \\(${p.b}\\) describe the same physical qubit state?`,
        choices: [{ label: p.same ? 'Yes — they differ only by a global phase' : 'No — they differ by a physical relative phase', ok: true }, { label: p.same ? 'No — they differ by a physical relative phase' : 'Yes — they differ only by a global phase', ok: false }],
        explain: p.exp,
      };
    }
    if (t === 'bloch') {
      const pts = [
        { s: '\\ket{+i} = \\frac{1}{\\sqrt{2}}(\\ket{0}+i\\ket{1})', r: '(0, 1, 0)', w: ['(1, 0, 0)', '(0, 0, 1)', '(0, -1, 0)'], exp: '\\(\\langle X\\rangle = 0,\\; \\langle Y\\rangle = +1,\\; \\langle Z\\rangle = 0\\), placing \\(\\ket{+i}\\) on the \\(+y\\) axis.' },
        { s: '\\ket{-} = \\frac{1}{\\sqrt{2}}(\\ket{0}-\\ket{1})', r: '(-1, 0, 0)', w: ['(1, 0, 0)', '(0, -1, 0)', '(0, 0, -1)'], exp: '\\(\\ket{-}\\) is the \\(-1\\) eigenstate of \\(X\\), so its Bloch vector is \\((-1, 0, 0)\\).' },
        { s: '\\ket{1}', r: '(0, 0, -1)', w: ['(0, 0, 1)', '(-1, 0, 0)', '(0, 1, 0)'], exp: '\\(\\ket{1}\\) is the \\(-1\\) eigenstate of \\(Z\\), sitting at the south pole \\((0, 0, -1)\\).' },
      ];
      const q = pick(pts);
      return { prompt: `What is the Bloch vector \\((\\langle X\\rangle, \\langle Y\\rangle, \\langle Z\\rangle)\\) of \\(${q.s}\\)?`, choices: [{ label: `\\(${q.r}\\)`, ok: true }, ...q.w.map(x => ({ label: `\\(${x}\\)`, ok: false }))], explain: q.exp };
    }
    return {
      prompt: `<strong>Audit &amp; falsify:</strong> “Since \\(\\ket{+}\\) and \\(\\ket{-}\\) both give \\(50/50\\) outcomes in the \\(Z\\) basis, no experiment can tell them apart.”`,
      choices: [
        { label: 'False — they are orthogonal (antipodal on the Bloch sphere) and perfectly distinguished in the \\(X\\) basis', ok: true },
        { label: 'True — identical \\(Z\\)-basis probabilities imply identical quantum states', ok: false },
        { label: 'False — only a \\(Y\\)-basis measurement distinguishes them', ok: false },
        { label: 'True — the minus sign is an unobservable global phase', ok: false },
      ],
      explain: 'The relative minus sign moves the Bloch vector from \\((+1,0,0)\\) to \\((-1,0,0)\\); measuring \\(X\\) separates them with \\(100\\%\\) certainty.',
    };
  }

  function genQMCh8(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['det', 'schmidt', 'audit']) : mode;
    if (t === 'det') {
      const states = [
        { s: '\\frac{1}{2}(\\ket{00}+\\ket{01}+\\ket{10}+\\ket{11})', sep: true, exp: '\\(\\det(M) = \\frac{1}{4}(1\\cdot 1 - 1\\cdot 1) = 0\\); it factors cleanly as \\(\\ket{+}\\ket{+}\\).' },
        { s: '\\frac{1}{2}(\\ket{00}+\\ket{01}+\\ket{10}-\\ket{11})', sep: false, exp: '\\(\\det(M) = \\frac{1}{4}(1\\cdot(-1) - 1\\cdot 1) = -\\frac{1}{2} \\neq 0\\); it is maximally entangled.' },
        { s: '\\frac{1}{2}(\\ket{00}-\\ket{01}-\\ket{10}+\\ket{11})', sep: true, exp: '\\(\\det(M) = \\frac{1}{4}(1\\cdot 1 - (-1)(-1)) = 0\\); it factors as \\(\\ket{-}\\ket{-}\\).' },
        { s: '\\frac{1}{\\sqrt{3}}(\\ket{00}+\\ket{01}+\\ket{10})', sep: false, exp: '\\(\\det(M) = \\frac{1}{3}(1\\cdot 0 - 1\\cdot 1) = -\\frac{1}{3} \\neq 0\\); rank is \\(2\\), so it is entangled.' },
      ];
      const q = pick(states);
      return {
        prompt: `Use the determinant test on \\(M\\) to classify \\(\\ket{\\Psi} = ${q.s}\\):`,
        choices: [{ label: q.sep ? 'Product state (\\(\\det M = 0\\), Schmidt rank \\(1\\))' : 'Entangled state (\\(\\det M \\neq 0\\), Schmidt rank \\(2\\))', ok: true }, { label: q.sep ? 'Entangled state (\\(\\det M \\neq 0\\), Schmidt rank \\(2\\))' : 'Product state (\\(\\det M = 0\\), Schmidt rank \\(1\\))', ok: false }],
        explain: q.exp,
      };
    }
    if (t === 'schmidt') {
      return {
        prompt: `Applying any local unitary \\(U_A \\otimes U_B\\) to a bipartite state \\(\\ket{\\Psi}\\) changes its Schmidt coefficients \\(\\{\\lambda_i\\}\\) how?`,
        choices: [
          { label: 'Not at all — Schmidt coefficients are local-unitary invariants', ok: true },
          { label: 'Can reduce Schmidt rank from \\(2\\) to \\(1\\)', ok: false },
          { label: 'Can turn a product state into a Bell state', ok: false },
          { label: 'Multiplies each \\(\\lambda_i\\) by \\(\\det(U_A)\\)', ok: false },
        ],
        explain: 'Local unitaries only rotate the local orthonormal bases \\(\\ket{\\alpha_i}\\) and \\(\\ket{\\beta_i}\\); they never create or destroy entanglement.',
      };
    }
    return {
      prompt: `<strong>Audit &amp; falsify:</strong> “Alice and Bob share \\(\\ket{\\Phi^+}\\). If Alice chooses to measure in the \\(X\\) basis instead of the \\(Z\\) basis, Bob can immediately detect her choice from his local statistics.”`,
      choices: [
        { label: 'False — Bob’s marginal statistics are strictly independent of Alice’s measurement choice (no-signalling)', ok: true },
        { label: 'True — Bob’s qubit collapses into \\(\\ket{\\pm}\\) instead of \\(\\ket{0},\\ket{1}\\), changing his \\(Z\\) counts', ok: false },
        { label: 'True — faster-than-light signalling works for maximally entangled Bell states', ok: false },
        { label: 'False — only because \\(\\ket{\\Phi^+}\\) is a product state', ok: false },
      ],
      explain: 'Summing over Alice’s outcomes gives \\(\\sum_a \\bra{\\Psi}(P_a\\otimes Q_b)\\ket{\\Psi} = \\bra{\\Psi}(I\\otimes Q_b)\\ket{\\Psi}\\): Bob always sees \\(50/50\\) regardless of Alice’s basis.',
    };
  }

  const KINDS = { phasor, combination, projection, gram, matrix: matrixMap, eigen, bloch: blochFig, measure, precession, 'two-qubit': twoQubit, ball, channel };
  const LABS = { 'inner-break': initLabInnerBreak, 'phase-invariance': initLabPhaseInvariance, 'entangle-det': initLabEntangleDet };
  const DRILLS = { ch2: genQMCh2, ch5: genQMCh5, ch8: genQMCh8 };
  const start = () => {
    initChapterMindMaps();
    for (const fig of document.querySelectorAll('figure[data-qm]')) {
      const run = KINDS[fig.dataset.qm];
      if (run) { fig.classList.add('qm-live'); run(fig); }
    }
    for (const fig of document.querySelectorAll('figure[data-qm-lab]')) {
      const run = LABS[fig.dataset.qmLab];
      if (run) run(fig);
    }
    if (window.QPPractice) {
      for (const fig of document.querySelectorAll('figure[data-qm-practice]')) {
        const gen = DRILLS[fig.dataset.qmPractice];
        if (gen) window.QPPractice.init(fig, gen);
      }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
