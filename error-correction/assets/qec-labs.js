/* Quantum Error Correction: Level-3 Causal Failure-Mode Labs & Randomized Audit & Falsify Drills */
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

  // L3 Lab 1 (Ch 1): Break the 3-Qubit Bit-Flip Code
  function initLabBitflip(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'x1';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const ok = mode === 'x1';
      const col = ok ? PAL.emerald : PAL.coral;

      // Left panel: 3 physical qubits + parity checks Z1Z2, Z2Z3
      el('rect', { x: 14, y: 12, width: 376, height: 196, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      const errTex = mode === 'x1' ? 'E = X_1\\;(\\text{weight }1)' : (mode === 'x12' ? 'E = X_1 X_2\\;(\\text{weight }2)' : 'E = Z_1\\;(\\text{phase flip})');
      mathS(svg, 202, 34, errTex, { size: 12.5, color: col });

      const qx = [82, 202, 322];
      const qy = 92;
      qx.forEach((x, idx) => {
        const hit = (mode === 'x1' && idx === 0) || (mode === 'x12' && (idx === 0 || idx === 1)) || (mode === 'z1' && idx === 0);
        const qCol = hit ? (mode === 'z1' ? PAL.violet : PAL.coral) : PAL.blue;
        el('circle', { cx: x, cy: qy, r: 22, fill: 'var(--card, #fff)', stroke: qCol, 'stroke-width': hit ? 2.4 : 1.6 }, svg);
        mathS(svg, x, qy + 4, `q_${idx + 1}`, { size: 12.5, color: qCol });
        if (hit) mathS(svg, x, qy - 30, mode === 'z1' ? 'Z' : 'X', { size: 12, color: qCol });
      });

      // Parity check boxes between qubits
      const s1 = mode === 'x1' ? 1 : 0;
      const s2 = mode === 'x12' ? 1 : 0;
      [{ x: 142, lbl: 'Z_1 Z_2', s: s1 }, { x: 262, lbl: 'Z_2 Z_3', s: s2 }].forEach((c) => {
        const sc = c.s ? PAL.amber : PAL.emerald;
        el('rect', { x: c.x - 36, y: 140, width: 72, height: 46, rx: 6, fill: sc, 'fill-opacity': 0.1, stroke: sc, 'stroke-width': 1.5 }, svg);
        mathS(svg, c.x, 156, c.lbl, { size: 11, color: sc });
        txt(svg, c.x, 176, `s = ${c.s}`, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: sc });
      });

      // Right panel: Decoder action & logical outcome
      el('rect', { x: 406, y: 12, width: 300, height: 196, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 556, 36, '\\text{Syndrome }\\to\\text{ Recovery }\\to\\text{ Result}', { size: 12, color: 'var(--ink)' });

      const rows = mode === 'x1'
        ? [
            { l: '\\text{Syndrome: }(1,0)', c: PAL.amber },
            { l: '\\text{Decoder applies: }X_1', c: PAL.blue },
            { l: '\\text{Net operator: }X_1^2 = I', c: PAL.emerald },
            { l: '\\text{State: }\\alpha\\ket{000}+\\beta\\ket{111}\\;\\checkmark', c: PAL.emerald },
          ]
        : mode === 'x12'
          ? [
              { l: '\\text{Syndrome: }(0,1)', c: PAL.amber },
              { l: '\\text{Decoder applies: }X_3', c: PAL.blue },
              { l: '\\text{Net operator: }X_1 X_2 X_3 = X_L', c: PAL.coral },
              { l: '\\text{State: }\\alpha\\ket{111}+\\beta\\ket{000}\\;(\\text{FLIP!})', c: PAL.coral },
            ]
          : [
              { l: '\\text{Syndrome: }(0,0)\\;(\\text{silent!})', c: PAL.violet },
              { l: '\\text{Decoder applies: }I', c: PAL.blue },
              { l: '\\text{Net operator: }Z_1 = Z_L', c: PAL.coral },
              { l: '\\text{State: }\\alpha\\ket{000}-\\beta\\ket{111}\\;(\\text{PHASE!})', c: PAL.coral },
            ];
      rows.forEach((r, i) => mathS(svg, 556, 74 + i * 34, r.l, { size: 12, color: r.c }));

      setReadout(readout, mode === 'x1'
        ? '<strong>Protected (single bit flip):</strong> \\(X_1\\) anticommutes with \\(Z_1 Z_2\\) only, giving syndrome \\((1,0)\\). Applying \\(X_1\\) restores \\(\\alpha\\ket{000}+\\beta\\ket{111}\\) without ever learning \\(\\alpha\\) or \\(\\beta\\).'
        : mode === 'x12'
          ? '<strong>Majority-vote failure (weight-2 error):</strong> \\(X_1 X_2\\) produces syndrome \\((0,1)\\)—identical to \\(X_3\\). The decoder “corrects” qubit 3, completing \\(X_1 X_2 X_3 = X_L\\) and causing a logical bit flip.'
          : '<strong>Phase blindness (single \\(Z_1\\)):</strong> \\(Z_1\\) commutes with both \\(Z_1 Z_2\\) and \\(Z_2 Z_3\\), leaving syndrome \\((0,0)\\). The code cannot see phase flips at all—its phase distance is \\(d_Z = 1\\).');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // L3 Lab 2 (Ch 7): Break a Distance-3 Surface Code with Error Chains
  function initLabSurface(fig) {
    const W = 720, H = 225;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'w1';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const fail = mode === 'w2';
      const col = fail ? PAL.coral : PAL.emerald;

      // Left panel: 3x3 data-qubit planar patch
      el('rect', { x: 14, y: 12, width: 356, height: 201, rx: 8, fill: col, 'fill-opacity': 0.03, stroke: col, 'stroke-opacity': 0.25 }, svg);
      mathS(svg, 192, 32, 'd = 3\\text{ Planar Surface-Code Patch}', { size: 12, color: 'var(--ink)' });

      const ox = 104, oy = 62, step = 58;
      // Grid lines
      for (let i = 0; i < 3; i++) {
        el('line', { x1: ox, y1: oy + i * step, x2: ox + 2 * step, y2: oy + i * step, stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.5 }, svg);
        el('line', { x1: ox + i * step, y1: oy, x2: ox + i * step, y2: oy + 2 * step, stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.5 }, svg);
      }
      // Highlight rough boundaries left/right
      el('line', { x1: ox - 18, y1: oy - 10, x2: ox - 18, y2: oy + 2 * step + 10, stroke: PAL.blue, 'stroke-width': 3, 'stroke-dasharray': '4 3' }, svg);
      el('line', { x1: ox + 2 * step + 18, y1: oy - 10, x2: ox + 2 * step + 18, y2: oy + 2 * step + 10, stroke: PAL.blue, 'stroke-width': 3, 'stroke-dasharray': '4 3' }, svg);

      // Error highlights
      const hitNodes = mode === 'w1'
        ? [[0, 1]]
        : mode === 'w2'
          ? [[0, 1], [1, 1]]
          : [[0, 0], [1, 0], [0, 1], [1, 1]]; // closed loop around top-left plaquette
      const decNodes = mode === 'w1' ? [[0, 1]] : (mode === 'w2' ? [[2, 1]] : []);

      // Draw plaquette defects
      if (mode === 'w1') {
        el('circle', { cx: ox + 0.5 * step, cy: oy + 1 * step, r: 9, fill: PAL.amber }, svg);
        txt(svg, ox + 0.5 * step, oy + 1 * step + 4, '!', { 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#fff' });
      } else if (mode === 'w2') {
        el('circle', { cx: ox + 1.5 * step, cy: oy + 1 * step, r: 9, fill: PAL.amber }, svg);
        txt(svg, ox + 1.5 * step, oy + 1 * step + 4, '!', { 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#fff' });
      } else {
        el('rect', { x: ox, y: oy, width: step, height: step, fill: PAL.emerald, 'fill-opacity': 0.16, stroke: PAL.emerald, 'stroke-width': 2.2 }, svg);
      }

      // Draw 3x3 data qubits
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cx = ox + c * step, cy = oy + r * step;
          const isErr = hitNodes.some(([cc, rr]) => cc === c && rr === r);
          const isDec = decNodes.some(([cc, rr]) => cc === c && rr === r);
          const fill = isErr ? (mode === 'loop' ? PAL.emerald : PAL.coral) : (isDec ? PAL.blue : 'var(--card, #fff)');
          const stroke = isErr ? (mode === 'loop' ? PAL.emerald : PAL.coral) : (isDec ? PAL.blue : 'var(--ink)');
          el('circle', { cx, cy, r: 10, fill, stroke, 'stroke-width': 1.8 }, svg);
          if (isErr) txt(svg, cx, cy + 4, 'X', { 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#fff' });
          else if (isDec) txt(svg, cx, cy + 4, 'R', { 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#fff' });
        }
      }

      // Right panel: Topological verdict
      el('rect', { x: 386, y: 12, width: 320, height: 201, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 546, 36, '\\text{Correctable weight } t = \\lfloor(d-1)/2\\rfloor = 1', { size: 11.5, color: PAL.blue });

      const lines = mode === 'w1'
        ? [
            { l: '\\text{Error chain weight: }1 \\le t', c: PAL.emerald },
            { l: '\\text{Defect paired to nearest boundary (left)}', c: PAL.blue },
            { l: '\\text{Net: }E \\cdot R = I\\;(\\text{trivial})', c: PAL.emerald },
            { l: '\\text{Outcome: Logical state preserved }\\checkmark', c: PAL.emerald },
          ]
        : mode === 'w2'
          ? [
              { l: '\\text{Error chain weight: }2 > t', c: PAL.coral },
              { l: '\\text{Defect is closer to RIGHT boundary!}', c: PAL.amber },
              { l: '\\text{Decoder applies }R = X_3\\text{ (weight 1)}', c: PAL.blue },
              { l: '\\text{Net: }X_1 X_2 X_3 = X_L\\;(\\text{LOGICAL ERROR!})', c: PAL.coral },
            ]
          : [
              { l: '\\text{Error chain: closed 4-qubit loop}', c: PAL.emerald },
              { l: '\\text{Syndrome defects: }0\\text{ (no endpoints)}', c: PAL.blue },
              { l: '\\text{Net operator: stabilizer }\\in \\mathcal{S}', c: PAL.emerald },
              { l: '\\text{Outcome: Acts as }I_L\\;(\\text{harmless degeneracy})', c: PAL.emerald },
            ];
      lines.forEach((r, i) => mathS(svg, 546, 76 + i * 34, r.l, { size: 11.5, color: r.c }));

      setReadout(readout, mode === 'w1'
        ? '<strong>Weight-1 error corrected:</strong> the defect lies closer to the left rough boundary, so minimum-weight decoding applies \\(X_1\\) and cancels the error cleanly.'
        : mode === 'w2'
          ? '<strong>Weight-2 error causes a logical flip:</strong> with \\(d = 3\\), a 2-qubit chain from the left boundary leaves its defect only 1 step from the <em>right</em> boundary. Minimum-weight decoding completes the spanning chain across the patch, applying \\(X_L\\)!'
          : '<strong>Closed loop is a stabilizer:</strong> a contractible loop has no endpoints (zero syndrome) and equals a product of stabilizer generators—so it leaves the logical state untouched without needing any correction.');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // L3 Lab 3 (Ch 10): Threshold & Distance Scaling Lab
  function initLabThreshold(fig) {
    const W = 720, H = 225;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const pIn = fig.querySelector('[data-control="p"]');
    const dIn = fig.querySelector('[data-control="d"]');
    const pOut = fig.querySelector('[data-val="p"]');
    const dOut = fig.querySelector('[data-val="d"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const pPct = Number(pIn ? pIn.value : 0.3);
      const p = pPct / 100;
      const pTh = 0.01; // 1.0% model threshold
      const d = Number(dIn ? dIn.value : 7);
      if (pOut) pOut.textContent = `${pPct.toFixed(2)}%`;
      if (dOut) dOut.textContent = String(d);

      const below = p < pTh;
      const col = below ? PAL.emerald : PAL.coral;
      const exp = (d + 1) / 2;
      const pL = Math.min(0.5, 0.1 * Math.pow(p / pTh, exp));
      const physQ = 2 * d * d - 1;

      el('rect', { x: 14, y: 12, width: 692, height: 201, rx: 8, fill: col, 'fill-opacity': 0.03, stroke: col, 'stroke-opacity': 0.25 }, svg);
      mathS(svg, 360, 34, 'p_L \\approx 0.1\\,(p / p_{\\text{th}})^{(d+1)/2},\\quad p_{\\text{th}} = 1.0\\%,\\quad n_{\\text{phys}} = 2d^2 - 1', { size: 12, color: 'var(--ink)' });

      // Compare p_L across distances d = 3, 5, 7, 9, 11, 15, 21
      const ds = [3, 5, 7, 9, 11, 15, 21];
      const baseY = 178, maxH = 104;
      el('line', { x1: 56, y1: baseY, x2: 676, y2: baseY, stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.2 }, svg);

      ds.forEach((dd, i) => {
        const val = Math.min(0.5, 0.1 * Math.pow(p / pTh, (dd + 1) / 2));
        // Map log10(val) from -12..0 onto 0..maxH
        const logv = Math.max(-12, Math.min(0, Math.log10(Math.max(1e-15, val))));
        const frac = (logv + 12) / 12;
        const h = Math.max(4, frac * maxH);
        const bx = 78 + i * 84;
        const active = dd === d;
        const bCol = active ? col : (below ? PAL.blue : PAL.amber);
        el('rect', { x: bx, y: baseY - h, width: 48, height: h, rx: 4, fill: bCol, 'fill-opacity': active ? 0.92 : 0.42, stroke: active ? col : 'none', 'stroke-width': active ? 2 : 0 }, svg);
        const lbl = val < 1e-3 ? val.toExponential(0) : val.toFixed(3);
        txt(svg, bx + 24, baseY - h - 7, lbl, { 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': active ? 700 : 500, fill: bCol });
        mathS(svg, bx + 24, baseY + 18, `d=${dd}`, { size: 11, color: active ? col : 'var(--muted)' });
      });

      setReadout(readout, below
        ? `<strong>Below threshold (\\(p/p_{\\text{th}} = ${(p / pTh).toFixed(2)} < 1\\)):</strong> at distance \\(d = ${d}\\) (\\(${physQ}\\) physical qubits per logical qubit), logical error drops exponentially to \\(p_L \\approx ${pL.toExponential(2)}\\). Increasing \\(d\\) rapidly suppresses failure.`
        : `<strong>ABOVE threshold (\\(p/p_{\\text{th}} = ${(p / pTh).toFixed(2)} \\ge 1\\)):</strong> at \\(d = ${d}\\) (\\(${physQ}\\) physical qubits), logical error is \\(p_L \\approx ${pL.toFixed(3)}\\). Adding more qubits makes reliability <em>worse</em> because extra gates inject faults faster than the code corrects them!`);
    }
    [pIn, dIn].forEach((inp) => { if (inp) inp.addEventListener('input', draw); });
    draw();
  }

  // Randomized MathJax Audit & Falsify Practice Drills
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function genCh3() {
    const kind = pick(['count', 'comm', 'audit']);
    if (kind === 'count') {
      const pair = pick([
        { n: 5, m: 4, name: '[[5,1,3]]' },
        { n: 7, m: 6, name: '[[7,1,3]] Steane' },
        { n: 9, m: 8, name: '[[9,1,3]] Shor' },
        { n: 8, m: 5, name: 'a 3-logical-qubit stabilizer' },
      ]);
      return {
        prompt: `A stabilizer group on \\(n = ${pair.n}\\) physical qubits is generated by \\(m = ${pair.m}\\) independent, mutually commuting Pauli operators (and does not contain \\(-I\\)). How many logical qubits \\(k\\) does the code encode, and what is the code-space dimension?`,
        hint: `Each independent commuting generator halves the Hilbert-space dimension: \\(k = n - m\\).`,
        answer: `\\(k = n - m = ${pair.n} - ${pair.m} = ${pair.n - pair.m}\\) logical qubit(s), giving a code space of dimension \\(2^k = ${Math.pow(2, pair.n - pair.m)}\\) (matching ${pair.name}).`
      };
    }
    if (kind === 'comm') {
      const cases = [
        { g: 'X_1 X_2 X_3 X_4', e: 'Z_1 Z_2', anti: 2, s: 0 },
        { g: 'X_1 X_2 X_3 X_4', e: 'Z_2', anti: 1, s: 1 },
        { g: 'Z_1 Z_2 Z_3 Z_4', e: 'X_1 Y_3', anti: 2, s: 0 },
        { g: 'X_1 Z_2 Z_3 X_4', e: 'Z_1', anti: 1, s: 1 },
      ];
      const c = pick(cases);
      return {
        prompt: `Compute the syndrome bit \\(s \\in \\{0, 1\\}\\) produced by error \\(E = ${c.e}\\) on stabilizer generator \\(g = ${c.g}\\).`,
        hint: `Count the number of qubit positions where \\(E\\) and \\(g\\) have distinct non-identity Paulis; odd means anticommutation (\\(s = 1\\)), even means commutation (\\(s = 0\\)).`,
        answer: `They overlap with anticommuting single-qubit Paulis on \\(${c.anti}\\) position(s) (${c.anti % 2 ? 'odd' : 'even'}), so \\(E\\) and \\(g\\) ${c.s ? 'anticommute' : 'commute'} and the syndrome bit is \\(s = ${c.s}\\).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A colleague proposes defining a 2-qubit stabilizer code with generators \\(g_1 = X_1 X_2\\), \\(g_2 = Z_1 Z_2\\), and \\(g_3 = -Y_1 Y_2\\). Identify the fatal flaw.`,
      hint: `Multiply \\(g_1 g_2\\) and compare with \\(g_3\\). Remember \\(XZ = -iY\\).`,
      answer: `<strong>Empty code space:</strong> since \\(g_1 g_2 = (X_1 Z_1)(X_2 Z_2) = (-iY_1)(-iY_2) = -Y_1 Y_2\\), wait—here \\(g_3 = g_1 g_2\\) is <em>not independent</em> (so it adds no constraint, leaving \\(k=0\\) if you thought there were 3 checks); worse, if \\(g_3 = +Y_1 Y_2\\) were chosen, \\(g_1 g_2 g_3 = -I\\) would force the +1 eigenspace to be empty!`
    };
  }

  function genCh8() {
    const kind = pick(['prop', 'trans', 'audit']);
    if (kind === 'prop') {
      const c = pick([
        { inp: 'X \\otimes I', out: 'X \\otimes X', rule: 'X on control copies to target' },
        { inp: 'I \\otimes Z', out: 'Z \\otimes Z', rule: 'Z on target kicks back to control' },
        { inp: 'I \\otimes X', out: 'I \\otimes X', rule: 'X on target does not propagate to control' },
        { inp: 'Z \\otimes I', out: 'Z \\otimes I', rule: 'Z on control does not propagate to target' },
      ]);
      return {
        prompt: `A single Pauli error \\(${c.inp}\\) enters a CNOT gate (first qubit = control, second = target). What is the propagated Pauli error \\(\\mathrm{CNOT}(${c.inp})\\mathrm{CNOT}^\\dagger\\) at the output?`,
        hint: `Remember the CNOT propagation rules: \\(X\\) spreads forward (control \\(\\to\\) target) and \\(Z\\) spreads backward (target \\(\\to\\) control).`,
        answer: `The output error is \\(${c.out}\\) (${c.rule}).`
      };
    }
    if (kind === 'trans') {
      const code = pick([
        { name: '[[7,1,3]] Steane code', gates: 'H, S, \\mathrm{CNOT}', non: 'T' },
        { name: 'planar surface code', gates: '\\mathrm{CNOT}\\text{ (and Pauli }X,Z\\text{)}', non: 'T' },
      ]);
      return {
        prompt: `On the ${code.name}, transversal gates include \\(${code.gates}\\). Why can’t we simply add a transversal \\(${code.non}\\) gate to achieve universal fault-tolerant computation on the same code?`,
        hint: `Invoke the Eastin–Knill no-go theorem.`,
        answer: `By the <strong>Eastin–Knill theorem</strong>, no nontrivial quantum error-correcting code can implement a universal gate set using only transversal gates. Non-Clifford gates like \\(${code.non}\\) require magic-state injection/distillation or code switching.`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> An engineer measures a 4-body check \\(Z_1 Z_2 Z_3 Z_4\\) using a single bare ancilla and claims: <em>“Because each gate only touches one data qubit, a single ancilla fault can cause at most a weight-1 data error.”</em> Falsify this claim.`,
      hint: `Trace an \\(X\\) fault on the ancilla right in the middle of the 4 CNOTs (after the second CNOT).`,
      answer: `<strong>False (hook error):</strong> a single fault on the ancilla halfway through the 4-CNOT schedule propagates onto the remaining 2 data qubits, creating a <strong>weight-2 data error</strong>—which breaks distance-3 fault tolerance unless caught by a flag qubit or Shor cat-state ancilla.`
    };
  }

  function genCh10() {
    const kind = pick(['phys', 'supp', 'audit']);
    if (kind === 'phys') {
      const d = pick([5, 7, 9, 11, 15, 21]);
      const n = 2 * d * d - 1;
      return {
        prompt: `In a rotated planar surface code of distance \\(d = ${d}\\), approximately how many physical qubits (data + measure ancillas, \\(n \\approx 2d^2 - 1\\)) are required per logical qubit, and what error weight \\(t\\) is guaranteed correctable?`,
        hint: `Compute \\(2d^2 - 1\\) and \\(t = \\lfloor(d-1)/2\\rfloor\\).`,
        answer: `\\(n = 2(${d})^2 - 1 = ${n}\\) physical qubits per logical qubit, with guaranteed correctable weight \\(t = \\lfloor(${d}-1)/2\\rfloor = ${(d - 1) / 2}\\).`
      };
    }
    if (kind === 'supp') {
      const ratio = pick([0.1, 0.2, 0.5]);
      const d = pick([5, 7, 9]);
      const pL = (0.1 * Math.pow(ratio, (d + 1) / 2)).toExponential(2);
      return {
        prompt: `Using the scaling model \\(p_L \\approx 0.1\\,(p/p_{\\text{th}})^{(d+1)/2}\\) with \\(p/p_{\\text{th}} = ${ratio}\\) and distance \\(d = ${d}\\), estimate the logical error rate per cycle \\(p_L\\).`,
        hint: `Substitute \\((d+1)/2 = ${(d + 1) / 2}\\) into \\(0.1 \\cdot (${ratio})^{(d+1)/2}\\).`,
        answer: `\\(p_L \\approx 0.1 \\cdot (${ratio})^{${(d + 1) / 2}} \\approx ${pL}\\).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A paper reports a hardware gate error rate of \\(p = 1.5\\%\\) on a code with threshold \\(p_{\\text{th}} = 1.0\\%\\) and proposes scaling from \\(d = 5\\) to \\(d = 15\\) to reach \\(p_L < 10^{-6}\\). Diagnose the mistake.`,
      hint: `Check the sign of the exponent when \\(p / p_{\\text{th}} > 1\\).`,
      answer: `<strong>Above threshold:</strong> here \\(p / p_{\\text{th}} = 1.5 > 1\\), so increasing distance \\(d\\) makes the logical error rate <em>grow</em> rather than shrink. Physical gate error must first be reduced strictly below \\(p_{\\text{th}}\\) before scaling \\(d\\) helps.`
    };
  }

  function boot() {
    const l1 = document.getElementById('qec-lab-bitflip');
    if (l1) initLabBitflip(l1);
    const l2 = document.getElementById('qec-lab-surface');
    if (l2) initLabSurface(l2);
    const l3 = document.getElementById('qec-lab-threshold');
    if (l3) initLabThreshold(l3);

    if (window.QPPractice) {
      const p3 = document.getElementById('qec-practice-ch3');
      if (p3) window.QPPractice.init(p3, genCh3);
      const p8 = document.getElementById('qec-practice-ch8');
      if (p8) window.QPPractice.init(p8, genCh8);
      const p10 = document.getElementById('qec-practice-ch10');
      if (p10) window.QPPractice.init(p10, genCh10);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
