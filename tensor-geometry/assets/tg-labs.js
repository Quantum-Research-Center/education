/* Tensor Geometry & Entanglement: Level-3 Causal Failure-Mode Labs & Randomized Audit Drills */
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

  // L3 Lab 1 (Ch 2): Break Cut-Rank Equivalence (GHZ vs W vs Border-Rank Degeneration)
  function initLabCutrank(fig) {
    const W = 720, H = 225;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'ghz';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const col = mode === 'ghz' ? PAL.emerald : (mode === 'w' ? PAL.coral : PAL.violet);

      // Left panel: Tensor formula + 3-party support triangle
      el('rect', { x: 14, y: 12, width: 356, height: 201, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      const headTex = mode === 'ghz'
        ? '\\langle 2\\rangle = \\ket{000} + \\ket{111}'
        : mode === 'w'
          ? 'W = \\ket{100} + \\ket{010} + \\ket{001}'
          : 'W_\\varepsilon = \\tfrac{1}{\\varepsilon}\\bigl[(\\ket{0}+\\varepsilon\\ket{1})^{\\otimes 3} - \\ket{000}\\bigr]';
      mathS(svg, 192, 34, headTex, { size: 12, color: col });

      // 3-party triangle diagram
      const pts = [[192, 72], [118, 168], [266, 168]];
      el('polygon', {
        points: pts.map((p) => p.join(',')).join(' '),
        fill: col,
        'fill-opacity': mode === 'ghz' ? 0.14 : 0.06,
        stroke: col,
        'stroke-width': 2,
        'stroke-dasharray': mode === 'deg' ? '5 4' : 'none',
      }, svg);
      ['A', 'B', 'C'].forEach((lbl, i) => {
        el('circle', { cx: pts[i][0], cy: pts[i][1], r: 15, fill: 'var(--card, #fff)', stroke: col, 'stroke-width': 2 }, svg);
        txt(svg, pts[i][0], pts[i][1] + 4, lbl, { 'text-anchor': 'middle', 'font-weight': 700, fill: col });
      });
      mathS(svg, 192, 196, '\\text{Cut ranks across }A|BC,\\;B|AC,\\;C|AB\\text{: all }(2,2,2)', { size: 11, color: 'var(--muted)' });

      // Right panel: Rank vs Border Rank vs Asymptotic Rank comparison
      el('rect', { x: 386, y: 12, width: 320, height: 201, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 546, 36, '\\text{What cut ranks } (2,2,2) \\text{ fail to distinguish}', { size: 11.5, color: 'var(--ink)' });

      const metrics = mode === 'ghz'
        ? [
            { l: '\\text{Flattening cuts: } (2, 2, 2)', c: PAL.blue },
            { l: '\\text{Exact tensor rank } R = 2', c: PAL.emerald },
            { l: '\\text{Border rank } \\underline{R} = 2', c: PAL.emerald },
            { l: '\\text{Restricts to } W\\text{? NO (finite maps)}', c: PAL.amber },
          ]
        : mode === 'w'
          ? [
              { l: '\\text{Flattening cuts: } (2, 2, 2)', c: PAL.blue },
              { l: '\\text{Exact tensor rank } R = 3\\;(\\ne 2!)', c: PAL.coral },
              { l: '\\text{Border rank } \\underline{R} = 2', c: PAL.violet },
              { l: '\\text{Local equiv. to }\\langle 2\\rangle\\text{? NO!}', c: PAL.coral },
            ]
          : [
              { l: '\\text{For every }\\varepsilon > 0\\text{: } R(W_\\varepsilon) = 2', c: PAL.violet },
              { l: '\\text{As }\\varepsilon \\to 0\\text{: } W_\\varepsilon \\to W\\;\\text{with }R(W)=3', c: PAL.coral },
              { l: '\\text{Cancelling term scales as }1/\\varepsilon', c: PAL.amber },
              { l: '\\text{Asymptotic rank } \\tilde{R}(W) = 2', c: PAL.emerald },
            ];
      metrics.forEach((m, i) => mathS(svg, 546, 76 + i * 33, m.l, { size: 11.5, color: m.c }));

      setReadout(readout, mode === 'ghz'
        ? '<strong>Diagonal bit \\(\\langle 2\\rangle\\):</strong> has cut ranks \\((2,2,2)\\) and exact rank \\(2\\). It can restrict to any pairwise wire, but no finite local maps turn \\(\\langle 2\\rangle\\) into \\(W\\).'
        : mode === 'w'
          ? '<strong>Cut-rank trap (\\(W\\) tensor):</strong> \\(W\\) shares the exact same flattening cut ranks \\((2,2,2)\\) as \\(\\langle 2\\rangle\\), yet has exact rank \\(3\\). Equal cut ranks do <em>not</em> imply local equivalence.'
          : '<strong>Degeneration (\\(\\varepsilon \\to 0\\)):</strong> \\(W_\\varepsilon\\) has rank \\(2\\) for every \\(\\varepsilon > 0\\), showing \\(\\underline{R}(W) = 2\\). Exact rank jumps from \\(2\\) to \\(3\\) at the limit, yet taking many tensor powers absorbs the \\(1/\\varepsilon\\) error so \\(\\tilde{R}(W) = 2\\).');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // L3 Lab 2 (Ch 6): Triangle vs Tripod Geometric Prices
  function initLabPrices(fig) {
    const W = 720, H = 225;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'triangle';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const isTri = mode === 'triangle';
      const col = isTri ? PAL.violet : PAL.blue;

      // Left panel: Geometry diagram
      el('rect', { x: 14, y: 12, width: 326, height: 201, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      mathS(svg, 177, 34, isTri ? '\\text{Euclidean Unit Triangle}' : '\\text{Equal-Arm Tripod (Quantum Functional)}', { size: 11.5, color: col });

      const pts = [[177, 68], [104, 174], [250, 174]];
      const ctr = [177, 138];
      if (isTri) {
        el('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: col, 'fill-opacity': 0.12, stroke: col, 'stroke-width': 2.2 }, svg);
        mathS(svg, 132, 118, '1', { size: 11.5, color: col });
        mathS(svg, 222, 118, '1', { size: 11.5, color: col });
        mathS(svg, 177, 188, '1', { size: 11.5, color: col });
      } else {
        pts.forEach((p) => el('line', { x1: ctr[0], y1: ctr[1], x2: p[0], y2: p[1], stroke: col, 'stroke-width': 2.4 }, svg));
        el('circle', { cx: ctr[0], cy: ctr[1], r: 5, fill: col }, svg);
        mathS(svg, 190, 102, '\\tfrac{1}{2}', { size: 11, color: col });
        mathS(svg, 130, 152, '\\tfrac{1}{2}', { size: 11, color: col });
        mathS(svg, 224, 152, '\\tfrac{1}{2}', { size: 11, color: col });
      }
      ['A', 'B', 'C'].forEach((lbl, i) => {
        el('circle', { cx: pts[i][0], cy: pts[i][1], r: 14, fill: 'var(--card, #fff)', stroke: col, 'stroke-width': 2 }, svg);
        txt(svg, pts[i][0], pts[i][1] + 4, lbl, { 'text-anchor': 'middle', 'font-weight': 700, fill: col });
      });

      // Right panel: Price bars for Wire, GHZ, Matrix Triangle
      el('rect', { x: 356, y: 12, width: 350, height: 201, rx: 8, fill: 'var(--card, #fff)', stroke: 'var(--line-strong, #c4d1dc)', 'stroke-opacity': 0.7 }, svg);
      mathS(svg, 531, 34, '\\text{Log-price }\\log_2 \\Phi(T)\\text{ on each tensor}', { size: 12, color: 'var(--ink)' });

      const items = isTri
        ? [
            { l: '\\text{Wire (EPR)}', v: 1.0, c: PAL.blue },
            { l: '\\text{Diagonal bit (GHZ)}', v: 1.5, c: PAL.violet },
            { l: '\\text{Triangle }\\langle 2,2,2\\rangle', v: 3.0, c: PAL.emerald },
          ]
        : [
            { l: '\\text{Wire (EPR)}', v: 1.0, c: PAL.blue },
            { l: '\\text{Diagonal bit (GHZ)}', v: 1.0, c: PAL.amber },
            { l: '\\text{Triangle }\\langle 2,2,2\\rangle', v: 2.0, c: PAL.emerald },
          ];
      items.forEach((it, i) => {
        const y = 66 + i * 44;
        mathS(svg, 488, y + 11, it.l, { size: 11.5, anchor: 'end', color: it.c });
        el('rect', { x: 498, y, width: 146, height: 20, rx: 4, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        el('rect', { x: 498, y, width: (it.v / 3.0) * 146, height: 20, rx: 4, fill: it.c, 'fill-opacity': 0.85 }, svg);
        txt(svg, 652, y + 14, it.v.toFixed(1), { 'font-size': 12, 'font-weight': 700, fill: it.c });
      });

      setReadout(readout, isTri
        ? '<strong>Euclidean triangle geometry:</strong> every wire has price \\(1\\), the 3-party GHZ bit has half-perimeter price \\(\\tfrac{3}{2}\\), and the 3-wire triangle \\(\\langle 2,2,2\\rangle\\) has price \\(3\\). The ratio \\(3 / \\tfrac{3}{2} = 2\\) bounds GHZ \\(\\to\\) EPR-triangle conversions.'
        : '<strong>Tripod geometry (quantum functionals):</strong> all three arms have length \\(\\tfrac{1}{2}\\), so a wire has price \\(1\\), GHZ has price \\(1\\) (matching its marginal entropy), and the matrix triangle has price \\(2\\). Notice that changing tripod weights never changes the matrix-to-GHZ ratio \\(2\\).');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // L3 Lab 3 (Ch 9): Multipartite Entanglement Conversion Rate Audit
  function initLabConvert(fig) {
    const W = 720, H = 220;
    const svg = fig.querySelector('svg.qm-lab-svg');
    const readout = fig.querySelector('.qm-lab-readout');
    const btns = [...fig.querySelectorAll('[data-mode]')];
    let mode = 'epr_to_ghz';

    function draw() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const tight = mode === 'epr_to_ghz';
      const col = tight ? PAL.emerald : (mode === 'ghz_to_epr' ? PAL.violet : PAL.amber);

      el('rect', { x: 14, y: 12, width: 692, height: 196, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);

      const header = mode === 'epr_to_ghz'
        ? '\\text{Direction 1: } 3\\text{ EPR pairs }(\\langle 2,2,2\\rangle) \\longrightarrow \\text{GHZ states }(\\langle 2\\rangle)'
        : mode === 'ghz_to_epr'
          ? '\\text{Direction 2: GHZ states }(\\langle 2\\rangle) \\longrightarrow 3\\text{ EPR pairs }(\\langle 2,2,2\\rangle)'
          : '\\text{Asymptotic } W \\longleftrightarrow \\text{GHZ Exchange}';
      mathS(svg, 360, 36, header, { size: 12.5, color: col });

      const cards = mode === 'epr_to_ghz'
        ? [
            { t: '\\text{Cut-rank bound}', v: '\\le 2\\text{ GHZ per 3 EPR}', c: PAL.blue },
            { t: '\\text{Euclidean price bound}', v: '3 / \\tfrac{3}{2} = 2\\text{ GHZ}', c: PAL.violet },
            { t: '\\text{Achievable rate}', v: '= 2\\text{ GHZ (TIGHT!)}', c: PAL.emerald },
          ]
        : mode === 'ghz_to_epr'
          ? [
              { t: '\\text{Cut-rank bound}', v: '\\ge 2\\text{ GHZ per 3 EPR}', c: PAL.blue },
              { t: '\\text{Known upper (Strassen)}', v: '\\le \\omega \\approx 2.371\\text{ GHZ}', c: PAL.amber },
              { t: '\\text{Round-trip loss}', v: '\\text{Irreversible if }\\omega > 2', c: PAL.coral },
            ]
          : [
              { t: '\\text{GHZ }\\to W\\text{ rate}', v: '1\\text{ GHZ }\\to 1\\,W\\;(\\text{asymp.})', c: PAL.emerald },
              { t: 'W \\to \\text{GHZ rate}', v: '\\le 2^{h(1/3)}/2 \\approx 0.945', c: PAL.coral },
              { t: '\\text{Support functional}', v: '\\text{Proves irreversibility!}', c: PAL.violet },
            ];

      cards.forEach((c, i) => {
        const bx = 34 + i * 224;
        el('rect', { x: bx, y: 66, width: 204, height: 118, rx: 8, fill: 'var(--card, #fff)', stroke: c.c, 'stroke-width': 1.6 }, svg);
        mathS(svg, bx + 102, 100, c.t, { size: 11.5, color: 'var(--muted)' });
        mathS(svg, bx + 102, 144, c.v, { size: 12.5, color: c.c });
      });

      setReadout(readout, mode === 'epr_to_ghz'
        ? '<strong>Tight cut bound:</strong> three pairwise EPR pairs around a triangle (cut ranks \\((4,4,4)\\)) can be converted asymptotically into at most \\(2\\) GHZ states—and a simple protocol achieves rate \\(2\\) exactly.'
        : mode === 'ghz_to_epr'
          ? '<strong>Reverse direction is governed by \\(\\omega\\):</strong> building a triangle of 3 EPR pairs from GHZ states requires \\(\\omega\\) GHZ states per triangle asymptotically. Every spectral point gives a lower bound \\(\\log\\Phi(\\langle 2,2,2\\rangle)/\\log\\Phi(\\langle 2\\rangle)\\), and any gap \\(\\omega > 2\\) means the round trip loses entanglement irreversibly.'
          : '<strong>Irreversible \\(W \\leftrightarrow \\text{GHZ}\\) exchange:</strong> although \\(W\\) has exact rank \\(3\\), asymptotically \\(1\\) GHZ builds \\(1\\) copy of \\(W\\) (via degeneration). In reverse, support functionals strictly cap \\(W \\to \\text{GHZ}\\) below \\(1\\).');
    }
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    draw();
  }

  // Randomized MathJax Audit & Falsify Practice Drills
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function genCh02() {
    const kind = pick(['cuts', 'strassen', 'audit']);
    if (kind === 'cuts') {
      const pair = pick([
        { name: '\\langle r \\rangle = \\sum_{i=1}^r \\ket{iii}', r: 3, cuts: '(3,3,3)' },
        { name: '\\langle r \\rangle = \\sum_{i=1}^r \\ket{iii}', r: 4, cuts: '(4,4,4)' },
        { name: '\\langle 2,2,2\\rangle\\text{ (2}\\times\\text{2 matrix triangle)}', r: 2, cuts: '(4,4,4)' },
      ]);
      return {
        prompt: `What are the three bipartition flattening (cut) ranks \\((r_A, r_B, r_C)\\) of the tensor \\(${pair.name}\\)?`,
        hint: `Across each cut separating one party from the other two, count the number of linearly independent slices.`,
        answer: `The three cut ranks are \\(${pair.cuts}\\).`
      };
    }
    if (kind === 'strassen') {
      const m = pick([2, 3, 4]);
      const naive = Math.pow(8, m);
      const stras = Math.pow(7, m);
      return {
        prompt: `By taking the \\(m = ${m}\\)-th tensor power of Strassen’s rank-7 decomposition of \\(\\langle 2,2,2\\rangle\\), how many scalar multiplications are needed for \\(2^${m} \\times 2^${m}\\) matrix multiplication compared to the naive \\(8^${m}\\) algorithm?`,
        hint: `Rank is submultiplicative under tensor powers: \\(R(T^{\\otimes m}) \\le R(T)^m\\).`,
        answer: `Strassen’s power gives \\(7^${m} = ${stras}\\) multiplications versus \\(8^${m} = ${naive}\\) naively (a saving of \\(${naive - stras}\\) multiplications).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A student computes the three flattening ranks of both \\(\\langle 2\\rangle\\) and \\(W\\), obtains \\((2,2,2)\\) for each, and concludes: <em>“Therefore \\(\\langle 2\\rangle\\) and \\(W\\) are locally equivalent under invertible linear maps.”</em> Falsify this claim.`,
      hint: `Compare exact tensor rank \\(R(\\langle 2\\rangle)\\) with \\(R(W)\\).`,
      answer: `<strong>False:</strong> cut ranks are necessary invariants for local equivalence, not sufficient ones. \\(R(\\langle 2\\rangle) = 2\\) whereas \\(R(W) = 3\\), so no finite local linear maps can map \\(\\langle 2\\rangle\\) onto \\(W\\).`
    };
  }

  function genCh05() {
    const kind = pick(['width', 'axioms', 'audit']);
    if (kind === 'width') {
      const a = pick([3, 5, 6]);
      const b = pick([4, 5, 8]);
      const c = pick([5, 6, 10]);
      const w = ((a + b + c) / 2).toFixed(1);
      return {
        prompt: `Three parties sit at the corners of a Euclidean triangle with side lengths \\((a, b, c) = (${a}, ${b}, ${c})\\). What is the mean width (half-perimeter) assigned to a 3-party diagonal bit placed at those vertices?`,
        hint: `For any triangle in the plane, the cut-averaged width equals half the perimeter: \\(\\frac{1}{2}(a+b+c)\\).`,
        answer: `Half-perimeter width is \\(\\tfrac{1}{2}(${a} + ${b} + ${c}) = ${w}\\).`
      };
    }
    if (kind === 'axioms') {
      return {
        prompt: `List the four axioms that define a point \\(\\Phi\\) in Strassen’s asymptotic spectrum of tensors, and state which axiom the geometric cut-rank average violates.`,
        hint: `Check monotonicity under restriction, multiplicativity under \\(\\otimes\\), additivity under \\(\\oplus\\), and normalization on \\(\\langle r\\rangle\\).`,
        answer: `The four axioms are: (1) monotone under restriction, (2) multiplicative under \\(\\otimes\\), (3) additive under \\(\\oplus\\), and (4) normalized (\\(\\Phi(\\langle r\\rangle) = r\\)). The geometric cut average violates <strong>additivity under direct sums \\(\\oplus\\)</strong>.`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> Someone argues: <em>“Tensor rank \\(R(T)\\) is monotone under local restriction, normalized (\\(R(\\langle r\\rangle)=r\\)), and submultiplicative, so \\(R(W)=3\\) proves that asymptotically \\(W\\) costs \\(\\log_2 3\\) diagonal bits per copy.”</em> Identify the error.`,
      hint: `Check whether exact rank \\(R\\) is multiplicative under tensor powers, or compare \\(R(W)\\) with \\(\\underline{R}(W)\\).`,
      answer: `<strong>False:</strong> exact rank is <em>not</em> multiplicative—many copies can share the cancellation cost of border-rank approximations. Because \\(\\underline{R}(W) = 2\\), the asymptotic rank of \\(W\\) is \\(2\\) (costing \\(1\\) diagonal bit per copy, not \\(\\log_2 3\\)).`
    };
  }

  function genCh09() {
    const kind = pick(['square', 'rate', 'audit']);
    if (kind === 'square') {
      const k = pick([4, 5, 6]);
      return {
        prompt: `Place \\(${k}\\) parties at the vertices of a regular \\(${k}\\)-gon with unit side lengths (perimeter \\(${k}\\)). Compare the Euclidean half-perimeter price of a \\(${k}\\)-party GHZ state against the price of \\(${k}\\) boundary EPR wires.`,
        hint: `Each unit edge wire has price \\(1\\); the \\(${k}\\)-party GHZ state has price equal to half the perimeter.`,
        answer: `The \\(${k}\\) boundary EPR wires have total price \\(${k}\\), while the \\(${k}\\)-party GHZ state has half-perimeter price \\(${k}/2 = ${(k / 2).toFixed(1)}\\), capping conversion at \\(${k} / (${k}/2) = 2\\) GHZ states per \\(${k}\\)-gon of EPR pairs.`
      };
    }
    if (kind === 'rate') {
      const n = pick([2, 3, 4]);
      return {
        prompt: `Under a symmetric quantum functional (equal-arm tripod), what values are assigned to a single wire \\(E(n)\\), the diagonal tensor \\(\\langle n\\rangle\\), and the matrix triangle \\(\\langle n,n,n\\rangle\\)?`,
        hint: `On a tripod with equal arms of length \\(1/2\\), each wire spans two arms (total length 1) and the matrix triangle spans 3 wires in log-price 2.`,
        answer: `In multiplicative form: wire \\(= n\\), diagonal \\(\\langle n\\rangle = n\\), and matrix triangle \\(\\langle n,n,n\\rangle = n^2\\) — giving ratio \\(\\log(n^2)/\\log(n) = 2\\) for every \\(n\\).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A claim states: <em>“Because 3 EPR pairs can be converted asymptotically into 2 GHZ states, 2 GHZ states can also be converted asymptotically back into 3 EPR pairs.”</em> Diagnose the flaw.`,
      hint: `Compare the conversion rate \\(\\langle 2,2,2\\rangle \\to \\langle 2\\rangle\\) with the reverse rate \\(\\langle 2\\rangle \\to \\langle 2,2,2\\rangle\\), which equals the matrix-multiplication exponent \\(\\omega\\).`,
      answer: `<strong>False (unless \\(\\omega = 2\\)):</strong> asymptotic SLOCC conversions are not automatically reversible. Converting GHZ states back into a triangle of 3 EPR pairs costs \\(\\omega\\) GHZ states per triangle; if \\(\\omega > 2\\), the round trip strictly loses entanglement.`
    };
  }

  function boot() {
    const l1 = document.getElementById('tg-lab-cutrank');
    if (l1) initLabCutrank(l1);
    const l2 = document.getElementById('tg-lab-prices');
    if (l2) initLabPrices(l2);
    const l3 = document.getElementById('tg-lab-convert');
    if (l3) initLabConvert(l3);

    if (window.QPPractice) {
      const p2 = document.getElementById('tg-practice-ch02');
      if (p2) window.QPPractice.init(p2, genCh02);
      const p5 = document.getElementById('tg-practice-ch05');
      if (p5) window.QPPractice.init(p5, genCh05);
      const p9 = document.getElementById('tg-practice-ch09');
      if (p9) window.QPPractice.init(p9, genCh09);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
