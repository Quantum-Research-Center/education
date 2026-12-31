// Colorful interactive SVG + MathJax animated figures for Quantum Algorithms Chapter 1:
// 1) pipeline: 6-stage quantum algorithm workflow (Input -> Unitary -> Output -> Measure -> Analysis -> Inference)
// 2) kickback: Phase kickback (target |->) vs which-path record (target |0>) interference simulator
// 3) fourier:  Periodic superposition -> Quantum Fourier Transform constructive peaks
// 4) rotation: Two-reflection planar rotation (amplitude amplification & overshoot)
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  // Minimalist interactive left-to-right flowchart tree chapter mind map
  // (matches Quantum Programming's Obsidian-style chapter header graph)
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

    const padX = 6;
    const padY = 12;
    const rootW = 166;
    const rootH = 34;
    const secW = hasTopics ? 278 : 390;
    const secH = 26;
    const topW = 260;
    const topH = 22;
    const colGap = 40;
    const rowGap = 6;
    const secGap = 10;

    const xRoot = padX;
    const xSec = xRoot + rootW + colGap;
    const xTop = xSec + secW + colGap;

    const nodes = [];
    const edges = [];

    let cursorY = padY;
    const secPositions = sections.map((sec) => {
      const nTop = sec.topics.length;
      const blockH = nTop > 0 ? Math.max(secH, nTop * topH + (nTop - 1) * rowGap) : secH;
      const secY = cursorY + (blockH - secH) / 2;
      const topYs = sec.topics.map((_, j) => {
        const totalTopH = nTop * topH + (nTop - 1) * rowGap;
        const startY = cursorY + (blockH - totalTopH) / 2;
        return startY + j * (topH + rowGap);
      });
      cursorY += blockH + secGap;
      return { secY, topYs };
    });

    const totalH = Math.max(120, cursorY - secGap + padY);
    const totalW = hasTopics ? xTop + topW + padX : xSec + secW + padX;
    const rootY = (totalH - rootH) / 2;

    const rootNode = {
      id: 'root',
      kind: 'root',
      label: truncate(rootTitle, 22),
      fullLabel: rootTitle,
      href: '#chapter-top',
      x: xRoot,
      y: rootY,
      w: rootW,
      h: rootH,
      parentId: null,
      children: [],
    };
    nodes.push(rootNode);

    sections.forEach((sec, i) => {
      const { secY, topYs } = secPositions[i];
      const sNode = {
        id: sec.id,
        kind: 'section',
        num: sec.num,
        label: sec.label,
        fullLabel: sec.num ? `${sec.num} ${sec.title}` : sec.title,
        href: sec.href,
        x: xSec,
        y: secY,
        w: secW,
        h: secH,
        parentId: rootNode.id,
        children: [],
      };
      nodes.push(sNode);
      rootNode.children.push(sNode.id);
      edges.push({ source: rootNode, target: sNode });

      sec.topics.forEach((top, j) => {
        const tNode = {
          id: top.id,
          kind: 'topic',
          label: top.label,
          fullLabel: top.title,
          href: top.href,
          x: xTop,
          y: topYs[j],
          w: topW,
          h: topH,
          parentId: sNode.id,
          children: [],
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
      while (cur.parentId) {
        set.add(cur.parentId);
        cur = nodeById.get(cur.parentId);
      }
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
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          jumpTo(n.href);
        }
      });
    });
  });

  const hosts = [...document.querySelectorAll('figure.qa-demo[data-demo]')];
  if (!hosts.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const texCache = new Map();

  // Harmonized scholarly palette matching figures.py in both light and dark themes
  const C = {
    teal: '#2b6e6d',
    blue: '#246593',
    indigo: '#3f5185',
    violet: '#6b4c9a',
    magenta: '#964178',
    amber: '#a64d26',
    coral: '#b43b4e',
    emerald: '#2f7a5a',
    cyan: '#2d6f9e',
  };

  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (parent) parent.appendChild(node);
    return node;
  }

  function svgText(parent, x, y, text, attrs = {}) {
    const t = el('text', { x, y, ...attrs }, parent);
    t.textContent = text;
    return t;
  }

  function waitMathJax() {
    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      return window.MathJax.startup.promise;
    }
    return new Promise((resolve) => {
      let tries = 0;
      const iv = setInterval(() => {
        tries++;
        if ((window.MathJax && typeof window.MathJax.tex2svgPromise === 'function') || tries > 80) {
          clearInterval(iv);
          const p = window.MathJax && window.MathJax.startup && window.MathJax.startup.promise;
          if (p) p.then(resolve, resolve); else resolve();
        }
      }, 50);
    });
  }

  function compileTex(tex) {
    if (texCache.has(tex)) return texCache.get(tex);
    const p = waitMathJax().then(() => {
      if (!window.MathJax || typeof window.MathJax.tex2svgPromise !== 'function') return null;
      return window.MathJax.tex2svgPromise(tex, { display: false }).then((wrapper) => {
        const eq = wrapper.querySelector('svg');
        if (!eq) return null;
        const vb = (eq.getAttribute('viewBox') || '0 0 1000 1000').split(/\s+/).map(Number);
        return { eq, vb };
      }).catch(() => null);
    });
    texCache.set(tex, p);
    return p;
  }

  function svgMath(parent, x, y, tex, { size = 13, anchor = 'middle', color = 'var(--ink)', maxWidth = 0 } = {}) {
    const slot = el('g', { class: 'qa-math-slot' }, parent);
    slot.style.color = color;
    compileTex(tex).then((res) => {
      if (!slot.isConnected) return;
      if (!res) {
        svgText(slot, x, y, tex, { 'text-anchor': anchor, 'font-size': size, fill: color });
        return;
      }
      const [vx, vy, vw, vh] = res.vb;
      const scale = Math.min(size / 1000, maxWidth ? maxWidth / Math.max(1, vw) : Infinity);
      const dx = anchor === 'middle' ? (vw * scale) / 2 : anchor === 'end' ? vw * scale : 0;
      const dy = (vy + vh / 2) * scale;
      const g = el('g', {
        class: 'diagram-math',
        transform: `translate(${(x - dx - vx * scale).toFixed(2)} ${(y - dy).toFixed(2)}) scale(${scale.toFixed(5)})`,
      }, slot);
      g.style.color = color;
      for (const child of res.eq.childNodes) g.appendChild(child.cloneNode(true));
    });
    return slot;
  }

  const readoutState = new WeakMap();
  function setReadout(node, html) {
    if (!node) return;
    node.innerHTML = html;
    let st = readoutState.get(node);
    if (!st) { st = { busy: false, pending: false }; readoutState.set(node, st); }
    if (st.busy) { st.pending = true; return; }
    st.busy = true;
    waitMathJax().then(() => {
      if (!window.MathJax || typeof window.MathJax.typesetPromise !== 'function') {
        st.busy = false;
        return;
      }
      return window.MathJax.typesetPromise([node]);
    }).catch(() => {}).finally(() => {
      st.busy = false;
      if (st.pending) { st.pending = false; setReadout(node, node.innerHTML); }
    });
  }

  function clearSvg(svg, w, h) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.replaceChildren();
  }

  function makeClickable(parent, label, onSelect) {
    const g = el('g', { class: 'qa-clickable', role: 'button', tabindex: '0', 'aria-label': label }, parent);
    g.addEventListener('click', onSelect);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); }
    });
    return g;
  }

  // --- 1. Six-stage quantum algorithm workflow animation (directly clickable stages) ---
  function initPipeline(fig) {
    const W = 720, H = 306;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');

    const stages = [
      { name: 'Input', tex: '\\ket{000}', col: C.teal },
      { name: 'Unitary', tex: 'U', col: C.blue },
      { name: 'Output', tex: '\\ket{\\psi}\\in\\mathbb{C}^8', col: C.indigo },
      { name: 'Measure', tex: 'x\\sim|\\psi_x|^2', col: C.violet },
      { name: 'Analysis', tex: 'R\\text{ shots}', col: C.amber },
      { name: 'Inference', tex: 'x^*=101', col: C.coral },
    ];
    const target = 5;
    const ampsByStage = [
      [1, 0, 0, 0, 0, 0, 0, 0],
      [0.35, -0.35, 0.35, -0.35, 0.35, 0.35, -0.35, 0.35],
      [0.10, -0.08, 0.09, -0.10, 0.08, 0.96, -0.09, 0.10],
      [0, 0, 0, 0, 0, 1, 0, 0],
      [1, 0, 1, 1, 0, 26, 1, 0],
      [1, 0, 1, 1, 0, 26, 1, 0],
    ];
    const descriptions = [
      '<strong>Stage 1 (Input):</strong> initialize \\(3\\) qubits in \\(\\ket{000}\\) — all amplitude sits on \\(000\\).',
      '<strong>Stage 2 (Unitary):</strong> \\(U\\) spreads amplitudes across all \\(8\\) basis states with signed phases.',
      '<strong>Stage 3 (Output):</strong> destructive interference cancels wrong states; \\(\\ket{101}\\) concentrates \\(92\\%\\) probability.',
      '<strong>Stage 4 (Measurement):</strong> one shot collapses \\(\\ket{\\psi}\\) to a single \\(3\\)-bit string (here \\(x=101\\)).',
      '<strong>Stage 5 (Analysis):</strong> repeating \\(R=30\\) fresh runs builds an empirical histogram.',
      '<strong>Stage 6 (Inference):</strong> classical post-processing infers the target answer \\(x^*=101\\) with high confidence.',
    ];

    let stage = 0;

    function draw() {
      clearSvg(svg, W, H);
      const margin = 12, gap = 12, bw = (W - 2 * margin - 5 * gap) / 6, bh = 58, y0 = 34;

      const qx0 = margin, qx1 = margin + 2 * (bw + gap) + bw;
      const cx0 = margin + 3 * (bw + gap), cx1 = margin + 5 * (bw + gap) + bw;
      el('path', { d: `M${qx0} ${y0 - 6}V${y0 - 13}H${qx1}V${y0 - 6}`, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-opacity': 0.7 }, svg);
      svgText(svg, (qx0 + qx1) / 2, y0 - 18, 'Quantum evolution', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: C.blue });
      el('path', { d: `M${cx0} ${y0 - 6}V${y0 - 13}H${cx1}V${y0 - 6}`, fill: 'none', stroke: C.amber, 'stroke-width': 1.5, 'stroke-opacity': 0.8 }, svg);
      svgText(svg, (cx0 + cx1) / 2, y0 - 18, 'Readout & classical inference', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: C.amber });

      stages.forEach((st, i) => {
        const x = margin + i * (bw + gap);
        const active = i === stage;
        const done = i < stage;
        const g = makeClickable(svg, `Stage ${i + 1}: ${st.name}`, () => { stage = i; draw(); });
        g.setAttribute('aria-pressed', String(active));

        if (active) {
          el('rect', {
            x: x - 3, y: y0 - 3, width: bw + 6, height: bh + 6, rx: 9,
            fill: st.col, 'fill-opacity': 0.18,
          }, g);
        }
        el('rect', {
          x, y: y0, width: bw, height: bh, rx: 7,
          fill: st.col,
          'fill-opacity': active ? 0.94 : (done ? 0.16 : 0.08),
          stroke: st.col,
          'stroke-width': active ? 2.2 : 1.5,
          'stroke-opacity': active || done ? 1 : 0.65,
        }, g);

        svgText(g, x + bw / 2, y0 + 21, st.name, {
          'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700,
          fill: active ? '#ffffff' : st.col,
        });
        svgMath(g, x + bw / 2, y0 + 42, st.tex, {
          size: 11.5, color: active ? '#ffffff' : 'var(--ink)', maxWidth: bw - 10,
        });

        if (i < 5) {
          const ax1 = x + bw + 2, ax2 = x + bw + gap - 2, ay = y0 + bh / 2;
          const acol = i < stage ? st.col : 'var(--line-strong, var(--line, #c4d1dc))';
          el('line', { x1: ax1, y1: ay, x2: ax2 - 4, y2: ay, stroke: acol, 'stroke-width': 1.8 }, svg);
          el('polygon', { points: `${ax2},${ay} ${ax2 - 5},${ay - 3.5} ${ax2 - 5},${ay + 3.5}`, fill: acol }, svg);
        }
      });

      const fx = margin + 4 * (bw + gap) + bw / 2;
      const tx = margin + bw / 2;
      const fy = y0 + bh + 18;
      el('path', {
        d: `M${fx} ${y0 + bh + 2}V${fy}H${tx}V${y0 + bh + 6}`,
        fill: 'none', stroke: stage >= 4 ? C.amber : 'var(--muted)',
        'stroke-width': stage >= 4 ? 1.6 : 1.2, 'stroke-dasharray': '5 4', 'stroke-opacity': stage >= 4 ? 0.9 : 0.45,
      }, svg);
      el('polygon', {
        points: `${tx},${y0 + bh + 2} ${tx - 4},${y0 + bh + 8} ${tx + 4},${y0 + bh + 8}`,
        fill: stage >= 4 ? C.amber : 'var(--muted)', 'fill-opacity': stage >= 4 ? 0.9 : 0.45,
      }, svg);
      svgMath(svg, (fx + tx) / 2, fy - 7, 'R\\text{ independent runs (or feedback)}', { size: 11.5, color: stage >= 4 ? C.amber : 'var(--muted)' });

      const baseY = stage <= 2 ? 226 : 262;
      const maxBar = stage <= 2 ? 62 : 94;
      const vals = ampsByStage[stage];
      const maxV = stage >= 4 ? 30 : 1;
      const barW = 50, barGap = 24, startX = (W - (8 * barW + 7 * barGap)) / 2;

      el('rect', {
        x: startX - 20, y: 128, width: W - 2 * (startX - 20), height: 170, rx: 8,
        fill: stages[stage].col, 'fill-opacity': 0.04,
        stroke: stages[stage].col, 'stroke-opacity': 0.22, 'stroke-width': 1,
      }, svg);

      el('line', { x1: startX - 10, y1: baseY, x2: W - startX + 10, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      if (stage <= 2) {
        svgText(svg, startX - 6, 148, 'Signed amplitudes', { 'font-size': 12, 'font-weight': 600, fill: stages[stage].col });
        svgMath(svg, startX + 114, 144, '\\psi_x', { size: 13, anchor: 'start', color: stages[stage].col });
      } else if (stage === 3) {
        svgText(svg, startX - 6, 148, 'Single-shot collapse', { 'font-size': 12, 'font-weight': 600, fill: C.violet });
      } else {
        svgText(svg, startX - 6, 148, 'Empirical histogram', { 'font-size': 12, 'font-weight': 600, fill: stages[stage].col });
        svgMath(svg, startX + 124, 144, '(R=30)', { size: 12, anchor: 'start', color: stages[stage].col });
      }

      vals.forEach((v, i) => {
        const bx = startX + i * (barW + barGap);
        const h = (v / maxV) * maxBar;
        const isTarget = i === target;
        const fill = isTarget
          ? (stage >= 4 ? C.coral : stage === 3 ? C.violet : C.emerald)
          : (v < 0 ? C.magenta : C.cyan);
        el('rect', {
          x: bx, y: h >= 0 ? baseY - h : baseY, width: barW, height: Math.abs(h), rx: 3,
          fill, 'fill-opacity': isTarget ? 0.92 : 0.65,
        }, svg);

        const bits = i.toString(2).padStart(3, '0');
        svgMath(svg, bx + barW / 2, 282, `\\ket{${bits}}`, {
          size: 12, color: isTarget ? fill : 'var(--muted)', maxWidth: barW + 12,
        });

        if (Math.abs(v) > 0.001) {
          const lbl = stage >= 4 ? String(v) : (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2));
          svgText(svg, bx + barW / 2, h >= 0 ? baseY - h - 6 : baseY - h + 13, lbl, {
            'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': isTarget ? 700 : 500,
            'font-family': 'ui-monospace, monospace', fill: isTarget ? fill : 'var(--ink-soft, var(--ink, #272c30))',
          });
        }
      });

      setReadout(readout, descriptions[stage]);
    }
    draw();
  }

  // --- 2. Phase kickback (|->) vs Which-path record (|0>) (live circuit + clickable slices) ---
  function initKickback(fig) {
    const W = 720, H = 348;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const modeSel = fig.querySelector('[data-control="mode"]');
    const fnSel = fig.querySelector('[data-control="fn"]');

    const fns = {
      '00': [0, 0, 'constant (\\(d=0\\))'],
      '01': [0, 1, 'balanced (\\(d=1\\))'],
      '10': [1, 0, 'balanced (\\(d=1\\))'],
      '11': [1, 1, 'constant (\\(d=0\\))'],
    };
    let step = 2;

    function compute() {
      const [f0, f1, desc] = fns[fnSel.value];
      const kick = modeSel.value === 'minus';
      if (kick) {
        const s0 = f0 ? -1 : 1, s1 = f1 ? -1 : 1;
        if (step === 0) return { kick, texLabels: ['\\ket{0}\\ket{-}', '\\ket{1}\\ket{-}'], amps: [0.707, 0.707], p0: 0.5, p1: 0.5, note: 'After initial \\(H\\): uniform superposition \\(\\ket{+}\\ket{-}\\).' };
        if (step === 1) return { kick, texLabels: ['\\ket{0}\\ket{-}', '\\ket{1}\\ket{-}'], amps: [0.707 * s0, 0.707 * s1], p0: 0.5, p1: 0.5, note: `After \\(U_f\\): phase kickback writes signs \\((${s0 > 0 ? '+' : '-'},\\,${s1 > 0 ? '+' : '-'})\\) with target \\(\\ket{-}\\) unchanged.` };
        const a0 = (s0 + s1) / 2, a1 = (s0 - s1) / 2;
        return { kick, texLabels: ['\\ket{0}\\ket{-}', '\\ket{1}\\ket{-}'], amps: [a0, a1], p0: a0 * a0, p1: a1 * a1, note: `After final \\(H\\): interference yields \\(P(0)=${a0 * a0}\\), \\(P(1)=${a1 * a1}\\) — exact readout of ${desc}.` };
      } else {
        if (step === 0) return { kick, texLabels: ['\\ket{00}', '\\ket{01}', '\\ket{10}', '\\ket{11}'], amps: [0.707, 0, 0.707, 0], p0: 0.5, p1: 0.5, note: 'After initial \\(H\\): \\(\\ket{+}\\ket{0}\\).' };
        if (step === 1) {
          const a = [0, 0, 0, 0];
          a[f0] = 0.707; a[2 + f1] = 0.707;
          return { kick, texLabels: ['\\ket{00}', '\\ket{01}', '\\ket{10}', '\\ket{11}'], amps: a, p0: 0.5, p1: 0.5, note: `After \\(U_f\\): target stores \\(\\ket{f(0)}=\\ket{${f0}}\\) and \\(\\ket{f(1)}=\\ket{${f1}}\\) — a which-path record when \\(f\\) is balanced.` };
        }
        const a = [0, 0, 0, 0];
        a[f0] += 0.5; a[2 + f0] += 0.5;
        a[f1] += 0.5; a[2 + f1] -= 0.5;
        const p0 = a[0] * a[0] + a[1] * a[1], p1 = a[2] * a[2] + a[3] * a[3];
        return { kick, texLabels: ['\\ket{00}', '\\ket{01}', '\\ket{10}', '\\ket{11}'], amps: a, p0, p1, note: `After final \\(H\\): \\(P(0)=${p0.toFixed(2)}\\), \\(P(1)=${p1.toFixed(2)}\\)${f0 !== f1 ? ' — orthogonal target records prevent cancellation.' : ' (constant leaves no record).'}` };
      }
    }

    function draw() {
      clearSvg(svg, W, H);
      const st = compute();
      const stepDefs = [
        ['1. Prepare', null, C.teal, 250],
        ['2. Oracle', 'U_f', C.blue, 412],
        ['3. Readout', 'H', C.violet, 544],
      ];

      // Top clickable step pills
      stepDefs.forEach(([txt, tex, col], i) => {
        const x = 18 + i * 164;
        const on = i === step;
        const g = makeClickable(svg, txt, () => { step = i; draw(); });
        g.setAttribute('aria-pressed', String(on));
        el('rect', {
          x, y: 10, width: 152, height: 28, rx: 14,
          fill: col, 'fill-opacity': on ? 0.95 : 0.1,
          stroke: col, 'stroke-width': on ? 1.8 : 1.2,
        }, g);
        if (tex) {
          svgText(g, x + 58, 28, txt, { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: on ? '#ffffff' : col });
          svgMath(g, x + 114, 24, tex, { size: 12, color: on ? '#ffffff' : col });
        } else {
          svgText(g, x + 76, 28, txt, { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: on ? '#ffffff' : col });
        }
      });

      // Middle panel: Live 2-qubit circuit adapting to target |-> vs |0>
      const y1 = 84, y2 = 132, mX = 594;
      const activeCol = stepDefs[step][2];
      el('rect', { x: 18, y: 48, width: 684, height: 106, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.55 }, svg);

      // Quantum wires & top classical double wire after measurement
      el('line', { x1: 94, y1, x2: mX, y2: y1, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.8 }, svg);
      el('line', { x1: 94, y1: y2, x2: 632, y2: y2, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.8 }, svg);
      el('line', { x1: mX + 18, y1: y1 - 2.5, x2: 644, y2: y1 - 2.5, stroke: C.violet, 'stroke-width': 1.5 }, svg);
      el('line', { x1: mX + 18, y1: y1 + 2.5, x2: 644, y2: y1 + 2.5, stroke: C.violet, 'stroke-width': 1.5 }, svg);

      // Input & output labels
      svgMath(svg, 82, y1, '\\ket{0}', { size: 13, anchor: 'end', color: C.teal });
      svgMath(svg, 82, y2, st.kick ? '\\ket{1}' : '\\ket{0}', { size: 13, anchor: 'end', color: st.kick ? C.teal : C.coral });
      svgMath(svg, 654, y1, st.kick ? 'd' : '0/1', { size: 13, anchor: 'start', color: C.violet });
      svgMath(svg, 642, y2, st.kick ? '\\ket{-}' : '\\ket{f(x)}', { size: 12.5, anchor: 'start', color: st.kick ? C.emerald : C.coral });

      // Clickable gate 1: Prepare H (both wires for |-> mode, top wire only for |0> mode)
      const gPrep = makeClickable(svg, 'Step 1: Prepare superposition', () => { step = 0; draw(); });
      el('rect', {
        x: 162, y: y1 - 18, width: 42, height: 36, rx: 5,
        fill: step === 0 ? C.teal : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.teal, 'stroke-width': step === 0 ? 2.2 : 1.7,
      }, gPrep);
      svgMath(gPrep, 183, y1, 'H', { size: 13.5, color: step === 0 ? '#ffffff' : C.teal });
      if (st.kick) {
        el('rect', {
          x: 162, y: y2 - 18, width: 42, height: 36, rx: 5,
          fill: step === 0 ? C.teal : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.teal, 'stroke-width': step === 0 ? 2.2 : 1.7,
        }, gPrep);
        svgMath(gPrep, 183, y2, 'H', { size: 13.5, color: step === 0 ? '#ffffff' : C.teal });
      }

      // Clickable gate 2: Oracle U_f spanning both wires
      const gUf = makeClickable(svg, 'Step 2: Oracle U_f', () => { step = 1; draw(); });
      el('rect', {
        x: 294, y: y1 - 20, width: 78, height: (y2 - y1) + 40, rx: 6,
        fill: step === 1 ? C.blue : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.blue, 'stroke-width': step === 1 ? 2.2 : 1.8,
      }, gUf);
      svgMath(gUf, 333, (y1 + y2) / 2, 'U_f', { size: 15, color: step === 1 ? '#ffffff' : C.blue });

      // Clickable gate 3: Final Hadamard + measurement meter on top wire
      const gRead = makeClickable(svg, 'Step 3: Hadamard readout', () => { step = 2; draw(); });
      el('rect', {
        x: 462, y: y1 - 18, width: 42, height: 36, rx: 5,
        fill: step === 2 ? C.violet : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.violet, 'stroke-width': step === 2 ? 2.2 : 1.7,
      }, gRead);
      svgMath(gRead, 483, y1, 'H', { size: 13.5, color: step === 2 ? '#ffffff' : C.violet });

      el('rect', {
        x: mX - 18, y: y1 - 16, width: 36, height: 32, rx: 5,
        fill: step === 2 ? C.violet : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.violet, 'stroke-width': step === 2 ? 2.2 : 1.7,
      }, gRead);
      el('path', {
        d: `M ${mX - 10} ${y1 + 6} A 10 10 0 0 1 ${mX + 10} ${y1 + 6}`,
        fill: 'none', stroke: step === 2 ? '#ffffff' : C.violet, 'stroke-width': 1.6,
      }, gRead);
      el('line', {
        x1: mX, y1: y1 + 6, x2: mX + 7, y2: y1 - 6,
        stroke: step === 2 ? '#ffffff' : C.violet, 'stroke-width': 1.6, 'stroke-linecap': 'round',
      }, gRead);

      // Active vertical slice line
      const sliceX = stepDefs[step][3];
      el('line', {
        x1: sliceX, y1: 54, x2: sliceX, y2: 150,
        stroke: activeCol, 'stroke-width': 2, 'stroke-dasharray': '5 4',
      }, svg);
      el('circle', { cx: sliceX, cy: 54, r: 4, fill: activeCol }, svg);

      // Lower-left panel: signed amplitude bars
      const baseY = 252, maxH = 60;
      const n = st.texLabels.length, bw = n === 2 ? 76 : 52, gap = n === 2 ? 44 : 24, x0 = 50;
      el('rect', { x: 18, y: 164, width: 416, height: 174, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.2 }, svg);
      el('line', { x1: x0 - 16, y1: baseY, x2: x0 + n * bw + (n - 1) * gap + 16, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);

      st.amps.forEach((a, i) => {
        const bx = x0 + i * (bw + gap);
        const h = a * maxH;
        const col = a >= 0 ? C.emerald : C.coral;
        el('rect', {
          x: bx, y: h >= 0 ? baseY - h : baseY, width: bw, height: Math.abs(h), rx: 3,
          fill: col, 'fill-opacity': 0.85,
        }, svg);
        svgMath(svg, bx + bw / 2, 324, st.texLabels[i], { size: 12.5, color: 'var(--ink)', maxWidth: bw + 18 });
        if (Math.abs(a) > 0.01) {
          svgText(svg, bx + bw / 2, h >= 0 ? baseY - h - 7 : baseY - h + 13, (a > 0 ? '+' : '') + a.toFixed(2), {
            'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, 'font-family': 'ui-monospace, monospace', fill: col,
          });
        }
      });

      // Lower-right panel: readout probabilities
      const rx = 466, ry = 192;
      el('rect', { x: 448, y: 164, width: 254, height: 174, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.22 }, svg);
      svgText(svg, rx, ry - 10, 'Input readout probabilities', { 'font-size': 12, 'font-weight': 600, fill: C.violet });
      [['P(0)', st.p0, C.blue], ['P(1)', st.p1, C.magenta]].forEach(([tex, prob, col], i) => {
        const y = ry + 6 + i * 54;
        el('rect', { x: rx, y, width: 218, height: 22, rx: 5, fill: col, 'fill-opacity': 0.1, stroke: col, 'stroke-opacity': 0.35, 'stroke-width': 1 }, svg);
        if (prob > 0.001) {
          el('rect', { x: rx, y, width: 218 * prob, height: 22, rx: 5, fill: col, 'fill-opacity': 0.88 }, svg);
        }
        svgMath(svg, rx, y + 36, `${tex} = ${(prob * 100).toFixed(0)}\\%`, { size: 12, anchor: 'start', color: col });
      });

      setReadout(readout, st.note);
    }

    modeSel.addEventListener('change', draw);
    fnSel.addEventListener('change', draw);
    draw();
  }

  // --- 3a. Common 4-stage strategy for global-symmetry algorithms ---
  function initSymmetryEngine(fig) {
    const W = 720, H = 274;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const stageBtns = [...fig.querySelectorAll('[data-stage]')];
    const exSel = fig.querySelector('[data-control="sym-ex"]');
    let stage = 0;

    const stages = [
      { title: '1. Superposition', sub: 'Spread over domain', col: C.teal },
      { title: '2. Phase pattern', sub: 'Encode global f', col: C.blue },
      { title: '3. Interference', sub: 'Basis transform', col: C.violet },
      { title: '4. Measure', sub: 'Reveal solution', col: C.emerald },
    ];

    const N = 8;
    const examples = {
      constant: {
        name: 'Constant function (f ≡ 0)',
        transform: 'H⊗3',
        amps: [
          Array(N).fill(0.5),
          Array(N).fill(0.5),
          [1, 0, 0, 0, 0, 0, 0, 0],
          [1, 0, 0, 0, 0, 0, 0, 0],
        ],
        outcomeLabel: 'Measured 000 → Constant',
        notes: [
          '<strong>Stage 1 (Superposition):</strong> spread equal amplitude across all \\(8\\) inputs so the entire domain participates at once.',
          '<strong>Stage 2 (Global phase pattern):</strong> because \\(f\\) is constant, clean phase encoding gives every input the exact same \\(+\\) sign.',
          '<strong>Stage 3 (Interference):</strong> the Hadamard transform combines all \\(8\\) equal signs constructively onto \\(\\ket{000}\\), cancelling every other state.',
          '<strong>Stage 4 (Measure):</strong> measuring returns \\(000\\) with probability \\(1\\), certifying that \\(f\\) is constant.',
        ],
      },
      balanced: {
        name: 'Balanced function (f(x) = x₁)',
        transform: 'H⊗3',
        amps: [
          Array(N).fill(0.5),
          [0.5, 0.5, 0.5, 0.5, -0.5, -0.5, -0.5, -0.5],
          [0, 0, 0, 0, 1, 0, 0, 0],
          [0, 0, 0, 0, 1, 0, 0, 0],
        ],
        outcomeLabel: 'Measured 100 ≠ 000 → Balanced',
        notes: [
          '<strong>Stage 1 (Superposition):</strong> spread equal amplitude across all \\(8\\) inputs so the entire domain participates at once.',
          '<strong>Stage 2 (Global phase pattern):</strong> clean phase encoding gives half the inputs \\(+\\) and half \\(-\\)—the balanced symmetry lives in the signs.',
          '<strong>Stage 3 (Interference):</strong> the Hadamard transform cancels the \\(000\\) amplitude completely (\\(+\\) and \\(-\\) pair off) and concentrates amplitude on \\(\\ket{100}\\).',
          '<strong>Stage 4 (Measure):</strong> measuring returns a nonzero string (\\(100\\)) with certainty, proving \\(f\\) is balanced.',
        ],
      },
      periodic: {
        name: 'Periodic function (period r = 4)',
        transform: 'QFT',
        amps: [
          Array(N).fill(0.5),
          [0.85, 0, 0, 0, 0.85, 0, 0, 0],
          [0.75, 0, 0.75, 0, 0.75, 0, 0.75, 0],
          [0, 0, 1, 0, 0, 0, 0, 0],
        ],
        outcomeLabel: 'Measured k = 2 (multiple of N/r = 2) → reveals r = 4',
        notes: [
          '<strong>Stage 1 (Superposition):</strong> spread equal amplitude across all \\(8\\) inputs so every point of the periodic domain is present.',
          '<strong>Stage 2 (Global pattern):</strong> evaluating the periodic function cleanly leaves amplitude repeating every \\(r=4\\) steps across the register.',
          '<strong>Stage 3 (Interference):</strong> the Quantum Fourier Transform cancels non-resonant frequencies and concentrates \\(100\\%\\) probability onto multiples of \\(N/r=2\\).',
          '<strong>Stage 4 (Measure):</strong> a single measurement lands on a peak (here \\(k=2\\)), directly exposing the hidden period \\(r=4\\).',
        ],
      },
    };

    function draw() {
      clearSvg(svg, W, H);
      const exKey = exSel ? exSel.value : 'periodic';
      const ex = examples[exKey];
      stageBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.stage) === stage)));

      // Top 4-stage strategy strip (clickable)
      const sw = 158, sh = 46, gap = 18, sx0 = 16, sy0 = 10;
      stages.forEach((st, i) => {
        const x = sx0 + i * (sw + gap);
        const on = i === stage;
        const done = i < stage;
        const g = makeClickable(svg, st.title, () => { stage = i; draw(); });
        g.setAttribute('aria-pressed', String(on));
        el('rect', {
          x, y: sy0, width: sw, height: sh, rx: 7,
          fill: st.col, 'fill-opacity': on ? 0.94 : (done ? 0.16 : 0.08),
          stroke: st.col, 'stroke-width': on ? 2 : 1.2,
        }, g);
        svgText(g, x + sw / 2, sy0 + 20, st.title, {
          'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700,
          fill: on ? '#ffffff' : st.col,
        });
        svgText(g, x + sw / 2, sy0 + 37, st.sub, {
          'text-anchor': 'middle', 'font-size': 11.5,
          fill: on ? '#ffffff' : 'var(--muted)',
        });
        if (i < 3) {
          const ax1 = x + sw + 2, ax2 = x + sw + gap - 2, ay = sy0 + sh / 2;
          const ac = i < stage ? st.col : 'var(--line-strong, var(--line, #c4d1dc))';
          el('line', { x1: ax1, y1: ay, x2: ax2 - 5, y2: ay, stroke: ac, 'stroke-width': 1.8 }, svg);
          el('polygon', { points: `${ax2},${ay} ${ax2 - 6},${ay - 4} ${ax2 - 6},${ay + 4}`, fill: ac }, svg);
        }
      });

      // Main visual canvas: state across 8 basis states at the selected stage
      const col = stages[stage].col;
      el('rect', { x: 16, y: 70, width: 688, height: 192, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);
      const headerTxt = stage === 2
        ? `${ex.name} · After ${ex.transform} interference`
        : stage === 3
          ? `${ex.name} · ${ex.outcomeLabel}`
          : `${ex.name} · ${stages[stage].title}`;
      svgText(svg, 360, 94, headerTxt, { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });

      const vals = ex.amps[stage];
      const hasNeg = vals.some(v => v < 0);
      const baseY = hasNeg ? 174 : 220;
      const maxH = hasNeg ? 56 : 102;
      const bw = 54, bgap = 22, startX = 64;

      el('line', { x1: 42, y1: baseY, x2: 678, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      vals.forEach((v, i) => {
        const bx = startX + i * (bw + bgap);
        const h = Math.abs(v) * maxH;
        const isPos = v >= 0;
        const barCol = stage === 3 ? C.emerald : (isPos ? col : C.coral);
        if (h > 0.5) {
          el('rect', {
            x: bx, y: isPos ? baseY - h : baseY, width: bw, height: h, rx: 4,
            fill: barCol, 'fill-opacity': stage >= 2 ? 0.9 : 0.78,
          }, svg);
        }
        if (stage === 1 && exKey !== 'periodic') {
          svgText(svg, bx + bw / 2, isPos ? baseY - h - 7 : baseY + h + 15, isPos ? '+' : '−', {
            'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: barCol,
          });
        }
        const lbl = exKey === 'periodic' ? (stage >= 2 ? `k=${i}` : `x=${i}`) : i.toString(2).padStart(3, '0');
        svgText(svg, bx + bw / 2, hasNeg ? 248 : 242, lbl, {
          'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': Math.abs(v) > 0.6 ? 700 : 400,
          'font-family': 'ui-monospace, monospace', fill: Math.abs(v) > 0.6 ? barCol : 'var(--muted)',
        });
      });

      setReadout(readout, ex.notes[stage]);
    }

    stageBtns.forEach(b => b.addEventListener('click', () => { stage = Number(b.dataset.stage); draw(); }));
    if (exSel) exSel.addEventListener('change', draw);
    draw();
  }

  // --- 3. Periodic superposition -> QFT constructive peaks ---
  function initFourier(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const periodSel = fig.querySelector('[data-control="period"]');
    const toggleBtn = fig.querySelector('[data-action="toggle"]');

    const N = 16;
    let isQft = true;

    function build() {
      clearSvg(svg, W, H);
      const r = Number(periodSel.value);
      const stepK = N / r;
      const bw = 28, gap = 13, startX = (W - (N * bw + (N - 1) * gap)) / 2;
      const baseY = 180, maxH = 114;
      const accent = isQft ? C.violet : C.cyan;

      el('rect', { x: 14, y: 8, width: W - 28, height: H - 16, rx: 8, fill: accent, 'fill-opacity': 0.04, stroke: accent, 'stroke-opacity': 0.22 }, svg);

      if (!isQft) {
        svgText(svg, startX, 32, 'Before QFT: periodic superposition', { 'font-size': 12.5, 'font-weight': 600, fill: C.cyan });
        svgMath(svg, startX + 225, 28, `(r=${r},\\; N=16)`, { size: 12.5, anchor: 'start', color: C.teal });
      } else {
        svgText(svg, startX, 32, 'After QFT: constructive peaks at multiples of', { 'font-size': 12.5, 'font-weight': 600, fill: C.violet });
        svgMath(svg, startX + 286, 28, `N/r = ${stepK}`, { size: 12.5, anchor: 'start', color: C.magenta });
      }

      el('line', { x1: startX - 10, y1: baseY, x2: W - startX + 10, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);

      for (let i = 0; i < N; i++) {
        const isPeak = isQft ? (i % stepK === 0) : (i % r === 0);
        const amp = isQft ? (isPeak ? Math.sqrt(1 / r) : 0) : (isPeak ? Math.sqrt(r / N) : 0);
        const prob = amp * amp;
        const h = Math.min(maxH, prob * maxH * (r === 2 ? 1.8 : r === 4 ? 3.2 : 5.2));
        const bx = startX + i * (bw + gap);

        if (isPeak) {
          el('rect', { x: bx - 3, y: baseY - maxH - 4, width: bw + 6, height: maxH + 4, rx: 4, fill: accent, 'fill-opacity': 0.08 }, svg);
        }
        const barCol = isQft ? (i === 0 ? C.violet : C.magenta) : C.cyan;
        const rect = el('rect', {
          x: bx, y: baseY - h, width: bw, height: h, rx: 3,
          fill: barCol, 'fill-opacity': isPeak ? 0.9 : 0.2,
        }, svg);
        rect.style.transition = reduced.matches ? 'none' : 'y 320ms ease, height 320ms ease, fill 220ms ease';

        svgText(svg, bx + bw / 2, baseY + 16, String(i), {
          'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': isPeak ? 700 : 400,
          'font-family': 'ui-monospace, monospace', fill: isPeak ? barCol : 'var(--muted)',
        });
      }
      svgMath(svg, W / 2, baseY + 38, isQft ? '\\text{Frequency index } k' : '\\text{Input basis index } x', { size: 12, color: accent });

      const peaks = Array.from({ length: r }, (_, j) => j * stepK).join(',\\,');
      const inputs = Array.from({ length: stepK }, (_, j) => j * r).join(',\\,');
      setReadout(readout, isQft
        ? `QFT concentrates \\(100\\%\\) probability onto \\(k\\in\\{${peaks}\\}\\) (spacing \\(N/r=${stepK}\\)), revealing \\(r=${r}\\).`
        : `Period \\(r=${r}\\): uniform amplitude sits on \\(x\\in\\{${inputs}\\}\\).`);
    }

    toggleBtn.setAttribute('aria-pressed', String(isQft));
    toggleBtn.addEventListener('click', () => {
      isQft = !isQft;
      toggleBtn.textContent = isQft ? 'Show before QFT' : 'Apply QFT →';
      toggleBtn.setAttribute('aria-pressed', String(isQft));
      build();
    });
    periodSel.addEventListener('change', build);
    build();
  }

  // --- 4. Two-reflection planar rotation (Amplitude Amplification) ---
  function initRotation(fig) {
    const W = 720, H = 252;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const probSel = fig.querySelector('[data-control="prob"]');
    let k = 0;

    function draw() {
      clearSvg(svg, W, H);
      const prob0 = Number(probSel.value);
      const theta = Math.asin(Math.sqrt(prob0));
      const optK = Math.max(1, Math.round(Math.PI / (4 * theta) - 0.5));
      const angle = (2 * k + 1) * theta;
      const succ = Math.sin(angle) ** 2;

      const cx = 134, cy = 204, R = 146;
      // Soft tinted quadrant backdrop
      el('path', {
        d: `M ${cx} ${cy} L ${cx + R} ${cy} A ${R} ${R} 0 0 0 ${cx} ${cy - R} Z`,
        fill: C.blue, 'fill-opacity': 0.06,
      }, svg);
      el('path', {
        d: `M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`,
        fill: 'none', stroke: C.blue, 'stroke-opacity': 0.4, 'stroke-width': 1.4,
      }, svg);
      el('line', { x1: cx - 16, y1: cy, x2: cx + R + 22, y2: cy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
      el('line', { x1: cx, y1: cy + 16, x2: cx, y2: cy - R - 20, stroke: C.emerald, 'stroke-width': 1.5 }, svg);

      svgMath(svg, cx + R + 28, cy, '\\ket{\\text{bad}}', { size: 12.5, anchor: 'start', color: 'var(--muted)' });
      svgMath(svg, cx, cy - R - 32, '\\ket{\\text{good}}', { size: 12.5, anchor: 'middle', color: C.emerald });

      // Initial state |s> dashed coral reference
      el('line', {
        x1: cx, y1: cy, x2: cx + Math.cos(theta) * R, y2: cy - Math.sin(theta) * R,
        stroke: C.amber, 'stroke-width': 1.5, 'stroke-dasharray': '4 4',
      }, svg);

      for (let j = 0; j < k; j++) {
        const aj = (2 * j + 1) * theta;
        el('line', {
          x1: cx, y1: cy, x2: cx + Math.cos(aj) * R, y2: cy - Math.sin(aj) * R,
          stroke: C.violet, 'stroke-opacity': 0.28, 'stroke-width': 1.3,
        }, svg);
      }

      const vx = cx + Math.cos(angle) * R, vy = cy - Math.sin(angle) * R;
      const vcol = k > optK ? C.coral : (succ > 0.85 ? C.emerald : C.blue);
      el('line', { x1: cx, y1: cy, x2: vx, y2: vy, stroke: vcol, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      el('circle', { cx: vx, cy: vy, r: 9, fill: vcol, 'fill-opacity': 0.2 }, svg);
      el('circle', { cx: vx, cy: vy, r: 5, fill: vcol }, svg);

      // Right: shaded success probability curve
      const rx = 382, ry = 204, rw = 304, rh = 136;
      const maxK = Math.max(8, optK * 2 + 1);
      el('rect', { x: rx - 14, y: ry - rh - 34, width: rw + 28, height: rh + 66, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.2 }, svg);
      el('path', { d: `M ${rx} ${ry - rh} V ${ry} H ${rx + rw}`, fill: 'none', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.1 }, svg);
      svgText(svg, rx, ry - rh - 14, 'Success probability', { 'font-size': 12, 'font-weight': 600, fill: C.violet });
      svgMath(svg, rx + 124, ry - rh - 18, '\\sin^2\\big((2k+1)\\theta\\big)', { size: 12.5, anchor: 'start', color: C.violet });

      const pts = [];
      for (let j = 0; j <= maxK; j++) {
        const px = rx + (j / maxK) * rw;
        const py = ry - (Math.sin((2 * j + 1) * theta) ** 2) * rh;
        pts.push(`${j === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      el('path', { d: `${pts.join(' ')} L ${rx + rw} ${ry} L ${rx} ${ry} Z`, fill: C.blue, 'fill-opacity': 0.1 }, svg);
      el('path', { d: pts.join(' '), fill: 'none', stroke: C.blue, 'stroke-width': 2.2 }, svg);

      // Optimal k* vertical guide
      const ox = rx + (optK / maxK) * rw;
      el('line', { x1: ox, y1: ry - rh, x2: ox, y2: ry, stroke: C.emerald, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);

      // Clickable step dots along the curve (k = 0..maxK)
      for (let j = 0; j <= maxK; j++) {
        const px = rx + (j / maxK) * rw;
        const py = ry - (Math.sin((2 * j + 1) * theta) ** 2) * rh;
        const isCur = j === k;
        const g = makeClickable(svg, `Iteration k = ${j}`, () => { k = j; draw(); });
        g.setAttribute('aria-pressed', String(isCur));
        el('circle', { cx: px, cy: py, r: 12, fill: 'transparent' }, g);
        if (isCur) {
          el('circle', { cx: px, cy: py, r: 9.5, fill: vcol, 'fill-opacity': 0.22 }, g);
        }
        el('circle', {
          class: 'qa-pt', cx: px, cy: py, r: isCur ? 5.8 : 4,
          fill: isCur ? vcol : (j === optK ? C.emerald : C.blue),
          stroke: '#ffffff', 'stroke-width': 1.3,
        }, g);
      }

      svgMath(svg, rx, ry + 18, 'k=0', { size: 11, color: 'var(--muted)' });
      svgMath(svg, ox, ry + 18, `k^*\\approx ${optK}`, { size: 11, color: C.emerald });
      svgMath(svg, rx + rw, ry + 18, `k=${maxK}`, { size: 11, color: 'var(--muted)' });

      setReadout(readout, `\\(p=1/${Math.round(1 / prob0)}\\) (\\(\\theta=${(theta * 180 / Math.PI).toFixed(1)}^\\circ\\)) · step \\(k=${k}\\) · success \\(=${(succ * 100).toFixed(1)}\\%\\) (optimal \\(k^*=${optK}\\)${k > optK ? ' — overshooting!' : ''}).`);
    }

    probSel.addEventListener('change', () => { k = 0; draw(); });
    draw();
  }

  // --- 5. Interactive visual of the 5 computational task output types ---
  function initTasks(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const btns = [...fig.querySelectorAll('[data-task]')];

    const marked = new Set([2, 5, 6]); // 3 of 8 items marked (p = 3/8 = 0.375)
    const meta = {
      decision: {
        col: C.blue,
        title: 'Decision problem',
        note: '<strong>Decision problem:</strong> given an instance (here \\(f:\\{0,1\\}^n\\to\\{0,1\\}\\)) and a yes/no property, output one bit \\(b\\in\\{0,1\\}\\) answering whether the property holds (e.g., \\(\\exists x:\\,f(x)=1\\)), correct with probability \\(\\ge 1-\\delta\\).',
      },
      search: {
        col: C.emerald,
        title: 'Search problem',
        note: '<strong>Search problem:</strong> given a checkable condition \\(f(x)=1\\), output a valid witness \\(x^*\\in\\{0,1\\}^n\\) satisfying \\(f(x^*)=1\\)—or report that none exists—with probability \\(\\ge 1-\\delta\\).',
      },
      estimation: {
        col: C.amber,
        title: 'Estimation problem',
        note: '<strong>Estimation problem:</strong> given a target real quantity \\(p\\) (here \\(p=2^{-n}\\sum_x f(x)=3/8\\)), tolerance \\(\\epsilon&gt;0\\), and failure bound \\(\\delta\\), output a number \\(\\tilde{p}\\) with \\(|\\tilde{p}-p|\\le\\epsilon\\) with probability \\(\\ge 1-\\delta\\).',
      },
      sampling: {
        col: C.violet,
        title: 'Sampling problem',
        note: '<strong>Sampling problem:</strong> given a target distribution \\(q(x)\\) over \\(\\{0,1\\}^n\\) (here uniform on marked inputs), output a random string \\(x\\) from a distribution \\(\\tilde{q}\\) satisfying \\(\\tfrac{1}{2}\\sum_x|\\tilde{q}(x)-q(x)|\\le\\epsilon\\).',
      },
      state: {
        col: C.indigo,
        title: 'Quantum state preparation',
        note: '<strong>Quantum state preparation:</strong> prepare a register in a state \\(\\ket{\\tilde{v}}\\) close to a target \\(\\ket{v}=\\sum_x v_x\\ket{x}\\) (\\(\\|\\ket{\\tilde{v}}-\\ket{v}\\|\\le\\epsilon\\)) for input to a subsequent unitary \\(U_2\\)—not a classical printout of its \\(2^n\\) amplitudes.',
      },
    };

    let current = 'decision';

    function draw() {
      clearSvg(svg, W, H);
      const m = meta[current];
      const col = m.col;

      // Left panel: shared 8-element domain {000..111} with 3 marked items (010, 101, 110)
      el('rect', { x: 14, y: 12, width: 252, height: 212, rx: 8, fill: C.teal, 'fill-opacity': 0.04, stroke: C.teal, 'stroke-opacity': 0.25 }, svg);
      svgText(svg, 28, 34, 'Same 8-input domain', { 'font-size': 12, 'font-weight': 700, fill: C.teal });
      svgMath(svg, 174, 30, 'f(x)\\in\\{0,1\\}', { size: 11.5, anchor: 'start', color: 'var(--muted)' });

      for (let i = 0; i < 8; i++) {
        const row = Math.floor(i / 2), cIdx = i % 2;
        const bx = 28 + cIdx * 116, by = 48 + row * 40;
        const isM = marked.has(i);
        const isPick = current === 'search' && i === 5;
        el('rect', {
          x: bx, y: by, width: 104, height: 30, rx: 6,
          fill: isPick ? C.emerald : (isM ? C.emerald : 'var(--paper)'),
          'fill-opacity': isPick ? 0.92 : (isM ? 0.16 : 1),
          stroke: isM ? C.emerald : 'var(--line-strong, var(--line, #c4d1dc))',
          'stroke-width': isPick ? 2.2 : 1.2,
        }, svg);
        const bits = i.toString(2).padStart(3, '0');
        svgText(svg, bx + 32, by + 19, bits, {
          'text-anchor': 'middle', 'font-size': 12, 'font-weight': isM ? 700 : 500,
          'font-family': 'ui-monospace, monospace', fill: isPick ? '#ffffff' : (isM ? C.emerald : 'var(--muted)'),
        });
        svgMath(svg, bx + 78, by + 15, isM ? '1' : '0', {
          size: 11.5, color: isPick ? '#ffffff' : (isM ? C.emerald : 'var(--muted)'),
        });
      }

      // Connecting arrow from domain to output panel
      el('line', { x1: 272, y1: 118, x2: 318, y2: 118, stroke: col, 'stroke-width': 2.2 }, svg);
      el('polygon', { points: '324,118 315,113 315,123', fill: col }, svg);

      // Right panel: visual meaning of the selected output type
      const rx = 330, rw = 376;
      el('rect', { x: rx, y: 12, width: rw, height: 212, rx: 8, fill: col, 'fill-opacity': 0.05, stroke: col, 'stroke-opacity': 0.3 }, svg);
      svgText(svg, rx + 16, 34, m.title, { 'font-size': 13, 'font-weight': 700, fill: col });

      if (current === 'decision') {
        // Funnel lines from left edge into one glowing YES/NO bit badge
        [68, 102, 136, 170].forEach(y => {
          el('path', { d: `M ${rx + 18} ${y} C ${rx + 90} ${y} ${rx + 100} 118 ${rx + 152} 118`, fill: 'none', stroke: col, 'stroke-opacity': 0.35, 'stroke-width': 1.6 }, svg);
        });
        el('circle', { cx: rx + 210, cy: 118, r: 46, fill: col, 'fill-opacity': 0.14 }, svg);
        el('circle', { cx: rx + 210, cy: 118, r: 36, fill: col }, svg);
        svgText(svg, rx + 210, 114, 'YES', { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#ffffff' });
        svgMath(svg, rx + 210, 132, '1\\text{ bit}', { size: 11, color: '#ffffff' });
        svgMath(svg, rx + 210, 186, '\\Pr[\\text{correct}]\\ge 1-\\delta', { size: 12.5, color: col });
      } else if (current === 'search') {
        // Witness card + verification badge
        el('rect', { x: rx + 30, y: 74, width: 136, height: 74, rx: 10, fill: C.emerald, 'fill-opacity': 0.14, stroke: C.emerald, 'stroke-width': 2 }, svg);
        svgText(svg, rx + 98, 98, 'Witness output', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: C.emerald });
        svgMath(svg, rx + 98, 124, 'x^* = 101', { size: 15, color: 'var(--ink)' });

        el('line', { x1: rx + 172, y1: 111, x2: rx + 214, y2: 111, stroke: C.emerald, 'stroke-width': 2 }, svg);
        el('polygon', { points: `${rx + 220},111 ${rx + 212},106 ${rx + 212},116`, fill: C.emerald }, svg);

        el('rect', { x: rx + 226, y: 74, width: 124, height: 74, rx: 10, fill: C.emerald }, svg);
        svgText(svg, rx + 288, 98, '1-query check', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: '#ffffff' });
        svgMath(svg, rx + 288, 124, 'f(101)=1\\;\\checkmark', { size: 13, color: '#ffffff' });
        svgText(svg, rx + 188, 184, 'Any marked item succeeds; false outputs are caught immediately.', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
      } else if (current === 'estimation') {
        // Number line [0, 1] with true p = 0.375, tolerance band [p-eps, p+eps], and estimate p-tilde
        const lx = rx + 30, lw = 316, ly = 122;
        el('line', { x1: lx, y1: ly, x2: lx + lw, y2: ly, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 2 }, svg);
        [0, 0.25, 0.5, 0.75, 1].forEach(v => {
          const x = lx + v * lw;
          el('line', { x1: x, y1: ly - 5, x2: x, y2: ly + 5, stroke: 'var(--muted)', 'stroke-width': 1.2 }, svg);
          svgText(svg, x, ly + 22, v.toFixed(2), { 'text-anchor': 'middle', 'font-size': 11.5, 'font-family': 'ui-monospace, monospace', fill: 'var(--muted)' });
        });
        const px = lx + 0.375 * lw, epsW = 0.10 * lw;
        el('rect', { x: px - epsW, y: ly - 22, width: 2 * epsW, height: 44, rx: 6, fill: C.amber, 'fill-opacity': 0.2, stroke: C.amber, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, svg);
        el('line', { x1: px, y1: ly - 26, x2: px, y2: ly + 26, stroke: C.emerald, 'stroke-width': 2.2 }, svg);
        svgMath(svg, px, ly - 38, 'p = 3/8', { size: 12, color: C.emerald });
        const estX = lx + 0.415 * lw;
        el('circle', { cx: estX, cy: ly, r: 6.5, fill: C.amber }, svg);
        svgMath(svg, estX + 34, ly - 38, '\\tilde{p}', { size: 13, color: C.amber });
        svgMath(svg, rx + rw / 2, 188, '|\\tilde{p}-p|\\le\\epsilon\\quad(\\text{prob. }\\ge 1-\\delta)', { size: 12, color: C.amber });
      } else if (current === 'sampling') {
        // Target distribution q(x) bars + stochastic sample drops
        const sx = rx + 26, bw = 32, gap = 10, baseY = 174;
        const probs = [0.02, 0.02, 0.30, 0.02, 0.02, 0.31, 0.29, 0.02];
        const drops = [2, 5, 6, 5, 2, 6, 5];
        el('line', { x1: sx - 6, y1: baseY, x2: rx + rw - 18, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
        probs.forEach((pr, i) => {
          const x = sx + i * (bw + gap), h = pr * 320;
          const isM = marked.has(i);
          el('rect', { x, y: baseY - h, width: bw, height: h, rx: 3, fill: isM ? C.violet : 'var(--muted)', 'fill-opacity': isM ? 0.78 : 0.25 }, svg);
          svgText(svg, x + bw / 2, baseY + 15, i.toString(2).padStart(3, '0'), { 'text-anchor': 'middle', 'font-size': 11.5, 'font-family': 'ui-monospace, monospace', fill: isM ? C.violet : 'var(--muted)' });
        });
        drops.forEach((idx, j) => {
          const x = sx + idx * (bw + gap) + bw / 2 + ((j % 3) - 1) * 7;
          const y = baseY - 22 - (j % 3) * 20;
          el('circle', { cx: x, cy: y, r: 4, fill: C.magenta, stroke: '#ffffff', 'stroke-width': 1 }, svg);
        });
        svgMath(svg, rx + rw / 2, 206, '\\text{Draws } x\\sim q(x)\\text{ (judged by distribution)}', { size: 11.5, color: C.violet });
      } else {
        // Quantum state amplitude vector flowing directly into next unitary U_2
        const sx = rx + 24, baseY = 136;
        const amps = [0.18, -0.15, 0.52, -0.14, 0.16, 0.56, -0.52, 0.14];
        el('line', { x1: sx - 4, y1: baseY, x2: sx + 196, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
        amps.forEach((a, i) => {
          const x = sx + i * 24, h = a * 82;
          el('rect', { x, y: h >= 0 ? baseY - h : baseY, width: 16, height: Math.abs(h), rx: 2, fill: a >= 0 ? C.indigo : C.magenta, 'fill-opacity': 0.85 }, svg);
        });
        svgMath(svg, sx + 96, 68, '\\ket{v}=\\sum_x v_x\\ket{x}', { size: 12.5, color: C.indigo });
        el('line', { x1: sx + 204, y1: 122, x2: sx + 244, y2: 122, stroke: C.indigo, 'stroke-width': 2 }, svg);
        el('polygon', { points: `${sx + 250},122 ${sx + 242},117 ${sx + 242},127`, fill: C.indigo }, svg);
        el('rect', { x: sx + 254, y: 92, width: 82, height: 60, rx: 8, fill: C.indigo }, svg);
        svgMath(svg, sx + 295, 114, 'U_2', { size: 15, color: '#ffffff' });
        svgText(svg, sx + 295, 138, 'next stage', { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#ffffff' });
        svgMath(svg, rx + rw / 2, 200, '\\text{Reading all } 2^n \\text{ entries costs } \\Omega(2^n)', { size: 11.5, color: C.coral });
      }

      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.task === current)));
      setReadout(readout, m.note);
    }

    btns.forEach(b => b.addEventListener('click', () => { current = b.dataset.task; draw(); }));
    draw();
  }

  // --- 1b. Quantum parallelism & bit oracle (live circuit + clickable slices) ---
  function initParallelism(fig) {
    const W = 720, H = 348;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const fnSel = fig.querySelector('[data-control="pfn"]');

    const fns = {
      xor: { vals: [0, 1, 1, 0], tex: 'f(x_1x_2)=x_1\\oplus x_2' },
      and: { vals: [0, 0, 0, 1], tex: 'f(x_1x_2)=x_1\\land x_2' },
      first: { vals: [0, 0, 1, 1], tex: 'f(x_1x_2)=x_1' },
    };
    const steps = [
      ['1. Input', '\\ket{00}\\ket{0}', C.teal, 134],
      ['2. Superpose', 'H^{\\otimes 2}', C.blue, 294],
      ['3. Oracle', 'U_f', C.emerald, 466],
      ['4. Measure', '(x,f(x))', C.violet, 622],
    ];
    let step = 2;

    function draw() {
      clearSvg(svg, W, H);
      const fn = fns[fnSel.value];
      const activeCol = steps[step][2];

      // Top clickable step pills
      steps.forEach(([txt, tex, col], i) => {
        const x = 16 + i * 174;
        const on = i === step;
        const g = makeClickable(svg, txt, () => { step = i; draw(); });
        g.setAttribute('aria-pressed', String(on));
        el('rect', {
          x, y: 10, width: 162, height: 30, rx: 15,
          fill: col, 'fill-opacity': on ? 0.94 : 0.1,
          stroke: col, 'stroke-width': on ? 1.8 : 1.2,
        }, g);
        svgText(g, x + 52, 29, txt, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: on ? '#ffffff' : col });
        svgMath(g, x + 122, 25, tex, { size: 11, color: on ? '#ffffff' : col, maxWidth: 66 });
      });

      // Middle panel: Quantum circuit diagram with live vertical slice indicator
      const y1 = 84, y2 = 132;
      el('rect', { x: 16, y: 50, width: 688, height: 106, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.55 }, svg);

      // Quantum wires (left of meters) and classical double wires (right of meters)
      const mX = 548;
      el('line', { x1: 96, y1, x2: mX, y2: y1, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.8 }, svg);
      el('line', { x1: 96, y1: y2, x2: mX, y2: y2, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.8 }, svg);
      // 2-qubit register slash on top wire
      el('line', { x1: 112, y1: y1 + 7, x2: 122, y2: y1 - 7, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.5 }, svg);
      svgText(svg, 124, y1 - 8, '2', { 'font-size': 11.5, 'font-weight': 600, fill: 'var(--muted)' });
      // Classical double wires after measurement
      [y1, y2].forEach(y => {
        el('line', { x1: mX + 18, y1: y - 2.5, x2: 644, y2: y - 2.5, stroke: C.violet, 'stroke-width': 1.5 }, svg);
        el('line', { x1: mX + 18, y1: y + 2.5, x2: 644, y2: y + 2.5, stroke: C.violet, 'stroke-width': 1.5 }, svg);
      });

      // Input and output wire labels
      svgMath(svg, 84, y1, '\\ket{00}', { size: 13, anchor: 'end', color: C.teal });
      svgMath(svg, 84, y2, '\\ket{0}', { size: 13, anchor: 'end', color: C.teal });
      svgMath(svg, 654, y1, 'x', { size: 13, anchor: 'start', color: C.violet });
      svgMath(svg, 654, y2, 'f(x)', { size: 13, anchor: 'start', color: C.violet });

      // Clickable gate 1: H^{\otimes 2}
      const gH = makeClickable(svg, 'Superpose: Hadamard layer', () => { step = 1; draw(); });
      el('rect', {
        x: 186, y: y1 - 20, width: 64, height: 40, rx: 5,
        fill: step === 1 ? C.blue : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.blue, 'stroke-width': step === 1 ? 2.2 : 1.7,
      }, gH);
      svgMath(gH, 218, y1, 'H^{\\otimes 2}', { size: 13, color: step === 1 ? '#ffffff' : C.blue });

      // Clickable gate 2: Oracle U_f spanning both wires
      const gU = makeClickable(svg, 'Oracle U_f', () => { step = 2; draw(); });
      el('rect', {
        x: 344, y: y1 - 20, width: 82, height: (y2 - y1) + 40, rx: 6,
        fill: step === 2 ? C.emerald : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.emerald, 'stroke-width': step === 2 ? 2.2 : 1.8,
      }, gU);
      svgMath(gU, 385, (y1 + y2) / 2, 'U_f', { size: 15, color: step === 2 ? '#ffffff' : C.emerald });

      // Clickable gate 3: Measurement meters on both wires
      const gM = makeClickable(svg, 'Measure both registers', () => { step = 3; draw(); });
      [y1, y2].forEach(y => {
        el('rect', {
          x: mX - 18, y: y - 16, width: 36, height: 32, rx: 5,
          fill: step === 3 ? C.violet : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.violet, 'stroke-width': step === 3 ? 2.2 : 1.7,
        }, gM);
        el('path', {
          d: `M ${mX - 10} ${y + 6} A 10 10 0 0 1 ${mX + 10} ${y + 6}`,
          fill: 'none', stroke: step === 3 ? '#ffffff' : C.violet, 'stroke-width': 1.6,
        }, gM);
        el('line', {
          x1: mX, y1: y + 6, x2: mX + 7, y2: y - 6,
          stroke: step === 3 ? '#ffffff' : C.violet, 'stroke-width': 1.6, 'stroke-linecap': 'round',
        }, gM);
      });

      // Active vertical slice marker across the circuit
      const sliceX = steps[step][3];
      el('line', {
        x1: sliceX, y1: 56, x2: sliceX, y2: 152,
        stroke: activeCol, 'stroke-width': 2, 'stroke-dasharray': '5 4',
      }, svg);
      el('circle', { cx: sliceX, cy: 56, r: 4, fill: activeCol }, svg);

      // Lower panel: four input-output branches |x>|y>
      el('rect', { x: 16, y: 168, width: 688, height: 170, rx: 8, fill: activeCol, 'fill-opacity': 0.04, stroke: activeCol, 'stroke-opacity': 0.22 }, svg);
      const startX = 56, bw = 132, gap = 26, baseY = 294, maxH = 88;
      el('line', { x1: 36, y1: baseY, x2: 684, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);

      const picked = 2;
      for (let i = 0; i < 4; i++) {
        const bits = i.toString(2).padStart(2, '0');
        const fx = fn.vals[i];
        const bx = startX + i * (bw + gap);
        let amp = 0, targetBit = 0, bCol = C.cyan;
        if (step === 0) { amp = i === 0 ? 1 : 0; targetBit = 0; bCol = C.teal; }
        else if (step === 1) { amp = 0.5; targetBit = 0; bCol = C.blue; }
        else if (step === 2) { amp = 0.5; targetBit = fx; bCol = fx ? C.emerald : C.cyan; }
        else { amp = i === picked ? 1 : 0; targetBit = fx; bCol = i === picked ? C.violet : 'var(--muted)'; }

        const h = amp * maxH;
        el('rect', {
          x: bx + 26, y: baseY - h, width: bw - 52, height: h, rx: 4,
          fill: bCol, 'fill-opacity': amp > 0 ? 0.88 : 0.15,
        }, svg);

        if (amp > 0) {
          svgMath(svg, bx + bw / 2, baseY - h - 12, step === 3 ? '\\text{collapsed}' : (amp === 1 ? '1' : '\\tfrac{1}{2}'), {
            size: 11.5, color: bCol,
          });
        }
        svgMath(svg, bx + bw / 2, 318, `\\ket{${bits}}\\ket{${targetBit}}`, {
          size: 12.5, color: amp > 0 ? (step === 2 && fx ? C.emerald : 'var(--ink)') : 'var(--muted)',
        });
      }

      const notes = [
        `<strong>1. Input:</strong> register starts in \\(\\ket{00}\\ket{0}\\) with \\(${fn.tex}\\).`,
        '<strong>2. Superpose:</strong> \\(H^{\\otimes 2}\\) spreads amplitude uniformly across all \\(4\\) inputs \\(\\tfrac{1}{2}\\sum_x\\ket{x}\\ket{0}\\).',
        `<strong>3. Oracle \\(U_f\\):</strong> one coherent query evaluates all \\(4\\) outputs simultaneously: \\(\\tfrac{1}{2}\\sum_x\\ket{x}\\ket{f(x)}\\) (green bars mark \\(f(x)=1\\)).`,
        `<strong>4. Measure:</strong> one measurement collapses the state to a single random pair (here \\((10,${fn.vals[picked]})\\), probability \\(1/4\\)) — parallelism alone reveals only one value.`,
      ];
      setReadout(readout, notes[step]);
    }

    fnSel.addEventListener('change', draw);
    draw();
  }

  // --- 2b. Controlled unitary & eigenphase readout (live circuit + clickable slices & eigenphases) ---
  function initCtrlU(fig) {
    const W = 720, H = 362;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');

    const phases = [
      { val: 0, tex: '\\phi=0', col: C.blue },
      { val: Math.PI / 2, tex: '\\phi=\\tfrac{\\pi}{2}', col: C.teal },
      { val: Math.PI, tex: '\\phi=\\pi', col: C.magenta },
      { val: 3 * Math.PI / 2, tex: '\\phi=\\tfrac{3\\pi}{2}', col: C.amber },
    ];
    const steps = [
      ['1. Input', '\\ket{0}\\ket{u}', C.teal, 128],
      ['2. Hadamard', 'H', C.blue, 254],
      ['3. Controlled', '\\text{c-}U', C.indigo, 412],
      ['4. Readout', 'H', C.violet, 548],
    ];
    let step = 3, pIdx = 2;

    function draw() {
      clearSvg(svg, W, H);
      const ph = phases[pIdx];
      const phi = ph.val;
      const activeCol = steps[step][2];

      // Top clickable circuit steps
      steps.forEach(([txt, tex, col], i) => {
        const x = 16 + i * 174;
        const on = i === step;
        const g = makeClickable(svg, txt, () => { step = i; draw(); });
        g.setAttribute('aria-pressed', String(on));
        el('rect', {
          x, y: 10, width: 162, height: 30, rx: 15,
          fill: col, 'fill-opacity': on ? 0.94 : 0.1,
          stroke: col, 'stroke-width': on ? 1.8 : 1.2,
        }, g);
        svgText(g, x + 54, 29, txt, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: on ? '#ffffff' : col });
        svgMath(g, x + 124, 25, tex, { size: 11, color: on ? '#ffffff' : col, maxWidth: 64 });
      });

      // Middle panel: Live controlled-U circuit with clickable gates and vertical slice line
      const y1 = 84, y2 = 132, mX = 594;
      el('rect', { x: 16, y: 48, width: 688, height: 106, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.55 }, svg);

      // Quantum wires & top classical double wire after measurement
      el('line', { x1: 94, y1, x2: mX, y2: y1, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.8 }, svg);
      el('line', { x1: 94, y1: y2, x2: 634, y2: y2, stroke: 'var(--ink-soft, var(--ink, #272c30))', 'stroke-width': 1.8 }, svg);
      el('line', { x1: mX + 18, y1: y1 - 2.5, x2: 644, y2: y1 - 2.5, stroke: C.violet, 'stroke-width': 1.5 }, svg);
      el('line', { x1: mX + 18, y1: y1 + 2.5, x2: 644, y2: y1 + 2.5, stroke: C.violet, 'stroke-width': 1.5 }, svg);

      // Input & output labels
      svgMath(svg, 82, y1, '\\ket{0}', { size: 13, anchor: 'end', color: C.teal });
      svgMath(svg, 82, y2, '\\ket{u}', { size: 13, anchor: 'end', color: C.teal });
      svgMath(svg, 654, y1, '0/1', { size: 12.5, anchor: 'start', color: C.violet });
      svgMath(svg, 646, y2, '\\ket{u}', { size: 13, anchor: 'start', color: C.emerald });

      // Clickable gate 1: initial H on control wire
      const gH1 = makeClickable(svg, 'Step 2: Hadamard on control qubit', () => { step = 1; draw(); });
      el('rect', {
        x: 170, y: y1 - 18, width: 42, height: 36, rx: 5,
        fill: step === 1 ? C.blue : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.blue, 'stroke-width': step === 1 ? 2.2 : 1.7,
      }, gH1);
      svgMath(gH1, 191, y1, 'H', { size: 13.5, color: step === 1 ? '#ffffff' : C.blue });

      // Clickable gate 2: Controlled-U (control dot on top wire, vertical line, U box on bottom wire)
      const gCU = makeClickable(svg, 'Step 3: Controlled unitary U', () => { step = 2; draw(); });
      const cuX = 338;
      el('line', { x1: cuX, y1, x2: cuX, y2: y2 - 19, stroke: C.indigo, 'stroke-width': step === 2 ? 2.4 : 1.9 }, gCU);
      el('circle', { cx: cuX, cy: y1, r: 5.5, fill: C.indigo }, gCU);
      el('rect', {
        x: cuX - 26, y: y2 - 19, width: 52, height: 38, rx: 5,
        fill: step === 2 ? C.indigo : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.indigo, 'stroke-width': step === 2 ? 2.2 : 1.8,
      }, gCU);
      svgMath(gCU, cuX, y2, 'U', { size: 14, color: step === 2 ? '#ffffff' : C.indigo });

      // Clickable gate 3: Final H + measurement meter on control wire
      const gRead = makeClickable(svg, 'Step 4: Hadamard readout', () => { step = 3; draw(); });
      el('rect', {
        x: 464, y: y1 - 18, width: 42, height: 36, rx: 5,
        fill: step === 3 ? C.violet : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.violet, 'stroke-width': step === 3 ? 2.2 : 1.7,
      }, gRead);
      svgMath(gRead, 485, y1, 'H', { size: 13.5, color: step === 3 ? '#ffffff' : C.violet });

      el('rect', {
        x: mX - 18, y: y1 - 16, width: 36, height: 32, rx: 5,
        fill: step === 3 ? C.violet : 'var(--sidebar, var(--paper, #fcfcfb))', stroke: C.violet, 'stroke-width': step === 3 ? 2.2 : 1.7,
      }, gRead);
      el('path', {
        d: `M ${mX - 10} ${y1 + 6} A 10 10 0 0 1 ${mX + 10} ${y1 + 6}`,
        fill: 'none', stroke: step === 3 ? '#ffffff' : C.violet, 'stroke-width': 1.6,
      }, gRead);
      el('line', {
        x1: mX, y1: y1 + 6, x2: mX + 7, y2: y1 - 6,
        stroke: step === 3 ? '#ffffff' : C.violet, 'stroke-width': 1.6, 'stroke-linecap': 'round',
      }, gRead);

      // Active vertical slice line
      const sliceX = steps[step][3];
      el('line', {
        x1: sliceX, y1: 54, x2: sliceX, y2: 150,
        stroke: activeCol, 'stroke-width': 2, 'stroke-dasharray': '5 4',
      }, svg);
      el('circle', { cx: sliceX, cy: 54, r: 4, fill: activeCol }, svg);

      // Lower-left panel: clickable eigenphase selector + phasor circle
      el('rect', { x: 16, y: 164, width: 326, height: 188, rx: 8, fill: ph.col, 'fill-opacity': 0.04, stroke: ph.col, 'stroke-opacity': 0.24 }, svg);
      svgText(svg, 28, 184, 'Select eigenphase', { 'font-size': 11.5, 'font-weight': 600, fill: 'var(--muted)' });
      svgMath(svg, 142, 180, 'U\\ket{u}=e^{i\\phi}\\ket{u}', { size: 11.5, anchor: 'start', color: ph.col });

      phases.forEach((item, idx) => {
        const px = 28 + idx * 76, py = 194;
        const on = idx === pIdx;
        const g = makeClickable(svg, `Select eigenphase ${item.tex}`, () => { pIdx = idx; draw(); });
        g.setAttribute('aria-pressed', String(on));
        el('rect', {
          x: px, y: py, width: 70, height: 28, rx: 6,
          fill: item.col, 'fill-opacity': on ? 0.92 : 0.1,
          stroke: item.col, 'stroke-width': on ? 1.8 : 1.1,
        }, g);
        svgMath(g, px + 35, py + 14, item.tex, { size: 11, color: on ? '#ffffff' : item.col });
      });

      const cx = 178, cy = 290, R = 48;
      el('circle', { cx, cy, r: R, fill: ph.col, 'fill-opacity': 0.06, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: cx - R - 10, y1: cy, x2: cx + R + 10, y2: cy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      el('line', { x1: cx, y1: cy - R - 10, x2: cx, y2: cy + R + 10, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      svgMath(svg, cx + R + 18, cy, '+1', { size: 10.5, color: 'var(--muted)' });
      svgMath(svg, cx - R - 18, cy, '-1', { size: 10.5, color: 'var(--muted)' });
      svgMath(svg, cx, cy - R - 16, '+i', { size: 10.5, color: 'var(--muted)' });

      const activePhi = step >= 2 ? phi : 0;
      if (step >= 1) {
        const vx = cx + Math.cos(activePhi) * R, vy = cy - Math.sin(activePhi) * R;
        el('line', { x1: cx, y1: cy, x2: vx, y2: vy, stroke: ph.col, 'stroke-width': 2.8, 'stroke-linecap': 'round' }, svg);
        el('circle', { cx: vx, cy: vy, r: 8, fill: ph.col, 'fill-opacity': 0.22 }, svg);
        el('circle', { cx: vx, cy: vy, r: 4.8, fill: ph.col }, svg);
      } else {
        el('circle', { cx, cy, r: 5, fill: C.teal }, svg);
      }

      // Lower-right panel: control qubit readout probabilities P(0), P(1)
      el('rect', { x: 358, y: 164, width: 346, height: 188, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.22 }, svg);
      svgText(svg, 376, 188, 'Control qubit readout probabilities', { 'font-size': 12, 'font-weight': 600, fill: C.violet });

      let p0 = 1, p1 = 0;
      if (step === 0) { p0 = 1; p1 = 0; }
      else if (step === 1 || step === 2) { p0 = 0.5; p1 = 0.5; }
      else { p0 = Math.cos(phi / 2) ** 2; p1 = Math.sin(phi / 2) ** 2; }

      [['P(0)', p0, C.blue], ['P(1)', p1, C.magenta]].forEach(([tex, prob, col], i) => {
        const y = 208 + i * 56;
        el('rect', { x: 376, y, width: 308, height: 24, rx: 5, fill: col, 'fill-opacity': 0.1, stroke: col, 'stroke-opacity': 0.35 }, svg);
        if (prob > 0.001) {
          el('rect', { x: 376, y, width: 308 * prob, height: 24, rx: 5, fill: col, 'fill-opacity': 0.88 }, svg);
        }
        svgMath(svg, 376, y + 38, `${tex} = ${(prob * 100).toFixed(0)}\\%`, { size: 12, anchor: 'start', color: col });
      });
      svgMath(svg, 530, 336, step === 3 ? 'P(0)=\\cos^2(\\phi/2),\\; P(1)=\\sin^2(\\phi/2)' : '\\text{Target } \\ket{u} \\text{ stays unentangled}', { size: 11.5, color: 'var(--muted)' });

      const notes = [
        '<strong>1. Input:</strong> control qubit in \\(\\ket{0}\\) and target in eigenstate \\(\\ket{u}\\) with \\(U\\ket{u}=e^{i\\phi}\\ket{u}\\).',
        '<strong>2. Hadamard:</strong> control enters \\(\\ket{+}=\\tfrac{1}{\\sqrt{2}}(\\ket{0}+\\ket{1})\\).',
        `<strong>3. Controlled-\\(U\\):</strong> kicks eigenphase \\(e^{i\\phi}\\) onto the \\(\\ket{1}\\) branch, yielding \\(\\tfrac{1}{\\sqrt{2}}(\\ket{0}+e^{i\\phi}\\ket{1})\\ket{u}\\) with \\(${ph.tex}\\).`,
        `<strong>4. Final \\(H\\) readout:</strong> converts relative phase \\(${ph.tex}\\) into probabilities \\(P(0)=${(p0 * 100).toFixed(0)}\\%\\), \\(P(1)=${(p1 * 100).toFixed(0)}\\%\\)${phi === 0 || Math.abs(phi - Math.PI) < 0.01 ? ' — orthogonal states separated with certainty!' : '.'}`,
      ];
      setReadout(readout, notes[step]);
    }

    draw();
  }

  // --- 2c. Universality illustration (exact 3D Bloch projection: Clifford octahedron vs Clifford+T vs Continuous) ---
  function initUniversality(fig) {
    const W = 720, H = 276;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const modeBtns = [...fig.querySelectorAll('[data-mode]')];
    const depthSel = fig.querySelector('[data-control="depth"]');
    const depthWrap = fig.querySelector('[data-depth-wrap]');

    const modes = {
      clifford: { label: 'Clifford only', tex: '\\{H, S, \\text{CNOT}\\}', col: C.coral },
      cliffordT: { label: 'Clifford + T', tex: '\\{H, S, T, \\text{CNOT}\\}', col: C.violet },
      continuous: { label: 'Continuous', tex: '\\{R_x, R_y, R_z, \\text{CNOT}\\}', col: C.emerald },
    };
    let mode = 'cliffordT';

    const invSqrt2 = 1 / Math.SQRT2;
    const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    const applyGate = ([a, b], g) => {
      if (g === 'H') return [
        [(a[0] + b[0]) * invSqrt2, (a[1] + b[1]) * invSqrt2],
        [(a[0] - b[0]) * invSqrt2, (a[1] - b[1]) * invSqrt2],
      ];
      if (g === 'S') return [a, [-b[1], b[0]]];
      if (g === 'T') return [a, cMul([invSqrt2, invSqrt2], b)];
      return [a, b];
    };
    const bloch = ([a, b]) => {
      const ab = [a[0] * b[0] + a[1] * b[1], a[0] * b[1] - a[1] * b[0]];
      return [2 * ab[0], 2 * ab[1], (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1])];
    };

    const cache = new Map();
    function reachable(gateList, maxD) {
      const ck = gateList.join('') + ':' + maxD;
      if (cache.has(ck)) return cache.get(ck);
      const seen = new Map();
      let frontier = [{ st: [[1, 0], [0, 0]], seq: [] }];
      const add = (item) => {
        const p = bloch(item.st);
        const key = p.map(v => Math.round(v * 60)).join(',');
        if (!seen.has(key)) { seen.set(key, { p, seq: item.seq }); return true; }
        return false;
      };
      add(frontier[0]);
      for (let d = 0; d < maxD; d++) {
        const next = [];
        for (const item of frontier) {
          for (const g of gateList) {
            const ni = { st: applyGate(item.st, g), seq: [g, ...item.seq] };
            if (add(ni)) next.push(ni);
          }
        }
        frontier = next;
      }
      const res = [...seen.values()];
      cache.set(ck, res);
      return res;
    }

    // Normalized non-Clifford target in front-upper-right octant: |psi*> = Rz(phi) Ry(theta) |0>
    const targetTheta = 1.05, targetPhi = 1.05;
    const target = [
      Math.sin(targetTheta) * Math.cos(targetPhi),
      Math.sin(targetTheta) * Math.sin(targetPhi),
      Math.cos(targetTheta),
    ];

    // Exact orthonormal 3D camera basis (every unit Bloch vector projects strictly inside radius R)
    const camPhi = 0.44, camEl = 0.31;
    const eU = [-Math.sin(camPhi), Math.cos(camPhi), 0];
    const eW = [Math.cos(camEl) * Math.cos(camPhi), Math.cos(camEl) * Math.sin(camPhi), Math.sin(camEl)];
    const eV = [-Math.sin(camEl) * Math.cos(camPhi), -Math.sin(camEl) * Math.sin(camPhi), Math.cos(camEl)];

    const cx = 176, cy = 140, R = 96;
    const proj = ([x, y, z]) => {
      const u = x * eU[0] + y * eU[1] + z * eU[2];
      const v = x * eV[0] + y * eV[1] + z * eV[2];
      const w = x * eW[0] + y * eW[1] + z * eW[2];
      return { x: cx + u * R, y: cy - v * R, w };
    };

    function curvePath(points) {
      return points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
    }

    function drawGreatCircle(fn, attrs) {
      const front = [], back = [];
      for (let i = 0; i <= 72; i++) {
        const a = (2 * Math.PI * i) / 72;
        const p = proj(fn(a));
        (p.w >= 0 ? front : back).push(p);
      }
      const drawArcs = (pred, extra) => {
        let seg = [];
        for (let i = 0; i <= 72; i++) {
          const a = (2 * Math.PI * i) / 72;
          const p = proj(fn(a));
          if (pred(p.w)) {
            seg.push(p);
          } else if (seg.length > 1) {
            el('path', { d: curvePath(seg), fill: 'none', ...attrs, ...extra }, svg);
            seg = [];
          } else {
            seg = [];
          }
        }
        if (seg.length > 1) el('path', { d: curvePath(seg), fill: 'none', ...attrs, ...extra }, svg);
      };
      drawArcs(w => w < 0, { 'stroke-dasharray': '3 3', 'stroke-opacity': 0.35 });
      drawArcs(w => w >= 0, { 'stroke-opacity': 0.7 });
    }

    function draw() {
      clearSvg(svg, W, H);
      const cur = modes[mode];
      const col = cur.col;
      const maxD = Number(depthSel.value);

      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      depthSel.disabled = mode !== 'cliffordT';
      if (depthWrap) depthWrap.style.opacity = mode === 'cliffordT' ? '1' : '0.45';

      // Left panel: 3D Bloch sphere
      el('rect', { x: 16, y: 12, width: 320, height: 252, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.24 }, svg);

      // Sphere outline & projected great circles (equator z=0 and prime meridian y=0)
      el('circle', {
        cx, cy, r: R,
        fill: mode === 'continuous' ? C.emerald : col,
        'fill-opacity': mode === 'continuous' ? 0.14 : 0.04,
        stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.4,
      }, svg);
      drawGreatCircle(a => [Math.cos(a), Math.sin(a), 0], { stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.1 });
      drawGreatCircle(a => [Math.sin(a), 0, Math.cos(a)], { stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 0.9 });

      // Projected coordinate axes & pole labels
      const pZ0 = proj([0, 0, 1]), pZ1 = proj([0, 0, -1]);
      const pXp = proj([1, 0, 0]), pXm = proj([-1, 0, 0]);
      const pYp = proj([0, 1, 0]), pYm = proj([0, -1, 0]);
      el('line', { x1: pZ0.x, y1: pZ0.y, x2: pZ1.x, y2: pZ1.y, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1, 'stroke-opacity': 0.65 }, svg);
      svgMath(svg, pZ0.x, pZ0.y - 16, '\\ket{0}', { size: 12, color: 'var(--muted)' });
      svgMath(svg, pZ1.x, pZ1.y + 18, '\\ket{1}', { size: 12, color: 'var(--muted)' });
      svgMath(svg, pXp.x - 16, pXp.y + 16, '\\ket{+}', { size: 11.5, color: 'var(--muted)' });
      svgMath(svg, pYp.x + 18, pYp.y + 4, '\\ket{+i}', { size: 11.5, color: 'var(--muted)' });

      const ptT = proj(target);
      let bestDist = 0, count = 0, bestItem = null;

      if (mode === 'clifford') {
        const items = reachable(['H', 'S'], 6);
        count = items.length;
        // Draw the stabilizer octahedron edges connecting the 6 poles
        const poles = [[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
        const edges = [];
        for (let i = 0; i < poles.length; i++) {
          for (let j = i + 1; j < poles.length; j++) {
            const dot = poles[i][0]*poles[j][0] + poles[i][1]*poles[j][1] + poles[i][2]*poles[j][2];
            if (Math.abs(dot) < 1e-6) edges.push([poles[i], poles[j]]);
          }
        }
        edges.forEach(([a, b]) => {
          const pa = proj(a), pb = proj(b);
          const front = (pa.w + pb.w) >= 0;
          el('line', {
            x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y,
            stroke: C.coral, 'stroke-width': front ? 1.3 : 1,
            'stroke-opacity': front ? 0.55 : 0.22,
            'stroke-dasharray': front ? '' : '3 3',
          }, svg);
        });

        bestDist = Infinity;
        items.sort((a, b) => proj(a.p).w - proj(b.p).w).forEach(item => {
          const d = Math.hypot(item.p[0] - target[0], item.p[1] - target[1], item.p[2] - target[2]);
          if (d < bestDist) { bestDist = d; bestItem = item; }
          const pr = proj(item.p);
          el('circle', {
            cx: pr.x, cy: pr.y, r: pr.w >= 0 ? 5 : 4,
            fill: C.coral, 'fill-opacity': pr.w >= 0 ? 0.95 : 0.4,
            stroke: '#ffffff', 'stroke-width': 1.2,
          }, svg);
        });
        const pb = proj(bestItem.p);
        el('line', { x1: pb.x, y1: pb.y, x2: ptT.x, y2: ptT.y, stroke: C.coral, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svg);
      } else if (mode === 'cliffordT') {
        const items = reachable(['H', 'S', 'T'], maxD);
        count = items.length;
        bestDist = Infinity;
        const projected = items.map(item => {
          const d = Math.hypot(item.p[0] - target[0], item.p[1] - target[1], item.p[2] - target[2]);
          if (d < bestDist) { bestDist = d; bestItem = item; }
          return { item, pr: proj(item.p) };
        });
        // Depth-sort back to front so hemisphere shading reads clearly as 3D
        projected.sort((a, b) => a.pr.w - b.pr.w).forEach(({ pr }) => {
          const isFront = pr.w >= 0;
          el('circle', {
            cx: pr.x, cy: pr.y, r: maxD >= 9 ? 2.4 : 3.2,
            fill: C.violet, 'fill-opacity': isFront ? 0.78 : 0.2,
          }, svg);
        });
        // Highlight closest synthesized state and chord to target
        const pb = proj(bestItem.p);
        el('line', { x1: pb.x, y1: pb.y, x2: ptT.x, y2: ptT.y, stroke: C.blue, 'stroke-width': 1.8, 'stroke-dasharray': '3 2' }, svg);
        el('circle', { cx: pb.x, cy: pb.y, r: 5, fill: C.blue, stroke: '#ffffff', 'stroke-width': 1.4 }, svg);
      } else {
        // Continuous: draw exact 2-angle Euler path from |0> via Ry(theta) then Rz(phi) to |psi*>
        bestDist = 0;
        count = Infinity;
        const ryPts = [];
        for (let i = 0; i <= 24; i++) {
          const t = (targetTheta * i) / 24;
          ryPts.push(proj([Math.sin(t), 0, Math.cos(t)]));
        }
        el('path', { d: curvePath(ryPts), fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, svg);
        const rzPts = [];
        for (let i = 0; i <= 24; i++) {
          const ph = (targetPhi * i) / 24;
          rzPts.push(proj([Math.sin(targetTheta) * Math.cos(ph), Math.sin(targetTheta) * Math.sin(ph), Math.cos(targetTheta)]));
        }
        el('path', { d: curvePath(rzPts), fill: 'none', stroke: C.emerald, 'stroke-width': 2.4 }, svg);
        el('circle', { cx: pZ0.x, cy: pZ0.y, r: 4, fill: C.blue, stroke: '#ffffff', 'stroke-width': 1.2 }, svg);
        el('circle', { cx: ptT.x, cy: ptT.y, r: 10, fill: C.emerald, 'fill-opacity': 0.22 }, svg);
      }

      // Target state marker (always on top)
      el('circle', { cx: ptT.x, cy: ptT.y, r: 5.5, fill: C.emerald, stroke: '#ffffff', 'stroke-width': 1.6 }, svg);
      svgMath(svg, ptT.x + 20, ptT.y - 12, '\\ket{\\psi^*}', { size: 12, color: C.emerald });

      // Right panel: structured synthesis summary
      el('rect', { x: 352, y: 12, width: 352, height: 252, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgText(svg, 372, 38, cur.label, { 'font-size': 14, 'font-weight': 700, fill: col });
      svgMath(svg, 686, 34, cur.tex, { size: 11.5, anchor: 'end', color: 'var(--muted)' });
      el('line', { x1: 372, y1: 50, x2: 686, y2: 50, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.5 }, svg);

      const reachTex = mode === 'continuous'
        ? '\\text{Reachable states: entire sphere (uncountable)}'
        : `\\text{Reachable states from }\\ket{0}:\\; ${count}`;
      svgMath(svg, 372, 76, reachTex, { size: 12, anchor: 'start', color: 'var(--ink)' });

      const errTex = mode === 'continuous'
        ? '\\text{Bloch distance to }\\ket{\\psi^*}:\\; \\epsilon = 0\\text{ (exact)}'
        : `\\text{Closest Bloch distance to }\\ket{\\psi^*}:\\; \\epsilon = ${bestDist.toFixed(3)}`;
      svgMath(svg, 372, 108, errTex, { size: 12, anchor: 'start', color: mode === 'clifford' ? C.coral : C.emerald });

      // Concrete gate sequence box
      el('rect', { x: 372, y: 128, width: 314, height: 64, rx: 6, fill: col, 'fill-opacity': 0.07, stroke: col, 'stroke-opacity': 0.28 }, svg);
      const seqLabel = mode === 'continuous'
        ? 'Exact Euler synthesis from |0⟩:'
        : mode === 'clifford'
          ? 'Closest stabilizer pole (stuck at vertex):'
          : `Best depth-${maxD} approximation (blue dot):`;
      svgText(svg, 384, 148, seqLabel, { 'font-size': 11.5, 'font-weight': 600, fill: col });

      const seqStr = bestItem && bestItem.seq.length ? bestItem.seq.join('\\,') : 'I';
      const seqTex = mode === 'continuous'
        ? `R_z(${targetPhi.toFixed(2)})\\,R_y(${targetTheta.toFixed(2)})\\ket{0} = \\ket{\\psi^*}`
        : `${seqStr}\\ket{0}`;
      svgMath(svg, 384, 174, seqTex, { size: 12.5, anchor: 'start', color: 'var(--ink)', maxWidth: 290 });

      const scaleTex = mode === 'clifford'
        ? '\\text{Finite group (Gottesman–Knill: classically simulable)}'
        : mode === 'cliffordT'
          ? '\\text{Dense in } SU(2):\\; O(\\operatorname{polylog}(1/\\epsilon))\\text{ gates (Solovay–Kitaev)}'
          : '\\text{Exact synthesis in 2 continuous rotations per qubit}';
      svgMath(svg, 372, 222, scaleTex, { size: 11.5, anchor: 'start', color: 'var(--muted)', maxWidth: 314 });

      const notes = {
        clifford: `<strong>Clifford only (not universal):</strong> \\(\\{H,S\\}\\) is trapped on the \\(6\\) vertices of the stabilizer octahedron—the closest pole sits at Bloch distance \\(\\epsilon = ${bestDist.toFixed(3)}\\) from \\(\\ket{\\psi^*}\\) and can never get closer.`,
        cliffordT: `<strong>Clifford + \\(T\\) (approximately universal):</strong> at depth \\(d=${maxD}\\), \\(${count}\\) distinct states populate the Bloch sphere; the sequence \\(${seqStr}\\ket{0}\\) reaches within \\(\\epsilon = ${bestDist.toFixed(3)}\\) of \\(\\ket{\\psi^*}\\).`,
        continuous: `<strong>Continuous universal set:</strong> rotating along the meridian by \\(R_y(${targetTheta.toFixed(2)})\\) (blue arc) and then around the equator by \\(R_z(${targetPhi.toFixed(2)})\\) (green arc) lands directly on \\(\\ket{\\psi^*}\\) with \\(\\epsilon = 0\\).`,
      };
      setReadout(readout, notes[mode]);
    }

    modeBtns.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
    depthSel.addEventListener('change', draw);
    draw();
  }

  // --- 5. Common 4-stage strategy for block encodings & polynomial transforms (1.2.3) ---
  function initSpectralEngine(fig) {
    const W = 720, H = 276;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const stageBtns = [...fig.querySelectorAll('[data-sstage]')];
    const fnSel = fig.querySelector('[data-control="spec-fn"]');
    let stage = 0;

    const stages = [
      { title: '1. Matrix A', sub: 'Non-unitary input', col: C.teal },
      { title: '2. Block encode', sub: 'Embed A/α in U', col: C.blue },
      { title: '3. Polynomial P', sub: 'Phase rotations', col: C.violet },
      { title: '4. Output', sub: 'P(A/α) spectrum', col: C.emerald },
    ];

    const sigmas = [0.22, 0.42, 0.65, 0.88];
    const apps = {
      filter: {
        name: 'Ground-state filter (step)',
        fn: x => x < 0.52 ? 0.96 : 0.06,
        curve: x => 1 / (1 + Math.exp(18 * (x - 0.52))),
        outLabel: 'Low eigenvalues kept, high ones suppressed',
        note: '<strong>Ground-state filter:</strong> a polynomial step keeps singular values below the threshold and suppresses excited components.',
      },
      inverse: {
        name: 'Matrix inversion (scaled 1/x)',
        fn: x => Math.min(0.98, 0.21 / x),
        curve: x => Math.min(0.98, 0.21 / Math.max(0.21, x)),
        outLabel: 'Small singular values amplified as 1/σ',
        note: '<strong>Matrix inversion (linear systems):</strong> an odd polynomial approximating \\(c/x\\) maps each singular value \\(\\sigma\\) to \\(c/\\sigma\\).',
      },
      evolution: {
        name: 'Hamiltonian simulation (cos(tx))',
        fn: x => Math.abs(Math.cos(4.2 * x)),
        curve: x => Math.abs(Math.cos(4.2 * x)),
        outLabel: 'Oscillatory phase evolution across spectrum',
        note: '<strong>Hamiltonian simulation:</strong> Chebyshev polynomials approximate \\(\\cos(tx)\\) and \\(\\sin(tx)\\) to implement \\(e^{-iHt}\\) with optimal scaling.',
      },
    };

    function draw() {
      clearSvg(svg, W, H);
      const app = apps[fnSel ? fnSel.value : 'filter'];
      stageBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.sstage) === stage)));

      const sw = 158, sh = 46, gap = 18, sx0 = 16, sy0 = 10;
      stages.forEach((st, i) => {
        const x = sx0 + i * (sw + gap);
        const on = i === stage, done = i < stage;
        const g = makeClickable(svg, st.title, () => { stage = i; draw(); });
        g.setAttribute('aria-pressed', String(on));
        el('rect', {
          x, y: sy0, width: sw, height: sh, rx: 7,
          fill: st.col, 'fill-opacity': on ? 0.94 : (done ? 0.16 : 0.08),
          stroke: st.col, 'stroke-width': on ? 2 : 1.2,
        }, g);
        svgText(g, x + sw / 2, sy0 + 20, st.title, { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: on ? '#ffffff' : st.col });
        svgText(g, x + sw / 2, sy0 + 37, st.sub, { 'text-anchor': 'middle', 'font-size': 11.5, fill: on ? '#ffffff' : 'var(--muted)' });
        if (i < 3) {
          const ax1 = x + sw + 2, ax2 = x + sw + gap - 2, ay = sy0 + sh / 2;
          const ac = i < stage ? st.col : 'var(--line-strong, var(--line, #c4d1dc))';
          el('line', { x1: ax1, y1: ay, x2: ax2 - 5, y2: ay, stroke: ac, 'stroke-width': 1.8 }, svg);
          el('polygon', { points: `${ax2},${ay} ${ax2 - 6},${ay - 4} ${ax2 - 6},${ay + 4}`, fill: ac }, svg);
        }
      });

      const col = stages[stage].col;
      el('rect', { x: 16, y: 70, width: 688, height: 194, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);

      if (stage === 0) {
        svgText(svg, 360, 96, 'Raw singular values of non-unitary matrix A (norms may exceed 1)', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });
        const baseY = 224;
        el('line', { x1: 90, y1: baseY, x2: 630, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
        sigmas.forEach((s, i) => {
          const bx = 140 + i * 124, h = s * 112;
          el('rect', { x: bx, y: baseY - h, width: 58, height: h, rx: 4, fill: C.teal, 'fill-opacity': 0.85 }, svg);
          svgMath(svg, bx + 29, baseY + 18, `\\sigma_${i + 1}`, { size: 12, color: 'var(--muted)' });
        });
        setReadout(readout, '<strong>Stage 1 (Non-unitary matrix):</strong> \\(A\\) stretches different directions by singular values \\(\\sigma_1,\\dots,\\sigma_4\\)—not a valid quantum gate on its own.');
      } else if (stage === 1) {
        svgText(svg, 360, 96, 'Block encoding: place rescaled A/α inside top-left block of a larger unitary U', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });
        const mx = 230, my = 116, mw = 260, mh = 122;
        el('rect', { x: mx, y: my, width: mw, height: mh, rx: 8, fill: 'var(--paper)', stroke: C.blue, 'stroke-width': 1.8 }, svg);
        el('rect', { x: mx + 8, y: my + 8, width: 118, height: 54, rx: 6, fill: C.blue, 'fill-opacity': 0.9 }, svg);
        svgMath(svg, mx + 67, my + 36, 'A/\\alpha', { size: 14, color: '#ffffff' });
        el('rect', { x: mx + 134, y: my + 8, width: 118, height: 54, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        svgText(svg, mx + 193, my + 40, '∗', { 'text-anchor': 'middle', 'font-size': 16, fill: 'var(--muted)' });
        el('rect', { x: mx + 8, y: my + 66, width: 118, height: 48, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        svgText(svg, mx + 67, my + 95, '∗', { 'text-anchor': 'middle', 'font-size': 16, fill: 'var(--muted)' });
        el('rect', { x: mx + 134, y: my + 66, width: 118, height: 48, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
        svgText(svg, mx + 193, my + 95, '∗', { 'text-anchor': 'middle', 'font-size': 16, fill: 'var(--muted)' });
        svgMath(svg, 154, my + 38, '\\text{ancilla }\\ket{0}', { size: 11.5, color: C.blue });
        svgMath(svg, 566, my + 68, 'U\\text{ unitary }\\;(\\|A/\\alpha\\|\\le 1)', { size: 11.5, color: 'var(--muted)' });
        setReadout(readout, '<strong>Stage 2 (Block encoding):</strong> adding ancillas embeds \\(A/\\alpha\\) in the \\(\\ket{0}_a\\) corner of a unitary \\(U\\), making it executable on quantum hardware.');
      } else if (stage === 2) {
        svgText(svg, 360, 96, `Interleaving U with phases applies polynomial P(x) for ${app.name}`, { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });
        const gx = 120, gy = 228, gw = 480, gh = 104;
        el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
        el('line', { x1: gx, y1: gy, x2: gx, y2: gy - gh, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const x = i / 60;
          pts.push(`${(gx + x * gw).toFixed(1)},${(gy - app.curve(x) * gh).toFixed(1)}`);
        }
        el('polyline', { points: pts.join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2.6 }, svg);
        sigmas.forEach((s, i) => {
          const px = gx + s * gw, py = gy - app.fn(s) * gh;
          el('line', { x1: px, y1: gy, x2: px, y2: py, stroke: C.violet, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
          el('circle', { cx: px, cy: py, r: 5, fill: C.violet, stroke: '#ffffff', 'stroke-width': 1.4 }, svg);
          svgMath(svg, px, gy + 18, `\\sigma_${i + 1}`, { size: 11.5, color: 'var(--muted)' });
        });
        setReadout(readout, app.note);
      } else {
        svgText(svg, 360, 96, app.name, { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });
        const baseY = 224;
        el('line', { x1: 90, y1: baseY, x2: 630, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
        sigmas.forEach((s, i) => {
          const bx = 140 + i * 124, h0 = s * 106, h1 = app.fn(s) * 106;
          el('rect', { x: bx - 10, y: baseY - h0, width: 26, height: h0, rx: 3, fill: 'var(--muted)', 'fill-opacity': 0.25 }, svg);
          el('rect', { x: bx + 20, y: baseY - h1, width: 38, height: h1, rx: 4, fill: C.emerald, 'fill-opacity': 0.9 }, svg);
          svgMath(svg, bx + 29, baseY + 18, `P(\\sigma_${i + 1})`, { size: 11.5, color: C.emerald });
        });
        setReadout(readout, `<strong>Stage 4 (Transformed spectrum):</strong> grey bars show the original \\(\\sigma_j\\); green bars show \\(P(\\sigma_j)\\) after QSVT. ${app.note}`);
      }
    }

    stageBtns.forEach(b => b.addEventListener('click', () => { stage = Number(b.dataset.sstage); draw(); }));
    if (fnSel) fnSel.addEventListener('change', draw);
    draw();
  }

  // --- 6. Variational vs Adaptive feedback visual (1.3.1) ---
  function initFeedbackEngine(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const modeBtns = [...fig.querySelectorAll('[data-fmode]')];
    let fmode = 'variational';

    function draw() {
      clearSvg(svg, W, H);
      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fmode === fmode)));

      if (fmode === 'variational') {
        const col = C.amber;
        el('rect', { x: 16, y: 12, width: 688, height: 212, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);
        svgMath(svg, 360, 34, '\\text{Variational loop: classical optimizer updates }\\vec{\\theta}\\text{ between runs}', { size: 12.5, color: col });

        const boxes = [
          { x: 46, y: 66, w: 148, t: '\\text{Shallow }U(\\vec{\\theta})', s: 'Parameterized gates', c: C.blue },
          { x: 244, y: 66, w: 148, t: '\\text{Measure }R\\text{ shots}', s: 'Estimate energy', c: C.violet },
          { x: 442, y: 66, w: 220, t: '\\text{Classical optimizer}', s: 'Update parameters', c: C.amber },
        ];
        boxes.forEach((b, i) => {
          el('rect', { x: b.x, y: b.y, width: b.w, height: 58, rx: 7, fill: b.c, 'fill-opacity': 0.14, stroke: b.c, 'stroke-width': 1.6 }, svg);
          svgMath(svg, b.x + b.w / 2, b.y + 22, b.t, { size: 12.5, color: b.c });
          svgText(svg, b.x + b.w / 2, b.y + 44, b.s, { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
          if (i < 2) {
            const ax1 = b.x + b.w + 4, ax2 = boxes[i + 1].x - 4, ay = b.y + 29;
            el('line', { x1: ax1, y1: ay, x2: ax2 - 5, y2: ay, stroke: b.c, 'stroke-width': 1.8 }, svg);
            el('polygon', { points: `${ax2},${ay} ${ax2 - 6},${ay - 4} ${ax2 - 6},${ay + 4}`, fill: b.c }, svg);
          }
        });
        // Feedback arrow back to U(theta)
        el('path', { d: 'M 552 126 V 164 H 120 V 130', fill: 'none', stroke: C.amber, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }, svg);
        el('polygon', { points: '120,126 115,134 125,134', fill: C.amber }, svg);
        svgText(svg, 336, 156, 'Outer loop: fresh circuit preparation each iteration', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: C.amber });
        svgMath(svg, 360, 200, '\\text{Trade-off: shallow depth for noisy hardware; heuristic, }O(1/\\epsilon^2)\\text{ shots, barren plateaus}', { size: 11.5, color: 'var(--muted)', maxWidth: 660 });

        setReadout(readout, '<strong>Variational methods (VQE, QAOA):</strong> keep each quantum run shallow and let a classical optimizer tune \\(\\vec{\\theta}\\) across runs—trading provable guarantees for near-term feasibility.');
      } else {
        const col = C.teal;
        el('rect', { x: 16, y: 12, width: 688, height: 212, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);
        svgText(svg, 360, 36, 'Adaptive measurement: mid-circuit outcome steers later gates in real time', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });

        // Two wires: ancilla (top) and system (bottom)
        el('line', { x1: 72, y1: 88, x2: 648, y2: 88, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.6 }, svg);
        el('line', { x1: 72, y1: 146, x2: 648, y2: 146, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.6 }, svg);
        svgText(svg, 46, 92, 'anc', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
        svgText(svg, 46, 150, 'sys', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });

        // Entangle -> Mid-circuit measure -> Classical bit -> Conditional gate
        el('rect', { x: 110, y: 70, width: 96, height: 94, rx: 7, fill: C.blue, 'fill-opacity': 0.14, stroke: C.blue, 'stroke-width': 1.5 }, svg);
        svgText(svg, 158, 121, 'Step k', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: C.blue });

        el('rect', { x: 256, y: 68, width: 106, height: 40, rx: 6, fill: C.violet, 'fill-opacity': 0.9 }, svg);
        svgText(svg, 309, 92, 'Measure → b', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#ffffff' });

        // Classical feed-forward wire
        el('path', { d: 'M 362 88 H 496 V 124', fill: 'none', stroke: C.teal, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, svg);
        el('polygon', { points: '496,126 491,118 501,118', fill: C.teal }, svg);
        svgText(svg, 434, 80, 'classical bit b', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: C.teal });

        el('rect', { x: 438, y: 126, width: 116, height: 40, rx: 6, fill: C.teal, 'fill-opacity': 0.9 }, svg);
        svgText(svg, 496, 150, 'Gate V(b)', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#ffffff' });

        svgText(svg, 360, 200, 'Trade-off: fewer qubits (ancilla reuse & MBQC) · requires fast mid-circuit classical control', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });

        setReadout(readout, '<strong>Adaptive measurement (iterative phase estimation, MBQC):</strong> measure mid-circuit and condition later operations on the live classical bit \\(b\\), trading circuit width for real-time control.');
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => { fmode = b.dataset.fmode; draw(); }));
    draw();
  }

  // --- 7. Interactive technique-to-algorithm composition map (1.3.2) ---
  function initCompositionMap(fig) {
    const W = 720, H = 586;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const algBtns = [...fig.querySelectorAll('[data-alg]')];

    const groups = [
      { name: 'Structure & symmetry', col: C.blue, y: 14, h: 148 },
      { name: 'Geometry & search', col: C.indigo, y: 176, h: 110 },
      { name: 'Operator polynomials', col: C.violet, y: 300, h: 148 },
      { name: 'Heuristics & feedback', col: C.amber, y: 462, h: 110 },
    ];

    const techs = [
      { id: 'coherent', label: 'Coherent computation', col: C.blue, y: 58 },
      { id: 'phase', label: 'Phase encoding', col: C.blue, y: 96 },
      { id: 'fourier', label: 'Fourier methods', col: C.blue, y: 134 },
      { id: 'amp', label: 'Amplitude manipulation', col: C.indigo, y: 220 },
      { id: 'walks', label: 'Quantum walks', col: C.indigo, y: 258 },
      { id: 'embed', label: 'Operator embedding', col: C.violet, y: 344 },
      { id: 'poly', label: 'Polynomial transforms', col: C.violet, y: 382 },
      { id: 'evol', label: 'Evolution engineering', col: C.violet, y: 420 },
      { id: 'var', label: 'Variational methods', col: C.amber, y: 506 },
      { id: 'adapt', label: 'Adaptive measurement', col: C.amber, y: 544 },
    ];

    const algs = [
      {
        id: 'qpe', label: 'Phase estimation', sub: 'Eigenphase readout', col: C.blue, y: 74,
        uses: ['coherent', 'phase', 'fourier'],
        note: '<strong>Phase estimation</strong> composes controlled unitary powers (coherent computation), phase kickback (phase encoding), and the inverse QFT (Fourier methods).',
      },
      {
        id: 'shor', label: 'Shor’s factoring', sub: 'Order finding + CF', col: C.teal, y: 162,
        uses: ['coherent', 'fourier'],
        note: '<strong>Shor’s factoring</strong> feeds coherent modular arithmetic into phase estimation / Fourier period finding, followed by classical continued fractions.',
      },
      {
        id: 'ae', label: 'Amplitude estimation', sub: 'O(1/ε) mean readout', col: C.indigo, y: 250,
        uses: ['amp', 'fourier', 'walks'],
        note: '<strong>Amplitude estimation</strong> applies Fourier phase estimation to the reflection iterate of amplitude amplification (and generalizes to quantum walk spectral gaps).',
      },
      {
        id: 'qsvt', label: 'QSVT & linear systems', sub: 'Filters, HHL, simulation', col: C.violet, y: 338,
        uses: ['embed', 'amp', 'poly', 'evol'],
        note: '<strong>QSVT</strong> composes block encodings (operator embedding), invariant-subspace reflections (amplitude manipulation), and polynomial transforms—unifying filtering, inversion, and simulation.',
      },
      {
        id: 'iqpe', label: 'Iterative phase est.', sub: '1-ancilla feedback', col: C.cyan, y: 426,
        uses: ['phase', 'adapt'],
        note: '<strong>Iterative phase estimation</strong> replaces a wide Fourier register by pairing phase kickback with mid-circuit adaptive measurement and classical feedback.',
      },
      {
        id: 'vqe', label: 'VQE / QAOA', sub: 'Shallow hybrid loops', col: C.amber, y: 514,
        uses: ['evol', 'var'],
        note: '<strong>VQE / QAOA</strong> pair Hamiltonian cost operators (evolution engineering) with shallow parameterized circuits tuned by variational classical optimization.',
      },
    ];

    let selType = 'alg'; // 'alg' | 'tech'
    let selId = 'all';

    function draw() {
      clearSvg(svg, W, H);
      algBtns.forEach(b => b.setAttribute('aria-pressed', String(selType === 'alg' && b.dataset.alg === selId)));

      // Left engine cluster backgrounds
      groups.forEach(g => {
        el('rect', {
          x: 16, y: g.y, width: 312, height: g.h, rx: 8,
          fill: g.col, 'fill-opacity': 0.045, stroke: g.col, 'stroke-opacity': 0.24,
        }, svg);
        svgText(svg, 28, g.y + 20, g.name, { 'font-size': 11.5, 'font-weight': 700, fill: g.col });
      });

      // Column header for right side
      svgText(svg, 594, 24, 'Named algorithms', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: 'var(--muted)' });

      // Determine active sets
      const activeTechs = new Set();
      const activeAlgs = new Set();
      if (selId === 'all') {
        techs.forEach(t => activeTechs.add(t.id));
        algs.forEach(a => activeAlgs.add(a.id));
      } else if (selType === 'alg') {
        const a = algs.find(x => x.id === selId);
        if (a) { activeAlgs.add(a.id); a.uses.forEach(t => activeTechs.add(t)); }
      } else {
        activeTechs.add(selId);
        algs.forEach(a => { if (a.uses.includes(selId)) activeAlgs.add(a.id); });
      }

      // Draw connecting cubic Bezier edges
      const techById = Object.fromEntries(techs.map(t => [t.id, t]));
      algs.forEach(a => {
        a.uses.forEach(tid => {
          const t = techById[tid];
          const x1 = 316, y1 = t.y;
          const x2 = 486, y2 = a.y;
          const active = selId === 'all'
            || (selType === 'alg' && selId === a.id)
            || (selType === 'tech' && selId === tid);
          const mx = (x1 + x2) / 2;
          el('path', {
            d: `M ${x1} ${y1} C ${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`,
            fill: 'none',
            stroke: active ? (selType === 'tech' ? t.col : a.col) : 'var(--line-strong, var(--line, #c4d1dc))',
            'stroke-width': active ? (selId === 'all' ? 1.5 : 2.4) : 1,
            'stroke-opacity': active ? (selId === 'all' ? 0.55 : 0.92) : 0.22,
          }, svg);
        });
      });

      // Draw left technique nodes (clickable)
      techs.forEach(t => {
        const on = activeTechs.has(t.id);
        const focused = selType === 'tech' && selId === t.id;
        const x = 26, w = 290, h = 30, y = t.y - h / 2;
        const g = makeClickable(svg, `Technique: ${t.label}`, () => {
          if (selType === 'tech' && selId === t.id) { selType = 'alg'; selId = 'all'; }
          else { selType = 'tech'; selId = t.id; }
          draw();
        });
        g.setAttribute('aria-pressed', String(focused));
        el('rect', {
          x, y, width: w, height: h, rx: 6,
          fill: focused ? t.col : 'var(--paper)',
          'fill-opacity': on ? 1 : 0.55,
          stroke: on ? t.col : 'var(--line-strong, var(--line, #c4d1dc))',
          'stroke-width': focused ? 2 : (on ? 1.4 : 1),
        }, g);
        svgText(g, x + w / 2, y + 19, t.label, {
          'text-anchor': 'middle', 'font-size': 12, 'font-weight': on ? 600 : 400,
          fill: focused ? '#ffffff' : (on ? t.col : 'var(--muted)'),
        });
      });

      // Draw right algorithm nodes (clickable)
      algs.forEach(a => {
        const on = activeAlgs.has(a.id);
        const focused = selType === 'alg' && selId === a.id;
        const x = 486, w = 218, h = 54, y = a.y - h / 2;
        const g = makeClickable(svg, `Algorithm: ${a.label}`, () => {
          if (selType === 'alg' && selId === a.id) { selId = 'all'; }
          else { selType = 'alg'; selId = a.id; }
          draw();
        });
        g.setAttribute('aria-pressed', String(focused));
        el('rect', {
          x, y, width: w, height: h, rx: 7,
          fill: focused ? a.col : (on ? a.col : 'var(--paper)'),
          'fill-opacity': focused ? 0.94 : (on ? 0.1 : 0.5),
          stroke: on ? a.col : 'var(--line-strong, var(--line, #c4d1dc))',
          'stroke-width': focused ? 2 : (on ? 1.5 : 1),
        }, g);
        svgText(g, x + w / 2, y + 23, a.label, {
          'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700,
          fill: focused ? '#ffffff' : (on ? a.col : 'var(--muted)'),
        });
        svgText(g, x + w / 2, y + 42, a.sub, {
          'text-anchor': 'middle', 'font-size': 11.5,
          fill: focused ? '#ffffff' : 'var(--muted)',
        });
      });

      // Update live readout
      if (selId === 'all') {
        setReadout(readout, '<strong>All compositions:</strong> ten reusable techniques on the left wire together into the major quantum algorithms on the right. Select any algorithm or technique to trace its connections.');
      } else if (selType === 'alg') {
        const a = algs.find(x => x.id === selId);
        setReadout(readout, a.note);
      } else {
        const t = techById[selId];
        const usedBy = algs.filter(a => a.uses.includes(selId)).map(a => a.label).join(', ');
        setReadout(readout, `<strong>${t.label}</strong> is reused in: ${usedBy}.`);
      }
    }

    algBtns.forEach(b => b.addEventListener('click', () => {
      selType = 'alg';
      selId = b.dataset.alg;
      draw();
    }));
    draw();
  }

  // --- 8. Asymptotic growth classes & O / Omega / Theta visual (1.4.1) ---
  function initBigOGrowth(fig) {
    const W = 720, H = 266;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const modeBtns = [...fig.querySelectorAll('[data-growth]')];
    const nSel = fig.querySelector('[data-control="nsize"]');
    let gmode = 'all';

    function fmtNum(v) {
      if (v >= 1e9) return (v / 1e9).toFixed(0) + '×10⁹';
      if (v >= 1e6) return (v / 1e6).toFixed(0) + '×10⁶';
      if (v >= 1e3) return Math.round(v).toLocaleString();
      return String(Math.round(v));
    }

    function draw() {
      clearSvg(svg, W, H);
      const N = Number(nSel ? nSel.value : 1000000);
      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.growth === gmode)));

      if (gmode === 'all') {
        // Left: growth curves on linear scale
        el('rect', { x: 16, y: 12, width: 374, height: 242, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
        svgText(svg, 203, 34, 'Asymptotic growth curves', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: 'var(--ink)' });

        const gx = 56, gy = 216, gw = 304, gh = 152;
        el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
        el('line', { x1: gx, y1: gy, x2: gx, y2: gy - gh, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
        svgText(svg, gx + gw / 2, gy + 24, 'Input size N →', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
        svgText(svg, gx - 16, gy - gh / 2, 'Steps', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)', transform: `rotate(-90 ${gx - 16} ${gy - gh / 2})` });

        const curves = [
          { lbl: 'O(N^2)', col: C.coral, fn: t => Math.pow(t, 2) },
          { lbl: 'O(N)', col: C.amber, fn: t => t * 0.72 },
          { lbl: 'O(\\sqrt{N})', col: C.blue, fn: t => Math.sqrt(t) * 0.40 },
          { lbl: 'O(\\log N)', col: C.emerald, fn: t => Math.log2(1 + 15 * t) / 4 * 0.16 },
        ];
        curves.forEach(c => {
          const pts = [];
          for (let i = 0; i <= 40; i++) {
            const t = i / 40;
            pts.push(`${(gx + t * gw).toFixed(1)},${(gy - c.fn(t) * gh).toFixed(1)}`);
          }
          el('polyline', { points: pts.join(' '), fill: 'none', stroke: c.col, 'stroke-width': 2.5 }, svg);
          svgMath(svg, gx + gw - 4, gy - c.fn(1) * gh - 10, c.lbl, { size: 11.5, anchor: 'end', color: c.col });
        });

        // Right: concrete operation counts at chosen N
        el('rect', { x: 406, y: 12, width: 298, height: 242, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
        svgMath(svg, 555, 32, `\\text{Operation counts at } N = ${N === 100 ? '10^2' : (N === 10000 ? '10^4' : '10^6')}`, { size: 12.5, color: 'var(--ink)' });

        const rows = [
          { name: 'O(\\log_2 N)', val: Math.log2(N), col: C.emerald, ex: 'Binary search / QFT bits' },
          { name: 'O(\\sqrt{N})', val: Math.sqrt(N), col: C.blue, ex: 'Grover search' },
          { name: 'O(N)', val: N, col: C.amber, ex: 'Classical scan / loading' },
          { name: 'O(N^2)', val: N * N, col: C.coral, ex: 'Dense pairwise work' },
        ];
        rows.forEach((r, i) => {
          const y = 64 + i * 46;
          el('rect', { x: 422, y: y - 14, width: 266, height: 36, rx: 6, fill: r.col, 'fill-opacity': 0.08, stroke: r.col, 'stroke-opacity': 0.25 }, svg);
          svgMath(svg, 434, y, r.name, { size: 12, anchor: 'start', color: r.col });
          svgText(svg, 434, y + 17, r.ex, { 'font-size': 11.5, fill: 'var(--muted)' });
          svgText(svg, 676, y + 8, fmtNum(r.val), { 'text-anchor': 'end', 'font-size': 12.5, 'font-weight': 700, 'font-family': 'ui-monospace, monospace', fill: r.col });
        });

        setReadout(readout, `<strong>Scaling gap at \\(N = ${fmtNum(N)}\\):</strong> \\(\\log_2 N \\approx ${Math.round(Math.log2(N))}\\), \\(\\sqrt{N} = ${fmtNum(Math.sqrt(N))}\\), \\(N = ${fmtNum(N)}\\), and \\(N^2 = ${fmtNum(N * N)}\\).`);
      } else {
        // O vs Omega vs Theta envelope visualization
        el('rect', { x: 16, y: 12, width: 688, height: 242, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.24 }, svg);
        svgMath(svg, 360, 32, '\\text{Tight bound }\\Theta(g(N)):\\; c_1 g(N) \\le T(N) \\le c_2 g(N)\\text{ for }N \\ge N_0', { size: 12.5, color: 'var(--ink)' });

        const gx = 70, gy = 216, gw = 580, gh = 152;
        el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
        el('line', { x1: gx, y1: gy, x2: gx, y2: gy - gh, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
        svgText(svg, gx + gw / 2, gy + 24, 'Input size N →', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });

        // Threshold N0
        const n0x = gx + gw * 0.28;
        el('line', { x1: n0x, y1: gy, x2: n0x, y2: gy - gh + 8, stroke: 'var(--muted)', 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }, svg);
        svgMath(svg, n0x, gy + 16, 'N_0', { size: 11.5, color: 'var(--muted)' });

        const upper = t => 0.92 * Math.pow(t, 0.85);
        const lower = t => 0.42 * Math.pow(t, 0.85);
        const actual = t => 0.66 * Math.pow(t, 0.85) + 0.14 * Math.exp(-5 * t) + 0.05 * Math.sin(14 * t) * Math.min(1, t * 2);

        const poly = (fn) => {
          const pts = [];
          for (let i = 0; i <= 50; i++) {
            const t = i / 50;
            pts.push(`${(gx + t * gw).toFixed(1)},${(gy - fn(t) * gh).toFixed(1)}`);
          }
          return pts.join(' ');
        };
        el('polyline', { points: poly(upper), fill: 'none', stroke: C.coral, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }, svg);
        el('polyline', { points: poly(lower), fill: 'none', stroke: C.emerald, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }, svg);
        el('polyline', { points: poly(actual), fill: 'none', stroke: C.blue, 'stroke-width': 2.8 }, svg);

        svgMath(svg, gx + gw - 4, gy - upper(1) * gh - 10, '\\text{Upper: } c_2 g(N)\\; [O]', { size: 11.5, anchor: 'end', color: C.coral });
        svgMath(svg, gx + gw - 4, gy - actual(1) * gh - 10, '\\text{Actual: } T(N)\\; [\\Theta]', { size: 11.5, anchor: 'end', color: C.blue });
        svgMath(svg, gx + gw - 4, gy - lower(1) * gh + 16, '\\text{Lower: } c_1 g(N)\\; [\\Omega]', { size: 11.5, anchor: 'end', color: C.emerald });

        setReadout(readout, '<strong>Envelope meaning:</strong> small-\\(N\\) bumps before \\(N_0\\) do not matter. Once \\(N \\ge N_0\\), \\(T(N) = O(g(N))\\) stays below \\(c_2 g(N)\\), \\(\\Omega(g(N))\\) stays above \\(c_1 g(N)\\), and \\(\\Theta(g(N))\\) means both hold.');
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => { gmode = b.dataset.growth; draw(); }));
    if (nSel) nSel.addEventListener('change', draw);
    draw();
  }

  // --- 8b. Interactive random asymptotic comparison practice set (1.4.1) ---
  function initBigOPractice(fig) {
    const promptEl = fig.querySelector('[data-prompt]');
    const choicesEl = fig.querySelector('[data-choices]');
    const readout = fig.querySelector('.qa-demo-readout');
    const scoreEl = fig.querySelector('[data-score]');
    const modeSel = fig.querySelector('[data-control="pmode"]');
    const nextBtn = fig.querySelector('[data-action="next"]');

    const classes = [
      { rank: 0, tex: '1', name: 'constant' },
      { rank: 1, tex: '\\log N', name: 'logarithmic' },
      { rank: 2, tex: '(\\log N)^2', name: 'polylogarithmic (log²)' },
      { rank: 3, tex: '(\\log N)^3', name: 'polylogarithmic (log³)' },
      { rank: 4, tex: 'N^{1/3}', name: 'cube-root' },
      { rank: 5, tex: '\\sqrt{N}', name: 'square-root' },
      { rank: 6, tex: 'N^{3/4}', name: 'sublinear polynomial' },
      { rank: 7, tex: 'N', name: 'linear' },
      { rank: 8, tex: 'N \\log N', name: 'linearithmic' },
      { rank: 9, tex: 'N^{3/2}', name: 'N^{3/2}' },
      { rank: 10, tex: 'N^2', name: 'quadratic' },
      { rank: 11, tex: 'N^3', name: 'cubic' },
      { rank: 12, tex: '2^N', name: 'exponential' },
    ];
    const smallCoeffs = ['0.1', '0.5', '2', '3', '5', '8'];
    const bigCoeffs = ['25', '50', '100', '250', '500', '1000'];

    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = arr => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    function formatTerm(coeff, cls) {
      if (cls.rank === 0) return coeff;
      return `${coeff}\\,${cls.tex}`;
    }

    function buildExpr(domIdx, preferBigCoeff, addNoise) {
      const dom = classes[domIdx];
      const c = preferBigCoeff ? pick(bigCoeffs) : pick(smallCoeffs);
      let tex = formatTerm(c, dom);
      if (addNoise && domIdx > 0) {
        const lowIdx = Math.floor(Math.random() * domIdx);
        const lowC = pick(bigCoeffs);
        tex += ` + ${formatTerm(lowC, classes[lowIdx])}`;
      }
      return tex;
    }

    let correctCount = 0, totalCount = 0, streak = 0;
    let current = null, answered = false, lastSig = '';

    function generateProblem() {
      const m = modeSel ? modeSel.value : 'mixed';
      const kind = m === 'mixed' ? (Math.random() < 0.65 ? 'compare' : 'theta') : m;

      for (let attempt = 0; attempt < 10; attempt++) {
        if (kind === 'compare') {
          const relation = Math.random();
          let i, j;
          if (relation < 0.34) {
            // Equal rank (same Theta!) with very different constants to test constant-factor invariance
            i = 1 + Math.floor(Math.random() * (classes.length - 2));
            j = i;
          } else {
            i = 1 + Math.floor(Math.random() * (classes.length - 1));
            do {
              j = 1 + Math.floor(Math.random() * (classes.length - 1));
            } while (j === i);
          }
          const sig = `c:${i}:${j}`;
          if (sig === lastSig && attempt < 8) continue;
          lastSig = sig;

          // Make the slower function have a large constant to test true asymptotic thinking
          const fBig = i <= j;
          const gBig = j < i;
          const fTex = buildExpr(i, fBig, Math.random() < 0.55);
          const gTex = buildExpr(j, gBig, Math.random() < 0.35);

          let ansIdx, explain;
          if (i < j) {
            ansIdx = 0;
            explain = `Dominant terms are \\(${classes[i].tex}\\) vs. \\(${classes[j].tex}\\). Since \\(${classes[i].tex}\\) grows strictly slower than \\(${classes[j].tex}\\), \\(f(N) = O(g(N))\\) (and not \\(\\Omega\\)) regardless of constant factors.`;
          } else if (i === j) {
            ansIdx = 1;
            explain = `Both \\(f(N)\\) and \\(g(N)\\) share the same dominant term \\(${classes[i].tex}\\). Constant factors and lower-order terms drop out as \\(N\\to\\infty\\), so \\(f(N) = \\Theta(g(N))\\).`;
          } else {
            ansIdx = 2;
            explain = `Dominant terms are \\(${classes[i].tex}\\) vs. \\(${classes[j].tex}\\). Since \\(${classes[i].tex}\\) grows strictly faster than \\(${classes[j].tex}\\), \\(f(N) = \\Omega(g(N))\\) (and not \\(O\\)) for all sufficiently large \\(N\\).`;
          }
          return {
            prompt: `Compare \\(f(N) = ${fTex}\\) and \\(g(N) = ${gTex}\\) as \\(N \\to \\infty\\):`,
            choices: [
              '\\(f(N) = O(g(N))\\) only (slower)',
              '\\(f(N) = \\Theta(g(N))\\) (same rate)',
              '\\(f(N) = \\Omega(g(N))\\) only (faster)',
            ],
            ansIdx,
            explain,
          };
        } else {
          // Find tight Theta bound of a multi-term expression
          const domIdx = 2 + Math.floor(Math.random() * (classes.length - 3));
          const low1 = Math.floor(Math.random() * domIdx);
          let low2 = Math.floor(Math.random() * domIdx);
          if (low2 === low1 && domIdx > 1) low2 = (low1 + 1) % domIdx;
          const sig = `t:${domIdx}:${low1}`;
          if (sig === lastSig && attempt < 8) continue;
          lastSig = sig;

          const terms = shuffle([
            formatTerm(pick(smallCoeffs), classes[domIdx]),
            formatTerm(pick(bigCoeffs), classes[low1]),
            ...(low2 !== low1 ? [formatTerm(pick(bigCoeffs), classes[low2])] : []),
          ]);
          const expr = terms.join(' + ');

          const distractors = [low1];
          const alt = domIdx + 1 < classes.length ? domIdx + 1 : Math.max(0, domIdx - 1);
          if (!distractors.includes(alt) && alt !== domIdx) distractors.push(alt);
          else {
            const alt2 = (domIdx + 2) % classes.length;
            distractors.push(alt2 === domIdx ? 0 : alt2);
          }
          const optionRanks = shuffle([domIdx, distractors[0], distractors[1]]);
          const ansIdx = optionRanks.indexOf(domIdx);

          return {
            prompt: `What is the tight asymptotic bound for \\(T(N) = ${expr}\\)?`,
            choices: optionRanks.map(r => `\\(\\Theta(${classes[r].tex})\\)`),
            ansIdx,
            explain: `Among the terms, \\(${classes[domIdx].tex}\\) grows fastest as \\(N \\to \\infty\\); all lower-order terms and constant multipliers are absorbed, giving \\(T(N) = \\Theta(${classes[domIdx].tex})\\).`,
          };
        }
      }
      return null;
    }

    function updateScore() {
      if (scoreEl) scoreEl.textContent = `Score: ${correctCount} / ${totalCount}${streak >= 2 ? ` · Streak: ${streak}` : ''}`;
    }

    function renderProblem() {
      current = generateProblem();
      answered = false;
      promptEl.innerHTML = current.prompt;
      choicesEl.innerHTML = '';
      current.choices.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = ch;
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          totalCount++;
          const btns = [...choicesEl.querySelectorAll('button')];
          btns.forEach(b => { b.disabled = true; });
          if (idx === current.ansIdx) {
            correctCount++;
            streak++;
            btn.classList.add('is-correct');
            setReadout(readout, `<strong>Correct.</strong> ${current.explain}`);
          } else {
            streak = 0;
            btn.classList.add('is-wrong');
            btns[current.ansIdx].classList.add('is-correct');
            setReadout(readout, `<strong>Not quite.</strong> ${current.explain}`);
          }
          updateScore();
        });
        choicesEl.appendChild(btn);
      });
      setReadout(readout, 'Choose an answer above to check your reasoning.');
      waitMathJax().then(() => {
        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
          window.MathJax.typesetPromise([promptEl, choicesEl]).catch(() => {});
        }
      });
    }

    if (nextBtn) nextBtn.addEventListener('click', renderProblem);
    if (modeSel) modeSel.addEventListener('change', renderProblem);
    updateScore();
    renderProblem();
  }

  // --- 9. Quantum resource ledger visual (1.4.2) ---
  function initResourceLedger(fig) {
    const W = 720, H = 264;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const algBtns = [...fig.querySelectorAll('[data-alg]')];
    let cur = 'shor';

    const profiles = {
      shor: {
        title: 'Shor’s factoring (n-bit integer)',
        badge: 'Exponential speedup',
        col: C.emerald,
        metrics: [
          { k: 'Qubits (width)', v: 'O(n)', d: 'Data + modular arithmetic ancillas', c: C.blue },
          { k: 'Gates & T-count', v: '\\tilde{O}(n^2)', d: 'Dominated by modular exponentiation', c: C.blue },
          { k: 'Loading & readout', v: 'O(n) \\;/\\; O(1)', d: 'Tiny input; O(1) runs + continued fractions', c: C.emerald },
          { k: 'Classical baseline', v: '\\exp(\\tilde{O}(n^{1/3}))', d: 'General number field sieve (sub-exp)', c: C.coral },
        ],
        note: '<strong>Shor’s factoring:</strong> polynomial width \\(O(n)\\) and gates \\(\\tilde{O}(n^2)\\) with \\(O(1)\\) repetitions outperform the best classical sub-exponential baseline.',
      },
      grover: {
        title: 'Grover search (N items)',
        badge: 'Optimal quadratic speedup',
        col: C.blue,
        metrics: [
          { k: 'Qubits (width)', v: 'O(\\log N)', d: 'Index qubits + oracle workspace', c: C.blue },
          { k: 'Queries (tight)', v: '\\Theta(\\sqrt{N})', d: 'Matches lower bound', c: C.blue },
          { k: 'Loading & readout', v: '\\text{Procedural} \\;/\\; O(1)', d: 'Oracle must be computed, not loaded from RAM', c: C.amber },
          { k: 'Classical baseline', v: '\\Theta(N)', d: 'Unstructured linear search', c: C.coral },
        ],
        note: '<strong>Grover search:</strong> achieves the optimal \\(\\Theta(\\sqrt{N})\\) query complexity, but total gate cost multiplies by the oracle circuit size and requires procedural (not raw-database) access.',
      },
      qsvt: {
        title: 'QSVT / Linear systems',
        badge: 'Conditional exponential',
        col: C.violet,
        metrics: [
          { k: 'Qubits (width)', v: 'O(\\log N)', d: 'System register + block-encoding ancillas', c: C.blue },
          { k: 'Block-encoding calls', v: 'O(\\kappa\\log(1/\\epsilon))', d: 'Scales linearly with condition number', c: C.violet },
          { k: 'Loading & readout', v: 'O(\\operatorname{polylog} N)\\text{ or }\\Omega(N)', d: 'Scalar expectation fast; full vector is linear', c: C.amber },
          { k: 'Classical baseline', v: 'O(N\\sqrt{\\kappa}\\log(1/\\epsilon))', d: 'Conjugate gradient for sparse systems', c: C.coral },
        ],
        note: '<strong>QSVT linear systems:</strong> exponential speedup holds only when \\(\\kappa\\) is small, \\(A\\) and \\(\\ket{b}\\) load efficiently, and only a compact observable (not all \\(N\\) entries) is read out.',
      },
      vqe: {
        title: 'Variational eigensolver (VQE)',
        badge: 'Near-term heuristic',
        col: C.amber,
        metrics: [
          { k: 'Qubits & depth', v: 'O(n),\\;\\text{shallow}', d: 'Designed to fit noisy hardware', c: C.blue },
          { k: 'Shot budget', v: 'O(M / \\epsilon^2)', d: 'Independent sampling (Chebyshev / Hoeffding)', c: C.amber },
          { k: 'Optimization', v: '\\text{Heuristic}', d: 'No worst-case bound; barren plateaus at depth', c: C.coral },
          { k: 'Classical baseline', v: '\\text{Problem-dependent}', d: 'Tensor networks, QMC, DFT, coupled cluster', c: C.coral },
        ],
        note: '<strong>VQE:</strong> trades deep coherent circuits for shallow depth, but pays \\(O(1/\\epsilon^2)\\) measurement shots per step and lacks general asymptotic speedup guarantees.',
      },
    };

    function draw() {
      clearSvg(svg, W, H);
      const p = profiles[cur];
      algBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.alg === cur)));

      el('rect', { x: 16, y: 12, width: 688, height: 240, rx: 8, fill: p.col, 'fill-opacity': 0.04, stroke: p.col, 'stroke-opacity': 0.26 }, svg);
      svgText(svg, 34, 38, p.title, { 'font-size': 13.5, 'font-weight': 700, fill: 'var(--ink)' });
      el('rect', { x: 492, y: 18, width: 196, height: 28, rx: 14, fill: p.col, 'fill-opacity': 0.92 }, svg);
      svgText(svg, 590, 36, p.badge, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#ffffff' });
      el('line', { x1: 34, y1: 54, x2: 688, y2: 54, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.5 }, svg);

      p.metrics.forEach((m, i) => {
        const y = 76 + i * 44;
        el('rect', { x: 34, y: y - 12, width: 654, height: 36, rx: 6, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.55 }, svg);
        svgText(svg, 48, y + 10, m.k, { 'font-size': 12, 'font-weight': 700, fill: 'var(--ink)' });
        svgMath(svg, 214, y + 6, m.v, { size: 12, anchor: 'start', color: m.c, maxWidth: 168 });
        svgText(svg, 396, y + 10, m.d, { 'font-size': 11.5, fill: 'var(--muted)' });
      });

      setReadout(readout, p.note);
    }

    algBtns.forEach(b => b.addEventListener('click', () => { cur = b.dataset.alg; draw(); }));
    draw();
  }

  // ================= CHAPTER 0 INTERACTIVE DIAGRAMS =================

  // --- Ch0.1.1: Single-qubit amplitudes & relative phase ---
  function initCh0Amplitudes(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const thSel = fig.querySelector('[data-control="c0-th"]');
    const phSel = fig.querySelector('[data-control="c0-ph"]');

    function draw() {
      clearSvg(svg, W, H);
      const th = Number(thSel ? thSel.value : Math.PI / 2);
      const ph = Number(phSel ? phSel.value : 0);
      const c = Math.cos(th / 2), s = Math.sin(th / 2);
      const p0 = c * c, p1 = s * s;
      // After H: amp(+) = (c + s e^{i ph})/sqrt(2) -> prob(+) = (1 + sin(th) cos(ph))/2
      const pPlus = (1 + Math.sin(th) * Math.cos(ph)) / 2;
      const pMinus = 1 - pPlus;

      // Left panel: Z-basis probabilities
      el('rect', { x: 16, y: 12, width: 334, height: 212, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 183, 34, '\\text{Computational (}Z\\text{) basis: ignores }\\phi', { size: 12, color: C.blue });
      const baseY = 178, maxH = 104;
      el('line', { x1: 52, y1: baseY, x2: 314, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      [{ l: '\\ket{0}', p: p0, col: C.blue }, { l: '\\ket{1}', p: p1, col: C.teal }].forEach((b, i) => {
        const bx = 94 + i * 116, h = b.p * maxH;
        if (h > 0.5) el('rect', { x: bx, y: baseY - h, width: 62, height: h, rx: 5, fill: b.col, 'fill-opacity': 0.88 }, svg);
        svgText(svg, bx + 31, baseY - Math.max(8, h) - 8, `${(b.p * 100).toFixed(0)}%`, { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: b.col });
        svgMath(svg, bx + 31, baseY + 18, b.l, { size: 12, color: 'var(--ink)' });
      });

      // Right panel: X-basis (after H) probabilities
      el('rect', { x: 370, y: 12, width: 334, height: 212, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 537, 34, '\\text{Hadamard (}X\\text{) basis: exposes }\\phi', { size: 12, color: C.violet });
      el('line', { x1: 406, y1: baseY, x2: 668, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      [{ l: '\\ket{+}', p: pPlus, col: C.violet }, { l: '\\ket{-}', p: pMinus, col: C.coral }].forEach((b, i) => {
        const bx = 448 + i * 116, h = b.p * maxH;
        if (h > 0.5) el('rect', { x: bx, y: baseY - h, width: 62, height: h, rx: 5, fill: b.col, 'fill-opacity': 0.88 }, svg);
        svgText(svg, bx + 31, baseY - Math.max(8, h) - 8, `${(b.p * 100).toFixed(0)}%`, { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: b.col });
        svgMath(svg, bx + 31, baseY + 18, b.l, { size: 12, color: 'var(--ink)' });
      });

      setReadout(readout, `<strong>State:</strong> \\(\\ket{\\psi} = ${c.toFixed(2)}\\ket{0} + ${s.toFixed(2)}e^{i\\phi}\\ket{1}\\). In the \\(Z\\) basis, \\(\\Pr[0]=${p0.toFixed(2)}\\) depends only on \\(\\theta\\); after \\(H\\), \\(\\Pr[+]=${pPlus.toFixed(2)}\\) directly detects the relative phase \\(\\phi\\).`);
    }
    if (thSel) thSel.addEventListener('change', draw);
    if (phSel) phSel.addEventListener('change', draw);
    draw();
  }

  // --- Ch0.2.2: Product vs Entangled partial measurement ---
  function initCh0Entangle(fig) {
    const W = 720, H = 228;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const stBtns = [...fig.querySelectorAll('[data-estate]')];
    const outBtns = [...fig.querySelectorAll('[data-eout]')];
    let estate = 'product', eout = 0;

    function draw() {
      clearSvg(svg, W, H);
      stBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.estate === estate)));
      outBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.eout) === eout)));
      const isBell = estate === 'bell';
      const col = isBell ? C.violet : C.teal;

      el('rect', { x: 16, y: 12, width: 688, height: 204, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);

      // Left box: initial 2-qubit state
      el('rect', { x: 34, y: 40, width: 226, height: 146, rx: 7, fill: 'var(--paper)', stroke: col, 'stroke-opacity': 0.4 }, svg);
      svgText(svg, 147, 64, isBell ? 'Entangled Bell state' : 'Product state (factored)', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col });
      svgMath(svg, 147, 114, isBell
        ? '\\ket{\\Phi^+} = \\frac{\\ket{00}+\\ket{11}}{\\sqrt{2}}'
        : '\\ket{+}\\ket{+} = \\frac{\\ket{0}+\\ket{1}}{\\sqrt{2}}\\otimes\\ket{+}',
        { size: 12.5, color: 'var(--ink)', maxWidth: 206 });
      svgMath(svg, 147, 162, `\\Pr[q_1 = ${eout}] = 50\\%`, { size: 11.5, color: 'var(--muted)' });

      // Arrow -> Measure q1
      el('line', { x1: 270, y1: 114, x2: 374, y2: 114, stroke: col, 'stroke-width': 2 }, svg);
      el('polygon', { points: '380,114 372,109 372,119', fill: col }, svg);
      svgMath(svg, 325, 98, `\\text{Measure } q_1 = ${eout}`, { size: 11.5, color: col });

      // Right box: post-measurement state of q2
      el('rect', { x: 390, y: 40, width: 296, height: 146, rx: 7, fill: 'var(--paper)', stroke: C.emerald, 'stroke-width': 1.6 }, svg);
      svgText(svg, 538, 64, 'Conditional state of qubit 2', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: C.emerald });
      const q2Tex = isBell ? `\\ket{${eout}}_2` : '\\ket{+}_2 = \\frac{\\ket{0}+\\ket{1}}{\\sqrt{2}}';
      svgMath(svg, 538, 114, q2Tex, { size: 14, color: C.emerald });
      svgText(svg, 538, 162, isBell ? 'Snaps to match qubit 1 (perfectly correlated)' : 'Unchanged regardless of qubit 1 outcome', {
        'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)',
      });

      setReadout(readout, isBell
        ? `<strong>Entangled:</strong> observing \\(q_1=${eout}\\) immediately collapses qubit 2 to \\(\\ket{${eout}}\\) with \\(100\\%\\) certainty.`
        : `<strong>Product state:</strong> observing \\(q_1=${eout}\\) leaves qubit 2 completely unchanged in \\(\\ket{+}\\).`);
    }
    stBtns.forEach(b => b.addEventListener('click', () => { estate = b.dataset.estate; draw(); }));
    outBtns.forEach(b => b.addEventListener('click', () => { eout = Number(b.dataset.eout); draw(); }));
    draw();
  }

  // --- Ch0.3.1: Single-qubit gate sandbox ---
  function initCh0Gates(fig) {
    const W = 720, H = 228;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const btns = [...fig.querySelectorAll('[data-gapply]')];
    const inv = 1 / Math.SQRT2;
    const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    let st = [[1, 0], [0, 0]];
    let hist = [];

    function apply(g) {
      const [a, b] = st;
      if (g === 'reset') { st = [[1, 0], [0, 0]]; hist = []; return; }
      if (g === 'X') st = [b, a];
      else if (g === 'Z') st = [a, [-b[0], -b[1]]];
      else if (g === 'H') st = [[(a[0] + b[0]) * inv, (a[1] + b[1]) * inv], [(a[0] - b[0]) * inv, (a[1] - b[1]) * inv]];
      else if (g === 'S') st = [a, [-b[1], b[0]]];
      else if (g === 'T') st = [a, cMul([inv, inv], b)];
      hist.push(g);
      if (hist.length > 8) hist = hist.slice(-8);
    }

    const fmtC = ([r, im]) => {
      const rz = Math.abs(r) < 1e-3, iz = Math.abs(im) < 1e-3;
      if (rz && iz) return '0';
      if (iz) return r.toFixed(2);
      if (rz) return `${im.toFixed(2)}i`;
      return `(${r.toFixed(2)}${im >= 0 ? '+' : ''}${im.toFixed(2)}i)`;
    };

    function draw() {
      clearSvg(svg, W, H);
      const p0 = st[0][0] * st[0][0] + st[0][1] * st[0][1];
      const p1 = st[1][0] * st[1][0] + st[1][1] * st[1][1];

      el('rect', { x: 16, y: 12, width: 688, height: 204, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
      const seqTex = hist.length ? `${hist.join('\\to ')}\\text{ applied to }\\ket{0}` : '\\text{Initial state }\\ket{0}';
      svgMath(svg, 360, 34, seqTex, { size: 12.5, color: C.blue });

      // Left: State amplitudes
      el('rect', { x: 34, y: 54, width: 320, height: 144, rx: 7, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgText(svg, 194, 78, 'Current state vector', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: 'var(--ink)' });
      svgMath(svg, 194, 126, `\\ket{\\psi} = ${fmtC(st[0])}\\ket{0} + ${fmtC(st[1])}\\ket{1}`, { size: 12.5, color: C.violet, maxWidth: 296 });
      svgMath(svg, 194, 170, `|\\alpha|^2 + |\\beta|^2 = ${(p0 + p1).toFixed(2)}`, { size: 11.5, color: 'var(--muted)' });

      // Right: Measurement probabilities
      el('rect', { x: 374, y: 54, width: 312, height: 144, rx: 7, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      const baseY = 166, maxH = 82;
      el('line', { x1: 406, y1: baseY, x2: 654, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      [{ l: '\\ket{0}', p: p0, col: C.blue }, { l: '\\ket{1}', p: p1, col: C.emerald }].forEach((b, i) => {
        const bx = 446 + i * 110, h = b.p * maxH;
        if (h > 0.5) el('rect', { x: bx, y: baseY - h, width: 58, height: h, rx: 5, fill: b.col, 'fill-opacity': 0.88 }, svg);
        svgText(svg, bx + 29, baseY - Math.max(8, h) - 8, `${(b.p * 100).toFixed(1)}%`, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: b.col });
        svgMath(svg, bx + 29, baseY + 18, b.l, { size: 11.5, color: 'var(--ink)' });
      });

      setReadout(readout, `<strong>Probabilities:</strong> \\(\\Pr[0] = ${(p0 * 100).toFixed(1)}\\%\\), \\(\\Pr[1] = ${(p1 * 100).toFixed(1)}\\%\\). Try \\(H\\to Z\\to H\\) to verify \\(HZH=X\\).`);
    }
    btns.forEach(b => b.addEventListener('click', () => { apply(b.dataset.gapply); draw(); }));
    draw();
  }

  // --- Ch0.4.1: Roots-of-unity geometric cancellation ---
  function initCh0Roots(fig) {
    const W = 720, H = 240;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const jSel = fig.querySelector('[data-control="c0-j"]');

    function draw() {
      clearSvg(svg, W, H);
      const j = Number(jSel ? jSel.value : 1);
      const col = j === 0 ? C.emerald : C.violet;

      // Left: Unit circle arrows omega_8^{jk}
      el('rect', { x: 16, y: 12, width: 310, height: 216, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 171, 32, `\\text{Terms } \\omega_8^{${j}k}\\text{ for } k = 0,\\dots,7`, { size: 12, color: col });
      const cx = 171, cy = 132, R = 72;
      el('circle', { cx, cy, r: R, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: cx - R - 8, y1: cy, x2: cx + R + 8, y2: cy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      el('line', { x1: cx, y1: cy - R - 8, x2: cx, y2: cy + R + 8, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);

      for (let k = 0; k < 8; k++) {
        const ang = (2 * Math.PI * j * k) / 8;
        const px = cx + R * Math.cos(ang), py = cy - R * Math.sin(ang);
        el('line', { x1: cx, y1: cy, x2: px, y2: py, stroke: col, 'stroke-width': 1.8, 'stroke-opacity': 0.72 }, svg);
        el('circle', { cx: px, cy: py, r: 4.5, fill: col, stroke: '#ffffff', 'stroke-width': 1.2 }, svg);
      }

      // Right: Sum readout & explanation
      el('rect', { x: 342, y: 12, width: 362, height: 216, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgText(svg, 523, 42, j === 0 ? 'Constructive alignment' : 'Exact geometric cancellation', { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: col });
      svgMath(svg, 523, 98, `\\frac{1}{8}\\sum_{k=0}^{7} \\omega_8^{${j}k} = ${j === 0 ? '1' : '0'}`, { size: 16, color: col });
      svgText(svg, 523, 152, j === 0 ? 'All 8 vectors point along +1 and add up' : 'Symmetric opposite vectors cancel in pairs', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
      svgMath(svg, 523, 186, j === 0 ? '\\omega_8^0 = 1 \\text{ for every } k' : `\\frac{1 - (\\omega_8^{${j}})^8}{1 - \\omega_8^{${j}}} = 0`, { size: 12, color: 'var(--ink)' });

      setReadout(readout, j === 0
        ? '<strong>Constructive peak (\\(j=0\\)):</strong> every term equals \\(1\\), so the normalized average is \\(1\\).'
        : `<strong>Destructive cancellation (\\(j=${j}\\)):</strong> because \\(\\omega_8^{${j}}\\neq 1\\) and \\((\\omega_8^{${j}})^8 = 1\\), the geometric sum vanishes identically.`);
    }
    if (jSel) jSel.addEventListener('change', draw);
    draw();
  }

  // ================= CHAPTER 2 INTERACTIVE DIAGRAMS =================

  // --- Ch2.1.1a: Random 4-qubit circuit generator illustrating input-ancilla-target entanglement ---
  function initCh2GarbageExample(fig) {
    const W = 720, H = 312;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const randBtn = fig.querySelector('[data-action="rand"]');
    const modeBtns = [...fig.querySelectorAll('[data-gmode]')];
    let gmode = 'dirty';

    // Library of concrete 2-input Boolean circuits with nontrivial ancilla w(x1,x2) and target f(x1,x2)
    // Wires: 0=x1, 1=x2, 2=ancilla w, 3=target t
    const catalog = [
      {
        title: 'f(x_1,x_2) = (x_1 \\land x_2) \\oplus x_1',
        wFormula: 'w = x_1 \\land x_2',
        compute: [{ type: 'toffoli', c1: 0, c2: 1, t: 2 }],
        copy: [{ type: 'cnot', c: 2, t: 3 }, { type: 'cnot', c: 0, t: 3 }],
        evalW: (a, b) => a & b,
        evalF: (a, b) => (a & b) ^ a,
      },
      {
        title: 'f(x_1,x_2) = (x_1 \\land \\neg x_2) \\oplus x_2',
        wFormula: 'w = x_1 \\land \\neg x_2',
        compute: [{ type: 'x', t: 1 }, { type: 'toffoli', c1: 0, c2: 1, t: 2 }, { type: 'x', t: 1 }],
        copy: [{ type: 'cnot', c: 2, t: 3 }, { type: 'cnot', c: 1, t: 3 }],
        evalW: (a, b) => a & (1 - b),
        evalF: (a, b) => (a & (1 - b)) ^ b,
      },
      {
        title: 'f(x_1,x_2) = (\\neg x_1 \\land x_2) \\oplus x_1',
        wFormula: 'w = \\neg x_1 \\land x_2',
        compute: [{ type: 'x', t: 0 }, { type: 'toffoli', c1: 0, c2: 1, t: 2 }, { type: 'x', t: 0 }],
        copy: [{ type: 'cnot', c: 2, t: 3 }, { type: 'cnot', c: 0, t: 3 }],
        evalW: (a, b) => (1 - a) & b,
        evalF: (a, b) => ((1 - a) & b) ^ a,
      },
      {
        title: 'f(x_1,x_2) = (x_1 \\oplus x_2) \\land x_2',
        wFormula: 'w = x_1 \\oplus x_2',
        compute: [{ type: 'cnot', c: 0, t: 2 }, { type: 'cnot', c: 1, t: 2 }],
        copy: [{ type: 'toffoli', c1: 2, c2: 1, t: 3 }],
        evalW: (a, b) => a ^ b,
        evalF: (a, b) => (a ^ b) & b,
      },
      {
        title: 'f(x_1,x_2) = (x_1 \\land x_2) \\oplus x_1 \\oplus x_2',
        wFormula: 'w = x_1 \\land x_2',
        compute: [{ type: 'toffoli', c1: 0, c2: 1, t: 2 }],
        copy: [{ type: 'cnot', c: 2, t: 3 }, { type: 'cnot', c: 0, t: 3 }, { type: 'cnot', c: 1, t: 3 }],
        evalW: (a, b) => a & b,
        evalF: (a, b) => (a & b) ^ a ^ b,
      },
      {
        title: 'f(x_1,x_2) = \\neg(x_1 \\land x_2) \\oplus x_2',
        wFormula: 'w = \\neg(x_1 \\land x_2)',
        compute: [{ type: 'toffoli', c1: 0, c2: 1, t: 2 }, { type: 'x', t: 2 }],
        copy: [{ type: 'cnot', c: 2, t: 3 }, { type: 'cnot', c: 1, t: 3 }],
        evalW: (a, b) => 1 - (a & b),
        evalF: (a, b) => (1 - (a & b)) ^ b,
      },
    ];

    let curIdx = 0;

    function drawGate(g, x, ys, col) {
      if (g.type === 'x') {
        const y = ys[g.t];
        el('rect', { x: x - 11, y: y - 11, width: 22, height: 22, rx: 4, fill: 'var(--paper)', stroke: col, 'stroke-width': 1.6 }, svg);
        svgText(svg, x, y + 4, 'X', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: col });
      } else if (g.type === 'cnot') {
        const yc = ys[g.c], yt = ys[g.t];
        el('line', { x1: x, y1: yc, x2: x, y2: yt, stroke: col, 'stroke-width': 1.8 }, svg);
        el('circle', { cx: x, cy: yc, r: 4.5, fill: col }, svg);
        el('circle', { cx: x, cy: yt, r: 9.5, fill: 'var(--paper)', stroke: col, 'stroke-width': 1.8 }, svg);
        el('line', { x1: x - 6, y1: yt, x2: x + 6, y2: yt, stroke: col, 'stroke-width': 1.6 }, svg);
        el('line', { x1: x, y1: yt - 6, x2: x, y2: yt + 6, stroke: col, 'stroke-width': 1.6 }, svg);
      } else if (g.type === 'toffoli') {
        const y1 = ys[g.c1], y2 = ys[g.c2], yt = ys[g.t];
        const yMin = Math.min(y1, y2, yt), yMax = Math.max(y1, y2, yt);
        el('line', { x1: x, y1: yMin, x2: x, y2: yMax, stroke: col, 'stroke-width': 1.8 }, svg);
        el('circle', { cx: x, cy: y1, r: 4.5, fill: col }, svg);
        el('circle', { cx: x, cy: y2, r: 4.5, fill: col }, svg);
        el('circle', { cx: x, cy: yt, r: 9.5, fill: 'var(--paper)', stroke: col, 'stroke-width': 1.8 }, svg);
        el('line', { x1: x - 6, y1: yt, x2: x + 6, y2: yt, stroke: col, 'stroke-width': 1.6 }, svg);
        el('line', { x1: x, y1: yt - 6, x2: x, y2: yt + 6, stroke: col, 'stroke-width': 1.6 }, svg);
      }
    }

    function draw() {
      clearSvg(svg, W, H);
      const spec = catalog[curIdx];
      const isDirty = gmode === 'dirty';
      const isPhase = gmode === 'phase';
      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.gmode === gmode)));
      const accent = isDirty ? C.coral : (isPhase ? C.violet : C.teal);

      // Top panel: spacious 4-wire circuit with clear Compute / Copy / Uncompute zone shading
      el('rect', { x: 16, y: 10, width: 688, height: 168, rx: 8, fill: accent, 'fill-opacity': 0.04, stroke: accent, 'stroke-opacity': 0.25 }, svg);
      svgMath(svg, 32, 28, `\\text{Example: } ${spec.title}`, { size: 12.5, anchor: 'start', color: 'var(--ink)' });
      const statusTex = isDirty
        ? `\\text{Dirty: } ${spec.wFormula}\\text{ left behind}`
        : isPhase
          ? '\\text{Clean phase oracle } O_f'
          : '\\text{Clean bit oracle } U_f';
      svgMath(svg, 688, 28, statusTex, { size: 11.5, anchor: 'end', color: accent });

      const ys = [64, 94, 124, 154];
      const inLbl = ['\\ket{x_1}', '\\ket{x_2}', '\\ket{0}_w', isPhase ? '\\ket{-}_t' : '\\ket{0}_t'];
      const outLbl = isPhase
        ? ['(-1)^{f}\\ket{x_1}', '\\ket{x_2}', '\\ket{0}_w', '\\ket{-}_t']
        : ['\\ket{x_1}', '\\ket{x_2}', isDirty ? '\\ket{w(x)}_w' : '\\ket{0}_w', '\\ket{f(x)}_t'];

      ys.forEach((y, i) => {
        el('line', { x1: 84, y1: y, x2: 598, y2: y, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.5 }, svg);
        svgMath(svg, 76, y, inLbl[i], { size: 11.5, anchor: 'end', color: i === 2 ? accent : 'var(--ink)' });
        svgMath(svg, 606, y, outLbl[i], { size: 11.5, anchor: 'start', color: i === 2 ? accent : (isPhase && i === 0 ? C.violet : 'var(--ink)') });
      });

      // Lay out gates into three clean horizontal zones: Compute (116..266), Copy (296..412), Uncompute (442..576)
      const placeZone = (gates, x0, x1, col, labelTex) => {
        if (!gates.length) return;
        el('rect', { x: x0 - 16, y: 44, width: (x1 - x0) + 32, height: 124, rx: 6, fill: col, 'fill-opacity': 0.06, stroke: col, 'stroke-opacity': 0.25, 'stroke-dasharray': '4 3' }, svg);
        svgMath(svg, (x0 + x1) / 2, 52, labelTex, { size: 10.5, color: col });
        const step = gates.length > 1 ? (x1 - x0) / (gates.length - 1) : 0;
        const base = gates.length === 1 ? (x0 + x1) / 2 : x0;
        gates.forEach((g, idx) => drawGate(g, base + idx * step, ys, col));
      };
      placeZone(spec.compute, 124, 244, C.blue, '\\text{Compute } C');
      placeZone(spec.copy, 294, 398, isPhase ? C.violet : C.indigo, isPhase ? '\\text{Kickback}' : '\\text{Copy } f');
      if (!isDirty) {
        placeZone([...spec.compute].reverse(), 448, 568, C.teal, '\\text{Uncompute } C^\\dagger');
      } else {
        el('rect', { x: 444, y: 106, width: 136, height: 34, rx: 6, fill: C.coral, 'fill-opacity': 0.12, stroke: C.coral, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }, svg);
        svgMath(svg, 512, 123, 'w(x)\\text{ not erased}', { size: 11.5, color: C.coral });
      }

      // Bottom panel: clean state decomposition (2 entangled sectors vs 1 factored state)
      el('rect', { x: 16, y: 190, width: 688, height: 112, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);

      const branches = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => ({
        xStr: `${a}${b}`,
        w: isDirty ? spec.evalW(a, b) : 0,
        f: spec.evalF(a, b),
      }));
      const w0 = branches.filter(b => b.w === 0);
      const w1 = branches.filter(b => b.w === 1);

      if (isDirty) {
        svgText(svg, 360, 212, 'Resulting superposition splits into two entangled workspace sectors:', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: C.coral });
        const s0 = w0.map(b => `\\ket{${b.xStr}}\\ket{${b.f}}_t`).join(' + ');
        const s1 = w1.map(b => `\\ket{${b.xStr}}\\ket{${b.f}}_t`).join(' + ');
        // Sector |0>_w
        el('rect', { x: 32, y: 224, width: 320, height: 48, rx: 6, fill: C.teal, 'fill-opacity': 0.08, stroke: C.teal, 'stroke-opacity': 0.35 }, svg);
        svgMath(svg, 192, 248, `\\tfrac{1}{2}\\big(${s0}\\big)\\otimes\\ket{0}_w`, { size: 11.5, color: 'var(--ink)', maxWidth: 304 });
        // Plus sign
        svgMath(svg, 360, 248, '+', { size: 14, color: C.coral });
        // Sector |1>_w
        el('rect', { x: 368, y: 224, width: 320, height: 48, rx: 6, fill: C.coral, 'fill-opacity': 0.1, stroke: C.coral, 'stroke-opacity': 0.4 }, svg);
        svgMath(svg, 528, 248, `\\tfrac{1}{2}\\big(${s1}\\big)\\otimes\\ket{1}_w`, { size: 11.5, color: 'var(--ink)', maxWidth: 304 });
        svgMath(svg, 360, 288, '\\text{Entangled: branches in }\\ket{0}_w\\text{ and }\\ket{1}_w\\text{ sit in orthogonal subspaces and cannot interfere.}', { size: 11.5, color: 'var(--muted)', maxWidth: 660 });
        setReadout(readout, `<strong>Dirty oracle:</strong> because \\(${spec.wFormula}\\) depends on \\(x\\), the workspace retains a which-path record and cannot be factored out.`);
      } else if (!isPhase) {
        svgMath(svg, 360, 210, '\\text{After uncomputation, all 4 branches share }\\ket{0}_w\\text{ and the workspace factors out:}', { size: 12, color: C.teal });
        const sAll = branches.map(b => `\\ket{${b.xStr}}\\ket{${b.f}}_t`).join(' + ');
        el('rect', { x: 32, y: 224, width: 656, height: 48, rx: 6, fill: C.teal, 'fill-opacity': 0.08, stroke: C.teal, 'stroke-opacity': 0.4 }, svg);
        svgMath(svg, 360, 248, `\\tfrac{1}{2}\\big(${sAll}\\big)\\otimes\\ket{0}_w`, { size: 12.5, color: 'var(--ink)', maxWidth: 636 });
        svgText(svg, 360, 290, 'Clean bit oracle: workspace is unentangled and ready for reuse.', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
        setReadout(readout, '<strong>Clean bit oracle:</strong> running \\(C^\\dagger\\) resets \\(w\\to 0\\) on every branch without touching the target, costing \\(2G+1\\) gates.');
      } else {
        svgMath(svg, 360, 210, '\\text{With target }\\ket{-}\\text{, both workspace and target factor out cleanly:}', { size: 12, color: C.violet });
        const sPhase = branches.map((b, i) => `${i === 0 ? (b.f ? '-' : '') : (b.f ? ' - ' : ' + ')}\\ket{${b.xStr}}`).join('');
        el('rect', { x: 32, y: 224, width: 656, height: 48, rx: 6, fill: C.violet, 'fill-opacity': 0.08, stroke: C.violet, 'stroke-opacity': 0.4 }, svg);
        svgMath(svg, 360, 248, `\\tfrac{1}{2}\\big(${sPhase}\\big)\\otimes\\ket{0}_w\\otimes\\ket{-}_t`, { size: 12.5, color: 'var(--ink)', maxWidth: 636 });
        svgText(svg, 360, 290, 'Clean phase oracle: f(x) lives purely in the relative signs on the input register.', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
        setReadout(readout, '<strong>Clean phase oracle:</strong> preparing the target in \\(\\ket{-}\\) kicks \\((-1)^{f(x)}\\) onto \\(\\ket{x}\\) while leaving both workspace and target unentangled.');
      }
    }

    if (randBtn) randBtn.addEventListener('click', () => {
      let next;
      do { next = Math.floor(Math.random() * catalog.length); } while (next === curIdx);
      curIdx = next;
      draw();
    });
    modeBtns.forEach(b => b.addEventListener('click', () => { gmode = b.dataset.gmode; draw(); }));
    draw();
  }

  // --- Ch2.1.1b: Dirty oracle vs Compute-Copy-Uncompute vs Phase oracle ---
  function initCh2Uncompute(fig) {
    const W = 720, H = 248;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const btns = [...fig.querySelectorAll('[data-umode]')];
    let umode = 'clean';

    function draw() {
      clearSvg(svg, W, H);
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.umode === umode)));
      const col = umode === 'dirty' ? C.coral : (umode === 'clean' ? C.teal : C.violet);
      el('rect', { x: 16, y: 12, width: 688, height: 224, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);

      const ys = [72, 130, 188];
      const inLbls = umode === 'phase' ? ['\\ket{x}', '\\ket{0}_w', '\\ket{-}_t'] : ['\\ket{x}', '\\ket{0}_w', '\\ket{y}_t'];
      const outLbls = umode === 'dirty'
        ? ['\\ket{x}', '\\ket{w(x)}_w', '\\ket{y\\oplus f(x)}_t']
        : umode === 'clean'
          ? ['\\ket{x}', '\\ket{0}_w', '\\ket{y\\oplus f(x)}_t']
          : ['(-1)^{f(x)}\\ket{x}', '\\ket{0}_w', '\\ket{-}_t'];

      ys.forEach((y, i) => {
        el('line', { x1: 112, y1: y, x2: 560, y2: y, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.6 }, svg);
        svgMath(svg, 102, y, inLbls[i], { size: 12, anchor: 'end', color: 'var(--ink)' });
        svgMath(svg, 570, y, outLbls[i], {
          size: 12, anchor: 'start',
          color: i === 1 ? (umode === 'dirty' ? C.coral : C.emerald) : (umode === 'phase' && i === 0 ? C.violet : 'var(--ink)'),
        });
      });

      // Compute block C (wires 0 & 1)
      el('rect', { x: 158, y: 50, width: 108, height: 102, rx: 7, fill: C.blue, 'fill-opacity': 0.14, stroke: C.blue, 'stroke-width': 1.6 }, svg);
      svgMath(svg, 212, 94, '\\text{Compute } C', { size: 12.5, color: C.blue });
      svgText(svg, 212, 116, 'Toffoli / CNOT', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });

      // Copy CNOT (wire 1 -> wire 2)
      const cx = 338;
      el('line', { x1: cx, y1: 130, x2: cx, y2: 188, stroke: col, 'stroke-width': 2 }, svg);
      el('circle', { cx, cy: 130, r: 5, fill: col }, svg);
      el('circle', { cx, cy: 188, r: 11, fill: 'var(--paper)', stroke: col, 'stroke-width': 2 }, svg);
      el('line', { x1: cx - 7, y1: 188, x2: cx + 7, y2: 188, stroke: col, 'stroke-width': 1.8 }, svg);
      el('line', { x1: cx, y1: 181, x2: cx, y2: 195, stroke: col, 'stroke-width': 1.8 }, svg);
      svgMath(svg, cx, 38, umode === 'phase' ? '\\text{Kickback }(-1)^{f(x)}' : '\\text{Copy }f(x)', { size: 11.5, color: col });

      // Uncompute block C† (only in clean & phase modes)
      if (umode !== 'dirty') {
        el('rect', { x: 410, y: 50, width: 116, height: 102, rx: 7, fill: C.teal, 'fill-opacity': 0.16, stroke: C.teal, 'stroke-width': 1.6 }, svg);
        svgMath(svg, 468, 94, '\\text{Uncompute } C^\\dagger', { size: 12.5, color: C.teal });
        svgMath(svg, 468, 116, 'w(x) \\to 0', { size: 11.5, color: 'var(--muted)' });
      } else {
        el('rect', { x: 410, y: 112, width: 116, height: 36, rx: 6, fill: C.coral, 'fill-opacity': 0.14, stroke: C.coral, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, svg);
        svgMath(svg, 468, 130, 'w(x)\\text{ left behind}', { size: 11.5, color: C.coral });
      }

      const notes = {
        dirty: '<strong>Dirty oracle:</strong> skipping \\(C^\\dagger\\) leaves garbage \\(\\ket{w(x)}\\) entangled with \\(\\ket{x}\\), acting as a which-path record that ruins downstream interference.',
        clean: '<strong>Compute–copy–uncompute:</strong> running \\(C^\\dagger\\) after copying \\(f(x)\\) resets every workspace qubit to \\(\\ket{0}\\), yielding a clean bit oracle in \\(2G+1\\) gates.',
        phase: '<strong>Phase oracle:</strong> setting the target of a clean bit oracle to \\(\\ket{-}\\) kicks \\((-1)^{f(x)}\\) onto \\(\\ket{x}\\) while leaving both workspace and target unentangled and reusable.',
      };
      setReadout(readout, notes[umode]);
    }
    btns.forEach(b => b.addEventListener('click', () => { umode = b.dataset.umode; draw(); }));
    draw();
  }

  // --- Ch2.1.2: Hadamard test (Re vs Im quadrature) ---
  function initCh2HadamardTest(fig) {
    const W = 720, H = 248;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const phiSel = fig.querySelector('[data-control="ht-phi"]');
    const qBtns = [...fig.querySelectorAll('[data-quad]')];
    let quad = 're';

    function draw() {
      clearSvg(svg, W, H);
      const phi = Number(phiSel ? phiSel.value : Math.PI / 2);
      qBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.quad === quad)));
      const p0 = quad === 're' ? (1 + Math.cos(phi)) / 2 : (1 + Math.sin(phi)) / 2;
      const col = quad === 're' ? C.blue : C.violet;

      // Left: Unit circle showing eigenphase e^{i phi} and its Re/Im projection
      el('rect', { x: 16, y: 12, width: 280, height: 224, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 156, 32, '\\text{Eigenvalue } e^{i\\phi}\\text{ on unit circle}', { size: 12, color: 'var(--ink)' });
      const cx = 156, cy = 132, R = 74;
      el('circle', { cx, cy, r: R, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
      el('line', { x1: cx - R - 10, y1: cy, x2: cx + R + 10, y2: cy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      el('line', { x1: cx, y1: cy - R - 10, x2: cx, y2: cy + R + 10, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      const px = cx + R * Math.cos(phi), py = cy - R * Math.sin(phi);
      if (quad === 're') {
        el('line', { x1: cx, y1: cy, x2: px, y2: cy, stroke: col, 'stroke-width': 3 }, svg);
        el('line', { x1: px, y1: py, x2: px, y2: cy, stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
      } else {
        el('line', { x1: cx, y1: cy, x2: cx, y2: py, stroke: col, 'stroke-width': 3 }, svg);
        el('line', { x1: px, y1: py, x2: cx, y2: py, stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
      }
      el('line', { x1: cx, y1: cy, x2: px, y2: py, stroke: C.emerald, 'stroke-width': 2 }, svg);
      el('circle', { cx: px, cy: py, r: 5.5, fill: C.emerald, stroke: '#ffffff', 'stroke-width': 1.5 }, svg);
      svgText(svg, cx + R + 16, cy + 4, 'Re', { 'font-size': 11.5, fill: 'var(--muted)' });
      svgText(svg, cx + 6, cy - R - 12, 'Im', { 'font-size': 11.5, fill: 'var(--muted)' });

      // Right: Curve Pr[0](phi) + live readout bars
      el('rect', { x: 312, y: 12, width: 392, height: 224, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgMath(svg, 508, 32, quad === 're' ? '\\Pr[0] = \\frac{1 + \\cos\\phi}{2}' : '\\Pr[0] = \\frac{1 + \\sin\\phi}{2}\\;(\\text{with }S^\\dagger)', { size: 12.5, color: col });

      const gx = 352, gy = 178, gw = 316, gh = 112;
      el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: gx, y1: gy, x2: gx, y2: gy - gh, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const a = (2 * Math.PI * i) / 60;
        const val = quad === 're' ? (1 + Math.cos(a)) / 2 : (1 + Math.sin(a)) / 2;
        pts.push(`${(gx + (i / 60) * gw).toFixed(1)},${(gy - val * gh).toFixed(1)}`);
      }
      el('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 2.5 }, svg);
      const dx = gx + (phi / (2 * Math.PI)) * gw, dy = gy - p0 * gh;
      el('line', { x1: dx, y1: gy, x2: dx, y2: dy, stroke: C.emerald, 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }, svg);
      el('circle', { cx: dx, cy: dy, r: 5.5, fill: C.emerald, stroke: '#ffffff', 'stroke-width': 1.5 }, svg);
      ['0', '\\pi/2', '\\pi', '3\\pi/2', '2\\pi'].forEach((lbl, idx) => {
        svgMath(svg, gx + (idx / 4) * gw, gy + 16, lbl, { size: 11.5, color: 'var(--muted)' });
      });
      svgMath(svg, 508, 218, `\\Pr[0] = ${p0.toFixed(3)},\\qquad \\Pr[1] = ${(1 - p0).toFixed(3)}`, { size: 12, color: C.emerald });

      const qName = quad === 're' ? '\\cos\\phi' : '\\sin\\phi';
      const qVal = quad === 're' ? Math.cos(phi) : Math.sin(phi);
      setReadout(readout, `<strong>Hadamard test (${quad === 're' ? 'real' : 'imaginary'} quadrature):</strong> \\(${qName} = ${qVal.toFixed(3)}\\), giving \\(\\Pr[0] = ${p0.toFixed(3)}\\). Combining both quadratures determines \\(\\phi\\) unambiguously modulo \\(2\\pi\\).`);
    }
    if (phiSel) phiSel.addEventListener('change', draw);
    qBtns.forEach(b => b.addEventListener('click', () => { quad = b.dataset.quad; draw(); }));
    draw();
  }

  // --- Ch2.2.1: 3-qubit Hadamard sign table ---
  function initCh2HadamardSigns(fig) {
    const W = 720, H = 224;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const rowSel = fig.querySelector('[data-control="h-row"]');

    const parity = n => { let p = 0; while (n) { p ^= n & 1; n >>= 1; } return p; };

    function draw() {
      clearSvg(svg, W, H);
      const s = Number(rowSel ? rowSel.value : 5);
      const sStr = s.toString(2).padStart(3, '0');

      el('rect', { x: 16, y: 12, width: 688, height: 200, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 360, 34, `\\text{Row } s = ${sStr}\\text{ of } H^{\\otimes 3}:\\; (-1)^{s\\cdot x}\\text{ across all 8 inputs}`, { size: 12.5, color: C.blue });

      const baseY = 122, bw = 58, gap = 22, sx = 54;
      el('line', { x1: 38, y1: baseY, x2: 682, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      let plusCount = 0;
      for (let x = 0; x < 8; x++) {
        const dot = parity(s & x);
        const sign = dot === 0 ? 1 : -1;
        if (sign > 0) plusCount++;
        const bx = sx + x * (bw + gap);
        const col = sign > 0 ? C.blue : C.coral;
        el('rect', { x: bx, y: sign > 0 ? baseY - 48 : baseY, width: bw, height: 48, rx: 4, fill: col, 'fill-opacity': 0.85 }, svg);
        svgText(svg, bx + bw / 2, sign > 0 ? baseY - 54 : baseY + 62, sign > 0 ? '+1' : '−1', {
          'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: col,
        });
        svgText(svg, bx + bw / 2, 198, x.toString(2).padStart(3, '0'), {
          'text-anchor': 'middle', 'font-size': 11.5, 'font-family': 'ui-monospace, monospace', fill: 'var(--muted)',
        });
      }
      setReadout(readout, s === 0
        ? `<strong>Row \\(s = 000\\):</strong> all \\(8\\) signs are \\(+1\\) (the uniform superposition).`
        : `<strong>Row \\(s = ${sStr}\\):</strong> exactly \\(${plusCount}\\) entries are \\(+1\\) and \\(${8 - plusCount}\\) are \\(-1\\). Applying \\(H^{\\otimes 3}\\) to this sign pattern collapses \\(100\\%\\) of amplitude onto \\(\\ket{${sStr}}\\).`);
    }
    if (rowSel) rowSel.addEventListener('change', draw);
    draw();
  }

  // --- Ch2.2.2: Bernstein-Vazirani 3-qubit simulator ---
  function initCh2BV(fig) {
    const W = 720, H = 248;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const sSel = fig.querySelector('[data-control="bv-s"]');
    const stepBtns = [...fig.querySelectorAll('[data-bvstep]')];
    let step = 2;

    const parity = n => { let p = 0; while (n) { p ^= n & 1; n >>= 1; } return p; };

    function draw() {
      clearSvg(svg, W, H);
      const s = Number(sSel ? sSel.value : 5);
      const sStr = s.toString(2).padStart(3, '0');
      stepBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.bvstep) === step)));

      const col = step === 0 ? C.teal : (step === 1 ? C.blue : C.emerald);
      el('rect', { x: 16, y: 12, width: 688, height: 224, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);
      const titles = [
        '\\text{Stage 1: Uniform superposition } H^{\\otimes 3}\\ket{000}',
        `\\text{Stage 2: Phase query imprints } (-1)^{x\\cdot ${sStr}}`,
        `\\text{Stage 3: Final } H^{\\otimes 3}\\text{ collapses }100\\%\\text{ onto }\\ket{${sStr}}`,
      ];
      svgMath(svg, 360, 34, titles[step], { size: 12.5, color: col });

      const baseY = step === 1 ? 132 : 196;
      const maxH = step === 1 ? 54 : 122;
      const bw = 58, gap = 22, sx = 54;
      el('line', { x1: 38, y1: baseY, x2: 682, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);

      for (let x = 0; x < 8; x++) {
        let amp = 0;
        if (step === 0) amp = 0.354;
        else if (step === 1) amp = parity(s & x) === 0 ? 0.354 : -0.354;
        else amp = x === s ? 1 : 0;

        const bx = sx + x * (bw + gap);
        const h = Math.abs(amp) * maxH;
        const bCol = step === 2 ? C.emerald : (amp >= 0 ? col : C.coral);
        if (h > 0.5) {
          el('rect', { x: bx, y: amp >= 0 ? baseY - h : baseY, width: bw, height: h, rx: 4, fill: bCol, 'fill-opacity': step === 2 ? 0.94 : 0.84 }, svg);
        }
        if (step === 1) {
          svgText(svg, bx + bw / 2, amp >= 0 ? baseY - h - 7 : baseY + h + 15, amp >= 0 ? '+' : '−', {
            'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: bCol,
          });
        } else if (step === 2 && x === s) {
          svgText(svg, bx + bw / 2, baseY - h - 8, '100%', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: C.emerald });
        }
        svgText(svg, bx + bw / 2, 220, x.toString(2).padStart(3, '0'), {
          'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': step === 2 && x === s ? 700 : 400,
          'font-family': 'ui-monospace, monospace', fill: step === 2 && x === s ? C.emerald : 'var(--muted)',
        });
      }

      const notes = [
        '<strong>Superposition:</strong> all \\(8\\) basis states start with equal positive amplitude \\(1/\\sqrt{8}\\).',
        `<strong>1 phase query:</strong> \\(O_{f_s}\\) imprints \\((-1)^{x\\cdot ${sStr}}\\) across all \\(8\\) states in a single call.`,
        `<strong>Exact readout:</strong> because \\(H^{\\otimes 3}\\) is self-inverse, measuring returns \\(s = ${sStr}\\) with probability \\(1\\)—using \\(1\\) quantum query instead of \\(n=3\\) classical queries.`,
      ];
      setReadout(readout, notes[step]);
    }
    if (sSel) sSel.addEventListener('change', draw);
    stepBtns.forEach(b => b.addEventListener('click', () => { step = Number(b.dataset.bvstep); draw(); }));
    draw();
  }

  // --- Ch2.2.3: Deutsch-Jozsa promise explorer ---
  function initCh2DJ(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const kSel = fig.querySelector('[data-control="dj-k"]');

    function draw() {
      clearSvg(svg, W, H);
      const k = Number(kSel ? kSel.value : 4);
      const inPromise = k === 0 || k === 4 || k === 8;
      const prob0 = Math.pow(1 - (2 * k) / 8, 2);
      const col = k === 0 || k === 8 ? C.emerald : (k === 4 ? C.blue : C.amber);

      el('rect', { x: 16, y: 12, width: 688, height: 212, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);
      svgMath(svg, 360, 34, `\\Pr[000] = (1 - 2k/8)^2\\text{ across } k \\in \\{0,\\dots,8\\}\\;\\;(\\text{selected } k = ${k})`, { size: 12.5, color: col });

      const baseY = 186, maxH = 116, bw = 46, gap = 24, sx = 54;
      el('line', { x1: 38, y1: baseY, x2: 682, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      for (let i = 0; i <= 8; i++) {
        const p = Math.pow(1 - (2 * i) / 8, 2);
        const bx = sx + i * (bw + gap);
        const h = p * maxH;
        const on = i === k;
        const pCol = (i === 0 || i === 8) ? C.emerald : (i === 4 ? C.blue : C.amber);
        if (h > 0.5) {
          el('rect', { x: bx, y: baseY - h, width: bw, height: h, rx: 4, fill: pCol, 'fill-opacity': on ? 0.94 : 0.28, stroke: on ? pCol : 'none', 'stroke-width': on ? 2 : 0 }, svg);
        } else {
          el('rect', { x: bx, y: baseY - 4, width: bw, height: 4, rx: 2, fill: pCol, 'fill-opacity': on ? 0.95 : 0.35 }, svg);
        }
        if (on) {
          svgText(svg, bx + bw / 2, baseY - Math.max(10, h) - 8, `${(p * 100).toFixed(1)}%`, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: pCol });
        }
        svgText(svg, bx + bw / 2, 206, `k=${i}`, { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': on ? 700 : 400, fill: on ? pCol : 'var(--muted)' });
      }

      setReadout(readout, inPromise
        ? `<strong>Inside the promise (\\(k=${k}\\)):</strong> \\(\\Pr[000] = ${prob0.toFixed(3)}\\) — ${k === 4 ? 'balanced function never outputs \\(000\\).' : 'constant function outputs \\(000\\) with certainty.'}`
        : `<strong>Outside the promise (\\(k=${k}\\)):</strong> \\(\\Pr[000] = ${prob0.toFixed(4)}\\). The circuit produces a mixed distribution because the promise is violated.`);
    }
    if (kSel) kSel.addEventListener('change', draw);
    draw();
  }

  // --- Ch2.3.1: Simon's orthogonal sampler ---
  function initCh2Simon(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const sSel = fig.querySelector('[data-control="simon-s"]');
    const sampleBtn = fig.querySelector('[data-action="sample"]');
    const parity = n => { let p = 0; while (n) { p ^= n & 1; n >>= 1; } return p; };
    let lastZ = null;

    function draw() {
      clearSvg(svg, W, H);
      const s = Number(sSel ? sSel.value : 6);
      const sStr = s.toString(2).padStart(3, '0');
      const allowed = [];
      for (let z = 0; z < 8; z++) if (parity(s & z) === 0) allowed.push(z);
      if (lastZ === null || !allowed.includes(lastZ)) lastZ = allowed[1];

      el('rect', { x: 16, y: 12, width: 688, height: 212, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.26 }, svg);
      svgMath(svg, 360, 34, `\\text{Simon’s output for } s = ${sStr}:\\;\\text{only } z \\text{ with } s\\cdot z = 0\\text{ survive}`, { size: 12.5, color: C.violet });

      const baseY = 186, maxH = 112, bw = 58, gap = 22, sx = 54;
      el('line', { x1: 38, y1: baseY, x2: 682, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      for (let z = 0; z < 8; z++) {
        const ok = parity(s & z) === 0;
        const picked = z === lastZ;
        const bx = sx + z * (bw + gap);
        const h = ok ? maxH * 0.78 : 4;
        const bCol = picked ? C.emerald : (ok ? C.violet : 'var(--muted)');
        el('rect', { x: bx, y: baseY - h, width: bw, height: h, rx: 4, fill: bCol, 'fill-opacity': picked ? 0.95 : (ok ? 0.55 : 0.2) }, svg);
        if (ok) {
          svgText(svg, bx + bw / 2, baseY - h - 8, picked ? 'sampled!' : '25%', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: bCol });
        }
        svgText(svg, bx + bw / 2, 206, z.toString(2).padStart(3, '0'), {
          'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': picked ? 700 : 400,
          'font-family': 'ui-monospace, monospace', fill: picked ? C.emerald : (ok ? C.violet : 'var(--muted)'),
        });
      }
      const zStr = lastZ.toString(2).padStart(3, '0');
      setReadout(readout, `<strong>Sampled \\(z = ${zStr}\\):</strong> satisfies \\(${sStr}\\cdot ${zStr} = 0 \\pmod 2\\). Every forbidden string (\\(s\\cdot z = 1\\)) cancels to \\(0\\%\\).`);
    }
    if (sSel) sSel.addEventListener('change', () => { lastZ = null; draw(); });
    if (sampleBtn) sampleBtn.addEventListener('click', () => {
      const s = Number(sSel ? sSel.value : 6);
      const allowed = [];
      for (let z = 0; z < 8; z++) if (parity(s & z) === 0) allowed.push(z);
      lastZ = allowed[Math.floor(Math.random() * allowed.length)];
      draw();
    });
    draw();
  }

  // --- Ch2.3.2: GF(2) solver visual ---
  function initCh2GF2(fig) {
    const W = 720, H = 228;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const sSel = fig.querySelector('[data-control="gf2-s"]');
    const stepBtns = [...fig.querySelectorAll('[data-gf2step]')];
    const parity = n => { let p = 0; while (n) { p ^= n & 1; n >>= 1; } return p; };
    let gstep = 1;

    function draw() {
      clearSvg(svg, W, H);
      const s = Number(sSel ? sSel.value : 6);
      const sStr = s.toString(2).padStart(3, '0');
      stepBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.gf2step) === gstep)));

      // Pick two linearly independent nonzero vectors orthogonal to s
      const orth = [];
      for (let z = 1; z < 8; z++) if (parity(s & z) === 0) orth.push(z);
      const z1 = orth[0], z2 = orth[1];
      const eqs = gstep === 0 ? [z1] : [z1, z2];
      const survivors = [];
      for (let c = 0; c < 8; c++) {
        if (eqs.every(z => parity(c & z) === 0)) survivors.push(c);
      }

      const col = gstep === 1 ? C.emerald : C.amber;
      el('rect', { x: 16, y: 12, width: 688, height: 204, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.26 }, svg);

      // Left box: Collected GF(2) equations
      el('rect', { x: 32, y: 28, width: 256, height: 172, rx: 7, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgText(svg, 160, 52, 'Collected GF(2) equations', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: 'var(--ink)' });
      eqs.forEach((z, i) => {
        const zStr = z.toString(2).padStart(3, '0');
        el('rect', { x: 48, y: 70 + i * 48, width: 224, height: 34, rx: 5, fill: C.blue, 'fill-opacity': 0.1, stroke: C.blue, 'stroke-opacity': 0.35 }, svg);
        svgMath(svg, 160, 87 + i * 48, `z^{(${i + 1})} = ${zStr} \\implies ${zStr}\\cdot s = 0`, { size: 12, color: C.blue });
      });

      // Right box: Remaining candidate secrets
      el('rect', { x: 312, y: 28, width: 376, height: 172, rx: 7, fill: 'var(--paper)', stroke: col, 'stroke-opacity': 0.4 }, svg);
      svgText(svg, 500, 52, gstep === 0 ? '4 candidates survive (need 1 more equation)' : `Unique nonzero solution found: s = ${sStr}`, {
        'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: col,
      });
      for (let c = 0; c < 8; c++) {
        const row = Math.floor(c / 4), colIdx = c % 4;
        const bx = 334 + colIdx * 86, by = 74 + row * 56;
        const ok = survivors.includes(c);
        const isTrue = gstep === 1 && c === s;
        el('rect', {
          x: bx, y: by, width: 74, height: 40, rx: 6,
          fill: isTrue ? C.emerald : (ok ? col : 'var(--muted)'),
          'fill-opacity': isTrue ? 0.94 : (ok ? 0.14 : 0.06),
          stroke: isTrue ? C.emerald : (ok ? col : 'var(--line-strong, var(--line, #c4d1dc))'),
          'stroke-width': isTrue ? 2 : 1.2,
        }, svg);
        svgText(svg, bx + 37, by + 25, c.toString(2).padStart(3, '0'), {
          'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': ok ? 700 : 400,
          'font-family': 'ui-monospace, monospace', fill: isTrue ? '#ffffff' : (ok ? col : 'var(--muted)'),
        });
      }

      setReadout(readout, gstep === 0
        ? `<strong>1 equation:</strong> cuts the \\(8\\) candidates in half to \\(4\\) strings. One more independent sample is needed.`
        : `<strong>2 independent equations (\\(n-1=2\\)):</strong> Gaussian elimination over GF(2) leaves only \\(\\{000, ${sStr}\\}\\), uniquely recovering \\(s = ${sStr}\\).`);
    }
    if (sSel) sSel.addEventListener('change', draw);
    stepBtns.forEach(b => b.addEventListener('click', () => { gstep = Number(b.dataset.gf2step); draw(); }));
    draw();
  }

  // --- Ch2.4.1: Phase-gradient continuous kickback on the unit circle ---
  function initCh2PhaseGrad(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const valSel = fig.querySelector('[data-control="pg-val"]');

    function draw() {
      clearSvg(svg, W, H);
      const g = Number(valSel ? valSel.value : 3);
      const bits = g.toString(2).padStart(3, '0');
      const ang = (2 * Math.PI * g) / 8;

      // Left: Unit circle with 8th roots of unity
      el('rect', { x: 16, y: 12, width: 280, height: 212, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.24 }, svg);
      const cx = 156, cy = 122, R = 74;
      el('circle', { cx, cy, r: R, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
      el('line', { x1: cx - R - 8, y1: cy, x2: cx + R + 8, y2: cy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);
      el('line', { x1: cx, y1: cy - R - 8, x2: cx, y2: cy + R + 8, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1 }, svg);

      for (let k = 0; k < 8; k++) {
        const a = (2 * Math.PI * k) / 8;
        const px = cx + R * Math.cos(a), py = cy - R * Math.sin(a);
        const on = k === g;
        el('circle', { cx: px, cy: py, r: on ? 6.5 : 3.5, fill: on ? C.violet : 'var(--muted)', 'fill-opacity': on ? 1 : 0.4, stroke: on ? '#ffffff' : 'none', 'stroke-width': 1.5 }, svg);
      }
      const gx = cx + R * Math.cos(ang), gy = cy - R * Math.sin(ang);
      el('line', { x1: cx, y1: cy, x2: gx, y2: gy, stroke: C.violet, 'stroke-width': 2.4 }, svg);
      svgMath(svg, 156, 28, '\\text{8th roots of unity: } e^{2\\pi i g/8}', { size: 12, color: C.violet });

      // Right: Binary fraction decomposition
      el('rect', { x: 312, y: 12, width: 392, height: 212, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgMath(svg, 508, 38, `\\text{Binary register } g(x) = ${g}\\;\\;(\\text{bits } ${bits})`, { size: 13, color: 'var(--ink)' });

      const weights = ['1/2\\;(\\pi)', '1/4\\;(\\pi/2)', '1/8\\;(\\pi/4)'];
      bits.split('').forEach((b, i) => {
        const bx = 342 + i * 116, on = b === '1';
        el('rect', { x: bx, y: 62, width: 100, height: 66, rx: 7, fill: on ? C.violet : 'var(--muted)', 'fill-opacity': on ? 0.14 : 0.06, stroke: on ? C.violet : 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': on ? 1.8 : 1 }, svg);
        svgText(svg, bx + 50, 88, `bit ${i + 1} = ${b}`, { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: on ? C.violet : 'var(--muted)' });
        svgMath(svg, bx + 50, 110, weights[i], { size: 11.5, color: 'var(--muted)' });
      });

      svgMath(svg, 508, 162, `\\text{Binary fraction: } \\varphi = ${g}/8 = ${(g / 8).toFixed(3)}`, { size: 12.5, color: C.blue });
      svgMath(svg, 508, 192, `\\text{Kicked-back phase: } e^{2\\pi i\\cdot ${g}/8}\\;\\;(${g * 45}^\\circ)`, { size: 12, color: C.violet });

      setReadout(readout, `<strong>Phase-gradient kickback:</strong> adding \\(g(x)=${g}\\) modulo \\(8\\) into the Fourier state \\(\\ket{\\psi_{\\text{grad}}}\\) kicks back \\(e^{2\\pi i (${g}/8)}\\) onto \\(\\ket{x}\\) while leaving \\(\\ket{\\psi_{\\text{grad}}}\\) reusable.`);
    }
    if (valSel) valSel.addEventListener('change', draw);
    draw();
  }

  // ================= RANDOMIZED CHAPTER PRACTICE ENGINE (Ch 00, Ch 02-10) =================
  function initPracticeDrill(fig, generateProblem) {
    const promptEl = fig.querySelector('[data-prompt]');
    const choicesEl = fig.querySelector('[data-choices]');
    const scoreEl = fig.querySelector('[data-score]');
    const readout = fig.querySelector('.qa-demo-readout');
    const modeSel = fig.querySelector('[data-control="pmode"]');
    const nextBtn = fig.querySelector('[data-action="next"]');
    if (!promptEl || !choicesEl) return;

    let total = 0, correct = 0, answered = false, current = null;
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const shuffle = arr => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    function typeset(nodes) {
      if (window.MathJax && MathJax.typesetPromise) {
        MathJax.typesetPromise(nodes).catch(() => {});
      }
    }

    function renderProblem() {
      answered = false;
      const mode = modeSel ? modeSel.value : 'mixed';
      current = generateProblem(mode, { pick, randInt, shuffle });
      promptEl.innerHTML = current.prompt;
      choicesEl.innerHTML = '';
      const opts = shuffle(current.choices);
      opts.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = opt.label;
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          total += 1;
          const ok = !!opt.ok;
          if (ok) correct += 1;
          if (scoreEl) scoreEl.textContent = `Score: ${correct} / ${total}`;
          [...choicesEl.querySelectorAll('button')].forEach((b, idx) => {
            b.disabled = true;
            if (opts[idx].ok) b.classList.add('is-correct');
            else if (b === btn) b.classList.add('is-wrong');
          });
          setReadout(readout, (ok ? '<strong>Correct.</strong> ' : '<strong>Not quite.</strong> ') + current.explain);
        });
        choicesEl.appendChild(btn);
      });
      setReadout(readout, 'Select an answer to check your reasoning and view the worked explanation.');
      typeset([promptEl, choicesEl]);
    }

    if (nextBtn) nextBtn.addEventListener('click', renderProblem);
    if (modeSel) modeSel.addEventListener('change', renderProblem);
    renderProblem();
  }

  function genCh0(mode, { pick, randInt }) {
    const t = mode === 'mixed' ? pick(['inner', 'gates', 'roots']) : mode;
    if (t === 'inner') {
      const a = pick([1, 2, 3]), b = pick([1, 2, 3, 4]);
      const norm2 = a * a + b * b;
      return {
        prompt: `For the unnormalized state \\(\\ket{v} = ${a}\\ket{0} + ${b}i\\ket{1}\\), what is the probability \\(\\Pr[1]\\) after normalizing \\(\\ket{v}\\)?`,
        choices: [
          { label: `\\(${b * b}/${norm2}\\)`, ok: true },
          { label: `\\(${a * a}/${norm2}\\)`, ok: false },
          { label: `\\(${b}/${a + b}\\)`, ok: false },
          { label: `\\(${b}/${norm2}\\)`, ok: false },
        ],
        explain: `The squared norm is \\(|${a}|^2 + |${b}i|^2 = ${a * a} + ${b * b} = ${norm2}\\), so \\(\\Pr[1] = |${b}i|^2/${norm2} = ${b * b}/${norm2}\\).`,
      };
    }
    if (t === 'gates') {
      const cases = [
        { g: 'HZH', inS: '\\ket{0}', outS: '\\ket{1}', wrong: ['\\ket{0}', '\\ket{+}', '\\ket{-}'], exp: '\\(HZH = X\\), which flips \\(\\ket{0}\\) to \\(\\ket{1}\\).' },
        { g: 'HXH', inS: '\\ket{1}', outS: '-\\ket{1}', wrong: ['\\ket{0}', '\\ket{1}', '\\ket{-}'], exp: '\\(HXH = Z\\), which leaves \\(\\ket{1}\\) with a \\(-1\\) phase: \\(-\\ket{1}\\).' },
        { g: 'S^2', inS: '\\ket{+}', outS: '\\ket{-}', wrong: ['\\ket{+}', '\\ket{0}', 'i\\ket{-}'], exp: '\\(S^2 = Z\\), which flips the relative sign of \\(\\ket{+}\\) to produce \\(\\ket{-}\\).' },
        { g: 'T^2', inS: '\\ket{1}', outS: 'i\\ket{1}', wrong: ['-\\ket{1}', '\\ket{1}', 'e^{i\\pi/4}\\ket{1}'], exp: '\\(T^2 = S = \\operatorname{diag}(1, i)\\), so \\(T^2\\ket{1} = i\\ket{1}\\).' },
      ];
      const c = pick(cases);
      return {
        prompt: `What state results from applying \\(${c.g}\\) to \\(${c.inS}\\)?`,
        choices: [{ label: `\\(${c.outS}\\)`, ok: true }, ...c.wrong.map(w => ({ label: `\\(${w}\\)`, ok: false }))],
        explain: c.exp,
      };
    }
    const N = pick([4, 6, 8, 12]);
    const isZero = Math.random() < 0.45;
    const j = isZero ? pick([0, N]) : randInt(1, N - 1);
    return {
      prompt: `Evaluate the normalized roots-of-unity sum \\(\\frac{1}{${N}}\\sum_{k=0}^{${N - 1}} \\omega_{${N}}^{${j}k}\\) where \\(\\omega_{${N}} = e^{2\\pi i/${N}}\\).`,
      choices: [
        { label: isZero ? '\\(1\\)' : '\\(0\\)', ok: true },
        { label: isZero ? '\\(0\\)' : '\\(1\\)', ok: false },
        { label: `\\(1/${N}\\)`, ok: false },
        { label: `\\(-1\\)`, ok: false },
      ],
      explain: isZero
        ? `Because \\(${j} \\equiv 0 \\pmod{${N}}\\), every term equals \\(1\\), so the normalized average is \\(1\\).`
        : `Because \\(${j} \\not\\equiv 0 \\pmod{${N}}\\), \\(\\omega_{${N}}^{${j}} \\neq 1\\) and the geometric sum cancels identically to \\(0\\).`,
    };
  }

  function genCh2(mode, { pick, randInt }) {
    const t = mode === 'mixed' ? pick(['bv', 'simon', 'kickback']) : mode;
    const bits3 = ['001', '010', '011', '100', '101', '110', '111'];
    const dot = (a, b) => (Number(a[0]) * Number(b[0]) + Number(a[1]) * Number(b[1]) + Number(a[2]) * Number(b[2])) % 2;
    if (t === 'bv') {
      const s = pick(bits3), x = pick(bits3);
      const val = dot(s, x);
      return {
        prompt: `In Bernstein–Vazirani with hidden string \\(s = ${s}\\) and input \\(x = ${x}\\), what phase does the phase oracle \\(O_{f_s}\\) apply to \\(\\ket{${x}}\\)?`,
        choices: [
          { label: val === 0 ? '\\(+1\\)' : '\\(-1\\)', ok: true },
          { label: val === 0 ? '\\(-1\\)' : '\\(+1\\)', ok: false },
          { label: '\\(+i\\)', ok: false },
          { label: '\\(0\\)', ok: false },
        ],
        explain: `The bitstring inner product is \\(s\\cdot x = ${s[0]}\\cdot${x[0]} + ${s[1]}\\cdot${x[1]} + ${s[2]}\\cdot${x[2]} \\equiv ${val} \\pmod 2\\), giving phase \\((-1)^{${val}} = ${val === 0 ? '+1' : '-1'}\\).`,
      };
    }
    if (t === 'simon') {
      const s = pick(bits3);
      const ortho = bits3.filter(y => dot(y, s) === 0);
      const nonOrtho = bits3.filter(y => dot(y, s) === 1);
      const good = pick(ortho);
      const bads = nonOrtho.slice(0, 3);
      return {
        prompt: `In Simon’s algorithm with hidden XOR period \\(s = ${s}\\), which nonzero bitstring \\(y\\) can be measured with nonzero probability?`,
        choices: [
          { label: `\\(y = ${good}\\)`, ok: true },
          ...bads.map(b => ({ label: `\\(y = ${b}\\)`, ok: false })),
        ],
        explain: `Simon’s interference keeps only strings satisfying \\(y\\cdot s \\equiv 0 \\pmod 2\\). Here \\(${good}\\cdot ${s} \\equiv 0 \\pmod 2\\), while the other options have dot product \\(1\\).`,
      };
    }
    const fVal = randInt(0, 1);
    const target = pick(['\\ket{-}', '\\ket{0}']);
    const isMinus = target === '\\ket{-}';
    return {
      prompt: `A clean bit oracle \\(U_f\\ket{x}\\ket{y} = \\ket{x}\\ket{y\\oplus f(x)}\\) acts on \\(\\ket{x}${target}\\) where \\(f(x) = ${fVal}\\). What is the output state?`,
      choices: isMinus ? [
        { label: fVal === 1 ? '\\(-\\ket{x}\\ket{-}\\)' : '\\(+\\ket{x}\\ket{-}\\)', ok: true },
        { label: fVal === 1 ? '\\(+\\ket{x}\\ket{-}\\)' : '\\(-\\ket{x}\\ket{-}\\)', ok: false },
        { label: `\\(\\ket{x}\\ket{${fVal}}\\)`, ok: false },
        { label: '\\(\\ket{x}\\ket{+}\\)', ok: false },
      ] : [
        { label: `\\(\\ket{x}\\ket{${fVal}}\\)`, ok: true },
        { label: fVal === 1 ? '\\(-\\ket{x}\\ket{0}\\)' : '\\(-\\ket{x}\\ket{1}\\)', ok: false },
        { label: `\\(\\ket{x}\\ket{${1 - fVal}}\\)`, ok: false },
        { label: '\\(\\ket{x}\\ket{-}\\)', ok: false },
      ],
      explain: isMinus
        ? `Because \\(\\ket{-}\\) is a \\(-1\\) eigenstate of \\(X\\), \\(U_f\\ket{x}\\ket{-} = (-1)^{f(x)}\\ket{x}\\ket{-} = ${fVal === 1 ? '-' : '+'}\\ket{x}\\ket{-}\\).`
        : `With target \\(\\ket{0}\\), no phase kicks back: the target simply records \\(\\ket{0\\oplus ${fVal}} = \\ket{${fVal}}\\).`,
    };
  }

  function genCh3(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['qft', 'qpe', 'order', 'audit']) : mode;
    if (t === 'audit') {
      return {
        prompt: '<strong>Audit &amp; falsify:</strong> “In Shor’s algorithm, measuring the second register collapses the first register to a random shift \\(x_0\\), which shifts the QFT frequency peaks by \\(x_0\\) and ruins period finding.”',
        choices: [
          { label: 'False — a shift \\(x_0\\) in position space only multiplies each QFT peak by a phase \\(e^{2\\pi i k x_0/N}\\); peak probabilities stay locked at multiples of \\(N/r\\)', ok: true },
          { label: 'True — we must know \\(x_0 = 0\\) in advance for the QFT to work', ok: false },
          { label: 'True — shifting by \\(x_0\\) destroys all constructive interference', ok: false },
          { label: 'False — measuring the second register does not affect the first register at all', ok: false },
        ],
        explain: 'Fourier shift invariance turns a position offset \\(x_0\\) into a pure phase factor \\(\\omega_N^{k x_0}\\) whose squared modulus is \\(1\\).',
      };
    }
    if (t === 'qft') {
      const cfg = pick([
        { N: 16, r: 4, peaks: '\\{0, 4, 8, 12\\}', wrong: ['\\{0, 2, 4, 6\\}', '\\{1, 5, 9, 13\\}', '\\{0, 8\\}'] },
        { N: 16, r: 2, peaks: '\\{0, 8\\}', wrong: ['\\{0, 4, 8, 12\\}', '\\{2, 10\\}', '\\{0, 2, 4, 6\\}'] },
        { N: 12, r: 3, peaks: '\\{0, 4, 8\\}', wrong: ['\\{0, 3, 6, 9\\}', '\\{1, 4, 7, 10\\}', '\\{0, 6\\}'] },
        { N: 20, r: 5, peaks: '\\{0, 4, 8, 12, 16\\}', wrong: ['\\{0, 5, 10, 15\\}', '\\{0, 10\\}', '\\{1, 6, 11, 16\\}'] },
      ]);
      return {
        prompt: `A periodic superposition on \\(N = ${cfg.N}\\) basis states has exact period \\(r = ${cfg.r}\\). At which frequency indices \\(k\\) does the QFT concentrate constructive peaks?`,
        choices: [{ label: `\\(${cfg.peaks}\\)`, ok: true }, ...cfg.wrong.map(w => ({ label: `\\(${w}\\)`, ok: false }))],
        explain: `Constructive peaks occur at integer multiples of \\(N/r = ${cfg.N}/${cfg.r} = ${cfg.N / cfg.r}\\), giving \\(${cfg.peaks}\\).`,
      };
    }
    if (t === 'qpe') {
      const m = 3;
      const b = pick([1, 2, 3, 5, 6, 7]);
      const bits = b.toString(2).padStart(m, '0');
      const alt1 = ((b + 1) % 8).toString(2).padStart(m, '0');
      const alt2 = ((b + 3) % 8).toString(2).padStart(m, '0');
      const alt3 = (7 - b).toString(2).padStart(m, '0');
      return {
        prompt: `An eigenstate has exact eigenphase \\(\\varphi = ${b}/8\\). What \\(3\\)-bit outcome does ideal phase estimation measure with probability \\(1\\)?`,
        choices: [
          { label: `\\(${bits}\\)`, ok: true },
          { label: `\\(${alt1}\\)`, ok: false },
          { label: `\\(${alt2}\\)`, ok: false },
          { label: `\\(${alt3}\\)`, ok: false },
        ],
        explain: `Multiplying \\(\\varphi = ${b}/8\\) by \\(2^3 = 8\\) gives integer \\(${b}\\), whose 3-bit binary expansion is \\(${bits}\\).`,
      };
    }
    const orders = [
      { a: 2, N: 15, r: 4, seq: '2, 4, 8, 1' },
      { a: 7, N: 15, r: 4, seq: '7, 4, 13, 1' },
      { a: 4, N: 15, r: 2, seq: '4, 1' },
      { a: 3, N: 10, r: 4, seq: '3, 9, 7, 1' },
      { a: 2, N: 7, r: 3, seq: '2, 4, 1' },
      { a: 2, N: 9, r: 6, seq: '2, 4, 8, 7, 5, 1' },
    ];
    const o = pick(orders);
    const others = [2, 3, 4, 5, 6, 8].filter(v => v !== o.r).slice(0, 3);
    return {
      prompt: `What is the multiplicative order \\(r\\) of \\(a = ${o.a}\\) modulo \\(N = ${o.N}\\) (the smallest \\(r \\ge 1\\) with \\(a^r \\equiv 1 \\pmod{N}\\))?`,
      choices: [{ label: `\\(r = ${o.r}\\)`, ok: true }, ...others.map(v => ({ label: `\\(r = ${v}\\)`, ok: false }))],
      explain: `Powers of \\(${o.a} \\pmod{${o.N}}\\) cycle through \\(${o.seq}\\), reaching \\(1\\) first at \\(r = ${o.r}\\).`,
    };
  }

  function genCh4(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['steps', 'prob', 'est', 'audit']) : mode;
    if (t === 'audit') {
      return {
        prompt: '<strong>Audit &amp; falsify:</strong> “If \\(k^*\\) Grover iterations give \\(96\\%\\) success probability, running \\(2k^*\\) iterations will push the success probability even closer to \\(100\\%\\).”',
        choices: [
          { label: 'False — \\(2k^*\\) rotates past \\(\\pi/2\\) toward \\(\\pi\\), driving the success probability back down near \\(0\\%\\) (overshoot)', ok: true },
          { label: 'True — each Grover iteration monotonically increases marked probability', ok: false },
          { label: 'True — probability saturates at \\(100\\%\\) after \\(k^*\\) steps', ok: false },
          { label: 'False — Grover only works for \\(k=1\\)', ok: false },
        ],
        explain: 'Standard Grover is a periodic planar rotation: at \\(k^*\\) the angle is \\(\\approx \\pi/2\\), so \\(2k^*\\) rotates to \\(\\approx \\pi\\), returning almost all amplitude to \\(\\ket{\\text{bad}}\\).',
      };
    }
    if (t === 'steps') {
      const cfg = pick([
        { N: 64, M: 1, k: 6, wrong: [3, 12, 32] },
        { N: 256, M: 1, k: 12, wrong: [6, 25, 128] },
        { N: 64, M: 4, k: 3, wrong: [6, 8, 16] },
        { N: 1024, M: 1, k: 25, wrong: [12, 50, 512] },
      ]);
      return {
        prompt: `In Grover search over \\(N = ${cfg.N}\\) items with \\(M = ${cfg.M}\\) marked item${cfg.M > 1 ? 's' : ''}, approximately how many reflection iterates \\(k^* \\approx \\lfloor\\frac{\\pi}{4}\\sqrt{N/M}\\rfloor\\) maximize success probability?`,
        choices: [{ label: `\\(k^* \\approx ${cfg.k}\\)`, ok: true }, ...cfg.wrong.map(w => ({ label: `\\(k^* \\approx ${w}\\)`, ok: false }))],
        explain: `Here \\(\\sqrt{N/M} = \\sqrt{${cfg.N / cfg.M}} = ${Math.sqrt(cfg.N / cfg.M)}\\), so \\(\\lfloor \\frac{\\pi}{4} \\cdot ${Math.sqrt(cfg.N / cfg.M)} \\rfloor = ${cfg.k}\\).`,
      };
    }
    if (t === 'prob') {
      const k = pick([1, 2]);
      const th = Math.asin(0.25); // p = 1/16
      const pVal = Math.pow(Math.sin((2 * k + 1) * th), 2);
      const ans = pVal.toFixed(3);
      return {
        prompt: `With marked fraction \\(p = 1/16\\) (so \\(\\sin\\theta = 1/4\\)), what is the success probability \\(\\sin^2((2k+1)\\theta)\\) after \\(k = ${k}\\) Grover iterate${k > 1 ? 's' : ''}?`,
        choices: [
          { label: `\\(\\approx ${ans}\\)`, ok: true },
          { label: `\\(\\approx ${(k * 0.0625).toFixed(3)}\\)`, ok: false },
          { label: `\\(\\approx ${(1 - pVal).toFixed(3)}\\)`, ok: false },
          { label: `\\(\\approx ${(Math.sin(k * th) ** 2).toFixed(3)}\\)`, ok: false },
        ],
        explain: `Each iterate rotates by \\(2\\theta\\) from the initial angle \\(\\theta = \\arcsin(1/4) \\approx 0.253\\text{ rad}\\), giving \\(\\sin^2(${2 * k + 1}\\theta) \\approx ${ans}\\).`,
      };
    }
    const eps = pick(['10^{-2}', '10^{-3}', '10^{-4}']);
    const q = eps === '10^{-2}' ? '10^2' : (eps === '10^{-3}' ? '10^3' : '10^4');
    const c = eps === '10^{-2}' ? '10^4' : (eps === '10^{-3}' ? '10^6' : '10^8');
    return {
      prompt: `To estimate an unknown probability \\(p\\) to additive error \\(\\epsilon = ${eps}\\), how does coherent amplitude estimation compare against classical Monte Carlo sampling?`,
      choices: [
        { label: `\\(O(${q})\\) quantum vs. \\(O(${c})\\) classical`, ok: true },
        { label: `\\(O(${c})\\) quantum vs. \\(O(${q})\\) classical`, ok: false },
        { label: `\\(O(\\log(${q}))\\) quantum vs. \\(O(${c})\\) classical`, ok: false },
        { label: `\\(O(${q})\\) for both quantum and classical`, ok: false },
      ],
      explain: `Amplitude estimation scales as \\(O(1/\\epsilon) = O(${q})\\), a quadratic improvement over classical \\(O(1/\\epsilon^2) = O(${c})\\) sampling.`,
    };
  }

  function genCh5(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['spread', 'gap', 'cost']) : mode;
    if (t === 'spread') {
      const steps = pick([100, 400, 900, 1600]);
      const cl = Math.sqrt(steps);
      return {
        prompt: `After \\(t = ${steps}\\) steps on the 1D line, compare the typical spread (standard deviation) of a classical random walk vs. a discrete Hadamard quantum walk.`,
        choices: [
          { label: `Classical \\(\\Theta(${cl})\\) vs. Quantum \\(\\Theta(${steps})\\)`, ok: true },
          { label: `Classical \\(\\Theta(${steps})\\) vs. Quantum \\(\\Theta(${cl})\\)`, ok: false },
          { label: `Both spread as \\(\\Theta(${cl})\\)`, ok: false },
          { label: `Classical \\(\\Theta(\\log ${steps})\\) vs. Quantum \\(\\Theta(${steps})\\)`, ok: false },
        ],
        explain: `A classical walk diffuses as \\(\\Theta(\\sqrt{t}) = \\Theta(${cl})\\), whereas a coherent quantum walk spreads ballistically as \\(\\Theta(t) = \\Theta(${steps})\\).`,
      };
    }
    if (t === 'gap') {
      const d = pick([
        { delta: '1/16', sq: '1/4', w: ['1/16', '1/256', '1/8'] },
        { delta: '1/100', sq: '1/10', w: ['1/100', '1/10000', '1/50'] },
        { delta: '1/64', sq: '1/8', w: ['1/64', '1/4096', '1/32'] },
      ]);
      return {
        prompt: `A reversible Markov chain has spectral gap \\(\\delta = ${d.delta}\\). What is the scaling of the corresponding Szegedy quantum walk phase gap \\(\\Delta\\)?`,
        choices: [{ label: `\\(\\Delta = \\Theta(${d.sq})\\)`, ok: true }, ...d.w.map(x => ({ label: `\\(\\Delta = \\Theta(${x})\\)`, ok: false }))],
        explain: `Szegedy’s reflection walk quadratically widens the spectral gap: \\(\\Delta = \\Omega(\\sqrt{\\delta}) = \\Omega(${d.sq})\\).`,
      };
    }
    return {
      prompt: `In Ambainis’s quantum walk for element distinctness on \\(N\\) items with subset size \\(r = N^{2/3}\\), what is the resulting optimal query complexity?`,
      choices: [
        { label: `\\(O(N^{2/3})\\)`, ok: true },
        { label: `\\(O(\\sqrt{N})\\)`, ok: false },
        { label: `\\(O(N)\\)`, ok: false },
        { label: `\\(O(\\log N)\\)`, ok: false },
      ],
      explain: `Balancing setup cost \\(O(r)\\) against walk-update cost \\(O(\\sqrt{N/r}\\cdot\\sqrt{r})\\) at \\(r = N^{2/3}\\) yields \\(O(N^{2/3})\\) queries (which is tight).`,
    };
  }

  function genCh6(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['lcu', 'subnorm', 'post']) : mode;
    if (t === 'lcu') {
      const c1 = pick([1, 2, 3]), c2 = pick([1, 2, 4]), c3 = pick([1, 2, 3]);
      const sum = c1 + c2 + c3;
      const l2 = Math.sqrt(c1 * c1 + c2 * c2 + c3 * c3).toFixed(2);
      return {
        prompt: `For the Pauli-sum Hamiltonian \\(H = ${c1}X - ${c2}Y + ${c3}Z\\), what is the LCU subnormalization factor \\(\\alpha\\)?`,
        choices: [
          { label: `\\(\\alpha = ${sum}\\)`, ok: true },
          { label: `\\(\\alpha = ${Math.abs(c1 - c2 + c3)}\\)`, ok: false },
          { label: `\\(\\alpha = ${l2}\\)`, ok: false },
          { label: `\\(\\alpha = ${Math.max(c1, c2, c3)}\\)`, ok: false },
        ],
        explain: `LCU absorbs signs into the unitaries and sets \\(\\alpha = \\sum_j |c_j| = ${c1} + ${c2} + ${c3} = ${sum}\\).`,
      };
    }
    if (t === 'subnorm') {
      const s = pick([[0.4, 1.2, 2.5], [0.5, 1.5, 3.0], [0.2, 0.8, 1.8]]);
      const mx = s[2];
      return {
        prompt: `A matrix \\(A\\) has singular values \\(\\{${s.join(', ')}\\}\\). What is the smallest valid block-encoding subnormalization \\(\\alpha\\)?`,
        choices: [
          { label: `\\(\\alpha = ${mx}\\)`, ok: true },
          { label: `\\(\\alpha = ${s[0]}\\)`, ok: false },
          { label: `\\(\\alpha = ${(s[0] + s[1] + s[2]).toFixed(1)}\\)`, ok: false },
          { label: `\\(\\alpha = 1.0\\)`, ok: false },
        ],
        explain: `Because a unitary cannot stretch vectors, \\(\\|A/\\alpha\\| \\le 1\\), which requires \\(\\alpha \\ge \\|A\\| = \\max_j \\sigma_j = ${mx}\\).`,
      };
    }
    const alpha = pick([2, 4, 5]);
    const p = (1 / (alpha * alpha));
    return {
      prompt: `A block encoding of \\(A/\\alpha\\) with \\(\\alpha = ${alpha}\\) acts on a unit vector \\(\\ket{\\psi}\\) satisfying \\(\\|A\\ket{\\psi}\\| = 1\\). What is the postselection success probability on \\(\\ket{0^a}\\)?`,
      choices: [
        { label: `\\(1/${alpha * alpha} = ${p.toFixed(3)}\\)`, ok: true },
        { label: `\\(1/${alpha} = ${(1 / alpha).toFixed(3)}\\)`, ok: false },
        { label: `\\(1/2 = 0.500\\)`, ok: false },
        { label: `\\(1 - 1/${alpha * alpha}\\)`, ok: false },
      ],
      explain: `Postselecting \\(\\ket{0^a}\\) projects onto \\((A/\\alpha)\\ket{\\psi}\\), which succeeds with probability \\(\\|A\\ket{\\psi}\\|^2/\\alpha^2 = 1/${alpha * alpha}\\).`,
    };
  }

  function genCh7(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['parity', 'target']) : mode;
    if (t === 'parity') {
      const cases = [
        { poly: 'P(x) = x^3 - \\tfrac{1}{2}x', ok: 'Valid (odd parity, \\(|P(x)|\\le 1\\) on \\([-1,1]\\))', wrong: ['Invalid: mixed parity', 'Invalid: exceeds \\(1\\) on \\([-1,1]\\)', 'Valid (even parity)'], exp: '\\(P(-x) = -P(x)\\) is purely odd and \\(|P(x)| \\le 0.5 \\le 1\\) on \\([-1,1]\\).' },
        { poly: 'P(x) = \\tfrac{1}{2}x^2 + \\tfrac{1}{2}x', ok: 'Invalid: mixed parity', wrong: ['Valid (even parity)', 'Valid (odd parity)', 'Invalid: exceeds \\(1\\) on \\([-1,1]\\)'], exp: 'QSP/QSVT polynomials must have definite parity (all even or all odd powers); \\(x^2\\) and \\(x\\) mix even and odd.' },
        { poly: 'P(x) = 2x^2 - 1', ok: 'Valid (even parity, \\(|P(x)|\\le 1\\) on \\([-1,1]\\))', wrong: ['Invalid: exceeds \\(1\\) on \\([-1,1]\\)', 'Invalid: mixed parity', 'Valid (odd parity)'], exp: '\\(2x^2 - 1 = T_2(x)\\) is the degree-2 Chebyshev polynomial: purely even and bounded in \\([-1,1]\\).' },
        { poly: 'P(x) = 2x^3', ok: 'Invalid: exceeds \\(1\\) on \\([-1,1]\\)', wrong: ['Valid (odd parity, \\(|P(x)|\\le 1\\) on \\([-1,1]\\))', 'Invalid: mixed parity', 'Valid (even parity)'], exp: 'At \\(x = 1\\), \\(|P(1)| = 2 > 1\\), violating unitarity of the QSP signal unitary.' },
      ];
      const c = pick(cases);
      return {
        prompt: `Can a single QSP/QSVT phase sequence directly implement \\(${c.poly}\\) on \\([-1,1]\\)?`,
        choices: [{ label: c.ok, ok: true }, ...c.wrong.map(w => ({ label: w, ok: false }))],
        explain: c.exp,
      };
    }
    const tasks = [
      { task: 'Matrix inversion \\(A^{-1}\\) (condition number \\(\\kappa\\))', deg: '\\(O(\\kappa \\log(1/\\epsilon))\\)', wrong: ['\\(O(\\alpha t + \\log(1/\\epsilon))\\)', '\\(O(1/\\epsilon^2)\\)', '\\(O(\\log \\kappa)\\)'], exp: 'Approximating \\(1/(\\kappa x)\\) on \\([1/\\kappa, 1]\\) requires odd polynomial degree \\(O(\\kappa\\log(1/\\epsilon))\\).' },
      { task: 'Hamiltonian simulation \\(e^{-iAt}\\) (subnormalization \\(\\alpha\\))', deg: '\\(O(\\alpha t + \\log(1/\\epsilon))\\)', wrong: ['\\(O((\\alpha t)^2/\\epsilon)\\)', '\\(O(\\kappa \\log(1/\\epsilon))\\)', '\\(O(1/\\epsilon)\\)'], exp: 'Jacobi–Anger Chebyshev expansion of \\(\\cos(\\alpha tx)\\) and \\(\\sin(\\alpha tx)\\) achieves optimal additive scaling \\(O(\\alpha t + \\log(1/\\epsilon))\\).' },
      { task: 'Eigenstate threshold filter (gap \\(\\Delta\\))', deg: '\\(O(\\frac{1}{\\Delta}\\log(1/\\epsilon))\\)', wrong: ['\\(O(1/\\Delta^2)\\)', '\\(O(\\Delta\\log(1/\\epsilon))\\)', '\\(O(1/\\epsilon)\\)'], exp: 'A smooth polynomial step transition of width \\(\\Delta\\) requires degree \\(O(\\frac{1}{\\Delta}\\log(1/\\epsilon))\\).' },
    ];
    const q = pick(tasks);
    return {
      prompt: `What QSVT polynomial degree (and block-encoding query count) achieves precision \\(\\epsilon\\) for: <strong>${q.task}</strong>?`,
      choices: [{ label: q.deg, ok: true }, ...q.wrong.map(w => ({ label: w, ok: false }))],
      explain: q.exp,
    };
  }

  function genCh8(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['comm', 'trotter', 'adiabatic']) : mode;
    if (t === 'comm') {
      const pairs = [
        { a: 'X\\otimes X', b: 'Z\\otimes Z', comm: true, exp: 'They differ on two qubits, so \\((-1)^2 = +1\\): they commute and incur zero Trotter error.' },
        { a: 'X\\otimes I', b: 'Z\\otimes Z', comm: false, exp: 'They anticommute on qubit 1 and commute on qubit 2, so \\([A, B] \\neq 0\\) and Trotterization is needed.' },
        { a: 'X\\otimes Z', b: 'Z\\otimes X', comm: true, exp: 'They anticommute on both qubits, giving \\((-1)^2 = +1\\): they commute.' },
        { a: 'Y\\otimes Z', b: 'Z\\otimes Z', comm: false, exp: 'They anticommute on qubit 1 (\\(YZ = -ZY\\)) and commute on qubit 2, so they do not commute.' },
      ];
      const p = pick(pairs);
      return {
        prompt: `Do the two Hamiltonian terms \\(A = ${p.a}\\) and \\(B = ${p.b}\\) commute (meaning \\(e^{-i(A+B)t} = e^{-iAt}e^{-iBt}\\) is exact)?`,
        choices: [
          { label: p.comm ? 'Yes — exact with \\(1\\) step' : 'No — non-zero commutator error', ok: true },
          { label: p.comm ? 'No — non-zero commutator error' : 'Yes — exact with \\(1\\) step', ok: false },
        ],
        explain: p.exp,
      };
    }
    if (t === 'trotter') {
      const fac = pick([2, 3, 4]);
      return {
        prompt: `In first-order Trotter simulation (error \\(O(t^2/r)\\)), if you double the simulation time \\(t \\to 2t\\) at fixed error \\(\\epsilon\\), how must the step count \\(r\\) scale?`,
        choices: [
          { label: `\\(r \\to 4r\\) (scales as \\(t^2\\))`, ok: true },
          { label: `\\(r \\to 2r\\) (scales as \\(t\\))`, ok: false },
          { label: `\\(r \\to 8r\\) (scales as \\(t^3\\))`, ok: false },
          { label: `\\(r\\) stays unchanged`, ok: false },
        ],
        explain: `First-order Trotter error per step is \\(O((t/r)^2)\\), so total error over \\(r\\) steps is \\(O(t^2/r)\\). Keeping error \\(\\le \\epsilon\\) requires \\(r = O(t^2/\\epsilon)\\), so \\(2t\\) needs \\(4r\\) steps.`,
      };
    }
    const g = pick([10, 100]);
    return {
      prompt: `In adiabatic evolution, if the minimum spectral gap \\(\\Delta_{\\min}\\) shrinks by a factor of \\(${g}\\), how does the standard adiabatic runtime bound \\(T = O(1/\\Delta_{\\min}^2)\\) change?`,
      choices: [
        { label: `Increases by \\(${g * g}\\times\\)`, ok: true },
        { label: `Increases by \\(${g}\\times\\)`, ok: false },
        { label: `Increases by \\(\\sqrt{${g}}\\times\\)`, ok: false },
        { label: `Decreases by \\(${g}\\times\\)`, ok: false },
      ],
      explain: `Because the runtime scales inversely with \\(\\Delta_{\\min}^2\\), shrinking the gap by \\(${g}\\times\\) multiplies the required evolution time by \\(${g}^2 = ${g * g}\\times\\).`,
    };
  }

  function genCh9(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['exp', 'shift', 'shots']) : mode;
    if (t === 'exp') {
      const states = [
        { s: '\\ket{0}', op: 'Z', v: '+1', w: ['-1', '0', '1/2'], exp: '\\(\\ket{0}\\) is the \\(+1\\) eigenstate of \\(Z\\), so \\(\\bra{0}Z\\ket{0} = +1\\).' },
        { s: '\\ket{+}', op: 'Z', v: '0', w: ['+1', '-1', '1/\\sqrt{2}'], exp: '\\(\\ket{+}\\) has equal \\(50/50\\) probabilities for \\(+1\\) and \\(-1\\) in the \\(Z\\) basis, so \\(\\bra{+}Z\\ket{+} = 0\\).' },
        { s: '\\ket{-}', op: 'X', v: '-1', w: ['+1', '0', '-1/2'], exp: '\\(\\ket{-}\\) is the \\(-1\\) eigenstate of \\(X\\), so \\(\\bra{-}X\\ket{-} = -1\\).' },
        { s: '\\sqrt{3/4}\\ket{0} + \\frac{1}{2}\\ket{1}', op: 'Z', v: '+1/2', w: ['+1', '0', '-1/2'], exp: '\\(\\bra{\\psi}Z\\ket{\\psi} = |\\alpha|^2 - |\\beta|^2 = 3/4 - 1/4 = +1/2\\).' },
      ];
      const q = pick(states);
      return {
        prompt: `What is the expectation value \\(\\bra{\\psi}${q.op}\\ket{\\psi}\\) for \\(\\ket{\\psi} = ${q.s}\\)?`,
        choices: [{ label: `\\(${q.v}\\)`, ok: true }, ...q.w.map(x => ({ label: `\\(${x}\\)`, ok: false }))],
        explain: q.exp,
      };
    }
    if (t === 'shift') {
      const ep = pick([0.6, 0.8, 0.4]), em = pick([-0.2, 0.0, -0.4]);
      const grad = ((ep - em) / 2).toFixed(2);
      return {
        prompt: `For a Pauli-generated rotation \\(R_y(\\theta)\\), you measure \\(E(\\theta + \\tfrac{\\pi}{2}) = ${ep.toFixed(1)}\\) and \\(E(\\theta - \\tfrac{\\pi}{2}) = ${em.toFixed(1)}\\). What is the exact parameter-shift derivative \\(\\partial_\\theta E(\\theta)\\)?`,
        choices: [
          { label: `\\(${grad}\\)`, ok: true },
          { label: `\\(${(ep - em).toFixed(2)}\\)`, ok: false },
          { label: `\\(${((ep + em) / 2).toFixed(2)}\\)`, ok: false },
          { label: `\\(${(-(ep - em) / 2).toFixed(2)}\\)`, ok: false },
        ],
        explain: `The parameter-shift rule gives \\(\\partial_\\theta E(\\theta) = \\frac{1}{2}[E(\\theta+\\tfrac{\\pi}{2}) - E(\\theta-\\tfrac{\\pi}{2})] = \\frac{1}{2}(${ep.toFixed(1)} - (${em.toFixed(1)})) = ${grad}\\).`,
      };
    }
    const factor = pick([5, 10]);
    return {
      prompt: `To tighten the statistical error \\(\\epsilon\\) on a variational expectation value by a factor of \\(${factor}\\times\\) using independent shots, how does the required shot count \\(R\\) change?`,
      choices: [
        { label: `Multiplies by \\(${factor * factor}\\times\\)`, ok: true },
        { label: `Multiplies by \\(${factor}\\times\\)`, ok: false },
        { label: `Multiplies by \\(\\log_2(${factor})\\times\\)`, ok: false },
        { label: `Stays constant`, ok: false },
      ],
      explain: `Standard error scales as \\(1/\\sqrt{R}\\), so \\(R = O(1/\\epsilon^2)\\): cutting \\(\\epsilon\\) by \\(${factor}\\times\\) requires \\(${factor}^2 = ${factor * factor}\\times\\) as many shots.`,
    };
  }

  function genCh10(mode, { pick }) {
    const t = mode === 'mixed' ? pick(['corr', 'ipe']) : mode;
    if (t === 'corr') {
      const cases = [
        { bits: 'm_1 = 0,\\; m_2 = 1', corr: 'X', wrong: ['I', 'Z', 'XZ'], exp: 'In standard teleportation, Bob applies \\(Z^{m_1}X^{m_2} = Z^0 X^1 = X\\).' },
        { bits: 'm_1 = 1,\\; m_2 = 0', corr: 'Z', wrong: ['I', 'X', 'XZ'], exp: 'In standard teleportation, Bob applies \\(Z^{m_1}X^{m_2} = Z^1 X^0 = Z\\).' },
        { bits: 'm_1 = 1,\\; m_2 = 1', corr: 'ZX', wrong: ['I', 'X', 'Z'], exp: 'In standard teleportation, Bob applies \\(Z^{m_1}X^{m_2} = ZX\\) (up to global phase).' },
        { bits: 'm_1 = 0,\\; m_2 = 0', corr: 'I', wrong: ['X', 'Z', 'ZX'], exp: 'When \\(m_1 = m_2 = 0\\), Bob’s qubit is already in \\(\\ket{\\psi}\\), so no correction (\\(I\\)) is needed.' },
      ];
      const c = pick(cases);
      return {
        prompt: `In quantum teleportation, Alice’s Bell measurement yields \\(${c.bits}\\). Which Pauli correction recovers \\(\\ket{\\psi}\\) on Bob’s qubit?`,
        choices: [{ label: `\\(${c.corr}\\)`, ok: true }, ...c.wrong.map(w => ({ label: `\\(${w}\\)`, ok: false }))],
        explain: c.exp,
      };
    }
    const cases = [
      { prev: 'b_3 = 1', ang: '-\\pi/2', wrong: ['0', '-\\pi/4', '+\\pi'], exp: 'When the previously measured least-significant bit is \\(b_3 = 1\\), the next iterative QPE round subtracts phase \\(\\pi\\cdot (0.1)_2 = \\pi/2\\) before the Hadamard.' },
      { prev: 'b_3 = 0', ang: '0', wrong: ['-\\pi/2', '-\\pi/4', '-\\pi'], exp: 'When \\(b_3 = 0\\), there is no lower-bit phase offset to cancel, so the feedback rotation angle is \\(0\\).' },
      { prev: 'b_2 = 0,\\; b_3 = 1', ang: '-\\pi/4', wrong: ['0', '-\\pi/2', '-3\\pi/4'], exp: 'For \\((0.b_2 b_3)_2 = (0.01)_2 = 1/4\\), the feedback rotation cancels \\(2\\pi\\cdot (1/8) = \\pi/4\\), giving \\(-\\pi/4\\).' },
    ];
    const q = pick(cases);
    return {
      prompt: `In single-ancilla iterative phase estimation, earlier rounds measured \\(${q.prev}\\). What adaptive \\(R_z\\) feedback angle removes their phase contribution in the next bit’s round?`,
      choices: [{ label: `\\(${q.ang}\\)`, ok: true }, ...q.wrong.map(w => ({ label: `\\(${w}\\)`, ok: false }))],
      explain: q.exp,
    };
  }

  // ================= CHAPTERS 3–10 INTERACTIVE MATHJAX VISUALIZERS =================

  // --- Ch3: QFT Periodic Input -> Frequency Peaks ---
  function initCh3Qft(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const rSel = fig.querySelector('[data-control="r"]');
    const x0Sel = fig.querySelector('[data-control="x0"]');
    const N = 16;

    function draw() {
      clearSvg(svg, W, H);
      const r = Number(rSel ? rSel.value : 4);
      const x0 = Number(x0Sel ? x0Sel.value : 0) % r;
      const m = N / r;

      // Left: Position space periodic state
      el('rect', { x: 14, y: 12, width: 338, height: 212, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 183, 32, `\\text{Input }\\ket{\\psi}\\text{ (period }r=${r},\\;x_0=${x0}\\text{)}`, { size: 12, color: C.blue });
      const baseY = 184, maxH = 116;
      el('line', { x1: 30, y1: baseY, x2: 336, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      for (let x = 0; x < N; x++) {
        const bx = 34 + x * 18.8;
        const on = (x % r) === x0;
        const p = on ? 1 / m : 0;
        const h = Math.min(maxH, p * maxH * 2.2);
        if (on) el('rect', { x: bx, y: baseY - h, width: 13, height: h, rx: 3, fill: C.blue, 'fill-opacity': 0.85 }, svg);
        if (x % 2 === 0) svgText(svg, bx + 6.5, baseY + 15, String(x), { 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--muted)' });
      }
      svgMath(svg, 183, 212, `\\Pr[x] = 1/${m}\\text{ at }x \\equiv ${x0}\\pmod{${r}}`, { size: 11.5, color: 'var(--muted)' });

      // Right: QFT frequency space peaks
      el('rect', { x: 368, y: 12, width: 338, height: 212, rx: 8, fill: C.violet, 'fill-opacity': 0.04, stroke: C.violet, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 537, 32, `\\text{After }\\mathrm{QFT}_{16}\\text{ (peaks at multiples of }${m}\\text{)}`, { size: 12, color: C.violet });
      el('line', { x1: 384, y1: baseY, x2: 690, y2: baseY, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      const peaks = [];
      for (let k = 0; k < N; k++) {
        const bx = 388 + k * 18.8;
        const isPeak = (k % m) === 0;
        if (isPeak) {
          peaks.push(k);
          const h = Math.min(maxH, (1 / r) * maxH * 2.2);
          el('rect', { x: bx, y: baseY - h, width: 13, height: h, rx: 3, fill: C.violet, 'fill-opacity': 0.88 }, svg);
        }
        if (k % 2 === 0) svgText(svg, bx + 6.5, baseY + 15, String(k), { 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--muted)' });
      }
      svgMath(svg, 537, 212, `\\Pr[k] = 1/${r}\\text{ at }k \\in \\{${peaks.join(', ')}\\}`, { size: 11.5, color: C.violet });

      setReadout(readout, `<strong>Shift invariance:</strong> regardless of \\(x_0 = ${x0}\\), \\(\\mathrm{QFT}_{16}\\) concentrates \\(100\\%\\) of probability onto \\(k \\in \\{${peaks.join(', ')}\\}\\) (multiples of \\(N/r = ${m}\\)).`);
    }
    if (rSel) rSel.addEventListener('change', draw);
    if (x0Sel) x0Sel.addEventListener('change', draw);
    draw();
  }

  // --- Ch4: Grover Planar Rotation & Overshoot ---
  function initCh4Grover(fig) {
    const W = 720, H = 240;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const pSel = fig.querySelector('[data-control="p"]');
    const kIn = fig.querySelector('[data-control="k"]');
    const kOut = fig.querySelector('[data-val="k"]');

    function draw() {
      clearSvg(svg, W, H);
      const p = Number(pSel ? pSel.value : 0.0625);
      const k = Number(kIn ? kIn.value : 0);
      if (kOut) kOut.textContent = String(k);
      const th = Math.asin(Math.sqrt(p));
      const ang = (2 * k + 1) * th;
      const prob = Math.pow(Math.sin(ang), 2);
      const kOpt = Math.floor(Math.PI / (4 * th));
      const over = ang > Math.PI / 2;

      // Left: 2D good-bad plane
      el('rect', { x: 14, y: 12, width: 274, height: 216, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
      const ox = 74, oy = 186, R = 128;
      el('line', { x1: ox, y1: oy, x2: ox + R + 16, y2: oy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
      el('line', { x1: ox, y1: oy, x2: ox, y2: oy - R - 16, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.3 }, svg);
      svgMath(svg, ox + R + 22, oy + 4, '\\ket{\\text{bad}}', { size: 11.5, anchor: 'start', color: 'var(--muted)' });
      svgMath(svg, ox, oy - R - 24, '\\ket{\\text{good}}', { size: 11.5, color: C.emerald });
      el('path', { d: `M ${ox + R} ${oy} A ${R} ${R} 0 0 0 ${ox} ${oy - R}`, fill: 'none', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-dasharray': '3 3' }, svg);

      // Initial state dashed
      el('line', { x1: ox, y1: oy, x2: ox + R * Math.cos(th), y2: oy - R * Math.sin(th), stroke: 'var(--muted)', 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, svg);
      // Current state vector
      const vx = ox + R * Math.cos(ang), vy = oy - R * Math.sin(ang);
      const col = over ? C.coral : C.emerald;
      el('line', { x1: ox, y1: oy, x2: vx, y2: vy, stroke: col, 'stroke-width': 2.8 }, svg);
      el('circle', { cx: vx, cy: vy, r: 5, fill: col, stroke: '#ffffff', 'stroke-width': 1.5 }, svg);
      svgMath(svg, 151, 212, `(2k+1)\\theta = ${(ang * 180 / Math.PI).toFixed(1)}^\\circ`, { size: 11.5, color: col });

      // Right: Success probability vs k curve
      el('rect', { x: 304, y: 12, width: 402, height: 216, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgMath(svg, 505, 32, '\\Pr[\\text{good}] = \\sin^2\\!\\bigl((2k+1)\\theta\\bigr)', { size: 12.5, color: 'var(--ink)' });
      const gx = 344, gy = 186, gw = 334, gh = 122;
      el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: gx, y1: gy, x2: gx, y2: gy - gh, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const kk = (i / 80) * 8;
        const pp = Math.pow(Math.sin((2 * kk + 1) * th), 2);
        pts.push(`${(gx + (kk / 8) * gw).toFixed(1)},${(gy - pp * gh).toFixed(1)}`);
      }
      el('polyline', { points: pts.join(' '), fill: 'none', stroke: C.blue, 'stroke-width': 2.2 }, svg);
      for (let j = 0; j <= 8; j++) {
        const px = gx + (j / 8) * gw;
        const pp = Math.pow(Math.sin((2 * j + 1) * th), 2);
        const py = gy - pp * gh;
        el('circle', { cx: px, cy: py, r: j === k ? 6 : 3.5, fill: j === k ? col : C.blue, stroke: '#ffffff', 'stroke-width': 1.3 }, svg);
        svgText(svg, px, gy + 16, String(j), { 'text-anchor': 'middle', 'font-size': 11, fill: j === k ? col : 'var(--muted)', 'font-weight': j === k ? 700 : 400 });
      }
      svgMath(svg, 505, 214, `k = ${k}:\\;\\Pr[\\text{good}] = ${(prob * 100).toFixed(1)}\\%\\;\\;(\\text{optimal }k^* = ${kOpt})`, { size: 11.5, color: col });

      setReadout(readout, over
        ? `<strong>Overshoot at \\(k=${k}\\):</strong> \\((2k+1)\\theta\\) rotated past \\(90^\\circ\\), dropping success probability to \\(${(prob * 100).toFixed(1)}\\%\\). Optimal count is \\(k^* = ${kOpt}\\).`
        : `<strong>Step \\(k=${k}\\):</strong> angle \\((2k+1)\\theta = ${(ang * 180 / Math.PI).toFixed(1)}^\\circ\\), success probability \\(\\Pr[\\text{good}] = ${(prob * 100).toFixed(1)}\\%\\) (optimal \\(k^* = ${kOpt}\\)).`);
    }
    if (pSel) pSel.addEventListener('change', draw);
    if (kIn) kIn.addEventListener('input', draw);
    draw();
  }

  // --- Ch5: Classical Random Walk vs. Hadamard Quantum Walk ---
  function initCh5Walk(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const tIn = fig.querySelector('[data-control="t"]');
    const tOut = fig.querySelector('[data-val="t"]');

    function simulate(steps) {
      const span = 2 * steps + 1, mid = steps;
      // Classical binomial
      let cl = new Array(span).fill(0);
      cl[mid] = 1;
      for (let s = 0; s < steps; s++) {
        const nxt = new Array(span).fill(0);
        for (let i = 0; i < span; i++) {
          if (cl[i]) { if (i > 0) nxt[i - 1] += 0.5 * cl[i]; if (i + 1 < span) nxt[i + 1] += 0.5 * cl[i]; }
        }
        cl = nxt;
      }
      // Symmetric Hadamard walk starting at (|0> + i|1>)/sqrt(2)
      const inv = 1 / Math.SQRT2;
      let aR = new Array(span).fill(0), aI = new Array(span).fill(0);
      let bR = new Array(span).fill(0), bI = new Array(span).fill(0);
      aR[mid] = inv; bI[mid] = inv;
      for (let s = 0; s < steps; s++) {
        const naR = new Array(span).fill(0), naI = new Array(span).fill(0);
        const nbR = new Array(span).fill(0), nbI = new Array(span).fill(0);
        for (let i = 0; i < span; i++) {
          const haR = (aR[i] + bR[i]) * inv, haI = (aI[i] + bI[i]) * inv;
          const hbR = (aR[i] - bR[i]) * inv, hbI = (aI[i] - bI[i]) * inv;
          if (i + 1 < span) { naR[i + 1] += haR; naI[i + 1] += haI; }
          if (i > 0) { nbR[i - 1] += hbR; nbI[i - 1] += hbI; }
        }
        aR = naR; aI = naI; bR = nbR; bI = nbI;
      }
      const qw = aR.map((_, i) => aR[i] * aR[i] + aI[i] * aI[i] + bR[i] * bR[i] + bI[i] * bI[i]);
      return { cl, qw, mid };
    }

    function draw() {
      clearSvg(svg, W, H);
      const t = Number(tIn ? tIn.value : 8);
      if (tOut) tOut.textContent = String(t);
      const { cl, qw, mid } = simulate(t);
      const clStd = Math.sqrt(t);
      const qwVar = qw.reduce((acc, p, i) => acc + p * (i - mid) * (i - mid), 0);
      const qwStd = Math.sqrt(qwVar);

      el('rect', { x: 14, y: 12, width: 692, height: 212, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgMath(svg, 210, 32, `\\text{Classical }\\sigma_{\\text{cl}} = \\sqrt{${t}} \\approx ${clStd.toFixed(2)}`, { size: 12, color: C.amber });
      svgMath(svg, 510, 32, `\\text{Quantum }\\sigma_{\\text{qw}} \\approx ${qwStd.toFixed(2)}`, { size: 12, color: C.blue });

      const gx = 46, gy = 188, gw = 628, gh = 128;
      el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      const maxP = Math.max(...cl, ...qw, 0.05);
      const dx = gw / (2 * t);

      const clPts = [], qwPts = [];
      for (let i = 0; i < cl.length; i += 2) {
        const px = gx + i * dx;
        clPts.push(`${px.toFixed(1)},${(gy - (cl[i] / maxP) * gh).toFixed(1)}`);
        qwPts.push(`${px.toFixed(1)},${(gy - (qw[i] / maxP) * gh).toFixed(1)}`);
      }
      el('polyline', { points: clPts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.2, 'stroke-dasharray': '5 3' }, svg);
      el('polyline', { points: qwPts.join(' '), fill: 'none', stroke: C.blue, 'stroke-width': 2.6 }, svg);
      svgText(svg, gx, gy + 18, `-${t}`, { 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' });
      svgText(svg, gx + gw / 2, gy + 18, '0', { 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' });
      svgText(svg, gx + gw, gy + 18, `+${t}`, { 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' });

      setReadout(readout, `<strong>After \\(t=${t}\\) steps:</strong> classical walk stays clustered near \\(0\\) (\\(\\sigma \\approx ${clStd.toFixed(2)}\\)), while the quantum walk pushes amplitude outward to \\(\\pm t/\\sqrt{2}\\) (\\(\\sigma \\approx ${qwStd.toFixed(2)}\\)).`);
    }
    if (tIn) tIn.addEventListener('input', draw);
    draw();
  }

  // --- Ch6: Block Encoding & Subnormalization ---
  function initCh6Block(fig) {
    const W = 720, H = 224;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const nIn = fig.querySelector('[data-control="norm"]');
    const aIn = fig.querySelector('[data-control="alpha"]');
    const nOut = fig.querySelector('[data-val="norm"]');
    const aOut = fig.querySelector('[data-val="alpha"]');

    function draw() {
      clearSvg(svg, W, H);
      const normA = Number(nIn ? nIn.value : 1.5);
      let alpha = Number(aIn ? aIn.value : 2.0);
      if (nOut) nOut.textContent = normA.toFixed(1);
      if (aOut) aOut.textContent = alpha.toFixed(1);
      const valid = alpha >= normA - 1e-9;
      const col = valid ? C.emerald : C.coral;
      const ratio = normA / alpha;
      const pSucc = valid ? Math.min(1, ratio * ratio) : 0;

      // Left: 2x2 block matrix layout
      el('rect', { x: 18, y: 14, width: 300, height: 196, rx: 8, fill: col, 'fill-opacity': 0.04, stroke: col, 'stroke-opacity': 0.28 }, svg);
      svgMath(svg, 168, 36, 'U_A = \\begin{pmatrix} A/\\alpha & * \\\\ * & * \\end{pmatrix}', { size: 15, color: 'var(--ink)' });
      el('rect', { x: 56, y: 74, width: 108, height: 56, rx: 6, fill: col, 'fill-opacity': 0.16, stroke: col, 'stroke-width': 1.8 }, svg);
      svgMath(svg, 110, 104, `A/${alpha.toFixed(1)}`, { size: 13, color: col });
      el('rect', { x: 172, y: 74, width: 108, height: 56, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.08, stroke: 'var(--line-strong, var(--line, #c4d1dc))' }, svg);
      svgMath(svg, 226, 104, '*', { size: 14, color: 'var(--muted)' });
      el('rect', { x: 56, y: 136, width: 108, height: 56, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.08, stroke: 'var(--line-strong, var(--line, #c4d1dc))' }, svg);
      svgMath(svg, 110, 166, '*', { size: 14, color: 'var(--muted)' });
      el('rect', { x: 172, y: 136, width: 108, height: 56, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.08, stroke: 'var(--line-strong, var(--line, #c4d1dc))' }, svg);
      svgMath(svg, 226, 166, '*', { size: 14, color: 'var(--muted)' });

      // Right: Validity & postselection probability meter
      el('rect', { x: 336, y: 14, width: 366, height: 196, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgMath(svg, 519, 44, `\\|A/\\alpha\\| = ${ratio.toFixed(2)} ${valid ? '\\le 1\\;(\\text{valid unitary})' : '> 1\\;(\\text{impossible!})'}`, { size: 13, color: col });
      const bx = 372, by = 92, bw = 294, bh = 28;
      el('rect', { x: bx, y: by, width: bw, height: bh, rx: 6, fill: 'var(--muted)', 'fill-opacity': 0.14 }, svg);
      if (valid) el('rect', { x: bx, y: by, width: bw * pSucc, height: bh, rx: 6, fill: C.blue, 'fill-opacity': 0.88 }, svg);
      svgMath(svg, 519, 150, valid ? `\\Pr[\\text{ancilla}=0^a] = (\\|A\\ket{\\psi}\\|/\\alpha)^2 \\le ${(pSucc * 100).toFixed(1)}\\%` : '\\text{Increase }\\alpha \\ge \\|A\\|\\text{ to embed unitarily}', { size: 12, color: valid ? C.blue : C.coral });
      svgMath(svg, 519, 184, valid ? `\\text{Expected trials (without OAA): } \\approx ${(1 / Math.max(pSucc, 0.01)).toFixed(1)}` : '\\text{Unitaries cannot stretch vector norms}', { size: 11.5, color: 'var(--muted)' });

      setReadout(readout, valid
        ? `<strong>Valid block encoding:</strong> \\(\\|A/\\alpha\\| = ${ratio.toFixed(2)} \\le 1\\). Peak postselection probability is \\(${(pSucc * 100).toFixed(1)}\\%\\) (tightening \\(\\alpha\\) toward \\(\\|A\\|\\) minimizes repetitions).`
        : `<strong>Invalid subnormalization:</strong> \\(\\|A/\\alpha\\| = ${ratio.toFixed(2)} &gt; 1\\) cannot sit inside a unitary block. Raise \\(\\alpha\\) to at least \\(${normA.toFixed(1)}\\).`);
    }
    if (nIn) nIn.addEventListener('input', draw);
    if (aIn) aIn.addEventListener('input', draw);
    draw();
  }

  // --- Ch7: QSP / QSVT Polynomial Shaping ---
  function initCh7Qsp(fig) {
    const W = 720, H = 236;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const btns = [...fig.querySelectorAll('[data-qsp]')];
    const dIn = fig.querySelector('[data-control="deg"]');
    const dOut = fig.querySelector('[data-val="deg"]');
    let mode = 'filter';

    function draw() {
      clearSvg(svg, W, H);
      const deg = Number(dIn ? dIn.value : 7);
      if (dOut) dOut.textContent = String(deg);
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.qsp === mode)));

      el('rect', { x: 14, y: 12, width: 692, height: 212, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      const gx = 76, gy = 118, gw = 580, gh = 78;
      // Bounds y = +1 and y = -1
      el('line', { x1: gx, y1: gy - gh, x2: gx + gw, y2: gy - gh, stroke: C.coral, 'stroke-width': 1.1, 'stroke-dasharray': '4 3', 'stroke-opacity': 0.6 }, svg);
      el('line', { x1: gx, y1: gy + gh, x2: gx + gw, y2: gy + gh, stroke: C.coral, 'stroke-width': 1.1, 'stroke-dasharray': '4 3', 'stroke-opacity': 0.6 }, svg);
      el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: gx + gw / 2, y1: gy - gh - 10, x2: gx + gw / 2, y2: gy + gh + 10, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      svgMath(svg, gx - 12, gy - gh + 4, '+1', { size: 11, anchor: 'end', color: C.coral });
      svgMath(svg, gx - 12, gy + gh + 4, '-1', { size: 11, anchor: 'end', color: C.coral });
      svgMath(svg, gx, gy + gh + 22, '-1', { size: 11, color: 'var(--muted)' });
      svgMath(svg, gx + gw, gy + gh + 22, '+1', { size: 11, color: 'var(--muted)' });

      // Target curve & polynomial approximation
      const targetFn = x => mode === 'filter' ? (x >= 0 ? 0.9 : -0.9) : (mode === 'invert' ? (Math.abs(x) < 0.25 ? (x / 0.25) * 0.9 : 0.225 / x) : Math.cos(3.2 * x));
      const polyFn = x => {
        if (mode === 'filter') return Math.tanh((deg * 0.48) * x) * 0.92;
        if (mode === 'invert') {
          const s = (1 - Math.pow(1 - x * x, Math.ceil(deg / 2))) / (x || 1e-6);
          return Math.max(-0.96, Math.min(0.96, 0.225 * s));
        }
        // Truncated Taylor/Chebyshev-like cosine (even degree d-1)
        let sum = 0, term = 1, t = 3.2;
        for (let k = 0; k <= Math.floor(deg / 2); k++) {
          if (k > 0) term *= -(t * x) * (t * x) / ((2 * k - 1) * (2 * k));
          sum += term;
        }
        return Math.max(-1, Math.min(1, sum));
      };

      const tPts = [], pPts = [];
      for (let i = 0; i <= 100; i++) {
        const x = -1 + (2 * i) / 100;
        const px = gx + (i / 100) * gw;
        tPts.push(`${px.toFixed(1)},${(gy - targetFn(x) * gh).toFixed(1)}`);
        pPts.push(`${px.toFixed(1)},${(gy - polyFn(x) * gh).toFixed(1)}`);
      }
      el('polyline', { points: tPts.join(' '), fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svg);
      el('polyline', { points: pPts.join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2.6 }, svg);

      const titleTex = mode === 'filter' ? `\\text{Odd step filter (degree }d=${deg}\\text{)}` : (mode === 'invert' ? `\\text{Odd inversion }\\propto 1/x\\text{ (degree }d=${deg}\\text{)}` : `\\text{Even simulation }\\cos(tx)\\text{ (degree }${deg - 1}\\text{)}`);
      svgMath(svg, 360, 28, titleTex, { size: 12.5, color: C.violet });

      setReadout(readout, mode === 'filter'
        ? `<strong>Threshold filter (degree \\(${deg}\\)):</strong> odd polynomial stays inside \\([-1,1]\\); increasing \\(d\\) sharpens the transition around \\(x=0\\).`
        : mode === 'invert'
          ? `<strong>Matrix inversion (degree \\(${deg}\\)):</strong> odd polynomial approximates \\(c/x\\) away from \\(0\\) while staying bounded near \\(x=0\\).`
          : `<strong>Hamiltonian simulation (even degree \\(${deg - 1}\\)):</strong> even polynomial approximates \\(\\cos(tx)\\) on \\([-1,1]\\); combining with an odd \\(\\sin(tx)\\) gives \\(e^{-itx}\\).`);
    }
    btns.forEach(b => b.addEventListener('click', () => { mode = b.dataset.qsp; draw(); }));
    if (dIn) dIn.addEventListener('input', draw);
    draw();
  }

  // --- Ch8: Trotter-Suzuki Error vs Step Count ---
  function initCh8Trotter(fig) {
    const W = 720, H = 232;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const tIn = fig.querySelector('[data-control="t"]');
    const rIn = fig.querySelector('[data-control="r"]');
    const tOut = fig.querySelector('[data-val="t"]');
    const rOut = fig.querySelector('[data-val="r"]');

    // Exact 2x2 SU(2) multiplication for H = X + Z
    const mm = (A, B) => [
      [A[0][0] * B[0][0] - A[0][1] * B[0][1] + A[1][0] * B[2][0] - A[1][1] * B[2][1], A[0][0] * B[0][1] + A[0][1] * B[0][0] + A[1][0] * B[2][1] + A[1][1] * B[2][0]],
      [A[0][0] * B[1][0] - A[0][1] * B[1][1] + A[1][0] * B[3][0] - A[1][1] * B[3][1], A[0][0] * B[1][1] + A[0][1] * B[1][0] + A[1][0] * B[3][1] + A[1][1] * B[3][0]],
      [A[2][0] * B[0][0] - A[2][1] * B[0][1] + A[3][0] * B[2][0] - A[3][1] * B[2][1], A[2][0] * B[0][1] + A[2][1] * B[0][0] + A[3][0] * B[2][1] + A[3][1] * B[2][0]],
      [A[2][0] * B[1][0] - A[2][1] * B[1][1] + A[3][0] * B[3][0] - A[3][1] * B[3][1], A[2][0] * B[1][1] + A[2][1] * B[1][0] + A[3][0] * B[3][1] + A[3][1] * B[3][0]],
    ];
    const rx = a => [[Math.cos(a), 0], [0, -Math.sin(a)], [0, -Math.sin(a)], [Math.cos(a), 0]];
    const rz = a => [[Math.cos(a), -Math.sin(a)], [0, 0], [0, 0], [Math.cos(a), Math.sin(a)]];
    const mpow = (M, k) => { let res = [[1, 0], [0, 0], [0, 0], [1, 0]]; for (let i = 0; i < k; i++) res = mm(res, M); return res; };
    const exactXZ = t => {
      const n = Math.SQRT2, c = Math.cos(n * t), s = Math.sin(n * t) / n;
      return [[c, -s], [0, -s], [0, -s], [c, s]];
    };
    const errNorm = (A, B) => {
      let s = 0;
      for (let i = 0; i < 4; i++) { const dr = A[i][0] - B[i][0], di = A[i][1] - B[i][1]; s += dr * dr + di * di; }
      return Math.sqrt(s / 2);
    };

    function draw() {
      clearSvg(svg, W, H);
      const t = Number(tIn ? tIn.value : 1.5);
      const r = Number(rIn ? rIn.value : 4);
      if (tOut) tOut.textContent = t.toFixed(1);
      if (rOut) rOut.textContent = String(r);

      const U = exactXZ(t);
      const errs1 = [], errs2 = [];
      for (let k = 1; k <= 12; k++) {
        const dt = t / k;
        const s1 = mpow(mm(rx(dt), rz(dt)), k);
        const s2 = mpow(mm(mm(rz(dt / 2), rx(dt)), rz(dt / 2)), k);
        errs1.push(errNorm(U, s1));
        errs2.push(errNorm(U, s2));
      }

      el('rect', { x: 14, y: 12, width: 692, height: 208, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      svgMath(svg, 210, 32, '\\text{1st-order }S_1:\\;O(t^2/r)', { size: 12, color: C.amber });
      svgMath(svg, 510, 32, '\\text{2nd-order }S_2:\\;O(t^3/r^2)', { size: 12, color: C.emerald });

      const gx = 64, gy = 186, gw = 608, gh = 126;
      el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: gx, y1: gy, x2: gx, y2: gy - gh, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      const maxE = Math.max(errs1[0], errs2[0], 0.1);

      const toPts = arr => arr.map((e, i) => `${(gx + (i / 11) * gw).toFixed(1)},${(gy - (e / maxE) * gh).toFixed(1)}`).join(' ');
      el('polyline', { points: toPts(errs1), fill: 'none', stroke: C.amber, 'stroke-width': 2.4 }, svg);
      el('polyline', { points: toPts(errs2), fill: 'none', stroke: C.emerald, 'stroke-width': 2.6 }, svg);

      const rxPos = gx + ((r - 1) / 11) * gw;
      el('line', { x1: rxPos, y1: gy, x2: rxPos, y2: gy - gh, stroke: 'var(--muted)', 'stroke-dasharray': '3 3', 'stroke-width': 1.1 }, svg);
      el('circle', { cx: rxPos, cy: gy - (errs1[r - 1] / maxE) * gh, r: 5, fill: C.amber, stroke: '#ffffff', 'stroke-width': 1.4 }, svg);
      el('circle', { cx: rxPos, cy: gy - (errs2[r - 1] / maxE) * gh, r: 5, fill: C.emerald, stroke: '#ffffff', 'stroke-width': 1.4 }, svg);
      for (let k = 1; k <= 12; k++) {
        svgText(svg, gx + ((k - 1) / 11) * gw, gy + 16, String(k), { 'text-anchor': 'middle', 'font-size': 10.5, fill: k === r ? 'var(--ink)' : 'var(--muted)', 'font-weight': k === r ? 700 : 400 });
      }

      setReadout(readout, `<strong>At \\(t=${t.toFixed(1)},\\; r=${r}\\):</strong> 1st-order error \\(\\approx ${errs1[r - 1].toFixed(4)}\\) vs. symmetric 2nd-order error \\(\\approx ${errs2[r - 1].toFixed(4)}\\) (\\(${(errs1[r - 1] / Math.max(errs2[r - 1], 1e-6)).toFixed(1)}\\times\\) more accurate).`);
    }
    if (tIn) tIn.addEventListener('input', draw);
    if (rIn) rIn.addEventListener('input', draw);
    draw();
  }

  // --- Ch9: Variational Landscape, Parameter-Shift & Shot Noise ---
  function initCh9Vqe(fig) {
    const W = 720, H = 232;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const thIn = fig.querySelector('[data-control="th"]');
    const thOut = fig.querySelector('[data-val="th"]');
    const sSel = fig.querySelector('[data-control="shots"]');

    function draw() {
      clearSvg(svg, W, H);
      const deg = Number(thIn ? thIn.value : 60);
      const shots = Number(sSel ? sSel.value : 100);
      if (thOut) thOut.textContent = `${deg}°`;
      const th = (deg * Math.PI) / 180;
      const e0 = Math.cos(th);
      const ep = Math.cos(th + Math.PI / 2), em = Math.cos(th - Math.PI / 2);
      const grad = (ep - em) / 2;
      const se = Math.sqrt(Math.max(0, 1 - e0 * e0) / shots);

      el('rect', { x: 14, y: 12, width: 692, height: 208, rx: 8, fill: 'var(--paper)', stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-opacity': 0.6 }, svg);
      const gx = 68, gy = 122, gw = 594, gh = 72;
      el('line', { x1: gx, y1: gy, x2: gx + gw, y2: gy, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      el('line', { x1: gx, y1: gy - gh - 10, x2: gx, y2: gy + gh + 10, stroke: 'var(--line-strong, var(--line, #c4d1dc))', 'stroke-width': 1.2 }, svg);
      svgMath(svg, gx - 10, gy - gh + 4, '+1', { size: 11, anchor: 'end', color: 'var(--muted)' });
      svgMath(svg, gx - 10, gy + gh + 4, '-1', { size: 11, anchor: 'end', color: 'var(--muted)' });

      // Cosine landscape
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * 2 * Math.PI;
        pts.push(`${(gx + (i / 90) * gw).toFixed(1)},${(gy - Math.cos(a) * gh).toFixed(1)}`);
      }
      el('polyline', { points: pts.join(' '), fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, svg);

      // Error bar for shot noise at theta
      const px = gx + (deg / 360) * gw, py = gy - e0 * gh;
      const errH = se * gh;
      el('line', { x1: px, y1: py - errH, x2: px, y2: py + errH, stroke: C.amber, 'stroke-width': 3 }, svg);
      // Tangent line
      const dx = 42, dy = -grad * (dx / (gw / (2 * Math.PI))) * gh;
      el('line', { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy, stroke: C.emerald, 'stroke-width': 2.2 }, svg);
      el('circle', { cx: px, cy: py, r: 5.5, fill: C.blue, stroke: '#ffffff', 'stroke-width': 1.4 }, svg);

      // Shift points theta +/- pi/2
      const pxP = gx + (((deg + 90) % 360) / 360) * gw, pyP = gy - ep * gh;
      const pxM = gx + (((deg + 270) % 360) / 360) * gw, pyM = gy - em * gh;
      el('circle', { cx: pxP, cy: pyP, r: 4.5, fill: C.violet, stroke: '#ffffff', 'stroke-width': 1.2 }, svg);
      el('circle', { cx: pxM, cy: pyM, r: 4.5, fill: C.violet, stroke: '#ffffff', 'stroke-width': 1.2 }, svg);

      svgMath(svg, 360, 30, `E(${deg}^\\circ) = ${e0.toFixed(2)} \\pm ${se.toFixed(2)}\\;\\;\\Big|\\;\\;\\partial_\\theta E = ${grad.toFixed(2)}`, { size: 12.5, color: 'var(--ink)' });

      setReadout(readout, `<strong>Parameter-shift at \\(\\theta=${deg}^\\circ\\):</strong> \\(\\frac{1}{2}[E(\\theta+90^\\circ)-E(\\theta-90^\\circ)] = \\frac{1}{2}(${ep.toFixed(2)} - (${em.toFixed(2)})) = ${grad.toFixed(2)}\\), with shot noise \\(\\sigma \\approx ${se.toFixed(3)}\\) at \\(R=${shots}\\).`);
    }
    if (thIn) thIn.addEventListener('input', draw);
    if (sSel) sSel.addEventListener('change', draw);
    draw();
  }

  // --- Ch10: Single-Ancilla Iterative Phase Estimation ---
  function initCh10Ipe(fig) {
    const W = 720, H = 224;
    const svg = fig.querySelector('svg.qa-demo-svg');
    const readout = fig.querySelector('.qa-demo-readout');
    const phiSel = fig.querySelector('[data-control="phi"]');
    const rBtns = [...fig.querySelectorAll('[data-round]')];
    let round = 1;

    function draw() {
      clearSvg(svg, W, H);
      const b = Number(phiSel ? phiSel.value : 5);
      const bits = b.toString(2).padStart(3, '0'); // b1 b2 b3
      const b1 = Number(bits[0]), b2 = Number(bits[1]), b3 = Number(bits[2]);
      rBtns.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.round) === round)));

      const pow = round === 1 ? 4 : (round === 2 ? 2 : 1);
      const fbTex = round === 1 ? '0' : (round === 2 ? (b3 ? '-\\pi/2' : '0') : `-${(b2 * 2 + b3)}\\pi/4`);
      const outBit = round === 1 ? b3 : (round === 2 ? b2 : b1);
      const outLabel = round === 1 ? 'b_3' : (round === 2 ? 'b_2' : 'b_1');

      el('rect', { x: 14, y: 12, width: 692, height: 200, rx: 8, fill: C.blue, 'fill-opacity': 0.04, stroke: C.blue, 'stroke-opacity': 0.24 }, svg);
      svgMath(svg, 360, 34, `\\text{Round }${round}\\text{ (measuring }${outLabel}\\text{ of }\\varphi = ${b}/8 = (0.${bits})_2\\text{)}`, { size: 12.5, color: C.blue });

      // Two wires: single recycled ancilla + eigenstate
      const y0 = 92, y1 = 152;
      el('line', { x1: 78, y1: y0, x2: 650, y2: y0, stroke: 'var(--ink)', 'stroke-width': 1.5 }, svg);
      el('line', { x1: 78, y1: y1, x2: 650, y2: y1, stroke: 'var(--ink)', 'stroke-width': 1.5 }, svg);
      svgMath(svg, 64, y0 + 4, '\\ket{0}', { size: 12.5, anchor: 'end', color: C.blue });
      svgMath(svg, 64, y1 + 4, '\\ket{u}', { size: 12.5, anchor: 'end', color: C.violet });

      // Gate H
      el('rect', { x: 112, y: y0 - 18, width: 38, height: 36, rx: 5, fill: 'var(--paper)', stroke: C.blue, 'stroke-width': 1.6 }, svg);
      svgMath(svg, 131, y0 + 4, 'H', { size: 13, color: C.blue });

      // Controlled U^{pow}
      el('circle', { cx: 230, cy: y0, r: 5.5, fill: C.violet }, svg);
      el('line', { x1: 230, y1: y0, x2: 230, y2: y1 - 20, stroke: C.violet, 'stroke-width': 1.6 }, svg);
      el('rect', { x: 196, y: y1 - 20, width: 68, height: 40, rx: 6, fill: 'var(--paper)', stroke: C.violet, 'stroke-width': 1.7 }, svg);
      svgMath(svg, 230, y1 + 4, `U^{${pow}}`, { size: 13, color: C.violet });

      // Adaptive R_z feedback gate
      el('rect', { x: 316, y: y0 - 20, width: 102, height: 40, rx: 6, fill: C.amber, 'fill-opacity': 0.12, stroke: C.amber, 'stroke-width': 1.7 }, svg);
      svgMath(svg, 367, y0 + 4, `R_z(${fbTex})`, { size: 12, color: C.amber });

      // Final H
      el('rect', { x: 462, y: y0 - 18, width: 38, height: 36, rx: 5, fill: 'var(--paper)', stroke: C.blue, 'stroke-width': 1.6 }, svg);
      svgMath(svg, 481, y0 + 4, 'H', { size: 13, color: C.blue });

      // Measurement & bit outcome
      el('rect', { x: 540, y: y0 - 18, width: 92, height: 36, rx: 6, fill: C.emerald, 'fill-opacity': 0.15, stroke: C.emerald, 'stroke-width': 1.7 }, svg);
      svgMath(svg, 586, y0 + 4, `${outLabel} = ${outBit}`, { size: 13, color: C.emerald });

      svgMath(svg, 360, 194, `\\text{Recovered bits so far: } ${round === 1 ? `b_3=${b3}` : (round === 2 ? `b_2=${b2},\\;b_3=${b3}` : `\\varphi = (0.${bits})_2 = ${b}/8`)}`, { size: 12, color: C.emerald });

      setReadout(readout, `<strong>Round ${round} (\\(U^{${pow}}\\)):</strong> applying adaptive feedback \\(R_z(${fbTex})\\) removes lower-bit phases so the single ancilla measures \\(${outLabel} = ${outBit}\\) with certainty, then resets to \\(\\ket{0}\\).`);
    }
    if (phiSel) phiSel.addEventListener('change', draw);
    rBtns.forEach(btn => btn.addEventListener('click', () => { round = Number(btn.dataset.round); draw(); }));
    draw();
  }

  hosts.forEach(fig => {
    const kind = fig.dataset.demo;
    if (kind === 'pipeline') initPipeline(fig);
    else if (kind === 'tasks') initTasks(fig);
    else if (kind === 'parallelism') initParallelism(fig);
    else if (kind === 'kickback') initKickback(fig);
    else if (kind === 'ctrl-u') initCtrlU(fig);
    else if (kind === 'universality') initUniversality(fig);
    else if (kind === 'symmetry-engine') initSymmetryEngine(fig);
    else if (kind === 'fourier') initFourier(fig);
    else if (kind === 'rotation') initRotation(fig);
    else if (kind === 'spectral-engine') initSpectralEngine(fig);
    else if (kind === 'feedback-engine') initFeedbackEngine(fig);
    else if (kind === 'composition-map') initCompositionMap(fig);
    else if (kind === 'bigo-growth') initBigOGrowth(fig);
    else if (kind === 'bigo-practice') initBigOPractice(fig);
    else if (kind === 'resource-ledger') initResourceLedger(fig);
    else if (kind === 'ch0-amplitudes') initCh0Amplitudes(fig);
    else if (kind === 'ch0-entangle') initCh0Entangle(fig);
    else if (kind === 'ch0-gates') initCh0Gates(fig);
    else if (kind === 'ch0-roots') initCh0Roots(fig);
    else if (kind === 'ch2-garbage-example') initCh2GarbageExample(fig);
    else if (kind === 'ch2-uncompute') initCh2Uncompute(fig);
    else if (kind === 'ch2-hadamard-test') initCh2HadamardTest(fig);
    else if (kind === 'ch2-hadamard-signs') initCh2HadamardSigns(fig);
    else if (kind === 'ch2-bv') initCh2BV(fig);
    else if (kind === 'ch2-dj') initCh2DJ(fig);
    else if (kind === 'ch2-simon') initCh2Simon(fig);
    else if (kind === 'ch2-gf2') initCh2GF2(fig);
    else if (kind === 'ch2-phase-grad') initCh2PhaseGrad(fig);
    else if (kind === 'ch3-qft') initCh3Qft(fig);
    else if (kind === 'ch4-grover') initCh4Grover(fig);
    else if (kind === 'ch5-walk') initCh5Walk(fig);
    else if (kind === 'ch6-block') initCh6Block(fig);
    else if (kind === 'ch7-qsp') initCh7Qsp(fig);
    else if (kind === 'ch8-trotter') initCh8Trotter(fig);
    else if (kind === 'ch9-vqe') initCh9Vqe(fig);
    else if (kind === 'ch10-ipe') initCh10Ipe(fig);
    else if (kind === 'ch0-practice') initPracticeDrill(fig, genCh0);
    else if (kind === 'ch2-practice') initPracticeDrill(fig, genCh2);
    else if (kind === 'ch3-practice') initPracticeDrill(fig, genCh3);
    else if (kind === 'ch4-practice') initPracticeDrill(fig, genCh4);
    else if (kind === 'ch5-practice') initPracticeDrill(fig, genCh5);
    else if (kind === 'ch6-practice') initPracticeDrill(fig, genCh6);
    else if (kind === 'ch7-practice') initPracticeDrill(fig, genCh7);
    else if (kind === 'ch8-practice') initPracticeDrill(fig, genCh8);
    else if (kind === 'ch9-practice') initPracticeDrill(fig, genCh9);
    else if (kind === 'ch10-practice') initPracticeDrill(fig, genCh10);
  });
})();
