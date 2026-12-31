/* Quantum Cryptography: Level-3 Causal Failure-Mode Labs & Randomized Audit & Falsify Drills */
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
  const h2 = (x) => (x <= 1e-9 || x >= 1 - 1e-9) ? 0 : -(x * Math.log2(x) + (1 - x) * Math.log2(1 - x));

  // L3 Lab 1 (Ch 1): Break One-Time-Pad Secrecy
  function initLabOtp(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'fresh';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const secure = mode === 'fresh';
      const col = secure ? PAL.emerald : PAL.coral;

      // Left panel: Protocol & adversary view
      el('rect', { x: 14, y: 12, width: 396, height: 196, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      const titleTex = mode === 'fresh'
        ? 'C = M \\oplus K,\\;\\; K\\text{ uniform & single-use}'
        : mode === 'reuse'
          ? 'C_1 = M_1 \\oplus K,\\;\\; C_2 = M_2 \\oplus K\\;\\;(\\text{reused }K)'
          : 'C = M \\oplus K,\\;\\; E = K_1 \\oplus K_2\\;\\;(\\text{1-bit parity leak})';
      mathS(svg, 212, 34, titleTex, { size: 12, color: col });

      // Visual joint-distribution bars over (K, E) or Eve's observable
      const boxY = 66;
      el('rect', { x: 36, y: boxY, width: 158, height: 54, rx: 6, fill: 'var(--card, #fff)', stroke: PAL.blue, 'stroke-width': 1.5 }, svg);
      mathS(svg, 115, boxY + 20, '\\text{Marginal of }K', { size: 11, color: PAL.blue });
      mathS(svg, 115, boxY + 40, '\\Pr[K = k] = \\tfrac{1}{4}\\;(\\text{uniform})', { size: 11, color: 'var(--ink)' });

      el('rect', { x: 226, y: boxY, width: 162, height: 54, rx: 6, fill: 'var(--card, #fff)', stroke: col, 'stroke-width': 1.5 }, svg);
      mathS(svg, 307, boxY + 20, '\\text{Eve observes }E', { size: 11, color: col });
      const eveTex = mode === 'fresh'
        ? 'E\\perp K\\;\\;(\\text{zero correlation})'
        : mode === 'reuse'
          ? 'C_1 \\oplus C_2 = M_1 \\oplus M_2'
          : 'K_1 \\oplus K_2 = E\\;\\;(\\text{certain})';
      mathS(svg, 307, boxY + 40, eveTex, { size: 11, color: col });

      const footTex = mode === 'fresh'
        ? '\\rho_{KE} = \\tau_K \\otimes \\rho_E\\;\\;\\Longrightarrow\\;\\;T = 0'
        : mode === 'reuse'
          ? '\\text{Two-time pad: }K\\text{ cancels out completely}'
          : '\\text{Real vs. ideal }\\Pr[K_1\\oplus K_2 = E]\\text{: }1\\text{ vs. }\\tfrac{1}{2}';
      mathS(svg, 212, 168, footTex, { size: 11.5, color: col });

      // Right panel: Trace distance meter T(real, ideal)
      el('rect', { x: 426, y: 12, width: 280, height: 196, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 566, 34, '\\text{Secrecy error }T(\\rho_{KE},\\,\\tau_K\\otimes\\rho_E)', { size: 12, color: 'var(--ink)' });

      const Tval = mode === 'fresh' ? 0.0 : (mode === 'parity' ? 0.5 : 0.75);
      const bars = [
        { lbl: '\\text{Trace distance }T', v: Tval, c: col },
        { lbl: '\\text{Eve distinguish }\\Pr', v: 0.5 * (1 + Tval), c: mode === 'fresh' ? PAL.blue : PAL.amber },
      ];
      bars.forEach((b, i) => {
        const y = 78 + i * 54;
        mathS(svg, 442, y - 8, b.lbl, { size: 11.5, anchor: 'start', color: b.c });
        el('rect', { x: 442, y, width: 194, height: 22, rx: 5, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        el('rect', { x: 442, y, width: Math.max(3, 194 * b.v), height: 22, rx: 5, fill: b.c, 'fill-opacity': 0.86 }, svg);
        txt(svg, 644, y + 15, b.v.toFixed(2), { 'font-size': 12, 'font-weight': 700, fill: b.c });
      });

      setReadout(readout, mode === 'fresh'
        ? '<strong>Perfect composable secrecy (\\(T = 0\\)):</strong> \\(K\\) is uniform and independent of Eve’s side information \\(E\\); no distinguisher can beat a \\(0.50\\) coin flip.'
        : mode === 'reuse'
          ? '<strong>Key reuse destroys secrecy (\\(T = 0.75\\) on 2-bit messages):</strong> even though each single ciphertext looks uniformly random, \\(C_1 \\oplus C_2 = M_1 \\oplus M_2\\) exposes the exact XOR of the two plaintexts.'
          : '<strong>Leaked parity breaks secrecy (\\(T = 0.50\\)):</strong> the marginal distribution of \\(K\\) is still perfectly uniform, yet knowing \\(K_1 \\oplus K_2\\) lets Eve distinguish real from ideal with probability \\(0.75\\).');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // L3 Lab 2 (Ch 4): Audit a Finite-Key Extraction Budget
  function initLabBudget(fig) {
    const W = 720, H = 235;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const nIn = fig.querySelector('[data-control="n"]');
    const qIn = fig.querySelector('[data-control="q"]');
    const fIn = fig.querySelector('[data-control="f"]');
    const nOut = fig.querySelector('[data-val="n"]');
    const qOut = fig.querySelector('[data-val="q"]');
    const fOut = fig.querySelector('[data-val="f"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const n = Number(nIn ? nIn.value : 10000);
      const qPct = Number(qIn ? qIn.value : 4.0);
      const q = qPct / 100;
      const f = Number(fIn ? fIn.value : 1.15);
      if (nOut) nOut.textContent = n.toLocaleString();
      if (qOut) qOut.textContent = `${qPct.toFixed(1)}%`;
      if (fOut) fOut.textContent = f.toFixed(2);

      const hq = h2(q);
      const leakEC = Math.ceil(f * n * hq);
      const eveEnt = Math.ceil(n * hq);
      const finPen = 248; // 40-bit verify tag + 80-bit PA penalty (2*40) + 128-bit auth cost
      const net = n - leakEC - eveEnt - finPen;
      const ok = net > 0;
      const col = ok ? PAL.emerald : PAL.coral;

      el('rect', { x: 14, y: 12, width: 692, height: 211, rx: 8, fill: col, 'fill-opacity': 0.03, stroke: col, 'stroke-opacity': 0.25 }, svg);
      mathS(svg, 360, 34, '\\ell_{\\text{net}} = n - \\lambda_{\\text{EC}} - n h_2(Q) - (t + 2s + k_{\\text{auth}})', { size: 12.5, color: 'var(--ink)' });

      const rows = [
        { lbl: '\\text{Sifted block }n', val: n, c: PAL.blue },
        { lbl: '-\\;\\lambda_{\\text{EC}} = f\\,n\\,h_2(Q)', val: leakEC, c: PAL.amber },
        { lbl: '-\\;\\text{Eve phase }n\\,h_2(Q)', val: eveEnt, c: PAL.violet },
        { lbl: '-\\;\\text{Verify + PA + Auth}', val: finPen, c: PAL.coral },
        { lbl: '\\text{Net secret key }\\ell_{\\text{net}}', val: Math.max(0, net), c: col },
      ];
      rows.forEach((r, i) => {
        const y = 56 + i * 31;
        mathS(svg, 212, y + 12, r.lbl, { size: 11.5, anchor: 'end', color: r.c });
        el('rect', { x: 226, y, width: 374, height: 20, rx: 4, fill: 'var(--muted)', 'fill-opacity': 0.13 }, svg);
        const w = Math.min(374, Math.max(r.val > 0 ? 3 : 0, (r.val / n) * 374));
        el('rect', { x: 226, y, width: w, height: 20, rx: 4, fill: r.c, 'fill-opacity': 0.85 }, svg);
        const label = (i === 4 && !ok) ? `ABORT (${net})` : `${r.val.toLocaleString()} bits`;
        txt(svg, 608, y + 14, label, { 'font-size': 11.5, 'font-weight': 700, fill: r.c });
      });

      setReadout(readout, ok
        ? `<strong>Positive net expansion:</strong> out of \\(n = ${n.toLocaleString()}\\) sifted bits at \\(Q = ${qPct.toFixed(1)}\\%\\) and \\(f = ${f.toFixed(2)}\\), reconciliation leaks \\(${leakEC.toLocaleString()}\\), Eve’s phase uncertainty removes \\(${eveEnt.toLocaleString()}\\), and fixed verification/PA/authentication costs take \\(${finPen}\\), leaving <strong>\\(${net.toLocaleString()}\\) net secret bits</strong> (${((net / n) * 100).toFixed(1)}% of sifted).`
        : `<strong>ABORT (\\(\\ell_{\\text{net}} = ${net} \\le 0\\)):</strong> reconciliation leakage (\\(${leakEC.toLocaleString()}\\)), Eve’s entropy (\\(${eveEnt.toLocaleString()}\\)), and fixed finite-key/authentication overhead (\\(${finPen}\\)) exceed the \\(${n.toLocaleString()}\\)-bit sifted block. Output abort rather than an empty “successful” key.`);
    }
    [nIn, qIn, fIn].forEach((inp) => { if (inp) inp.addEventListener('input', draw); });
    draw();
  }

  // L3 Lab 3 (Ch 5): Break Weak-Pulse Security with Photon-Number Splitting (PNS)
  function initLabPns(fig) {
    const W = 720, H = 225;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const muIn = fig.querySelector('[data-control="mu"]');
    const muOut = fig.querySelector('[data-val="mu"]');

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      const mu = Number(muIn ? muIn.value : 0.5);
      if (muOut) muOut.textContent = mu.toFixed(2);
      const p0 = Math.exp(-mu);
      const p1 = mu * p0;
      const pm = Math.max(0, 1 - p0 - p1);
      const nonEmpty = 1 - p0;
      const multiOfNonEmpty = nonEmpty > 1e-9 ? pm / nonEmpty : 0;
      const risky = multiOfNonEmpty > 0.25;
      const col = risky ? PAL.coral : PAL.emerald;

      // Left: Poisson distribution bars (n = 0, 1, >=2)
      el('rect', { x: 14, y: 12, width: 356, height: 201, rx: 8, fill: PAL.blue, 'fill-opacity': 0.03, stroke: PAL.blue, 'stroke-opacity': 0.25 }, svg);
      mathS(svg, 192, 34, `P_n(\\mu) = e^{-\\mu}\\frac{\\mu^n}{n!}\\;\\;(\\mu = ${mu.toFixed(2)})`, { size: 12, color: PAL.blue });

      const baseY = 174, maxH = 104;
      el('line', { x1: 42, y1: baseY, x2: 344, y2: baseY, stroke: 'var(--line-strong, #c4d1dc)', 'stroke-width': 1.2 }, svg);
      const bars = [
        { l: 'n = 0\\text{ (vac)}', p: p0, c: 'var(--muted)' },
        { l: 'n = 1\\text{ (safe)}', p: p1, c: PAL.emerald },
        { l: 'n \\ge 2\\text{ (PNS)}', p: pm, c: PAL.coral },
      ];
      bars.forEach((b, i) => {
        const bx = 62 + i * 94, h = b.p * maxH;
        if (h > 1) el('rect', { x: bx, y: baseY - h, width: 58, height: h, rx: 5, fill: b.c, 'fill-opacity': 0.85 }, svg);
        txt(svg, bx + 29, baseY - Math.max(8, h) - 8, `${(b.p * 100).toFixed(1)}%`, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: b.c });
        mathS(svg, bx + 29, baseY + 18, b.l, { size: 11, color: b.c });
      });

      // Right: Fraction of non-empty pulses vulnerable to PNS
      el('rect', { x: 386, y: 12, width: 320, height: 201, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      mathS(svg, 546, 34, '\\text{Among non-empty pulses } (n \\ge 1)', { size: 12, color: col });

      const singleFrac = 1 - multiOfNonEmpty;
      const meter = [
        { l: '\\text{Single-photon }P(1\\mid n\\ge 1)', v: singleFrac, c: PAL.emerald },
        { l: '\\text{Multi-photon }P(n\\ge 2\\mid n\\ge 1)', v: multiOfNonEmpty, c: PAL.coral },
      ];
      meter.forEach((m, i) => {
        const y = 78 + i * 58;
        mathS(svg, 404, y - 8, m.l, { size: 11, anchor: 'start', color: m.c });
        el('rect', { x: 404, y, width: 222, height: 22, rx: 5, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        el('rect', { x: 404, y, width: Math.max(3, 222 * m.v), height: 22, rx: 5, fill: m.c, 'fill-opacity': 0.85 }, svg);
        txt(svg, 634, y + 15, `${(m.v * 100).toFixed(1)}%`, { 'font-size': 12, 'font-weight': 700, fill: m.c });
      });

      setReadout(readout, risky
        ? `<strong>High PNS exposure (\\(\\mu = ${mu.toFixed(2)}\\)):</strong> \\(${(multiOfNonEmpty * 100).toFixed(1)}\\%\\) of non-empty pulses carry \\(n \\ge 2\\) photons. On a lossy fiber, Eve can split one photon from every multi-photon pulse with zero added QBER—requiring decoy states to isolate the \\(${(p1 * 100).toFixed(1)}\\%\\) single-photon yield.`
        : `<strong>Low multi-photon regime (\\(\\mu = ${mu.toFixed(2)}\\)):</strong> \\(${(singleFrac * 100).toFixed(1)}\\%\\) of non-empty pulses are single-photon, though \\(${(p0 * 100).toFixed(1)}\\%\\) of emitted pulses are vacuum (reducing raw click rate). Decoy intensities still remain essential on lossy channels.`);
    }
    if (muIn) muIn.addEventListener('input', draw);
    draw();
  }

  // Randomized MathJax Audit & Falsify Practice Drills
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function genCh2() {
    const kind = pick(['qber', 'tilt', 'audit']);
    if (kind === 'qber') {
      const f = pick([0.2, 0.4, 0.5, 0.6, 0.8, 1.0]);
      const qber = (f * 25).toFixed(1);
      return {
        prompt: `In ideal BB84, Eve performs a Z/X intercept–resend attack on a fraction \\(f = ${f.toFixed(1)}\\) of all transmitted qubits (leaving the rest untouched). What is the expected QBER on sifted rounds?`,
        hint: `On attacked sifted rounds, Eve chooses the wrong basis with probability \\(\\tfrac{1}{2}\\), which causes a bit flip with probability \\(\\tfrac{1}{2}\\).`,
        answer: `Expected sifted QBER is \\(q = \\tfrac{f}{4} = \\tfrac{${f.toFixed(1)}}{4} = ${qber}\\%\\).`
      };
    }
    if (kind === 'tilt') {
      const pair = pick([
        { deg: '30^\\circ', s2: '1/4', q: '12.5\\%' },
        { deg: '45^\\circ', s2: '1/2', q: '25.0\\%' },
        { deg: '60^\\circ', s2: '3/4', q: '37.5\\%' },
      ]);
      return {
        prompt: `Eve intercepts every BB84 qubit and measures in a fixed basis tilted by angle \\(\\theta = ${pair.deg}\\) from the Z basis before resending. What error rate does she cause on Z-basis sifted rounds?`,
        hint: `A measure-and-resend at angle \\(\\theta\\) from Z flips a Z-basis bit with probability \\(\\tfrac{1}{2}\\sin^2(2\\theta)\\) or, in Bloch/Hilbert angle convention \\(\\ket{\\psi}=\\cos\\theta\\ket{0}+\\sin\\theta\\ket{1}\\), flips with probability \\(2\\sin^2\\theta\\cos^2\\theta\\). Here use the single-basis projection disturbance \\(\\tfrac{1}{2}\\sin^2\\theta\\) for Bloch tilt \\(\\theta\\).`,
        answer: `For Bloch-sphere tilt \\(\\theta = ${pair.deg}\\), the Z-basis disturbance is \\(q_Z = \\tfrac{1}{2}\\sin^2(${pair.deg}) = \\tfrac{1}{2}(${pair.s2}) = ${pair.q}\\).`
      };
    }
    const audits = [
      {
        p: `<strong>Audit & falsify:</strong> A student observes \\(0\\) errors in a random test sample of \\(m = 20\\) sifted bits and concludes: <em>“Eve did not intercept any qubits in the block.”</em> Identify the flaw.`,
        h: `Ask both (1) whether a finite sample of 20 bits rules out small error rates, and (2) whether same-basis sampling alone bounds complementary-basis errors.`,
        a: `<strong>False on two counts:</strong> (1) with \\(m=20\\), an error rate around \\(q\\approx 10\\%\\) still yields zero errors with probability \\((0.9)^{20} \\approx 12\\%\\), so only a statistical upper bound \\(W_U\\) with failure probability \\(\\varepsilon\\) is justified; (2) sampling certifies same-basis errors, not Eve’s absence without a quantum phase-error bound.`
      },
      {
        p: `<strong>Audit & falsify:</strong> Someone argues that announcing Alice’s and Bob’s bases publicly during sifting leaks half the key to Eve. Diagnose this claim.`,
        h: `Compute the average density matrix of Alice’s Z-basis signals versus her X-basis signals.`,
        a: `<strong>False (in the ideal qubit model):</strong> averaged over uniform bits \\(\\{0,1\\}\\), both bases prepare the exact same maximally mixed state \\(\\tfrac{1}{2}\\ket{0}\\bra{0}+\\tfrac{1}{2}\\ket{1}\\bra{1} = \\tfrac{1}{2}\\ket{+}\\bra{+}+\\tfrac{1}{2}\\ket{-}\\bra{-} = I/2\\). Delayed basis announcement leaks no bit information unless a hardware side channel labels the states.`
      },
    ];
    const a = pick(audits);
    return { prompt: a.p, hint: a.h, answer: a.a };
  }

  function genCh4() {
    const kind = pick(['budget', 'minent', 'audit']);
    if (kind === 'budget') {
      const kPre = pick([6000, 7500, 8000, 10000]);
      const leak = pick([1000, 1200, 1500]);
      const t = pick([32, 40, 64]);
      const s = pick([30, 40, 50]);
      const auth = 128;
      const ell = kPre - leak - t - 2 * s;
      const net = ell - auth;
      return {
        prompt: `Given certified pre-reconciliation min-entropy \\(k_{\\mathrm{pre}} = ${kPre}\\), reconciliation leakage \\(\\lambda_{\\mathrm{EC}} = ${leak}\\), verification tag \\(t = ${t}\\), privacy-amplification parameter \\(\\epsilon_{\\mathrm{PA}} = 2^{-${s}}\\), and authentication cost \\(k_{\\mathrm{auth}} = ${auth}\\), compute the output key length \\(\\ell\\) and net expansion.`,
        hint: `Use \\(\\ell = k_{\\mathrm{pre}} - \\lambda_{\\mathrm{EC}} - t - 2s\\), then subtract \\(k_{\\mathrm{auth}}\\) for net expansion.`,
        answer: `Output key length: \\(\\ell = ${kPre} - ${leak} - ${t} - ${2 * s} = ${ell}\\) bits. Net key expansion: \\(${ell} - ${auth} = ${net}\\) bits.`
      };
    }
    if (kind === 'minent') {
      const pMax = pick([0.5, 0.75, 0.8]);
      const hMin = (-Math.log2(pMax)).toFixed(3);
      return {
        prompt: `Suppose Eve’s best guessing probability for a 4-bit string \\(X\\) is \\(p_{\\mathrm{guess}} = ${pMax}\\). What is the conditional min-entropy \\(H_{\\min}(X|E)\\), and why can’t you substitute Shannon entropy \\(H(X|E)\\) into the leftover-hash lemma?`,
        hint: `Recall \\(H_{\\min}(X|E) = -\\log_2 p_{\\mathrm{guess}}\\).`,
        answer: `\\(H_{\\min}(X|E) = -\\log_2(${pMax}) \\approx ${hMin}\\) bits. Shannon entropy averages over all outcomes and can remain large even when one outcome occurs with probability \\(${pMax}\\), which would let Eve guess the extracted key far more often than \\(\\epsilon_{\\mathrm{PA}}\\) allows.`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A QKD implementation chooses the Toeplitz privacy-amplification matrix seed <em>after</em> inspecting the reconciled string \\(X\\), and keeps the seed secret to “add extra entropy.” What is wrong?`,
      hint: `Check the independence requirement of the quantum leftover-hash lemma.`,
      a: undefined,
      answer: `<strong>Two errors:</strong> (1) the seed \\(F\\) must be chosen <em>independently</em> of \\(X\\)—picking it after seeing \\(X\\) invalidates the leftover-hash lemma; (2) the seed does <em>not</em> need to be secret (it may be published on the authenticated channel), because the theorem bounds \\(T(\\rho_{F(X),F,E},\\, \\tau_\\ell \\otimes \\tau_F \\otimes \\rho_E)\\).`
    };
  }

  function genCh5() {
    const kind = pick(['poisson', 'loss', 'audit']);
    if (kind === 'poisson') {
      const mu = pick([0.1, 0.2, 0.5, 0.8]);
      const p0 = Math.exp(-mu), p1 = mu * p0, pm = 1 - p0 - p1;
      const frac = (pm / (1 - p0) * 100).toFixed(1);
      return {
        prompt: `A phase-randomized weak coherent laser emits pulses with mean photon number \\(\\mu = ${mu}\\). Compute the single-photon probability \\(P_1\\), multi-photon probability \\(P_{\\ge 2}\\), and the fraction of non-empty pulses vulnerable to photon-number splitting.`,
        hint: `Use \\(P_0 = e^{-\\mu}\\), \\(P_1 = \\mu e^{-\\mu}\\), \\(P_{\\ge 2} = 1 - (1+\\mu)e^{-\\mu}\\), and divide \\(P_{\\ge 2}\\) by \\(1 - P_0\\).`,
        answer: `\\(P_1 \\approx ${(p1 * 100).toFixed(2)}\\%\\), \\(P_{\\ge 2} \\approx ${(pm * 100).toFixed(2)}\\%\\), so \\(${frac}\\%\\) of non-empty pulses carry two or more photons.`
      };
    }
    if (kind === 'loss') {
      const L = pick([50, 100, 150]);
      const dB = 0.2 * L;
      const eta = Math.pow(10, -dB / 10);
      return {
        prompt: `An optical fiber has attenuation \\(\\alpha = 0.2\\,\\text{dB/km}\\) over distance \\(L = ${L}\\,\\text{km}\\). What is the channel transmittance \\(\\eta\\), and does pure fiber loss by itself increase QBER?`,
        hint: `Use \\(\\eta = 10^{-\\alpha L / 10}\\). Remember how dark counts interact with vanishing signal clicks.`,
        answer: `Loss is \\(${dB}\\,\\text{dB}\\), so \\(\\eta = 10^{-${(dB / 10).toFixed(1)}} = ${eta.toExponential(2)}\\). Pure loss alone lowers the click rate without flipping bits; QBER rises at long distance because random detector dark counts (50% error) eventually rival the shrinking signal rate.`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A vendor claims: <em>“Because our system uses Measurement-Device-Independent (MDI) QKD, neither Alice’s lasers nor Bob’s detectors need to be trusted.”</em> Diagnose this claim.`,
      hint: `Separate which side of the protocol MDI-QKD removes trust from: the central Bell-state measurement relay, or Alice’s and Bob’s state-preparation sources.`,
      answer: `<strong>Partially false:</strong> MDI-QKD removes all trust assumptions on the <em>measurement detectors</em> (the central relay can be completely controlled by Eve), eliminating detector-blinding attacks. However, Alice and Bob must still trust and characterize their <em>state-preparation sources</em> (intensities, phase randomization, and side-channel isolation).`
    };
  }

  function boot() {
    const l1 = document.getElementById('qcry-lab-otp');
    if (l1) initLabOtp(l1);
    const l2 = document.getElementById('qcry-lab-budget');
    if (l2) initLabBudget(l2);
    const l3 = document.getElementById('qcry-lab-pns');
    if (l3) initLabPns(l3);

    if (window.QPPractice) {
      const p2 = document.getElementById('qcry-practice-ch2');
      if (p2) window.QPPractice.init(p2, genCh2);
      const p4 = document.getElementById('qcry-practice-ch4');
      if (p4) window.QPPractice.init(p4, genCh4);
      const p5 = document.getElementById('qcry-practice-ch5');
      if (p5) window.QPPractice.init(p5, genCh5);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
