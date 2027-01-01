/* Shared Obsidian-style minimalist left-to-right SVG flowchart chapter mind map.
   Idempotent: skips any .chapter-topic-map already enhanced with .is-obsidian. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  // SVG text cannot hold MathJax's output: the label is replaced by its words as SVG text and its formulas as shapes.
  async function setMath(label, tex) {
    if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true }));
    if (!window.MathJax?.tex2svgPromise) return;
    await MathJax.startup.promise;
    const size = parseFloat(getComputedStyle(label).fontSize), line = document.createElementNS(NS, 'g');
    line.setAttribute('transform', `translate(${label.getAttribute('x')} ${label.getAttribute('y')})`);
    line.setAttribute('aria-hidden', 'true');
    label.after(line);
    let x = 0;
    for (const part of tex.split(/(\\\(.*?\\\))/).filter(Boolean)) {
      if (part.startsWith('\\(')) {
        const eq = (await MathJax.tex2svgPromise(part.slice(2, -2), { display: false })).querySelector('svg');
        const math = document.createElementNS(NS, 'g');
        math.setAttribute('class', 'qp-graph-label');
        math.setAttribute('transform', `translate(${x} 0) scale(${size / 1000})`);
        math.append(...eq.childNodes);
        math.querySelectorAll('[fill="currentColor"]').forEach((n) => { n.removeAttribute('fill'); n.removeAttribute('stroke'); });
        line.append(math);
        x += eq.viewBox.baseVal.width * size / 1000;
      } else {
        const words = document.createElementNS(NS, 'text');
        words.setAttribute('class', 'qp-graph-label');
        words.setAttribute('x', x);
        words.style.whiteSpace = 'pre';
        words.textContent = part;
        line.append(words);
        x += words.getComputedTextLength();
      }
    }
    label.remove();
  }

  function initChapterMindMaps() {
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
          title: tLink.dataset.plain || tLink.textContent.trim(),
          label: truncate(tLink.dataset.plain || tLink.textContent.trim(), 38),
          tex: tLink.dataset.texTitle,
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
            id: top.id, kind: 'topic', label: top.label, fullLabel: top.title, tex: top.tex,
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
          if (n.tex && !n.label.endsWith('…')) setMath(text, n.tex);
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initChapterMindMaps);
  else initChapterMindMaps();
})();
