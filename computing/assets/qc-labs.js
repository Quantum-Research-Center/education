/* Quantum Computing: Level-3 causal failure-mode lab & randomized Audit & Falsify drills */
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

  // L3 Lab (Ch 3): Break Interference with a Which-Path Record
  function initLabInterfere(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'clean';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const broken = mode === 'leaked';
      const col = broken ? PAL.coral : PAL.emerald;

      el('rect', { x: 14, y: 12, width: 396, height: 196, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);
      mathS(svg, 212, 34, mode === 'clean' ? 'H \\to H\\text{ (no path record)}' : (broken ? 'H \\to \\mathrm{CNOT}\\text{ (leaked record)} \\to H' : 'H \\to \\mathrm{CNOT}\\to \\mathrm{CNOT}\\text{ (uncomputed)} \\to H'), { size: 12, color: col });

      // 2-wire circuit sketch
      const y0 = 92, y1 = 152;
      el('line', { x1: 58, y1: y0, x2: 392, y2: y0, stroke: 'var(--ink, #272c30)', 'stroke-width': 1.5 }, svg);
      el('line', { x1: 58, y1: y1, x2: 392, y2: y1, stroke: 'var(--ink, #272c30)', 'stroke-width': 1.5 }, svg);
      mathS(svg, 46, y0 + 4, '\\ket{0}', { size: 12, anchor: 'end', color: PAL.blue });
      mathS(svg, 46, y1 + 4, '\\ket{0}_w', { size: 12, anchor: 'end', color: 'var(--muted)' });

      // First H
      el('rect', { x: 84, y: y0 - 16, width: 34, height: 32, rx: 5, fill: 'var(--card, #fff)', stroke: PAL.blue, 'stroke-width': 1.6 }, svg);
      mathS(svg, 101, y0 + 4, 'H', { size: 12.5, color: PAL.blue });

      // CNOT(s)
      if (mode === 'leaked' || mode === 'uncomputed') {
        const drawCnot = (cx, cCol) => {
          el('circle', { cx, cy: y0, r: 5, fill: cCol }, svg);
          el('line', { x1: cx, y1: y0, x2: cx, y2: y1 + 12, stroke: cCol, 'stroke-width': 1.6 }, svg);
          el('circle', { cx, cy: y1, r: 12, fill: 'var(--card, #fff)', stroke: cCol, 'stroke-width': 1.6 }, svg);
          el('line', { x1: cx - 8, y1: y1, x2: cx + 8, y2: y1, stroke: cCol, 'stroke-width': 1.6 }, svg);
          el('line', { x1: cx, y1: y1 - 8, x2: cx, y2: y1 + 8, stroke: cCol, 'stroke-width': 1.6 }, svg);
        };
        drawCnot(176, broken ? PAL.coral : PAL.violet);
        if (mode === 'uncomputed') drawCnot(246, PAL.emerald);
      }

      // Final H
      el('rect', { x: 312, y: y0 - 16, width: 34, height: 32, rx: 5, fill: 'var(--card, #fff)', stroke: PAL.blue, 'stroke-width': 1.6 }, svg);
      mathS(svg, 329, y0 + 4, 'H', { size: 12.5, color: PAL.blue });

      mathS(svg, 212, 192, broken ? '\\frac{1}{2}(\\ket{00}+\\ket{10}+\\ket{01}-\\ket{11})' : '\\ket{0}\\ket{0}_w\\;\\;(\\text{exact cancellation at }\\ket{1})', { size: 11.5, color: col });

      // Right: Measurement probabilities on qubit 0
      el('rect', { x: 426, y: 12, width: 280, height: 196, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 566, 34, '\\text{Output probabilities on qubit }0', { size: 12, color: 'var(--ink)' });
      const p0 = broken ? 0.5 : 1.0, p1 = broken ? 0.5 : 0.0;
      const baseY = 166, maxH = 98;
      el('line', { x1: 454, y1: baseY, x2: 678, y2: baseY, stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.2 }, svg);
      [{ l: '\\ket{0}', p: p0, c: col }, { l: '\\ket{1}', p: p1, c: PAL.coral }].forEach((b, i) => {
        const bx = 488 + i * 96, h = b.p * maxH;
        if (h > 1) el('rect', { x: bx, y: baseY - h, width: 54, height: h, rx: 5, fill: b.c, 'fill-opacity': 0.86 }, svg);
        txt(svg, bx + 27, baseY - Math.max(8, h) - 8, `${Math.round(b.p * 100)}%`, { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: b.c });
        mathS(svg, bx + 27, baseY + 18, b.l, { size: 12, color: 'var(--ink)' });
      });

      setReadout(readout, broken
        ? '<strong>Interference destroyed:</strong> the leaked CNOT copies the path onto \\(\\ket{0}_w\\), putting \\(+\\frac{1}{2}\\ket{10}\\) and \\(-\\frac{1}{2}\\ket{11}\\) on orthogonal workspace states so they cannot cancel—leaving a \\(50/50\\) coin flip.'
        : mode === 'uncomputed'
          ? '<strong>Interference restored by uncomputation:</strong> the second CNOT erases the workspace record back to \\(\\ket{0}_w\\), recombining \\(+\\frac{1}{2}\\) and \\(-\\frac{1}{2}\\) at \\(\\ket{10}\\) so \\(\\Pr[0] = 100\\%\\).'
          : '<strong>Clean interference:</strong> without any outside record, the two routes to \\(\\ket{1}\\) arrive with amplitudes \\(+\\frac{1}{2}\\) and \\(-\\frac{1}{2}\\) and cancel completely.');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // Randomized MathJax + "Audit & Falsify" Practice Drills
  function genCh2(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['embed', 'toffoli', 'audit']) : mode;
    if (t === 'embed') {
      const f = pick([0, 1]), y = pick([0, 1]);
      return {
        prompt: `Under the reversible embedding \\(U_f(x, t) = (x, t \\oplus f(x))\\), if \\(f(x) = ${f}\\) and \\(t = ${y}\\), what is the new target bit?`,
        choices: [
          { label: `\\(${y ^ f}\\)`, ok: true },
          { label: `\\(${1 - (y ^ f)}\\)`, ok: false },
          { label: `\\(${y & f}\\)`, ok: false },
          { label: 'Undefined (information erased)', ok: false },
        ],
        explain: `XOR adds modulo 2: \\(${y} \\oplus ${f} = ${y ^ f}\\). Applying \\(U_f\\) twice always restores \\(t\\).`,
      };
    }
    if (t === 'toffoli') {
      const a = pick([0, 1]), b = pick([0, 1]), c = pick([0, 1]);
      const out = c ^ (a & b);
      return {
        prompt: `A Toffoli (CCNOT) gate maps \\((a, b, c) \\mapsto (a, b, c \\oplus ab)\\). What is its output on \\((${a}, ${b}, ${c})\\)?`,
        choices: [
          { label: `\\((${a}, ${b}, ${out})\\)`, ok: true },
          { label: `\\((${a}, ${b}, ${1 - out})\\)`, ok: false },
          { label: `\\((${b}, ${a}, ${c})\\)`, ok: false },
          { label: `\\((${a}, ${b}, ${a ^ b ^ c})\\)`, ok: false },
        ],
        explain: `The target flips if and only if both controls are \\(1\\): \\(${c} \\oplus (${a}\\cdot ${b}) = ${out}\\).`,
      };
    }
    return {
      prompt: '<strong>Audit &amp; falsify:</strong> “Since \\(U_f(x,y,t) = (x,y,t\\oplus xy)\\) is invertible, the 2-bit AND gate itself is reversible.”',
      choices: [
        { label: 'False — AND still merges three inputs into \\(0\\); only the expanded 3-bit map \\(U_f\\) retaining \\((x,y)\\) is reversible', ok: true },
        { label: 'True — every Boolean gate is reversible once written as a truth table', ok: false },
        { label: 'True — AND is its own inverse', ok: false },
        { label: 'False — \\(U_f\\) is not invertible either', ok: false },
      ],
      explain: 'Retaining the inputs \\((x,y)\\) alongside the XOR target is what makes \\(U_f\\) one-to-one; the bare 2-to-1 AND function still erases information.',
    };
  }

  function genCh3(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['amp', 'audit']) : mode;
    if (t === 'amp') {
      const sgn = pick(['+', '-']);
      return {
        prompt: `Two interfering paths reach outcome \\(1\\) with equal amplitudes \\(+\\tfrac{1}{2}\\) and \\(${sgn}\\tfrac{1}{2}\\). What is the resulting probability \\(\\Pr[1]\\)?`,
        choices: [
          { label: sgn === '+' ? '\\(1\\) (constructive)' : '\\(0\\) (destructive)', ok: true },
          { label: sgn === '+' ? '\\(0\\)' : '\\(1\\)', ok: false },
          { label: '\\(1/2\\)', ok: false },
          { label: '\\(1/4\\)', ok: false },
        ],
        explain: `Add amplitudes before squaring: \\(|\\tfrac{1}{2} ${sgn} \\tfrac{1}{2}|^2 = ${sgn === '+' ? '1^2 = 1' : '0^2 = 0'}\\).`,
      };
    }
    return {
      prompt: '<strong>Audit &amp; falsify:</strong> “Leaving temporary classical garbage bits uncomputed only wastes qubit memory; it does not affect the final measurement probabilities.”',
      choices: [
        { label: 'False — leftover garbage entangles with the computational register and prevents amplitudes on different branches from interfering', ok: true },
        { label: 'True — unmeasured ancilla qubits can always be ignored', ok: false },
        { label: 'True — garbage bits only matter for classical heat dissipation', ok: false },
        { label: 'False — it only changes global phase', ok: false },
      ],
      explain: 'Because distinct garbage bitstrings are orthogonal, branches carrying different garbage cannot cancel—destroying quantum interference.',
    };
  }

  function genCh7(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['kick', 'audit']) : mode;
    if (t === 'kick') {
      const f = pick([0, 1]);
      return {
        prompt: `A clean oracle \\(U_f\\ket{x}\\ket{y} = \\ket{x}\\ket{y\\oplus f(x)}\\) acts on \\(\\ket{x}\\ket{-}\\) where \\(f(x) = ${f}\\). What is the resulting state?`,
        choices: [
          { label: f === 1 ? '\\(-\\ket{x}\\ket{-}\\)' : '\\(+\\ket{x}\\ket{-}\\)', ok: true },
          { label: f === 1 ? '\\(+\\ket{x}\\ket{-}\\)' : '\\(-\\ket{x}\\ket{-}\\)', ok: false },
          { label: `\\(\\ket{x}\\ket{${f}}\\)`, ok: false },
          { label: '\\(\\ket{x}\\ket{+}\\)', ok: false },
        ],
        explain: `Phase kickback multiplies the state by \\((-1)^{f(x)} = ${f === 1 ? '-1' : '+1'}\\) while leaving \\(\\ket{-}\\) unentangled and reusable.`,
      };
    }
    return {
      prompt: '<strong>Audit &amp; falsify:</strong> “Because Deutsch–Jozsa uses only 1 oracle query, it solves any Boolean problem on \\(n\\) bits in \\(O(1)\\) total gates even if we are given the full \\(2^n\\)-entry truth table.”',
      choices: [
        { label: 'False — synthesizing the oracle from an arbitrary \\(2^n\\)-entry table costs up to \\(\\Omega(2^n)\\) gates; query complexity assumes the oracle is supplied as a black box', ok: true },
        { label: 'True — 1 query always equals \\(O(1)\\) total circuit gates', ok: false },
        { label: 'False — Deutsch–Jozsa requires \\(O(\\sqrt{2^n})\\) queries', ok: false },
        { label: 'True — phase kickback compresses any truth table into \\(O(n)\\) gates', ok: false },
      ],
      explain: 'Query complexity counts calls to a provided unitary box; building that box from an unstructured truth table is an extra synthesis cost.',
    };
  }

  const start = () => {
    for (const fig of document.querySelectorAll('figure[data-qc-lab="interfere-break"]')) initLabInterfere(fig);
    if (window.QPPractice) {
      const drills = { ch2: genCh2, ch3: genCh3, ch7: genCh7 };
      for (const fig of document.querySelectorAll('figure[data-qc-practice]')) {
        const g = drills[fig.dataset.qcPractice];
        if (g) window.QPPractice.init(fig, g);
      }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
