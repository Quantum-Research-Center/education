/* Quantum Information: Level-3 Causal Labs & Randomized Audit & Falsify Drills */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const PAL = { blue: '#246593', emerald: '#2f7a5a', coral: '#b43b4e', violet: '#6b4c9a', amber: '#a64d26' };
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
    if (parent) parent.appendChild(n);
    return n;
  };
  const txt = (svg, x, y, text, attrs = {}) => {
    const t = el('text', Object.assign({ x, y, 'font-family': 'var(--sans, system-ui, sans-serif)', 'font-size': 12, fill: 'var(--ink, #272c30)' }, attrs), svg);
    t.textContent = text;
    return t;
  };
  const texCache = new Map();
  function mathS(svg, x, y, tex, opts = {}) {
    const size = opts.size || 12.5, anchor = opts.anchor || 'middle', color = opts.color || 'var(--ink, #272c30)';
    const g = el('g', { transform: `translate(${x}, ${y})`, style: `color:${color}` }, svg);
    const place = (eq) => {
      if (!eq) return;
      const vb = (eq.getAttribute('viewBox') || '0 0 1000 1000').split(/\s+/).map(Number);
      const scale = size / 820;
      const w = vb[2] * scale, h = vb[3] * scale;
      const ox = anchor === 'middle' ? -w / 2 : (anchor === 'end' ? -w : 0);
      const inner = el('g', { transform: `translate(${ox.toFixed(1)}, ${(-h * 0.35).toFixed(1)}) scale(${scale.toFixed(5)})` });
      [...eq.childNodes].forEach((c) => inner.appendChild(c.cloneNode(true)));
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
  function setReadout(node, html) {
    if (!node) return;
    node.innerHTML = html;
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(() => {});
  }

  // L3 Lab 1 (Ch 8): Helstrom Optimal Discrimination Bound
  function initLabHelstrom(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const thIn = fig.querySelector('[data-control="theta"]');
    const thOut = fig.querySelector('[data-val="theta"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const deg = Number(thIn ? thIn.value : 45);
      if (thOut) thOut.textContent = `${deg}°`;
      const rad = (deg * Math.PI) / 180;
      const overlap = Math.cos(rad);
      const pHel = 0.5 * (1 + Math.sin(rad));
      const pNaive = 0.5 * (1 + Math.sin(rad) * Math.sin(rad));

      // Left: two state vectors at angle theta
      el('rect', { x: 14, y: 12, width: 256, height: 196, rx: 8, fill: PAL.blue, 'fill-opacity': 0.04, stroke: PAL.blue, 'stroke-opacity': 0.25 }, svg);
      mathS(svg, 142, 32, `\\lvert\\braket{\\psi_0}{\\psi_1}\\rvert = \\cos(${deg}^\\circ) = ${overlap.toFixed(2)}`, { size: 12, color: PAL.blue });
      const ox = 76, oy = 172, R = 112;
      el('line', { x1: ox, y1: oy, x2: ox + R, y2: oy, stroke: PAL.blue, 'stroke-width': 2.6 }, svg);
      el('line', { x1: ox, y1: oy, x2: ox + R * Math.cos(rad), y2: oy - R * Math.sin(rad), stroke: PAL.violet, 'stroke-width': 2.6 }, svg);
      mathS(svg, ox + R + 12, oy + 4, '\\ket{\\psi_0}', { size: 12, anchor: 'start', color: PAL.blue });
      mathS(svg, ox + R * Math.cos(rad) + 8, oy - R * Math.sin(rad) - 8, '\\ket{\\psi_1}', { size: 12, anchor: 'start', color: PAL.violet });

      // Right: Helstrom vs Naive success probability bars
      el('rect', { x: 286, y: 12, width: 420, height: 196, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 496, 34, 'P_{\\text{Helstrom}} = \\tfrac{1}{2}(1 + \\sin\\theta)', { size: 13, color: PAL.emerald });
      const bars = [
        { lbl: '\\text{Helstrom optimal}', p: pHel, c: PAL.emerald },
        { lbl: '\\text{Naive }\\ket{\\psi_0}\\text{ test}', p: pNaive, c: PAL.amber },
        { lbl: '\\text{Blind guess}', p: 0.5, c: 'var(--muted)' },
      ];
      bars.forEach((b, i) => {
        const y = 66 + i * 44;
        mathS(svg, 412, y + 10, b.lbl, { size: 11.5, anchor: 'end', color: b.c });
        el('rect', { x: 424, y, width: 204, height: 22, rx: 5, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        el('rect', { x: 424, y, width: 204 * b.p, height: 22, rx: 5, fill: b.c, 'fill-opacity': 0.85 }, svg);
        txt(svg, 636, y + 15, `${(b.p * 100).toFixed(1)}%`, { 'font-size': 12, 'font-weight': 700, fill: b.c });
      });

      setReadout(readout, deg === 90
        ? '<strong>Orthogonal states (\\(\\theta = 90^\\circ\\)):</strong> overlap is \\(0\\), so perfect \\(100\\%\\) single-shot discrimination is possible.'
        : deg === 0
          ? '<strong>Identical states (\\(\\theta = 0^\\circ\\)):</strong> overlap is \\(1\\); no measurement can beat a \\(50\\%\\) coin flip.'
          : `<strong>Non-orthogonal limit (\\(\\theta = ${deg}^\\circ\\)):</strong> Helstrom optimal success is \\(${(pHel * 100).toFixed(1)}\\%\\) vs. \\(${(pNaive * 100).toFixed(1)}\\%\\) for measuring in \\(\\{\\ket{\\psi_0},\\ket{\\psi_0^\\perp}\\}\\).`);
    }
    if (thIn) thIn.addEventListener('input', draw);
    draw();
  }

  // L3 Lab 2 (Ch 11): Von Neumann vs Shannon Entropy of Non-Orthogonal Mixtures
  function initLabEntropy(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const thIn = fig.querySelector('[data-control="theta"]');
    const thOut = fig.querySelector('[data-val="theta"]');

    const h2 = (x) => (x <= 1e-9 || x >= 1 - 1e-9) ? 0 : -(x * Math.log2(x) + (1 - x) * Math.log2(1 - x));

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const deg = Number(thIn ? thIn.value : 45);
      if (thOut) thOut.textContent = `${deg}°`;
      const rad = (deg * Math.PI) / 180;
      const ov = Math.cos(rad);
      // Equal 50/50 mixture of |0> and cos(th)|0>+sin(th)|1> has eigenvalues (1 +/- |cos(th)|)/2
      const lam1 = 0.5 * (1 + Math.abs(ov)), lam2 = 0.5 * (1 - Math.abs(ov));
      const sVN = h2(lam1);
      const hSh = 1.0;

      el('rect', { x: 14, y: 12, width: 692, height: 196, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 360, 34, `\\text{50/50 mixture of }\\ket{0}\\text{ and }\\ket{\\psi(\\theta)}\\;\\;(\\text{overlap }${ov.toFixed(2)})`, { size: 12.5, color: PAL.blue });

      const rows = [
        { lbl: 'H(\\tfrac{1}{2}, \\tfrac{1}{2})\\text{ (Shannon)}', v: hSh, c: PAL.amber },
        { lbl: 'S(\\rho)\\text{ (von Neumann)}', v: sVN, c: PAL.violet },
        { lbl: '\\text{Deficit }H - S(\\rho)', v: hSh - sVN, c: PAL.emerald },
      ];
      rows.forEach((r, i) => {
        const y = 66 + i * 44;
        mathS(svg, 240, y + 10, r.lbl, { size: 12, anchor: 'end', color: r.c });
        el('rect', { x: 256, y, width: 356, height: 22, rx: 5, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        el('rect', { x: 256, y, width: Math.max(2, 356 * r.v), height: 22, rx: 5, fill: r.c, 'fill-opacity': 0.86 }, svg);
        txt(svg, 622, y + 15, `${r.v.toFixed(3)} bits`, { 'font-size': 12, 'font-weight': 700, fill: r.c });
      });

      setReadout(readout, `<strong>Quantum compression advantage:</strong> eigenvalues of \\(\\rho\\) are \\(${lam1.toFixed(2)}, ${lam2.toFixed(2)}\\), giving \\(S(\\rho) = ${sVN.toFixed(3)}\\text{ bits} \\le H = 1.000\\text{ bit}\\). Equality holds only when the states are orthogonal (\\(\\theta = 90^\\circ\\)).`);
    }
    if (thIn) thIn.addEventListener('input', draw);
    draw();
  }

  // L3 Lab 3 (Ch 16): BB84 Eavesdropper Disturbance & QBER Abort Threshold
  function initLabBB84(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const qIn = fig.querySelector('[data-control="q"]');
    const qOut = fig.querySelector('[data-val="q"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const q = Number(qIn ? qIn.value : 0.4);
      if (qOut) qOut.textContent = `${Math.round(q * 100)}%`;
      const qber = q * 0.25;
      const safe = qber < 0.11;
      const col = safe ? PAL.emerald : PAL.coral;

      el('rect', { x: 14, y: 12, width: 692, height: 196, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      mathS(svg, 360, 36, `\\text{Eve intercepts }q = ${(q * 100).toFixed(0)}\\%\\;\\Longrightarrow\\;\\mathrm{QBER} = \\tfrac{q}{4} = ${(qber * 100).toFixed(1)}\\%`, { size: 13.5, color: col });

      // QBER meter with 11% threshold line
      const bx = 76, by = 92, bw = 568, bh = 32, maxQ = 0.25;
      el('rect', { x: bx, y: by, width: bw, height: bh, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.15 }, svg);
      el('rect', { x: bx, y: by, width: bw * (qber / maxQ), height: bh, rx: 6, fill: col, 'fill-opacity': 0.86 }, svg);
      const tx = bx + bw * (0.11 / maxQ);
      el('line', { x1: tx, y1: by - 16, x2: tx, y2: by + bh + 18, stroke: PAL.coral, 'stroke-width': 2.2, 'stroke-dasharray': '4 3' }, svg);
      txt(svg, tx, by - 22, '11% Shor–Preskill abort threshold', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: PAL.coral });
      txt(svg, bx, by + bh + 18, '0%', { 'font-size': 11, fill: 'var(--muted)' });
      txt(svg, bx + bw, by + bh + 18, '25% (full intercept-resend)', { 'text-anchor': 'end', 'font-size': 11, fill: 'var(--muted)' });

      mathS(svg, 360, 178, safe ? '\\text{QBER} < 11\\%:\\;\\text{privacy amplification extracts secure key}' : '\\text{QBER} \\ge 11\\%:\\;\\text{EAVESDROPPER DETECTED — ABORT PROTOCOL!}', { size: 12.5, color: col });

      setReadout(readout, safe
        ? `<strong>Secure regime (\\(\\mathrm{QBER} = ${(qber * 100).toFixed(1)}\\%\\)):</strong> Eve guesses the wrong basis half the time, flipping Bob’s sifted bit with probability \\(q/4\\). Below \\(11\\%\\), Alice and Bob can still distill a secret key.`
        : `<strong>Abort triggered (\\(\\mathrm{QBER} = ${(qber * 100).toFixed(1)}\\% \\ge 11\\%\\)):</strong> information–disturbance guarantees Eve cannot learn the key without leaving this detectable error footprint.`);
    }
    if (qIn) qIn.addEventListener('input', draw);
    draw();
  }

  // Randomized MathJax + "Audit & Falsify" Practice Drills
  function genCh8(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['hel', 'audit']) : mode;
    if (t === 'hel') {
      return {
        prompt: 'Alice sends \\(\\ket{0}\\) or \\(\\ket{+}\\) with equal probability \\(1/2\\) (so \\(|\\braket{0}{+}| = 1/\\sqrt{2}\\)). What is the Helstrom optimal single-shot success probability?',
        choices: [
          { label: '\\(\\frac{1}{2}(1 + 1/\\sqrt{2}) \\approx 85.4\\%\\)', ok: true },
          { label: '\\(100\\%\\)', ok: false },
          { label: '\\(75.0\\%\\)', ok: false },
          { label: '\\(50.0\\%\\)', ok: false },
        ],
        explain: 'With \\(\\cos\\theta = 1/\\sqrt{2}\\), \\(\\sin\\theta = 1/\\sqrt{2}\\), so \\(P_{\\text{Helstrom}} = \\frac{1}{2}(1 + \\sin\\theta) \\approx 85.4\\%\\).',
      };
    }
    return {
      prompt: '<strong>Audit &amp; falsify:</strong> “If we first pass the unknown state \\(\\ket{0}\\) or \\(\\ket{+}\\) through a quantum cloner to make 100 copies, we can distinguish them with \\(99.9\\%\\) accuracy.”',
      choices: [
        { label: 'False — the no-cloning theorem forbids copying unknown non-orthogonal states; perfect cloning would violate the Helstrom bound', ok: true },
        { label: 'True — CNOT clones any pure qubit state onto \\(\\ket{0}\\)', ok: false },
        { label: 'True — cloning works as long as we know the two candidate states', ok: false },
        { label: 'False — cloning works, but 100 copies is not enough', ok: false },
      ],
      explain: 'Linearity forbids any unitary from cloning two non-orthogonal states \\(\\ket{0}\\) and \\(\\ket{+}\\).',
    };
  }

  function genCh11(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['vn', 'audit']) : mode;
    if (t === 'vn') {
      return {
        prompt: 'What is the von Neumann entropy \\(S(\\rho)\\) of the maximally mixed single-qubit state \\(\\rho = I/2\\) versus a pure state \\(\\ketbra{+}{+}\\)?',
        choices: [
          { label: '\\(S(I/2) = 1\\text{ bit},\\; S(\\ketbra{+}{+}) = 0\\text{ bits}\\)', ok: true },
          { label: '\\(S(I/2) = 0\\text{ bits},\\; S(\\ketbra{+}{+}) = 1\\text{ bit}\\)', ok: false },
          { label: 'Both equal \\(1\\text{ bit}\\)', ok: false },
          { label: '\\(S(I/2) = 2\\text{ bits},\\; S(\\ketbra{+}{+}) = 0\\text{ bits}\\)', ok: false },
        ],
        explain: 'Pure states have eigenvalues \\(\\{1,0\\}\\) so \\(S = 0\\); \\(I/2\\) has eigenvalues \\(\\{\\tfrac{1}{2},\\tfrac{1}{2}\\}\\) so \\(S = 1\\text{ bit}\\).',
      };
    }
    return {
      prompt: '<strong>Audit &amp; falsify:</strong> “Since a global Bell state \\(\\ket{\\Phi^+}\\) is pure (\\(S(\\rho_{AB}) = 0\\)), each individual qubit must also have zero entropy (\\(S(\\rho_A) = 0\\)).”',
      choices: [
        { label: 'False — entanglement makes the global state pure while each reduced marginal \\(\\rho_A = I/2\\) is maximally mixed with \\(S(\\rho_A) = 1\\text{ bit}\\)', ok: true },
        { label: 'True — entropy of a part can never exceed entropy of the whole', ok: false },
        { label: 'True — every subsystem of a pure state is pure', ok: false },
        { label: 'False — \\(S(\\rho_{AB}) = 2\\text{ bits}\\) for a Bell state', ok: false },
      ],
      explain: 'Unlike classical Shannon entropy, quantum von Neumann entropy of a subsystem can strictly exceed the entropy of the composite system—a signature of entanglement.',
    };
  }

  function genCh16(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['qber', 'audit']) : mode;
    if (t === 'qber') {
      const q = pick([0.2, 0.4, 0.8, 1.0]);
      const qber = (q * 25).toFixed(0);
      return {
        prompt: `In BB84, Eve performs intercept-resend on a fraction \\(q = ${(q * 100).toFixed(0)}\\%\\) of transmitted qubits. What Quantum Bit Error Rate (QBER) does she introduce on the sifted key?`,
        choices: [
          { label: `\\(${qber}\\%\\)`, ok: true },
          { label: `\\(${(q * 50).toFixed(0)}\\%\\)`, ok: false },
          { label: `\\(${(q * 100).toFixed(0)}\\%\\)`, ok: false },
          { label: '\\(0\\%\\)', ok: false },
        ],
        explain: `When Eve intercepts (prob \\(q\\)), she picks the wrong basis half the time (\\(1/2\\)), causing Bob to flip half of those (\\(1/2\\)): \\(\\mathrm{QBER} = q/4 = ${qber}\\%\\).`,
      };
    }
    return {
      prompt: '<strong>Audit &amp; falsify:</strong> “BB84 security relies on quantum entanglement between Alice and Bob; without Bell pairs, Eve can eavesdrop undetected.”',
      choices: [
        { label: 'False — BB84 uses prepare-and-measure non-orthogonal single-qubit states (\\(Z\\) and \\(X\\) bases); no-cloning and information–disturbance guarantee eavesdropper detection', ok: true },
        { label: 'True — BB84 requires sharing Bell pairs beforehand', ok: false },
        { label: 'True — single-qubit protocols are always insecure against intercept-resend', ok: false },
        { label: 'False — BB84 security relies on hardness of factoring', ok: false },
      ],
      explain: 'BB84 is a prepare-and-measure protocol whose security rests on non-orthogonal states and no-cloning (entanglement-based QKD is E91).',
    };
  }

  const start = () => {
    for (const fig of document.querySelectorAll('figure[data-qi-lab="helstrom"]')) initLabHelstrom(fig);
    for (const fig of document.querySelectorAll('figure[data-qi-lab="entropy"]')) initLabEntropy(fig);
    for (const fig of document.querySelectorAll('figure[data-qi-lab="bb84"]')) initLabBB84(fig);
    if (window.QPPractice) {
      const drills = { ch8: genCh8, ch11: genCh11, ch16: genCh16 };
      for (const fig of document.querySelectorAll('figure[data-qi-practice]')) {
        const g = drills[fig.dataset.qiPractice];
        if (g) window.QPPractice.init(fig, g);
      }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
