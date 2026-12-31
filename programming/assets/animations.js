// Interactive and animated figures for Quantum Programming chapters.
// Every figure renders a complete static state without JS and starts paused
// until the reader presses Play or steps through manually.
(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PRESENTATION = ['fill', 'font-size', 'font-weight', 'font-style', 'font-family', 'letter-spacing'];

  function whenMathJax(fn) {
    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(fn).catch(() => {});
    } else {
      window.addEventListener('load', () => {
        if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
          window.MathJax.startup.promise.then(fn).catch(() => {});
        }
      }, { once: true });
    }
  }

  function typesetStatus(el, text) {
    if (!el) return;
    el.textContent = text;
    if (text.includes('\\(')) {
      whenMathJax(() => {
        if (window.MathJax.typesetClear) window.MathJax.typesetClear([el]);
        if (window.MathJax.typesetPromise) return window.MathJax.typesetPromise([el]);
      });
    }
  }

  function typesetStatusHtml(el, html) {
    if (!el) return;
    el.innerHTML = html;
    if (html.includes('\\(')) {
      whenMathJax(() => {
        if (window.MathJax.typesetClear) window.MathJax.typesetClear([el]);
        if (window.MathJax.typesetPromise) return window.MathJax.typesetPromise([el]);
      });
    }
  }

  // Typeset mixed prose + \(...\) SVG labels inside panels/beats once visible,
  // avoiding getComputedTextLength() on display:none elements.
  function typesetVisibleSvgMath(root) {
    if (!root) return;
    const labels = [...root.querySelectorAll('text[data-qp-math]')];
    if (!labels.length) return;
    whenMathJax(async () => {
      for (const label of labels) {
        if (!label.isConnected || label.dataset.qpMathDone) continue;
        label.dataset.qpMathDone = '1';
        const style = getComputedStyle(label);
        const size = parseFloat(style.fontSize) / 1000;
        const line = document.createElementNS(SVG_NS, 'g');
        line.setAttribute('role', 'img');
        line.setAttribute('aria-label', label.textContent);
        const title = document.createElementNS(SVG_NS, 'title');
        title.textContent = label.textContent;
        line.append(title);
        label.before(line);
        let advance = 0;
        for (const part of label.dataset.qpMath.split(/(\\\(.*?\\\))/s).filter(Boolean)) {
          if (part.startsWith('\\(')) {
            const rendered = await window.MathJax.tex2svgPromise(part.slice(2, -2), { display: false });
            const eq = rendered.querySelector('svg');
            const [, , width] = eq.getAttribute('viewBox').split(/\s+/).map(Number);
            const math = document.createElementNS(SVG_NS, 'g');
            math.setAttribute('class', 'diagram-math');
            math.style.color = style.fill;
            math.setAttribute('transform', `translate(${advance} 0) scale(${size})`);
            math.append(...eq.childNodes);
            line.append(math);
            advance += width * size;
          } else {
            const prose = document.createElementNS(SVG_NS, 'text');
            for (const name of PRESENTATION) {
              if (label.hasAttribute(name)) prose.setAttribute(name, label.getAttribute(name));
            }
            prose.setAttribute('x', advance);
            prose.setAttribute('y', 0);
            prose.style.whiteSpace = 'pre';
            prose.setAttribute('aria-hidden', 'true');
            prose.textContent = part;
            line.append(prose);
            advance += prose.getComputedTextLength();
          }
        }
        const limit = Number(label.dataset.maxWidth);
        const scale = limit && advance > limit ? limit / advance : 1;
        const anchor = label.getAttribute('text-anchor');
        const offset = anchor === 'middle' ? (advance * scale) / 2 : anchor === 'end' ? advance * scale : 0;
        line.setAttribute('transform', `translate(${Number(label.getAttribute('x')) - offset} ${Number(label.getAttribute('y'))}) scale(${scale})`);
        label.remove();
      }
    });
  }

  function makeToggle(fig, onTick, intervalMs) {
    let timer = null;
    const btn = fig.querySelector('[data-qp-toggle]');
    const setRunning = (running) => {
      fig.classList.toggle('qp-running', running);
      if (btn) btn.textContent = running ? 'Pause' : 'Play';
    };
    const stop = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
      setRunning(false);
    };
    const start = () => {
      stop();
      setRunning(true);
      timer = setInterval(onTick, intervalMs);
    };
    if (btn) {
      btn.addEventListener('click', () => (timer !== null ? stop() : start()));
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && timer !== null) stop();
    });
    return { start, stop, isRunning: () => timer !== null };
  }

  // Generic tabbed 2-beat SVG animator (used by 1.1, 1.2, 1.3, 1.4, and 1.6)
  function initTabbedBeats(selector, notes, intervalMs) {
    document.querySelectorAll(selector).forEach((fig) => {
      const bar = fig.querySelector('.qp-anim-bar');
      if (bar) bar.hidden = false;
      const tabs = [...fig.querySelectorAll('[data-tab]')];
      const panels = [...fig.querySelectorAll('[data-panel]')];
      const status = fig.querySelector('[data-qp-status]');
      const prevBtn = fig.querySelector('[data-qp-prev]');
      const stepBtn = fig.querySelector('[data-qp-step]');
      const resetBtn = fig.querySelector('[data-qp-reset]');
      const actions = fig.querySelector('.qp-anim-actions');
      let beatPill = null;
      if (actions && stepBtn) {
        beatPill = document.createElement('span');
        beatPill.className = 'qp-beat-pill';
        beatPill.setAttribute('aria-label', 'Step within tab');
        actions.insertBefore(beatPill, stepBtn);
      }
      let panelIdx = 0;
      let phase = 0;

      const noteFor = () => {
        const entry = notes[panelIdx];
        if (Array.isArray(entry)) return entry[phase] || entry[0] || '';
        return entry || '';
      };

      const renderBeat = () => {
        const p = panels[panelIdx];
        if (!p) return;
        p.querySelectorAll('[data-beat]').forEach((el) => {
          const on = Number(el.dataset.beat) === phase;
          el.style.display = on ? '' : 'none';
          el.setAttribute('opacity', on ? '1' : '0');
          if (on) typesetVisibleSvgMath(el);
        });
        if (beatPill) beatPill.textContent = `${phase + 1} / 2`;
        typesetStatus(status, noteFor());
      };

      const renderPanel = () => {
        tabs.forEach((t, i) => {
          const active = i === panelIdx;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
          t.setAttribute('tabindex', active ? '0' : '-1');
        });
        panels.forEach((p, i) => {
          p.style.display = i === panelIdx ? '' : 'none';
        });
        typesetVisibleSvgMath(panels[panelIdx]);
        renderBeat();
      };

      const tick = () => {
        if (phase === 0) {
          phase = 1;
          renderBeat();
        } else {
          phase = 0;
          panelIdx = (panelIdx + 1) % panels.length;
          renderPanel();
        }
      };

      const tickBack = () => {
        if (phase === 1) {
          phase = 0;
          renderBeat();
        } else {
          phase = 1;
          panelIdx = (panelIdx - 1 + panels.length) % panels.length;
          renderPanel();
        }
      };

      const ctrl = makeToggle(fig, tick, intervalMs);
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => {
          ctrl.stop();
          panelIdx = i;
          phase = 0;
          renderPanel();
        });
        t.addEventListener('keydown', (e) => {
          let nextIdx = null;
          if (e.key === 'ArrowRight') nextIdx = (i + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') nextIdx = (i - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = tabs.length - 1;
          if (nextIdx !== null) {
            e.preventDefault();
            ctrl.stop();
            panelIdx = nextIdx;
            phase = 0;
            renderPanel();
            tabs[nextIdx].focus();
          }
        });
      });
      if (prevBtn) {
        prevBtn.addEventListener('click', () => {
          ctrl.stop();
          tickBack();
        });
      }
      if (stepBtn) {
        stepBtn.addEventListener('click', () => {
          ctrl.stop();
          tick();
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          ctrl.stop();
          panelIdx = 0;
          phase = 0;
          renderPanel();
        });
      }
      renderPanel();
    });
  }

  // 1.1: Six core elements of a classical programming language
  initTabbedBeats(
    '[data-qp-anim="classical-elements"]',
    [
      [
        '1. Variables (Step 1/2): Named memory slots hold one definite bitstring at a time.',
        '1. Variables (Step 2/2): Reading a classical variable outputs its value without disturbing it.',
      ],
      [
        '2. Assignment (Step 1/2): y = x duplicates a classical value freely into a second memory slot.',
        '2. Assignment (Step 2/2): x = 0 overwrites the previous value irreversibly.',
      ],
      [
        '3. Conditionals (Step 1/2): When x = 1, if/else inspects x and executes only branch A.',
        '3. Conditionals (Step 2/2): When x = 0, only branch B runs—never both at once.',
      ],
      [
        '4. Loops (Step 1/2): A runtime condition tests n on each pass and repeats the loop body.',
        '4. Loops (Step 2/2): Once the condition becomes false, execution exits the loop cleanly.',
      ],
      [
        '5. Functions (Step 1/2): Subroutines allocate temporary local scratch memory during computation.',
        '5. Functions (Step 2/2): On return, the caller receives the result and scratch memory is safely discarded.',
      ],
      [
        '6. Data structures (Step 1/2): Array elements live in independent, directly addressable RAM slots.',
        '6. Data structures (Step 2/2): Indexing A[2] provides direct \\(O(1)\\) random access without disturbing other cells.',
      ],
    ],
    2200
  );

  // 1.2: Six core elements contrasted with quantum programming
  initTabbedBeats(
    '[data-qp-anim="quantum-contrast"]',
    [
      [
        '1. Variables → Qubits (Step 1/2): Unlike a classical bitstring, a quantum register holds \\(2^n\\) complex amplitudes in superposition.',
        '1. Variables → Qubits (Step 2/2): Measuring collapses the superposition to one outcome—there is no non-destructive mid-circuit print.',
      ],
      [
        '2. Assignment → Unitary gates (Step 1/2): No unitary gate can clone an unknown state \\(\\ket{\\psi}\\) into \\(\\ket{\\psi}\\otimes\\ket{\\psi}\\).',
        '2. Assignment → Unitary gates (Step 2/2): Instead of copying, gates like CNOT entangle qubits reversibly (every ideal gate is invertible).',
      ],
      [
        '3. Conditionals → Controlled gates (Step 1/2): A controlled-\\(U\\) gate acts on a control qubit that can be in \\(\\ket{0}+\\ket{1}\\) simultaneously.',
        '3. Conditionals → Controlled gates (Step 2/2): Both branches (\\(\\ket{0}\\ket{\\psi}\\) and \\(\\ket{1}U\\ket{\\psi}\\)) evolve and interfere coherently.',
      ],
      [
        '4. Loops → Unrolling & shots (Step 1/2): Instead of a runtime while loop, the host unrolls \\(k\\) fixed gate layers into a static circuit.',
        '4. Loops → Unrolling & shots (Step 2/2): The hardware repeats thousands of independent shots to sample the output distribution.',
      ],
      [
        '5. Functions → Unitary subcircuits (Step 1/2): Leaving a computed scratch ancilla \\(\\ket{g(x)}\\) behind entangles it with \\(\\ket{x}\\) and ruins interference.',
        '5. Functions → Unitary subcircuits (Step 2/2): Applying \\(U^\\dagger\\) after copying \\(\\ket{f(x)}\\) uncomputes the ancilla cleanly back to \\(\\ket{0}\\).',
      ],
      [
        '6. Data structures → Encoding & oracles (Step 1/2): Amplitude encoding uses a state-prep circuit \\(U_{\\text{prep}}\\) to load data into \\(2^n\\) amplitudes.',
        '6. Data structures → Encoding & oracles (Step 2/2): A quantum oracle \\(O_A\\) maps \\(\\ket{i}\\ket{0} \\to \\ket{i}\\ket{A[i]}\\) coherently across indices in superposition.',
      ],
    ],
    2500
  );

  // 1.3: Types of quantum programming languages & SDKs
  initTabbedBeats(
    '[data-qp-anim="language-types"]',
    [
      [
        '1. Imperative languages (Step 1/2): Ket, Q#, and Silq keep sequential control flow, where temporary qubits can become entangled.',
        '1. Imperative languages (Step 2/2): Quantum-safe compilers (e.g., Silq) automatically insert \\(U^\\dagger\\) to uncompute scratch qubits back to \\(\\ket{0}\\).',
      ],
      [
        '2. Functional languages (Step 1/2): Quipper, QPL, and QML use linear type systems to block duplicating a qubit reference at compile time.',
        '2. Functional languages (Step 2/2): When each qubit \\(\\ket{\\psi}\\) is consumed once, the program passes linear type checking.',
      ],
      [
        '3. Host SDKs (Step 1/2): Qiskit, Cirq, PennyLane, and Braket embed circuit construction and transpilation inside a classical host language.',
        '3. Host SDKs (Step 2/2): The host submits the transpiled circuit to a simulator or QPU, which executes shots and returns classical counts.',
      ],
    ],
    2600
  );

  // 1.4: Four-stage Qiskit workflow (Ideal circuit -> Transpile -> Execute -> Analyze)
  initTabbedBeats(
    '[data-qp-anim="qiskit-workflow"]',
    [
      [
        '1. Ideal circuit (Step 1/2): Build a 2-qubit QuantumCircuit and apply h(0) to put \\(q_0\\) into superposition \\(\\ket{+}\\).',
        '1. Ideal circuit (Step 2/2): Apply cx(0, 1) to entangle the pair into the Bell state \\(\\ket{\\Phi^+} = \\frac{1}{\\sqrt{2}}(\\ket{00}+\\ket{11})\\).',
      ],
      [
        '2. Transpile (Step 1/2): Decompose abstract gates like \\(H\\) into the target chip’s native basis gates (RZ, SX, CX).',
        '2. Transpile (Step 2/2): Map logical qubits onto coupled physical hardware wires, producing an ISA circuit.',
      ],
      [
        '3. Execute (Step 1/2): Align six Pauli observables (IZ, IX, ZI, XI, ZZ, XX) via apply_layout and run repeated shots on Estimator.',
        '3. Execute (Step 2/2): Estimator aggregates the shots into expectation values (evs) and standard deviations (stds) for all six observables.',
      ],
      [
        '4. Analyze (Step 1/2): An ideal Bell state gives single-qubit marginals (IZ, IX, ZI, XI) at \\(0\\) and two-qubit correlations (ZZ, XX) at \\(+1\\).',
        '4. Analyze (Step 2/2): On a noisy backend like FakeBelemV2, gate and readout noise damp ZZ and XX slightly below \\(+1\\).',
      ],
    ],
    2600
  );

  // 1.4.1: Four practical NISQ hardware challenges
  initTabbedBeats(
    '[data-qp-anim="nisq-problems"]',
    [
      [
        '1. Topology & crosstalk (Step 1/2): Real chips have sparse qubit links, so long-range two-qubit gates require extra SWAP chains.',
        '1. Topology & crosstalk (Step 2/2): Control pulses applied to active qubits can leak into adjacent idle neighbors (crosstalk).',
      ],
      [
        '2. Decoherence & gate noise (Step 1/2): Environmental coupling causes energy relaxation (\\(T_1\\)) and dephasing (\\(T_2\\)), shrinking the state vector inward.',
        '2. Decoherence & gate noise (Step 2/2): Every physical gate has a small error rate, so circuit fidelity decays exponentially with depth.',
      ],
      [
        '3. Measurement error (Step 1/2): Imperfect readout sensors can flip a prepared \\(\\ket{0}\\) to \\(1\\) or \\(\\ket{1}\\) to \\(0\\) with a few percent probability.',
        '3. Measurement error (Step 2/2): Misclassification leaks probability into forbidden bitstrings (like 01 and 10 in a Bell state).',
      ],
      [
        '4. Specific basis gates (Step 1/2): Hardware only implements a small native gate set (e.g., RZ, SX, CX), so even \\(H\\) expands into three pulses.',
        '4. Specific basis gates (Step 2/2): Multi-qubit gates like SWAP expand into three CX gates, multiplying circuit depth and exposure to noise.',
      ],
    ],
    2500
  );

  // 1.6: Four postulates of quantum mechanics (die intuition -> formal postulate)
  initTabbedBeats(
    '[data-qp-anim="four-postulates"]',
    [
      [
        'Postulate 1 — State space (Step 1/2): An isolated system lives in a complex Hilbert space \\(\\mathcal{H}\\) (6-D for a die; \\(2^n\\)-D for \\(n\\) qubits).',
        'Postulate 1 — State space (Step 2/2): Valid states are unit vectors (\\(\\|\\ket{\\psi}\\| = 1\\)), ensuring total probability stays conserved at \\(1\\).',
      ],
      [
        'Postulate 2 — Evolution (Step 1/2): Isolated evolution is a unitary operator \\(U\\) (\\(U^\\dagger U = I\\)) that rotates \\(\\ket{\\psi}\\) while preserving its length.',
        'Postulate 2 — Evolution (Step 2/2): Every ideal gate is invertible via \\(U^\\dagger\\), enforcing no-cloning and ancilla uncomputation.',
      ],
      [
        'Postulate 3 — Measurement (Step 1/2): Measuring an observable yields an outcome with probability \\(|\\text{amplitude}|^2\\) (the Born rule).',
        'Postulate 3 — Measurement (Step 2/2): Readout projects \\(\\ket{\\psi}\\) onto the measured eigenspace, ruling out mid-circuit print and requiring shots.',
      ],
      [
        'Postulate 4 — Composite systems (Step 1/2): Combining systems takes the tensor product \\(\\mathcal{H}_1 \\otimes \\mathcal{H}_2\\), multiplying dimensions (\\(6\\times 6 = 36\\); \\(2^n\\) for \\(n\\) qubits).',
        'Postulate 4 — Composite systems (Step 2/2): States that cannot be factored as \\(\\ket{\\psi_1}\\otimes\\ket{\\psi_2}\\) are entangled, enabling coherent controlled gates.',
      ],
    ],
    2600
  );

  // 1.5: Quantum dice live roll & collapse animation (with actual pip faces)
  const DIE_PIPS = {
    1: [[0, 0]],
    2: [[-10, -10], [10, 10]],
    3: [[-10, -10], [0, 0], [10, 10]],
    4: [[-10, -10], [10, -10], [-10, 10], [10, 10]],
    5: [[-10, -10], [10, -10], [0, 0], [-10, 10], [10, 10]],
    6: [[-10, -10], [10, -10], [-10, 0], [10, 0], [-10, 10], [10, 10]],
  };

  function drawDieFace(group, face, color) {
    if (!group) return;
    const cx = Number(group.dataset.cx);
    const cy = Number(group.dataset.cy);
    const box = group.querySelector('rect');
    group.querySelectorAll('.die-pip, .die-q').forEach((n) => n.remove());
    if (face === 0) {
      if (box) {
        box.setAttribute('stroke-dasharray', '4 3');
        box.setAttribute('fill', '#f7f9fa');
      }
      const q = document.createElementNS(SVG_NS, 'text');
      q.setAttribute('class', 'die-q');
      q.setAttribute('x', String(cx));
      q.setAttribute('y', String(cy + 6));
      q.setAttribute('text-anchor', 'middle');
      q.setAttribute('font-family', 'var(--sans, system-ui, sans-serif)');
      q.setAttribute('font-size', '18');
      q.setAttribute('font-weight', '700');
      q.setAttribute('fill', color);
      q.textContent = '?';
      group.appendChild(q);
    } else {
      if (box) {
        box.removeAttribute('stroke-dasharray');
        box.setAttribute('fill', '#ffffff');
      }
      (DIE_PIPS[face] || []).forEach(([dx, dy]) => {
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('class', 'die-pip');
        dot.setAttribute('cx', String(cx + dx));
        dot.setAttribute('cy', String(cy + dy));
        dot.setAttribute('r', '3.4');
        dot.setAttribute('fill', color);
        group.appendChild(dot);
      });
    }
  }

  document.querySelectorAll('[data-qp-anim="quantum-dice"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const status = fig.querySelector('[data-qp-status]');
    const landBtns = [...fig.querySelectorAll('[data-dice-land]')];
    const prevBtn = fig.querySelector('[data-qp-prev]');
    const stepBtn = fig.querySelector('[data-qp-step]');
    const resetBtn = fig.querySelector('[data-qp-reset]');
    const dInd1 = fig.querySelector('[data-die="ind-1"]');
    const dInd2 = fig.querySelector('[data-die="ind-2"]');
    const dEnt1 = fig.querySelector('[data-die="ent-1"]');
    const dEnt2 = fig.querySelector('[data-die="ent-2"]');
    const entFaces = [2, 3, 4, 5];
    const allFaces = [1, 2, 3, 4, 5, 6];
    const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // State: 0 means still in superposition (?), 1..6 means collapsed to that face.
    let ind1 = 0;
    let ind2 = 0;
    let entFace = 0;
    let lastAction = 'superposition'; // 'superposition' | 'land1' | 'land2' | 'both'
    let playIdx = 0;

    const render = () => {
      drawDieFace(dInd1, ind1, 'var(--accent, #225c66)');
      drawDieFace(dInd2, ind2, 'var(--accent, #225c66)');
      drawDieFace(dEnt1, entFace, entFace ? '#8a4a20' : '#b27142');
      drawDieFace(dEnt2, entFace, entFace ? '#8a4a20' : '#b27142');

      fig.querySelectorAll('[data-ind-cell]').forEach((rect) => {
        const r = Number(rect.dataset.row);
        const c = Number(rect.dataset.col);
        const matchRow = ind1 === 0 || r === ind1 - 1;
        const matchCol = ind2 === 0 || c === ind2 - 1;
        if (ind1 === 0 && ind2 === 0) {
          rect.setAttribute('fill', 'rgba(34,92,102,0.16)');
          rect.setAttribute('stroke', 'var(--line, #c8d2ce)');
          rect.setAttribute('stroke-width', '0.9');
        } else if (matchRow && matchCol) {
          rect.setAttribute('fill', ind1 && ind2 ? 'rgba(34,92,102,0.72)' : 'rgba(34,92,102,0.48)');
          rect.setAttribute('stroke', 'var(--accent, #225c66)');
          rect.setAttribute('stroke-width', ind1 && ind2 ? '2' : '1.5');
        } else {
          rect.setAttribute('fill', 'rgba(34,92,102,0.05)');
          rect.setAttribute('stroke', 'var(--line, #e2e5e3)');
          rect.setAttribute('stroke-width', '0.8');
        }
      });

      const colBox = fig.querySelector('[data-ind-colbox]');
      if (colBox) {
        if (ind1 === 0 && ind2 === 0) {
          colBox.setAttribute('opacity', '0');
        } else if (ind1 > 0 && ind2 === 0) {
          colBox.setAttribute('opacity', '1');
          colBox.setAttribute('x', '76');
          colBox.setAttribute('y', String(138 + (ind1 - 1) * 28));
          colBox.setAttribute('width', '168');
          colBox.setAttribute('height', '28');
        } else if (ind1 === 0 && ind2 > 0) {
          colBox.setAttribute('opacity', '1');
          colBox.setAttribute('x', String(76 + (ind2 - 1) * 28));
          colBox.setAttribute('y', '138');
          colBox.setAttribute('width', '28');
          colBox.setAttribute('height', '168');
        } else {
          colBox.setAttribute('opacity', '1');
          colBox.setAttribute('x', String(76 + (ind2 - 1) * 28));
          colBox.setAttribute('y', String(138 + (ind1 - 1) * 28));
          colBox.setAttribute('width', '28');
          colBox.setAttribute('height', '28');
        }
      }

      fig.querySelectorAll('[data-ent-cell]').forEach((rect) => {
        const r = Number(rect.dataset.row);
        if (entFace === 0) {
          rect.setAttribute('fill', 'rgba(178,113,66,0.34)');
          rect.setAttribute('stroke', '#b27142');
          rect.setAttribute('stroke-width', '1.3');
        } else if (r === entFace - 1) {
          rect.setAttribute('fill', 'rgba(178,113,66,0.78)');
          rect.setAttribute('stroke', '#8a4a20');
          rect.setAttribute('stroke-width', '2.2');
        } else {
          rect.setAttribute('fill', 'rgba(178,113,66,0.08)');
          rect.setAttribute('stroke', 'var(--line, #e2e5e3)');
          rect.setAttribute('stroke-width', '0.9');
        }
      });

      const leftLabel = fig.querySelector('[data-ind-label]');
      const rightLabel = fig.querySelector('[data-ent-label]');
      if (ind1 === 0 && ind2 === 0) {
        if (leftLabel) leftLabel.textContent = 'Superposition: all 36 pairs active';
        if (rightLabel) rightLabel.textContent = 'Superposition: 4 diagonal pairs active';
        typesetStatusHtml(
          status,
          '<strong>Independent (36 states):</strong> \\(\\ket{\\psi} = \\frac{1}{\\sqrt{6}}(\\ket{1}+\\cdots+\\ket{6}) \\otimes \\frac{1}{\\sqrt{6}}(\\ket{1}+\\cdots+\\ket{6})\\) — factorable product state.<br>' +
          '<strong>Connected (glued at face 1, opposite 6):</strong> \\(\\ket{\\psi} = \\frac{1}{2}(\\ket{22}+\\ket{33}+\\ket{44}+\\ket{55})\\) — cannot factor as \\(\\ket{\\psi_1}\\otimes\\ket{\\psi_2}\\) (<strong>entangled</strong>).'
        );
      } else if (ind1 > 0 && ind2 === 0) {
        if (leftLabel) leftLabel.textContent = `Die 1 = ${ind1}: Die 2 still spans 1–6`;
        if (rightLabel) rightLabel.textContent = `Die 1 = ${entFace}: Die 2 collapses to ${entFace}`;
        typesetStatusHtml(
          status,
          `<strong>Independent (Die 1 = ${ind1}):</strong> Die 2 stays completely uncollapsed: \\(\\ket{\\phi} = \\ket{${ind1}} \\otimes \\frac{1}{\\sqrt{6}}(\\ket{1}+\\cdots+\\ket{6})\\).<br>` +
          `<strong>Connected (Die 1 = ${entFace}):</strong> Die 2 collapses immediately to \\(\\ket{${entFace}}\\) — joint state becomes \\(\\ket{\\phi} = \\ket{${entFace}${entFace}}\\).`
        );
      } else if (ind1 === 0 && ind2 > 0) {
        if (leftLabel) leftLabel.textContent = `Die 2 = ${ind2}: Die 1 still spans 1–6`;
        if (rightLabel) rightLabel.textContent = `Die 2 = ${entFace}: Die 1 collapses to ${entFace}`;
        typesetStatusHtml(
          status,
          `<strong>Independent (Die 2 = ${ind2}):</strong> Die 1 stays completely uncollapsed: \\(\\ket{\\phi} = \\frac{1}{\\sqrt{6}}(\\ket{1}+\\cdots+\\ket{6}) \\otimes \\ket{${ind2}}\\).<br>` +
          `<strong>Connected (Die 2 = ${entFace}):</strong> Die 1 collapses immediately to \\(\\ket{${entFace}}\\) — joint state becomes \\(\\ket{\\phi} = \\ket{${entFace}${entFace}}\\).`
        );
      } else {
        if (leftLabel) leftLabel.textContent = `Both landed: (${ind1}, ${ind2}) — independent`;
        if (rightLabel) rightLabel.textContent = `Already locked at (${entFace}, ${entFace})`;
        typesetStatusHtml(
          status,
          `<strong>Independent:</strong> Second measurement collapses independently to \\(\\ket{\\phi} = \\ket{${ind1}}\\otimes\\ket{${ind2}} = \\ket{${ind1}${ind2}}\\) (uncorrelated).<br>` +
          `<strong>Connected:</strong> Joint state was already fixed at \\(\\ket{\\phi} = \\ket{${entFace}${entFace}}\\) on the first measurement.`
        );
      }

      landBtns.forEach((b) => {
        const w = Number(b.dataset.diceLand);
        const active = (w === 1 && lastAction === 'land1') || (w === 2 && lastAction === 'land2');
        b.classList.toggle('is-active', active);
      });
    };

    const landDie = (which, forcedFace = null) => {
      // If both independent dice are already collapsed, start a fresh roll first.
      if (ind1 > 0 && ind2 > 0) {
        ind1 = 0;
        ind2 = 0;
        entFace = 0;
      }
      if (which === 1) {
        if (ind1 === 0 && ind2 === 0) {
          const f = forcedFace || pickRandom(entFaces);
          ind1 = f;
          entFace = f;
          lastAction = 'land1';
        } else if (ind1 === 0 && ind2 > 0) {
          ind1 = forcedFace || pickRandom(allFaces);
          lastAction = 'both';
        } else {
          // Die 1 already landed, re-roll Die 1 fresh
          const f = forcedFace || pickRandom(entFaces);
          ind1 = f;
          ind2 = 0;
          entFace = f;
          lastAction = 'land1';
        }
      } else {
        if (ind1 === 0 && ind2 === 0) {
          const f = forcedFace || pickRandom(entFaces);
          ind2 = f;
          entFace = f;
          lastAction = 'land2';
        } else if (ind2 === 0 && ind1 > 0) {
          ind2 = forcedFace || pickRandom(allFaces);
          lastAction = 'both';
        } else {
          // Die 2 already landed, re-roll Die 2 fresh
          const f = forcedFace || pickRandom(entFaces);
          ind1 = 0;
          ind2 = f;
          entFace = f;
          lastAction = 'land2';
        }
      }
      render();
    };

    const reset = () => {
      ind1 = 0;
      ind2 = 0;
      entFace = 0;
      lastAction = 'superposition';
      render();
    };

    const playStates = [
      () => { reset(); },
      () => { reset(); landDie(1, 3); },
      () => { reset(); landDie(1, 3); landDie(2, 5); },
      () => { reset(); },
      () => { reset(); landDie(2, 4); },
      () => { reset(); landDie(2, 4); landDie(1, 2); },
    ];

    const stepTo = (idx) => {
      playIdx = (idx + playStates.length) % playStates.length;
      playStates[playIdx]();
    };

    const ctrl = makeToggle(fig, () => stepTo(playIdx + 1), 2200);

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        ctrl.stop();
        stepTo(playIdx - 1);
      });
    }
    if (stepBtn) {
      stepBtn.addEventListener('click', () => {
        ctrl.stop();
        stepTo(playIdx + 1);
      });
    }

    landBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        ctrl.stop();
        landDie(Number(btn.dataset.diceLand));
      });
    });

    [[dInd1, 1], [dInd2, 2], [dEnt1, 1], [dEnt2, 2]].forEach(([el, which]) => {
      if (!el) return;
      el.classList.add('qp-die-btn');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', `Land and measure Die ${which}`);
      el.addEventListener('click', () => {
        ctrl.stop();
        landDie(which);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ctrl.stop();
          landDie(which);
        }
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        ctrl.stop();
        playIdx = 0;
        reset();
      });
    }
    render();
  });

  // 1.5: Interactive random quantum-modeling practice generator
  document.querySelectorAll('[data-qp-practice="quantum-model"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const tagEl = fig.querySelector('[data-pr-tag]');
    const promptEl = fig.querySelector('[data-pr-prompt]');
    const qEl = fig.querySelector('[data-pr-question]');
    const choicesEl = fig.querySelector('[data-pr-choices]');
    const fbEl = fig.querySelector('[data-pr-feedback]');
    const hintBox = fig.querySelector('[data-pr-hint]');
    const solBox = fig.querySelector('[data-pr-solution]');
    const hintBtn = fig.querySelector('[data-pr-toggle-hint]');
    const solBtn = fig.querySelector('[data-pr-toggle-sol]');
    const newBtn = fig.querySelector('[data-pr-new]');
    const catBtns = [...fig.querySelectorAll('[data-pr-cat]')];

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    function genSingle() {
      const systems = [
        { name: 'an 8-sided quantum die', d: 8, states: ['1','2','3','4','5','6','7','8'], sample: '5' },
        { name: 'a 4-sided tetrahedral quantum die', d: 4, states: ['1','2','3','4'], sample: '3' },
        { name: 'a 12-sided quantum die', d: 12, states: ['1','2','\\dots','12'], sample: '7' },
        { name: 'a quantum spinner with 5 equal sectors', d: 5, states: ['1','2','3','4','5'], sample: '2' },
        { name: 'a quantum traffic light', d: 3, states: ['R','Y','G'], sample: 'G' },
        { name: 'a quantum compass with 4 cardinal directions', d: 4, states: ['N','E','S','W'], sample: 'E' },
        { name: 'a quantum card suit selector', d: 4, states: ['\\spadesuit','\\heartsuit','\\diamondsuit','\\clubsuit'], sample: '\\heartsuit' },
      ];
      const s = pick(systems);
      const ketList = s.states.map((x) => (x === '\\dots' ? '\\dots' : `\\ket{${x}}`)).join(' + ');
      return {
        tag: 'Single system · Superposition',
        prompt: `Model ${s.name} in an equal superposition of all ${s.d} outcomes before measurement.`,
        question: `What is the normalized state \\(\\ket{\\psi}\\) and the probability of measuring \\(\\ket{${s.sample}}\\)?`,
        choices: shuffle([
          { label: `\\(\\ket{\\psi} = \\frac{1}{\\sqrt{${s.d}}}(${ketList}),\\; P = \\frac{1}{${s.d}}\\)`, ok: true },
          { label: `\\(\\ket{\\psi} = \\frac{1}{${s.d}}(${ketList}),\\; P = \\frac{1}{${s.d}}\\)`, ok: false },
          { label: `\\(\\ket{\\psi} = \\frac{1}{\\sqrt{${s.d}}}(${ketList}),\\; P = \\frac{1}{\\sqrt{${s.d}}}\\)`, ok: false },
          { label: `\\(\\ket{\\psi} = ${s.d}(${ketList}),\\; P = \\frac{1}{${s.d * s.d}}\\)`, ok: false },
        ]),
        hint: `For ${s.d} equally likely basis states, each amplitude is \\(\\frac{1}{\\sqrt{${s.d}}}\\) so that \\(\\sum_{k=1}^{${s.d}} \\left|\\frac{1}{\\sqrt{${s.d}}}\\right|^2 = 1\\).`,
        solution: `The Hilbert space has dimension \\(${s.d}\\). The equal superposition is \\(\\ket{\\psi} = \\frac{1}{\\sqrt{${s.d}}}(${ketList})\\). By the Born rule, measuring \\(\\ket{${s.sample}}\\) occurs with probability \\(\\left|\\frac{1}{\\sqrt{${s.d}}}\\right|^2 = \\frac{1}{${s.d}}\\).`,
      };
    }

    function genIndependent() {
      const pairs = [
        { a: 'a quantum coin (\\(\\ket{H},\\ket{T}\\))', d1: 2, s1: '\\ket{H}+\\ket{T}', b: 'a 4-sided quantum die', d2: 4, s2: '\\ket{1}+\\dots+\\ket{4}', m: '3' },
        { a: 'a 3-sector quantum spinner', d1: 3, s1: '\\ket{1}+\\ket{2}+\\ket{3}', b: 'a quantum coin (\\(\\ket{H},\\ket{T}\\))', d2: 2, s2: '\\ket{H}+\\ket{T}', m: 'H' },
        { a: 'a 4-sided quantum die', d1: 4, s1: '\\ket{1}+\\dots+\\ket{4}', b: 'a 6-sided quantum die', d2: 6, s2: '\\ket{1}+\\dots+\\ket{6}', m: '5' },
        { a: 'a quantum traffic light (\\(\\ket{R},\\ket{Y},\\ket{G}\\))', d1: 3, s1: '\\ket{R}+\\ket{Y}+\\ket{G}', b: 'a 4-direction compass', d2: 4, s2: '\\ket{N}+\\ket{E}+\\ket{S}+\\ket{W}', m: 'N' },
      ];
      const p = pick(pairs);
      const dim = p.d1 * p.d2;
      return {
        tag: 'Independent pair · Tensor product',
        prompt: `Combine ${p.a} and ${p.b} independently, each in an equal superposition. Suppose the second system is measured and lands on \\(\\ket{${p.m}}\\).`,
        question: `What is the composite Hilbert-space dimension, and what is the state after measuring system 2?`,
        choices: shuffle([
          { label: `Dim \\(${dim}\\); state \\(\\frac{1}{\\sqrt{${p.d1}}}(${p.s1}) \\otimes \\ket{${p.m}}\\)`, ok: true },
          { label: `Dim \\(${p.d1 + p.d2}\\); state \\(\\frac{1}{\\sqrt{${p.d1}}}(${p.s1}) \\otimes \\ket{${p.m}}\\)`, ok: false },
          { label: `Dim \\(${dim}\\); state collapses completely to \\(\\ket{${p.m}${p.m}}\\)`, ok: false },
          { label: `Dim \\(${dim}\\); state \\(\\frac{1}{\\sqrt{${dim}}}(${p.s1}) \\otimes \\ket{${p.m}}\\)`, ok: false },
        ]),
        hint: `Tensor product dimensions multiply (\\(${p.d1} \\times ${p.d2}\\)). Measuring one half of a product state collapses only that half.`,
        solution: `The composite space \\(\\mathcal{H}_1 \\otimes \\mathcal{H}_2\\) has dimension \\(${p.d1} \\times ${p.d2} = ${dim}\\). Because the two systems are independent (product state), measuring system 2 as \\(\\ket{${p.m}}\\) leaves system 1 completely uncollapsed: \\(\\frac{1}{\\sqrt{${p.d1}}}(${p.s1}) \\otimes \\ket{${p.m}}\\).`,
      };
    }

    function genEntangled() {
      const cases = [
        { desc: 'Two quantum coins are locked so they always land on opposite faces', terms: ['HT','TH'], k: 2, m2: 'T', out: 'HT' },
        { desc: 'Two quantum switches are wired to always match (both 0 or both 1)', terms: ['00','11'], k: 2, m2: '1', out: '11' },
        { desc: 'Two 4-sided dice are glued so only matching pairs \\((1,1), (2,2), (3,3)\\) occur', terms: ['11','22','33'], k: 3, m2: '2', out: '22' },
        { desc: 'Two compasses are locked antiparallel (N–S, S–N, E–W, W–E)', terms: ['NS','SN','EW','WE'], k: 4, m2: 'W', out: 'EW' },
        { desc: 'Two traffic lights are coupled so one is Red whenever the other is Green', terms: ['RG','GR'], k: 2, m2: 'R', out: 'GR' },
      ];
      const c = pick(cases);
      const sum = c.terms.map((t) => `\\ket{${t}}`).join(' + ');
      return {
        tag: 'Connected pair · Entanglement',
        prompt: `${c.desc}, forming an equal superposition over the ${c.k} allowed pairs.`,
        question: `Write \\(\\ket{\\psi}\\), classify it, and give the state if system 2 is measured as \\(\\ket{${c.m2}}\\).`,
        choices: shuffle([
          { label: `\\(\\frac{1}{\\sqrt{${c.k}}}(${sum})\\), entangled → collapses to \\(\\ket{${c.out}}\\)`, ok: true },
          { label: `\\(\\frac{1}{\\sqrt{${c.k}}}(${sum})\\), separable → system 1 stays in superposition`, ok: false },
          { label: `\\(\\frac{1}{${c.k}}(${sum})\\), entangled → collapses to \\(\\ket{${c.out}}\\)`, ok: false },
          { label: `\\(\\frac{1}{\\sqrt{${c.k}}}(${sum})\\), entangled → probability of \\(\\ket{${c.out}}\\) is \\(1\\) before measuring`, ok: false },
        ]),
        hint: `Normalize over the ${c.k} allowed joint terms with \\(\\frac{1}{\\sqrt{${c.k}}}\\). Ask whether the sum can be factored as \\(\\ket{\\psi_1}\\otimes\\ket{\\psi_2}\\).`,
        solution: `The normalized state is \\(\\ket{\\psi} = \\frac{1}{\\sqrt{${c.k}}}(${sum})\\). It cannot be written as \\(\\ket{\\psi_1}\\otimes\\ket{\\psi_2}\\), so it is entangled. Measuring system 2 as \\(\\ket{${c.m2}}\\) leaves only the term \\(\\ket{${c.out}}\\), immediately fixing system 1.`,
      };
    }

    function genWeighted() {
      const cases = [
        { name: 'a biased quantum coin', labels: ['H','T'], w: [1, 2], targetIdx: 1 },
        { name: 'a 2-level qubit', labels: ['0','1'], w: [3, 4], targetIdx: 0 },
        { name: 'a weighted 3-sector spinner', labels: ['1','2','3'], w: [1, 1, 2], targetIdx: 2 },
        { name: 'a biased 3-color signal', labels: ['R','Y','G'], w: [2, 1, 2], targetIdx: 0 },
      ];
      const c = pick(cases);
      const normSq = c.w.reduce((acc, v) => acc + v * v, 0);
      const tVal = c.w[c.targetIdx];
      const tLbl = c.labels[c.targetIdx];
      const raw = c.w.map((v, i) => `${v === 1 ? '' : v}\\ket{${c.labels[i]}}`).join(' + ');
      return {
        tag: 'Weighted amplitudes · Born rule',
        prompt: `Before normalization, ${c.name} has unnormalized state \\(${raw}\\).`,
        question: `What is the normalization factor and the probability of measuring \\(\\ket{${tLbl}}\\)?`,
        choices: shuffle([
          { label: `Factor \\(\\frac{1}{\\sqrt{${normSq}}}\\), \\(P(\\ket{${tLbl}}) = \\frac{${tVal * tVal}}{${normSq}}\\)`, ok: true },
          { label: `Factor \\(\\frac{1}{${c.w.reduce((a, b) => a + b, 0)}}\\), \\(P(\\ket{${tLbl}}) = \\frac{${tVal}}{${c.w.reduce((a, b) => a + b, 0)}}\\)`, ok: false },
          { label: `Factor \\(\\frac{1}{\\sqrt{${normSq}}}\\), \\(P(\\ket{${tLbl}}) = \\frac{${tVal}}{${normSq}}\\)`, ok: false },
          { label: `Factor \\(\\frac{1}{${normSq}}\\), \\(P(\\ket{${tLbl}}) = \\frac{${tVal * tVal}}{${normSq}}\\)`, ok: false },
        ]),
        hint: `Sum the squares of the weights: \\(${c.w.map((v) => `${v}^2`).join(' + ')} = ${normSq}\\), then divide by \\(\\sqrt{${normSq}}\\).`,
        solution: `The squared norm is \\(${c.w.map((v) => `${v}^2`).join(' + ')} = ${normSq}\\), so the normalized state is \\(\\ket{\\psi} = \\frac{1}{\\sqrt{${normSq}}}(${raw})\\). The probability of \\(\\ket{${tLbl}}\\) is \\(\\left|\\frac{${tVal}}{\\sqrt{${normSq}}}\\right|^2 = \\frac{${tVal * tVal}}{${normSq}}\\).`,
      };
    }

    const generators = { single: genSingle, independent: genIndependent, entangled: genEntangled, weighted: genWeighted };
    let category = 'any';

    function loadProblem() {
      const key = category === 'any' ? pick(['single', 'independent', 'entangled', 'weighted']) : category;
      const prob = generators[key]();
      if (tagEl) tagEl.textContent = prob.tag;
      if (promptEl) promptEl.innerHTML = prob.prompt;
      if (qEl) qEl.innerHTML = prob.question;
      if (fbEl) {
        fbEl.textContent = '';
        fbEl.className = 'qp-practice-feedback';
      }
      if (hintBox) {
        hintBox.hidden = true;
        hintBox.innerHTML = `<p><strong>Hint:</strong> ${prob.hint}</p>`;
      }
      if (solBox) {
        solBox.hidden = true;
        solBox.innerHTML = `<p><strong>Solution:</strong> ${prob.solution}</p>`;
      }
      if (hintBtn) hintBtn.textContent = 'Show hint';
      if (solBtn) solBtn.textContent = 'Reveal solution';
      if (choicesEl) {
        choicesEl.innerHTML = '';
        prob.choices.forEach((ch) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.innerHTML = ch.label;
          btn.addEventListener('click', () => {
            choicesEl.querySelectorAll('button').forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
            if (ch.ok) {
              btn.classList.add('is-correct');
              if (fbEl) {
                fbEl.textContent = 'Correct.';
                fbEl.className = 'qp-practice-feedback ok';
              }
            } else {
              btn.classList.add('is-wrong');
              if (fbEl) {
                fbEl.textContent = 'Not quite — check normalization or entanglement and try again.';
                fbEl.className = 'qp-practice-feedback no';
              }
            }
          });
          choicesEl.appendChild(btn);
        });
      }
      whenMathJax(() => {
        if (window.MathJax.typesetClear) window.MathJax.typesetClear([fig]);
        if (window.MathJax.typesetPromise) return window.MathJax.typesetPromise([fig]);
      });
    }

    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        category = btn.dataset.prCat;
        catBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        loadProblem();
      });
    });
    if (newBtn) newBtn.addEventListener('click', loadProblem);
    if (hintBtn && hintBox) {
      hintBtn.addEventListener('click', () => {
        hintBox.hidden = !hintBox.hidden;
        hintBtn.textContent = hintBox.hidden ? 'Show hint' : 'Hide hint';
      });
    }
    if (solBtn && solBox) {
      solBtn.addEventListener('click', () => {
        solBox.hidden = !solBox.hidden;
        solBtn.textContent = solBox.hidden ? 'Reveal solution' : 'Hide solution';
      });
    }
    loadProblem();
  });

  // 1.7: Interactive clickable history timeline dots
  document.querySelectorAll('[data-qp-history="timeline"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const dots = [...fig.querySelectorAll('[data-hist-idx]')];
    const caption = fig.querySelector('[data-qp-status]');
    const prevBtn = fig.querySelector('[data-hist-prev]');
    const nextBtn = fig.querySelector('[data-hist-next]');
    const resetBtn = fig.querySelector('[data-hist-reset]');
    let current = 0;

    const select = (idx) => {
      current = (idx + dots.length) % dots.length;
      dots.forEach((d, i) => {
        const on = i === current;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-pressed', String(on));
      });
      const detail = dots[current]?.dataset.histDetail || '';
      typesetStatus(caption, detail);
    };

    dots.forEach((d, i) => {
      d.addEventListener('click', () => select(i));
      d.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select(i);
        }
      });
    });
    if (prevBtn) prevBtn.addEventListener('click', () => select(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => select(current + 1));
    if (resetBtn) resetBtn.addEventListener('click', () => select(0));
    select(0);
  });

  // Minimalist interactive left-to-right flowchart tree chapter mind map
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
        label: truncate(tLink.textContent.trim(), 34),
        href: tLink.getAttribute('href') || '',
      }));
      return {
        id: `sec-${i}`,
        kind: 'section',
        num,
        title: rawTitle,
        label: truncate(rawTitle, hasTopics ? 38 : 52),
        href: secLink ? secLink.getAttribute('href') || '' : '',
        topics,
      };
    });

    const padX = 6;
    const padY = 12;
    const rootW = 160;
    const rootH = 34;
    const secW = hasTopics ? 290 : 390;
    const secH = 26;
    const topW = 240;
    const topH = 22;
    const colGap = 44;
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

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'qp-graph-svg');
    svg.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Chapter flowchart mind map for ${rootNode.fullLabel}`);
    const edgeLayer = document.createElementNS(SVG_NS, 'g');
    const nodeLayer = document.createElementNS(SVG_NS, 'g');
    svg.append(edgeLayer, nodeLayer);
    nav.appendChild(svg);

    const edgeEls = edges.map((e) => {
      const x1 = e.source.kind === 'root' ? e.source.x + e.source.w : e.source.x + e.source.w - 4;
      const y1 = e.source.y + e.source.h / 2;
      const x2 = e.target.x + 4;
      const y2 = e.target.y + e.target.h / 2;
      const mx = (x1 + x2) / 2;
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('class', 'qp-graph-edge');
      p.setAttribute('d', `M${x1.toFixed(1)},${y1.toFixed(1)} C${mx.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`);
      edgeLayer.appendChild(p);
      return p;
    });

    const nodeEls = nodes.map((n) => {
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', `qp-graph-node is-${n.kind}`);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'link');
      g.setAttribute('aria-label', n.fullLabel);
      g.setAttribute('transform', `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);

      const title = document.createElementNS(SVG_NS, 'title');
      title.textContent = n.fullLabel;
      g.appendChild(title);

      if (n.kind === 'root') {
        const box = document.createElementNS(SVG_NS, 'rect');
        box.setAttribute('class', 'qp-node-box');
        box.setAttribute('width', String(n.w));
        box.setAttribute('height', String(n.h));
        box.setAttribute('rx', '17');
        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('class', 'qp-graph-label');
        text.setAttribute('x', String(n.w / 2));
        text.setAttribute('y', String(n.h / 2 + 4.5));
        text.setAttribute('text-anchor', 'middle');
        text.textContent = n.label;
        g.append(box, text);
      } else {
        const hit = document.createElementNS(SVG_NS, 'rect');
        hit.setAttribute('class', 'qp-node-hit');
        hit.setAttribute('width', String(n.w));
        hit.setAttribute('height', String(n.h));
        hit.setAttribute('rx', '5');
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('class', 'qp-node-dot');
        dot.setAttribute('cx', '6');
        dot.setAttribute('cy', String(n.h / 2));
        dot.setAttribute('r', n.kind === 'section' ? '3.4' : '2.4');
        g.append(hit, dot);

        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('class', 'qp-graph-label');
        text.setAttribute('x', '16');
        text.setAttribute('y', String(n.h / 2 + 4));
        text.textContent = n.label;
        g.appendChild(text);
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

  // 2.1: Physical qubits and complex amplitude normalization
  initTabbedBeats(
    '[data-qp-anim="qubit-concept"]',
    [
      [
        '1. Physical realizations (Step 1/2): Any physical system with a two-valued property can act as a qubit—such as electron spin (↑/↓) or photon polarization (H/V).',
        '1. Physical realizations (Step 2/2): Superconducting LC circuits use the first two states of an anharmonic oscillator so \\(\\ket{0} \\leftrightarrow \\ket{1}\\) is isolated from \\(\\ket{2}\\).',
      ],
      [
        '2. Complex statevector (Step 1/2): The state is a unit vector in a 2-D Hilbert space \\(\\mathcal{H}\\) with orthogonal basis \\(\\ket{0}\\) (ket 0) and \\(\\ket{1}\\): \\(\\ket{\\psi} = a\\ket{0} + b\\ket{1}\\) for \\(a, b \\in \\mathbb{C}\\).',
        '2. Complex statevector (Step 2/2): Complex amplitudes satisfy the normalization condition \\(|a|^2 + |b|^2 = 1\\), keeping the state vector at unit length.',
      ],
    ],
    2400
  );

  // 2.2: Born rule and measurement collapse
  initTabbedBeats(
    '[data-qp-anim="born-collapse"]',
    [
      [
        '1. Born rule (Step 1/2): For \\(\\ket{\\psi} = a\\ket{0} + b\\ket{1}\\), the complex coefficients \\(a\\) and \\(b\\) are probability amplitudes.',
        '1. Born rule (Step 2/2): Measuring yields \\(\\ket{0}\\) with probability \\(|a|^2\\) or \\(\\ket{1}\\) with probability \\(|b|^2\\)—which is why the statevector must have unit length (\\(|a|^2 + |b|^2 = 1\\)).',
      ],
      [
        '2. State collapse (Step 1/2): Measurement is an interaction with a measuring device that projects \\(\\ket{\\psi}\\) onto one of the basis vectors.',
        '2. State collapse (Step 2/2): After readout, the superposition collapses irreversibly to the observed basis state (\\(\\ket{0}\\) or \\(\\ket{1}\\)).',
      ],
    ],
    2400
  );

  // 2.7: Density operator anatomy
  initTabbedBeats(
    '[data-qp-anim="density-anatomy"]',
    [
      [
        '1. Outer product (Step 1/2): Taking the conjugate transpose of \\(\\ket{\\psi}\\) gives the row bra \\(\\bra{\\psi} = [a^*, b^*]\\).',
        '1. Outer product (Step 2/2): Multiplying \\(\\ket{\\psi}\\bra{\\psi}\\) produces the 2×2 Hermitian density matrix \\(\\rho\\).',
      ],
      [
        '2. Matrix anatomy (Step 1/2): Diagonal entries \\(|a|^2, |b|^2\\) are measurement populations with \\(\\mathrm{Tr}(\\rho) = 1\\).',
        '2. Matrix anatomy (Step 2/2): Off-diagonal entries \\(ab^*, ba^*\\) store relative quantum phase (coherence); they vanish for classical mixtures.',
      ],
    ],
    2400
  );

  // 2.9: Pauli matrices X, Y, Z
  initTabbedBeats(
    '[data-qp-anim="pauli-actions"]',
    [
      [
        '1. Pauli-X (Step 1/2): \\(\\sigma_x = \\ket{0}\\bra{1} + \\ket{1}\\bra{0}\\) swaps \\(\\ket{0} \\leftrightarrow \\ket{1}\\) (quantum NOT / bit flip).',
        '1. Pauli-X (Step 2/2): Geometrically, \\(\\sigma_x\\) rotates the Bloch sphere by \\(\\pi\\) around the \\(x\\)-axis (leaving \\(\\ket{+},\\ket{-}\\) fixed).',
      ],
      [
        '2. Pauli-Y (Step 1/2): \\(\\sigma_y\\) flips \\(\\ket{0} \\to i\\ket{1}\\) and \\(\\ket{1} \\to -i\\ket{0}\\) (combined bit flip and phase flip).',
        '2. Pauli-Y (Step 2/2): Geometrically, \\(\\sigma_y\\) rotates the Bloch sphere by \\(\\pi\\) around the \\(y\\)-axis (leaving \\(\\ket{r},\\ket{l}\\) fixed).',
      ],
      [
        '3. Pauli-Z (Step 1/2): \\(\\sigma_z = \\ket{0}\\bra{0} - \\ket{1}\\bra{1}\\) leaves \\(\\ket{0}\\) unchanged and negates \\(\\ket{1} \\to -\\ket{1}\\) (phase flip).',
        '3. Pauli-Z (Step 2/2): Geometrically, \\(\\sigma_z\\) rotates the Bloch sphere by \\(\\pi\\) around the \\(z\\)-axis, swapping \\(\\ket{+} \\leftrightarrow \\ket{-}\\).',
      ],
    ],
    2400
  );

  // 2.11: Projective measurement in standard vs Hadamard bases
  initTabbedBeats(
    '[data-qp-anim="measurement-bases"]',
    [
      [
        '1. Standard basis (Step 1/2): Express \\(\\ket{\\psi} = a\\ket{0} + b\\ket{1}\\) along the \\(Z\\)-axis (Qiskit’s native measurement basis).',
        '1. Standard basis (Step 2/2): Projective readout collapses to \\(\\ket{0}\\) with probability \\(|a|^2\\) or \\(\\ket{1}\\) with probability \\(|b|^2\\).',
      ],
      [
        '2. Hadamard basis (Step 1/2): Rewrite the same state as \\(\\frac{a+b}{\\sqrt{2}}\\ket{+} + \\frac{a-b}{\\sqrt{2}}\\ket{-}\\) along the \\(X\\)-axis.',
        '2. Hadamard basis (Step 2/2): In Qiskit, apply \\(H\\) before standard measurement to sample \\(P(\\pm) = |\\frac{a\\pm b}{\\sqrt{2}}|^2\\).',
      ],
    ],
    2400
  );

  // Chapter 2: Interactive Bloch Sphere & Statevector Explorer
  document.querySelectorAll('[data-qp-widget="bloch-explorer"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const thSlider = fig.querySelector('[data-bloch-theta]');
    const phSlider = fig.querySelector('[data-bloch-phi]');
    const thOut = fig.querySelector('[data-bloch-theta-out]');
    const phOut = fig.querySelector('[data-bloch-phi-out]');
    const presetBtns = [...fig.querySelectorAll('[data-bloch-preset]')];
    const resetBtn = fig.querySelector('[data-qp-reset]');
    const vecLine = fig.querySelector('[data-bloch-vec]');
    const vecTip = fig.querySelector('[data-bloch-tip]');
    const dropLine = fig.querySelector('[data-bloch-drop]');
    const eqLine = fig.querySelector('[data-bloch-eq]');
    const ketEl = fig.querySelector('[data-bloch-ket]');
    const rEl = fig.querySelector('[data-bloch-r]');
    const rhoEls = [...fig.querySelectorAll('[data-bloch-rho]')];
    const status = fig.querySelector('[data-qp-status]');

    const cx = 120, cy = 120, R = 82;
    const proj = (x, y, z) => ({
      px: cx + (y - 0.42 * x) * R,
      py: cy - (z - 0.24 * x) * R,
    });
    const fmt = (v) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2));
    const fmtC = (re, im) => {
      const r0 = Math.abs(re) < 0.005, i0 = Math.abs(im) < 0.005;
      if (r0 && i0) return '0';
      if (i0) return re.toFixed(2);
      if (r0) return `${im >= 0 ? '' : '−'}${Math.abs(im).toFixed(2)}i`;
      return `${re.toFixed(2)}${im >= 0 ? '+' : '−'}${Math.abs(im).toFixed(2)}i`;
    };
    const setBar = (key, prob) => {
      const fill = fig.querySelector(`[data-prob-fill="${key}"]`);
      const txt = fig.querySelector(`[data-prob-txt="${key}"]`);
      const pct = Math.round(prob * 100);
      if (fill) fill.style.width = `${pct}%`;
      if (txt) txt.textContent = `${pct}%`;
    };

    const render = () => {
      const thDeg = Number(thSlider?.value || 0);
      const phDeg = Number(phSlider?.value || 0);
      const th = (thDeg * Math.PI) / 180;
      const ph = (phDeg * Math.PI) / 180;
      if (thOut) thOut.textContent = `${thDeg}°`;
      if (phOut) phOut.textContent = `${phDeg}°`;

      const rx = Math.sin(th) * Math.cos(ph);
      const ry = Math.sin(th) * Math.sin(ph);
      const rz = Math.cos(th);
      const tip = proj(rx, ry, rz);
      const eq = proj(rx, ry, 0);

      if (vecLine) {
        vecLine.setAttribute('x2', tip.px.toFixed(1));
        vecLine.setAttribute('y2', tip.py.toFixed(1));
      }
      if (vecTip) {
        vecTip.setAttribute('cx', tip.px.toFixed(1));
        vecTip.setAttribute('cy', tip.py.toFixed(1));
      }
      if (dropLine) {
        dropLine.setAttribute('x1', tip.px.toFixed(1));
        dropLine.setAttribute('y1', tip.py.toFixed(1));
        dropLine.setAttribute('x2', eq.px.toFixed(1));
        dropLine.setAttribute('y2', eq.py.toFixed(1));
      }
      if (eqLine) {
        eqLine.setAttribute('x2', eq.px.toFixed(1));
        eqLine.setAttribute('y2', eq.py.toFixed(1));
      }

      const a = Math.cos(th / 2);
      const bRe = Math.sin(th / 2) * Math.cos(ph);
      const bIm = Math.sin(th / 2) * Math.sin(ph);
      if (ketEl) ketEl.textContent = `${fmt(a)}|0⟩ + (${fmtC(bRe, bIm)})|1⟩`;
      if (rEl) rEl.textContent = `(${fmt(rx)}, ${fmt(ry)}, ${fmt(rz)})`;

      const p0 = a * a;
      const p1 = 1 - p0;
      const pPlus = 0.5 * (1 + rx);
      const pMinus = 0.5 * (1 - rx);
      setBar('0', p0);
      setBar('1', p1);
      setBar('+', pPlus);
      setBar('-', pMinus);

      const rho01Re = a * bRe;
      const rho01Im = -a * bIm;
      const entries = [
        { txt: fmt(p0), mag: p0 },
        { txt: fmtC(rho01Re, rho01Im), mag: Math.hypot(rho01Re, rho01Im) },
        { txt: fmtC(rho01Re, -rho01Im), mag: Math.hypot(rho01Re, rho01Im) },
        { txt: fmt(p1), mag: p1 },
      ];
      rhoEls.forEach((el, idx) => {
        const e = entries[idx];
        if (!e) return;
        el.textContent = e.txt;
        el.style.background = `rgba(34,92,102,${(0.04 + e.mag * 0.24).toFixed(2)})`;
      });

      presetBtns.forEach((b) => {
        const [pt, pp] = b.dataset.blochPreset.split(',').map(Number);
        const match = pt === thDeg && (pt === 0 || pt === 180 || pp === phDeg);
        b.classList.toggle('is-active', match);
        b.setAttribute('aria-pressed', String(match));
      });

      if (status) {
        status.textContent = `θ = ${thDeg}°, φ = ${phDeg}° → Bloch vector (${fmt(rx)}, ${fmt(ry)}, ${fmt(rz)}); standard-basis P(0) = ${Math.round(p0 * 100)}%, P(1) = ${Math.round(p1 * 100)}%.`;
      }
    };

    thSlider?.addEventListener('input', render);
    phSlider?.addEventListener('input', render);
    presetBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const [pt, pp] = b.dataset.blochPreset.split(',').map(Number);
        if (thSlider) thSlider.value = String(pt);
        if (phSlider) phSlider.value = String(pp);
        render();
      });
    });
    resetBtn?.addEventListener('click', () => {
      if (thSlider) thSlider.value = '60';
      if (phSlider) phSlider.value = '45';
      render();
    });
    render();
  });

  // Chapter 2: Interactive Two-Qubit Partial Trace & Entanglement Explorer
  document.querySelectorAll('[data-qp-widget="partial-trace-explorer"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const stateBtns = [...fig.querySelectorAll('[data-pt-state]')];
    const traceBtns = [...fig.querySelectorAll('[data-pt-trace]')];
    const fullCells = [...fig.querySelectorAll('[data-pt-full]')];
    const redCells = [...fig.querySelectorAll('[data-pt-red]')];
    const purityEl = fig.querySelector('[data-pt-purity]');
    const verdictEl = fig.querySelector('[data-pt-verdict]');
    const blochCircle = fig.querySelector('[data-pt-radius]');
    const status = fig.querySelector('[data-qp-status]');

    const s2 = Math.SQRT1_2;
    const s3 = Math.sqrt(3) / 2;
    const STATES = [
      { name: '|00⟩', vec: [1, 0, 0, 0], desc: 'Product state |0⟩⊗|0⟩: both subsystems are pure.' },
      { name: '|+⟩⊗|−⟩', vec: [0.5, -0.5, 0.5, -0.5], desc: 'Separable product state (|00⟩−|01⟩+|10⟩−|11⟩)/2: tracing either qubit leaves a pure state.' },
      { name: '(|00⟩+|11⟩)/√2', vec: [s2, 0, 0, s2], desc: 'Maximally entangled Bell state: tracing out either qubit leaves the maximally mixed state I/2 (purity 0.50).' },
      { name: '(√3/2)|01⟩+(1/2)|10⟩', vec: [0, s3, 0.5, 0], desc: 'Partially entangled state: reduced subsystem is mixed (purity 0.625) with biased populations 0.75 and 0.25.' },
    ];

    let stateIdx = 2;
    let traceOut = 0; // 0 = trace out q0 (keep q1), 1 = trace out q1 (keep q0)

    const render = () => {
      const st = STATES[stateIdx];
      const v = st.vec;
      // 4x4 density matrix rho[i][j] = v[i] * v[j] (all real for these 4 canonical states)
      const rho = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => v[i] * v[j]));
      fullCells.forEach((el, k) => {
        const val = rho[Math.floor(k / 4)][k % 4];
        el.textContent = Math.abs(val) < 0.005 ? '0' : val.toFixed(2);
        const mag = Math.abs(val);
        el.style.background = val < -0.005
          ? `rgba(178,113,66,${(0.08 + mag * 0.32).toFixed(2)})`
          : `rgba(34,92,102,${(0.03 + mag * 0.34).toFixed(2)})`;
      });

      // Qiskit little-endian basis: index = 2*q1 + q0
      // Trace out q0 (keep q1): red[a][b] = sum_{k in 0,1} rho[2a+k][2b+k]
      // Trace out q1 (keep q0): red[a][b] = sum_{k in 0,1} rho[2k+a][2k+b]
      const red = [[0, 0], [0, 0]];
      for (let a = 0; a < 2; a++) {
        for (let b = 0; b < 2; b++) {
          for (let k = 0; k < 2; k++) {
            const i = traceOut === 0 ? 2 * a + k : 2 * k + a;
            const j = traceOut === 0 ? 2 * b + k : 2 * k + b;
            red[a][b] += rho[i][j];
          }
        }
      }

      redCells.forEach((el, k) => {
        const val = red[Math.floor(k / 2)][k % 2];
        el.textContent = Math.abs(val) < 0.005 ? '0' : val.toFixed(2);
        const mag = Math.abs(val);
        el.style.background = val < -0.005
          ? `rgba(178,113,66,${(0.08 + mag * 0.32).toFixed(2)})`
          : `rgba(34,92,102,${(0.03 + mag * 0.34).toFixed(2)})`;
      });

      // Purity = Tr(red^2)
      const purity = red[0][0] ** 2 + red[1][1] ** 2 + 2 * (red[0][1] ** 2);
      const rLen = Math.sqrt(Math.max(0, 2 * purity - 1));
      const isPure = purity > 0.995;

      if (purityEl) purityEl.textContent = `Tr(ρ²) = ${purity.toFixed(3)} · |r| = ${rLen.toFixed(2)}`;
      if (blochCircle) blochCircle.setAttribute('r', String(Math.max(3, rLen * 32).toFixed(1)));
      if (verdictEl) {
        verdictEl.textContent = isPure ? 'Separable · Pure reduced state' : 'Entangled · Mixed reduced state';
        verdictEl.className = `qp-verdict-badge ${isPure ? 'is-pure' : 'is-mixed'}`;
      }

      stateBtns.forEach((b, i) => {
        b.classList.toggle('is-active', i === stateIdx);
        b.setAttribute('aria-pressed', String(i === stateIdx));
      });
      traceBtns.forEach((b) => {
        const on = Number(b.dataset.ptTrace) === traceOut;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (status) {
        const kept = traceOut === 0 ? 'q₁' : 'q₀';
        const traced = traceOut === 0 ? 'q₀' : 'q₁';
        status.textContent = `${st.name} (tracing out ${traced} → ρ_${kept}): ${st.desc}`;
      }
    };

    stateBtns.forEach((b, i) => b.addEventListener('click', () => { stateIdx = i; render(); }));
    traceBtns.forEach((b) => b.addEventListener('click', () => { traceOut = Number(b.dataset.ptTrace); render(); }));
    render();
  });

  // Chapter 2 (Section 2.2): Symbolic single-qubit measurement practice generator (no decimals)
  document.querySelectorAll('[data-qp-practice="single-qubit-measurement"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const tagEl = fig.querySelector('[data-pr-tag]');
    const promptEl = fig.querySelector('[data-pr-prompt]');
    const qEl = fig.querySelector('[data-pr-question]');
    const choicesEl = fig.querySelector('[data-pr-choices]');
    const fbEl = fig.querySelector('[data-pr-feedback]');
    const hintBox = fig.querySelector('[data-pr-hint]');
    const solBox = fig.querySelector('[data-pr-solution]');
    const hintBtn = fig.querySelector('[data-pr-toggle-hint]');
    const solBtn = fig.querySelector('[data-pr-toggle-sol]');
    const newBtn = fig.querySelector('[data-pr-new]');
    const catBtns = [...fig.querySelectorAll('[data-pr-cat]')];

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    const BANK = {
      exact: [
        {
          state: '\\frac{\\sqrt{3}}{2}\\ket{0} - \\frac{1}{2}\\ket{1}',
          ok: 'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
          wrong: [
            'P(0) = \\frac{\\sqrt{3}}{2},\\; P(1) = \\frac{1}{2}',
            'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
            'P(0) = \\frac{3}{4},\\; P(1) = -\\frac{1}{4}',
          ],
          hint: 'Square the magnitude of each amplitude: \\(|\\frac{\\sqrt{3}}{2}|^2\\) and \\(|-\\frac{1}{2}|^2\\). Probabilities are always nonnegative.',
          sol: '\\(P(0) = \\left|\\frac{\\sqrt{3}}{2}\\right|^2 = \\frac{3}{4}\\) and \\(P(1) = \\left|-\\frac{1}{2}\\right|^2 = \\frac{1}{4}\\). Note \\(\\frac{3}{4} + \\frac{1}{4} = 1\\).',
        },
        {
          state: '\\frac{3}{5}\\ket{0} + \\frac{4i}{5}\\ket{1}',
          ok: 'P(0) = \\frac{9}{25},\\; P(1) = \\frac{16}{25}',
          wrong: [
            'P(0) = \\frac{3}{5},\\; P(1) = \\frac{4}{5}',
            'P(0) = \\frac{9}{25},\\; P(1) = -\\frac{16}{25}',
            'P(0) = \\frac{16}{25},\\; P(1) = \\frac{9}{25}',
          ],
          hint: 'Use \\(|ib|^2 = |i|^2|b|^2 = |b|^2\\) rather than \\((ib)^2 = -b^2\\).',
          sol: '\\(P(0) = \\left|\\frac{3}{5}\\right|^2 = \\frac{9}{25}\\) and \\(P(1) = \\left|\\frac{4i}{5}\\right|^2 = \\frac{16}{25}\\).',
        },
        {
          state: '\\frac{1}{\\sqrt{5}}\\ket{0} - \\frac{2i}{\\sqrt{5}}\\ket{1}',
          ok: 'P(0) = \\frac{1}{5},\\; P(1) = \\frac{4}{5}',
          wrong: [
            'P(0) = \\frac{1}{\\sqrt{5}},\\; P(1) = \\frac{2}{\\sqrt{5}}',
            'P(0) = \\frac{1}{5},\\; P(1) = \\frac{2}{5}',
            'P(0) = \\frac{4}{5},\\; P(1) = \\frac{1}{5}',
          ],
          hint: 'Compute \\(|a|^2 = (1/\\sqrt{5})^2\\) and \\(|b|^2 = |-2i/\\sqrt{5}|^2 = 4/5\\).',
          sol: '\\(P(0) = \\left|\\frac{1}{\\sqrt{5}}\\right|^2 = \\frac{1}{5}\\) and \\(P(1) = \\left|-\\frac{2i}{\\sqrt{5}}\\right|^2 = \\frac{4}{5}\\).',
        },
        {
          state: '\\frac{5}{13}\\ket{0} - \\frac{12i}{13}\\ket{1}',
          ok: 'P(0) = \\frac{25}{169},\\; P(1) = \\frac{144}{169}',
          wrong: [
            'P(0) = \\frac{5}{13},\\; P(1) = \\frac{12}{13}',
            'P(0) = \\frac{25}{169},\\; P(1) = -\\frac{144}{169}',
            'P(0) = \\frac{144}{169},\\; P(1) = \\frac{25}{169}',
          ],
          hint: 'Square the real magnitudes: \\(5^2 = 25\\), \\(12^2 = 144\\), and \\(13^2 = 169\\).',
          sol: '\\(P(0) = \\left|\\frac{5}{13}\\right|^2 = \\frac{25}{169}\\) and \\(P(1) = \\left|-\\frac{12i}{13}\\right|^2 = \\frac{144}{169}\\).',
        },
        {
          state: '\\sqrt{\\frac{2}{7}}\\ket{0} + i\\sqrt{\\frac{5}{7}}\\ket{1}',
          ok: 'P(0) = \\frac{2}{7},\\; P(1) = \\frac{5}{7}',
          wrong: [
            'P(0) = \\frac{4}{49},\\; P(1) = \\frac{25}{49}',
            'P(0) = \\frac{5}{7},\\; P(1) = \\frac{2}{7}',
            'P(0) = \\frac{2}{7},\\; P(1) = -\\frac{5}{7}',
          ],
          hint: 'Squaring a square root removes the radical, and \\(|i|^2 = 1\\).',
          sol: '\\(P(0) = \\left|\\sqrt{\\frac{2}{7}}\\right|^2 = \\frac{2}{7}\\) and \\(P(1) = \\left|i\\sqrt{\\frac{5}{7}}\\right|^2 = \\frac{5}{7}\\).',
        },
      ],
      complex: [
        {
          state: 'e^{i\\pi/4}\\left(\\frac{1}{\\sqrt{3}}\\ket{0} + i\\sqrt{\\frac{2}{3}}\\ket{1}\\right)',
          ok: 'P(0) = \\frac{1}{3},\\; P(1) = \\frac{2}{3}',
          wrong: [
            'P(0) = \\frac{1}{6},\\; P(1) = \\frac{5}{6}',
            'P(0) = \\frac{1}{\\sqrt{3}},\\; P(1) = \\sqrt{\\frac{2}{3}}',
            'P(0) = \\frac{2}{3},\\; P(1) = \\frac{1}{3}',
          ],
          hint: 'A global phase \\(e^{i\\pi/4}\\) has modulus \\(|e^{i\\pi/4}| = 1\\) and never changes measurement probabilities.',
          sol: 'Since \\(|e^{i\\pi/4}| = 1\\), \\(P(0) = \\left|\\frac{1}{\\sqrt{3}}\\right|^2 = \\frac{1}{3}\\) and \\(P(1) = \\left|i\\sqrt{\\frac{2}{3}}\\right|^2 = \\frac{2}{3}\\).',
        },
        {
          state: '\\frac{1+i}{\\sqrt{6}}\\ket{0} + \\frac{2i}{\\sqrt{6}}\\ket{1}',
          ok: 'P(0) = \\frac{1}{3},\\; P(1) = \\frac{2}{3}',
          wrong: [
            'P(0) = \\frac{1}{6},\\; P(1) = \\frac{5}{6}',
            'P(0) = \\frac{1}{2},\\; P(1) = \\frac{1}{2}',
            'P(0) = \\frac{2}{3},\\; P(1) = \\frac{1}{3}',
          ],
          hint: 'For a complex number \\(x + iy\\), use \\(|x + iy|^2 = x^2 + y^2\\): so \\(|1 + i|^2 = 1^2 + 1^2 = 2\\).',
          sol: '\\(P(0) = \\frac{|1+i|^2}{6} = \\frac{2}{6} = \\frac{1}{3}\\) and \\(P(1) = \\frac{|2i|^2}{6} = \\frac{4}{6} = \\frac{2}{3}\\).',
        },
        {
          state: '\\frac{1+2i}{\\sqrt{10}}\\ket{0} + \\frac{2-i}{\\sqrt{10}}\\ket{1}',
          ok: 'P(0) = \\frac{1}{2},\\; P(1) = \\frac{1}{2}',
          wrong: [
            'P(0) = \\frac{3}{10},\\; P(1) = \\frac{7}{10}',
            'P(0) = \\frac{1}{10},\\; P(1) = \\frac{9}{10}',
            'P(0) = \\frac{2}{5},\\; P(1) = \\frac{3}{5}',
          ],
          hint: 'Compute \\(|1 + 2i|^2 = 1^2 + 2^2 = 5\\) and \\(|2 - i|^2 = 2^2 + (-1)^2 = 5\\).',
          sol: '\\(P(0) = \\frac{1^2 + 2^2}{10} = \\frac{5}{10} = \\frac{1}{2}\\) and \\(P(1) = \\frac{2^2 + (-1)^2}{10} = \\frac{5}{10} = \\frac{1}{2}\\).',
        },
        {
          state: '-i\\left(\\frac{\\sqrt{5}}{3}\\ket{0} - \\frac{2}{3}\\ket{1}\\right)',
          ok: 'P(0) = \\frac{5}{9},\\; P(1) = \\frac{4}{9}',
          wrong: [
            'P(0) = \\frac{5}{9},\\; P(1) = -\\frac{4}{9}',
            'P(0) = \\frac{4}{9},\\; P(1) = \\frac{5}{9}',
            'P(0) = \\frac{\\sqrt{5}}{3},\\; P(1) = \\frac{2}{3}',
          ],
          hint: 'The overall factor \\(-i\\) is a global phase with \\(|-i| = 1\\).',
          sol: 'Since \\(|-i| = 1\\), \\(P(0) = \\left|\\frac{\\sqrt{5}}{3}\\right|^2 = \\frac{5}{9}\\) and \\(P(1) = \\left|-\\frac{2}{3}\\right|^2 = \\frac{4}{9}\\).',
        },
      ],
      trig: [
        {
          state: '\\cos\\frac{\\pi}{6}\\ket{0} + e^{i\\pi/3}\\sin\\frac{\\pi}{6}\\ket{1}',
          ok: 'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
          wrong: [
            'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
            'P(0) = \\frac{\\sqrt{3}}{2},\\; P(1) = \\frac{1}{2}',
            'P(0) = \\frac{1}{2},\\; P(1) = \\frac{1}{2}',
          ],
          hint: 'Recall \\(\\cos\\frac{\\pi}{6} = \\frac{\\sqrt{3}}{2}\\), \\(\\sin\\frac{\\pi}{6} = \\frac{1}{2}\\), and \\(|e^{i\\pi/3}| = 1\\).',
          sol: '\\(P(0) = \\cos^2\\frac{\\pi}{6} = \\frac{3}{4}\\) and \\(P(1) = |e^{i\\pi/3}|^2\\sin^2\\frac{\\pi}{6} = \\frac{1}{4}\\).',
        },
        {
          state: '\\cos\\frac{\\pi}{3}\\ket{0} - i\\sin\\frac{\\pi}{3}\\ket{1}',
          ok: 'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
          wrong: [
            'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
            'P(0) = \\frac{1}{2},\\; P(1) = \\frac{\\sqrt{3}}{2}',
            'P(0) = \\frac{1}{4},\\; P(1) = -\\frac{3}{4}',
          ],
          hint: 'Recall \\(\\cos\\frac{\\pi}{3} = \\frac{1}{2}\\) and \\(\\sin\\frac{\\pi}{3} = \\frac{\\sqrt{3}}{2}\\).',
          sol: '\\(P(0) = \\cos^2\\frac{\\pi}{3} = \\frac{1}{4}\\) and \\(P(1) = |-i|^2\\sin^2\\frac{\\pi}{3} = \\frac{3}{4}\\).',
        },
        {
          state: '\\cos\\frac{\\pi}{4}\\ket{0} + e^{i3\\pi/4}\\sin\\frac{\\pi}{4}\\ket{1}',
          ok: 'P(0) = \\frac{1}{2},\\; P(1) = \\frac{1}{2}',
          wrong: [
            'P(0) = \\frac{1}{\\sqrt{2}},\\; P(1) = \\frac{1}{\\sqrt{2}}',
            'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
            'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
          ],
          hint: 'Use \\(\\cos\\frac{\\pi}{4} = \\sin\\frac{\\pi}{4} = \\frac{1}{\\sqrt{2}}\\) and \\(|e^{i3\\pi/4}| = 1\\).',
          sol: '\\(P(0) = \\cos^2\\frac{\\pi}{4} = \\frac{1}{2}\\) and \\(P(1) = \\sin^2\\frac{\\pi}{4} = \\frac{1}{2}\\).',
        },
        {
          state: '\\cos\\frac{\\pi}{8}\\ket{0} + e^{i\\pi/5}\\sin\\frac{\\pi}{8}\\ket{1}',
          ok: 'P(0) = \\frac{2+\\sqrt{2}}{4},\\; P(1) = \\frac{2-\\sqrt{2}}{4}',
          wrong: [
            'P(0) = \\frac{2-\\sqrt{2}}{4},\\; P(1) = \\frac{2+\\sqrt{2}}{4}',
            'P(0) = \\frac{1+\\sqrt{2}}{2},\\; P(1) = \\frac{1-\\sqrt{2}}{2}',
            'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
          ],
          hint: 'Use the half-angle identities \\(\\cos^2\\frac{\\pi}{8} = \\frac{1+\\cos(\\pi/4)}{2}\\) and \\(\\sin^2\\frac{\\pi}{8} = \\frac{1-\\cos(\\pi/4)}{2}\\).',
          sol: '\\(P(0) = \\frac{1 + \\frac{\\sqrt{2}}{2}}{2} = \\frac{2+\\sqrt{2}}{4}\\) and \\(P(1) = \\frac{1 - \\frac{\\sqrt{2}}{2}}{2} = \\frac{2-\\sqrt{2}}{4}\\).',
        },
        {
          state: '\\sin\\frac{\\pi}{6}\\ket{0} + e^{i\\pi/2}\\cos\\frac{\\pi}{6}\\ket{1}',
          ok: 'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
          wrong: [
            'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
            'P(0) = \\frac{1}{2},\\; P(1) = \\frac{1}{2}',
            'P(0) = \\frac{1}{2},\\; P(1) = \\frac{\\sqrt{3}}{2}',
          ],
          hint: 'Watch the order: \\(\\sin\\frac{\\pi}{6}\\) multiplies \\(\\ket{0}\\) and \\(\\cos\\frac{\\pi}{6}\\) multiplies \\(\\ket{1}\\).',
          sol: '\\(P(0) = \\sin^2\\frac{\\pi}{6} = \\frac{1}{4}\\) and \\(P(1) = |e^{i\\pi/2}|^2\\cos^2\\frac{\\pi}{6} = \\frac{3}{4}\\).',
        },
      ],
      unnorm: [
        {
          state: '3\\ket{0} + 4i\\ket{1}',
          ok: 'P(0) = \\frac{9}{25},\\; P(1) = \\frac{16}{25}',
          wrong: [
            'P(0) = \\frac{3}{7},\\; P(1) = \\frac{4}{7}',
            'P(0) = \\frac{3}{5},\\; P(1) = \\frac{4}{5}',
            'P(0) = \\frac{16}{25},\\; P(1) = \\frac{9}{25}',
          ],
          hint: 'This state is unnormalized! Divide by \\(\\sqrt{|3|^2 + |4i|^2} = \\sqrt{9 + 16} = 5\\) first.',
          sol: 'Squared norm is \\(3^2 + |4i|^2 = 25\\), so \\(P(0) = \\frac{9}{25}\\) and \\(P(1) = \\frac{16}{25}\\).',
        },
        {
          state: '\\ket{0} + (1+i)\\ket{1}',
          ok: 'P(0) = \\frac{1}{3},\\; P(1) = \\frac{2}{3}',
          wrong: [
            'P(0) = \\frac{1}{2},\\; P(1) = \\frac{1}{2}',
            'P(0) = \\frac{1}{5},\\; P(1) = \\frac{4}{5}',
            'P(0) = \\frac{2}{3},\\; P(1) = \\frac{1}{3}',
          ],
          hint: 'Normalize using \\(|1|^2 + |1+i|^2 = 1 + (1^2 + 1^2) = 3\\).',
          sol: 'The squared norm is \\(1 + |1+i|^2 = 1 + 2 = 3\\), giving \\(P(0) = \\frac{1}{3}\\) and \\(P(1) = \\frac{2}{3}\\).',
        },
        {
          state: '\\sqrt{3}\\ket{0} - i\\ket{1}',
          ok: 'P(0) = \\frac{3}{4},\\; P(1) = \\frac{1}{4}',
          wrong: [
            'P(0) = \\frac{\\sqrt{3}}{\\sqrt{3}+1},\\; P(1) = \\frac{1}{\\sqrt{3}+1}',
            'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
            'P(0) = \\frac{3}{2},\\; P(1) = \\frac{1}{2}',
          ],
          hint: 'Compute the squared norm \\(|\\sqrt{3}|^2 + |-i|^2 = 3 + 1 = 4\\).',
          sol: 'Dividing by \\(\\sqrt{4} = 2\\) gives \\(\\frac{\\sqrt{3}}{2}\\ket{0} - \\frac{i}{2}\\ket{1}\\), so \\(P(0) = \\frac{3}{4}\\) and \\(P(1) = \\frac{1}{4}\\).',
        },
        {
          state: '(1+i)\\ket{0} + (1-2i)\\ket{1}',
          ok: 'P(0) = \\frac{2}{7},\\; P(1) = \\frac{5}{7}',
          wrong: [
            'P(0) = \\frac{1}{4},\\; P(1) = \\frac{3}{4}',
            'P(0) = \\frac{2}{5},\\; P(1) = \\frac{3}{5}',
            'P(0) = \\frac{5}{7},\\; P(1) = \\frac{2}{7}',
          ],
          hint: 'Compute \\(|1+i|^2 = 2\\) and \\(|1-2i|^2 = 1^2 + (-2)^2 = 5\\), so total squared norm is \\(7\\).',
          sol: 'Since \\(|1+i|^2 = 2\\) and \\(|1-2i|^2 = 5\\), the squared norm is \\(2 + 5 = 7\\), giving \\(P(0) = \\frac{2}{7}\\) and \\(P(1) = \\frac{5}{7}\\).',
        },
        {
          state: '2\\ket{0} - 3i\\ket{1}',
          ok: 'P(0) = \\frac{4}{13},\\; P(1) = \\frac{9}{13}',
          wrong: [
            'P(0) = \\frac{2}{5},\\; P(1) = \\frac{3}{5}',
            'P(0) = \\frac{4}{9},\\; P(1) = \\frac{5}{9}',
            'P(0) = \\frac{9}{13},\\; P(1) = \\frac{4}{13}',
          ],
          hint: 'Squared norm is \\(2^2 + |-3i|^2 = 4 + 9 = 13\\).',
          sol: 'Normalizing by \\(\\sqrt{13}\\) yields \\(P(0) = \\frac{4}{13}\\) and \\(P(1) = \\frac{9}{13}\\).',
        },
      ],
    };

    const TAGS = {
      exact: 'Normalized exact state',
      complex: 'Complex & global phase',
      trig: 'Symbolic trigonometry',
      unnorm: 'Normalize first',
    };

    let category = 'any';
    let lastState = '';

    function loadProblem() {
      const key = category === 'any' ? pick(['exact', 'complex', 'trig', 'unnorm']) : category;
      const pool = BANK[key].filter((item) => item.state !== lastState);
      const item = pick(pool.length ? pool : BANK[key]);
      lastState = item.state;

      const isUnnorm = key === 'unnorm';
      if (tagEl) tagEl.textContent = TAGS[key];
      if (promptEl) {
        promptEl.innerHTML = isUnnorm
          ? `A single qubit is prepared in the unnormalized state \\(\\ket{\\tilde{\\psi}} = ${item.state}\\).`
          : `A single qubit is in the state \\(\\ket{\\psi} = ${item.state}\\).`;
      }
      if (qEl) {
        qEl.innerHTML = 'What are the standard-basis measurement probabilities \\(P(0)\\) and \\(P(1)\\)?';
      }
      if (fbEl) {
        fbEl.textContent = '';
        fbEl.className = 'qp-practice-feedback';
      }
      if (hintBox) {
        hintBox.hidden = true;
        hintBox.innerHTML = `<p><strong>Hint:</strong> ${item.hint}</p>`;
      }
      if (solBox) {
        solBox.hidden = true;
        solBox.innerHTML = `<p><strong>Solution:</strong> ${item.sol}</p>`;
      }
      if (hintBtn) hintBtn.textContent = 'Show hint';
      if (solBtn) solBtn.textContent = 'Reveal solution';

      const choices = shuffle([
        { label: `\\(${item.ok}\\)`, ok: true },
        ...item.wrong.map((w) => ({ label: `\\(${w}\\)`, ok: false })),
      ]);
      if (choicesEl) {
        choicesEl.innerHTML = '';
        choices.forEach((ch) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.innerHTML = ch.label;
          btn.addEventListener('click', () => {
            choicesEl.querySelectorAll('button').forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
            if (ch.ok) {
              btn.classList.add('is-correct');
              if (fbEl) {
                fbEl.textContent = 'Correct.';
                fbEl.className = 'qp-practice-feedback ok';
              }
            } else {
              btn.classList.add('is-wrong');
              if (fbEl) {
                fbEl.textContent = 'Not quite — check the squared modulus |a|², |b|² (and normalization) and try again.';
                fbEl.className = 'qp-practice-feedback no';
              }
            }
          });
          choicesEl.appendChild(btn);
        });
      }
      whenMathJax(() => {
        if (window.MathJax.typesetClear) window.MathJax.typesetClear([fig]);
        if (window.MathJax.typesetPromise) return window.MathJax.typesetPromise([fig]);
      });
    }

    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        category = btn.dataset.prCat;
        catBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        loadProblem();
      });
    });
    if (newBtn) newBtn.addEventListener('click', loadProblem);
    if (hintBtn && hintBox) {
      hintBtn.addEventListener('click', () => {
        hintBox.hidden = !hintBox.hidden;
        hintBtn.textContent = hintBox.hidden ? 'Show hint' : 'Hide hint';
      });
    }
    if (solBtn && solBox) {
      solBtn.addEventListener('click', () => {
        solBox.hidden = !solBox.hidden;
        solBtn.textContent = solBox.hidden ? 'Reveal solution' : 'Hide solution';
      });
    }
    loadProblem();
  });

  // Chapter 2 (Section 2.3): Interactive 5-step Qiskit Statevector creation workflow
  initTabbedBeats(
    '[data-qp-anim="qiskit-statevector-steps"]',
    [
      [
        '1. Import (Step 1/2): Import Statevector from qiskit.quantum_info to represent and manipulate pure quantum states.',
        '1. Import (Step 2/2): Import numpy (as np) for square roots, complex numbers (j), and trigonometric amplitudes.',
      ],
      [
        '2. Coefficient array (Step 1/2): Define complex amplitudes a and b (here a = b = 1/√2) satisfying |a|² + |b|² = 1.',
        '2. Coefficient array (Step 2/2): Pack them into a 2-element list coef = [a, b], ordered as [amplitude of |0⟩, amplitude of |1⟩].',
      ],
      [
        '3. Create & draw (Step 1/2): Pass coef into Statevector(coef) to construct the normalized Qiskit state object psi.',
        '3. Create & draw (Step 2/2): Call psi.draw("latex") to render the symbolic Dirac state \\(\\frac{\\sqrt{2}}{2}\\ket{0} + \\frac{\\sqrt{2}}{2}\\ket{1}\\).',
      ],
      [
        '4. States with angles (Step 1/2): Use NumPy’s cos, sin, exp and 1j (for \\(i = \\sqrt{-1}\\)) to compute \\(a = \\cos(\\theta/2)\\) and \\(b = e^{i\\varphi}\\sin(\\theta/2)\\).',
        '4. States with angles (Step 2/2): Passing [a, b] for \\(\\theta = \\varphi = \\pi/3\\) yields \\(\\frac{\\sqrt{3}}{2}\\ket{0} + (\\frac{1}{4} + \\frac{\\sqrt{3}}{4}i)\\ket{1}\\).',
      ],
      [
        '5. Normalizing states (Step 1/2): If \\(|a|^2 + |b|^2 \\neq 1\\) (e.g., [1/√2, 2j]), compute the Euclidean norm \\(\\sqrt{|a|^2 + |b|^2}\\) with np.linalg.norm(coeff).',
        '5. Normalizing states (Step 2/2): Divide by the norm—Statevector(coeff / norm)—to obtain a valid unit-length statevector.',
      ],
    ],
    2400
  );
  // Chapter 2 (Section 2.3): Randomized Qiskit Statevector construction practice
  document.querySelectorAll('[data-qp-practice="qiskit-statevector-code"]').forEach((fig) => {
    const bar = fig.querySelector('.qp-anim-bar');
    if (bar) bar.hidden = false;
    const tagEl = fig.querySelector('[data-pr-tag]');
    const promptEl = fig.querySelector('[data-pr-prompt]');
    const qEl = fig.querySelector('[data-pr-question]');
    const choicesEl = fig.querySelector('[data-pr-choices]');
    const fbEl = fig.querySelector('[data-pr-feedback]');
    const hintBox = fig.querySelector('[data-pr-hint]');
    const solBox = fig.querySelector('[data-pr-solution]');
    const hintBtn = fig.querySelector('[data-pr-toggle-hint]');
    const solBtn = fig.querySelector('[data-pr-toggle-sol]');
    const newBtn = fig.querySelector('[data-pr-new]');
    const catBtns = [...fig.querySelectorAll('[data-pr-cat]')];

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    const BANK = {
      real: [
        {
          state: '\\frac{1}{\\sqrt{2}}\\ket{0} - \\frac{1}{\\sqrt{2}}\\ket{1}',
          ok: 'Statevector([1/np.sqrt(2), -1/np.sqrt(2)])',
          wrong: [
            'Statevector([-1/np.sqrt(2), 1/np.sqrt(2)])',
            'Statevector([1/2, -1/2])',
            'Statevector([1/np.sqrt(2), 1/np.sqrt(2)])',
          ],
          hint: 'Index 0 holds the amplitude of \\(\\ket{0}\\) (positive) and index 1 holds the amplitude of \\(\\ket{1}\\) (negative).',
          sol: 'Set <code>a = 1/np.sqrt(2)</code> and <code>b = -1/np.sqrt(2)</code>, then call <code>Statevector([1/np.sqrt(2), -1/np.sqrt(2)])</code>.',
        },
        {
          state: '\\frac{\\sqrt{3}}{2}\\ket{0} + \\frac{1}{2}\\ket{1}',
          ok: 'Statevector([np.sqrt(3)/2, 1/2])',
          wrong: [
            'Statevector([1/2, np.sqrt(3)/2])',
            'Statevector([3/2, 1/2])',
            'Statevector([np.sqrt(3)/2, -1/2])',
          ],
          hint: 'Use <code>np.sqrt(3)/2</code> for \\(\\ket{0}\\) and <code>1/2</code> for \\(\\ket{1}\\). Check: \\((\\frac{\\sqrt{3}}{2})^2 + (\\frac{1}{2})^2 = 1\\).',
          sol: '<code>Statevector([np.sqrt(3)/2, 1/2])</code> places \\(\\frac{\\sqrt{3}}{2}\\) on \\(\\ket{0}\\) and \\(\\frac{1}{2}\\) on \\(\\ket{1}\\).',
        },
        {
          state: '-\\frac{3}{5}\\ket{0} + \\frac{4}{5}\\ket{1}',
          ok: 'Statevector([-3/5, 4/5])',
          wrong: [
            'Statevector([4/5, -3/5])',
            'Statevector([3/5, -4/5])',
            'Statevector([-3/25, 4/25])',
          ],
          hint: 'Keep the minus sign on index 0 (\\(\\ket{0}\\)) and <code>4/5</code> on index 1 (\\(\\ket{1}\\)).',
          sol: '<code>Statevector([-3/5, 4/5])</code> is normalized because \\((-3/5)^2 + (4/5)^2 = 25/25 = 1\\).',
        },
        {
          state: '\\frac{1}{\\sqrt{5}}\\ket{0} - \\frac{2}{\\sqrt{5}}\\ket{1}',
          ok: 'Statevector([1/np.sqrt(5), -2/np.sqrt(5)])',
          wrong: [
            'Statevector([1/5, -2/5])',
            'Statevector([-2/np.sqrt(5), 1/np.sqrt(5)])',
            'Statevector([1/np.sqrt(5), 2/np.sqrt(5)])',
          ],
          hint: 'Divide both entries by <code>np.sqrt(5)</code> so the squared magnitudes sum to \\(\\frac{1}{5} + \\frac{4}{5} = 1\\).',
          sol: '<code>Statevector([1/np.sqrt(5), -2/np.sqrt(5)])</code> constructs the exact normalized state.',
        },
      ],
      complex: [
        {
          state: '\\frac{\\sqrt{3}}{2}\\ket{0} + \\frac{i}{2}\\ket{1}',
          ok: 'Statevector([np.sqrt(3)/2, 1j/2])',
          wrong: [
            'Statevector([np.sqrt(3)/2, 1/2])',
            'Statevector([1j/2, np.sqrt(3)/2])',
            'Statevector([np.sqrt(3)/2, -1j/2])',
          ],
          hint: 'In Python/NumPy, the imaginary unit \\(i\\) is written <code>1j</code>.',
          sol: '<code>Statevector([np.sqrt(3)/2, 1j/2])</code> uses <code>1j/2</code> for \\(\\frac{i}{2}\\).',
        },
        {
          state: '\\frac{1}{\\sqrt{2}}\\ket{0} - \\frac{i}{\\sqrt{2}}\\ket{1}',
          ok: 'Statevector([1/np.sqrt(2), -1j/np.sqrt(2)])',
          wrong: [
            'Statevector([1/np.sqrt(2), 1j/np.sqrt(2)])',
            'Statevector([-1j/np.sqrt(2), 1/np.sqrt(2)])',
            'Statevector([1/2, -1j/2])',
          ],
          hint: 'Notice the minus sign before \\(\\frac{i}{\\sqrt{2}}\\ket{1}\\): write <code>-1j/np.sqrt(2)</code>.',
          sol: '<code>Statevector([1/np.sqrt(2), -1j/np.sqrt(2)])</code> builds the circular state \\(\\ket{l}\\).',
        },
        {
          state: '\\frac{3}{5}\\ket{0} + \\frac{4i}{5}\\ket{1}',
          ok: 'Statevector([3/5, 4j/5])',
          wrong: [
            'Statevector([4j/5, 3/5])',
            'Statevector([3/5, -4j/5])',
            'Statevector([3j/5, 4/5])',
          ],
          hint: 'Put <code>3/5</code> at index 0 and <code>4j/5</code> at index 1.',
          sol: '<code>Statevector([3/5, 4j/5])</code> gives \\(|3/5|^2 + |4i/5|^2 = 1\\).',
        },
        {
          state: '\\frac{1+i}{2}\\ket{0} + \\frac{1-i}{2}\\ket{1}',
          ok: 'Statevector([(1+1j)/2, (1-1j)/2])',
          wrong: [
            'Statevector([(1-1j)/2, (1+1j)/2])',
            'Statevector([1+1j/2, 1-1j/2])',
            'Statevector([(1+1j)/np.sqrt(2), (1-1j)/np.sqrt(2)])',
          ],
          hint: 'Parentheses are essential in Python: <code>(1+1j)/2</code> divides both real and imaginary parts by 2.',
          sol: '<code>Statevector([(1+1j)/2, (1-1j)/2])</code> is normalized since \\(|1+i|^2/4 + |1-i|^2/4 = 2/4 + 2/4 = 1\\).',
        },
      ],
      angles: [
        {
          state: '\\cos\\frac{\\pi}{6}\\ket{0} + e^{i\\pi/3}\\sin\\frac{\\pi}{6}\\ket{1}',
          ok: 'Statevector([np.cos(np.pi/6), np.exp(1j*np.pi/3)*np.sin(np.pi/6)])',
          wrong: [
            'Statevector([np.sin(np.pi/6), np.exp(1j*np.pi/3)*np.cos(np.pi/6)])',
            'Statevector([np.cos(np.pi/6), np.exp(np.pi/3)*np.sin(np.pi/6)])',
            'Statevector([np.cos(np.pi/3), np.exp(1j*np.pi/6)*np.sin(np.pi/3)])',
          ],
          hint: 'Write \\(e^{i\\pi/3}\\) as <code>np.exp(1j*np.pi/3)</code>—without <code>1j</code>, it is a real exponential!',
          sol: '<code>Statevector([np.cos(np.pi/6), np.exp(1j*np.pi/3)*np.sin(np.pi/6)])</code> uses <code>np.cos</code>, <code>np.sin</code>, and <code>np.exp(1j*...)</code>.',
        },
        {
          state: '\\cos\\frac{\\pi}{4}\\ket{0} + e^{i\\pi/2}\\sin\\frac{\\pi}{4}\\ket{1}',
          ok: 'Statevector([np.cos(np.pi/4), np.exp(1j*np.pi/2)*np.sin(np.pi/4)])',
          wrong: [
            'Statevector([np.cos(np.pi/4), np.exp(-1j*np.pi/2)*np.sin(np.pi/4)])',
            'Statevector([np.cos(np.pi/2), np.exp(1j*np.pi/4)*np.sin(np.pi/2)])',
            'Statevector([np.cos(np.pi/4), np.exp(np.pi/2)*np.sin(np.pi/4)])',
          ],
          hint: 'Match the angle \\(\\pi/4\\) in both <code>cos</code> and <code>sin</code>, and \\(+i\\pi/2\\) in <code>np.exp(1j*np.pi/2)</code>.',
          sol: '<code>Statevector([np.cos(np.pi/4), np.exp(1j*np.pi/2)*np.sin(np.pi/4)])</code> (note \\(e^{i\\pi/2} = i\\), so this is \\(\\ket{r}\\)).',
        },
        {
          state: '\\cos\\frac{\\pi}{3}\\ket{0} - i\\sin\\frac{\\pi}{3}\\ket{1}',
          ok: 'Statevector([np.cos(np.pi/3), -1j*np.sin(np.pi/3)])',
          wrong: [],
          hint: 'Multiply <code>np.sin(np.pi/3)</code> by <code>-1j</code> on index 1.',
          sol: '<code>Statevector([np.cos(np.pi/3), -1j*np.sin(np.pi/3)])</code> constructs the state cleanly.',
        },
      ],
      unnorm: [
        {
          state: '\\frac{1}{\\sqrt{2}}\\ket{0} + 2i\\ket{1}',
          hint: 'Compute <code>norm = np.linalg.norm(coeff)</code> and pass <code>coeff / norm</code> to <code>Statevector</code>.',
          sol: '<code>coeff = [1/np.sqrt(2), 2j]; psi = Statevector(coeff / np.linalg.norm(coeff))</code> (norm is \\(\\frac{3}{\\sqrt{2}}\\)).',
        },
        {
          state: '3\\ket{0} + 4i\\ket{1}',
          hint: 'Use <code>np.linalg.norm([3, 4j])</code> (which equals \\(5\\)) to normalize before creating <code>Statevector</code>.',
          sol: '<code>coeff = [3, 4j]; psi = Statevector(coeff / np.linalg.norm(coeff))</code> (equivalent to <code>Statevector([3/5, 4j/5])</code>).',
        },
        {
          state: '\\ket{0} + (1 + i)\\ket{1}',
          hint: 'Pack <code>coeff = [1, 1+1j]</code>, then divide by <code>np.linalg.norm(coeff)</code> (which equals \\(\\sqrt{3}\\)).',
          sol: '<code>coeff = [1, 1+1j]; psi = Statevector(coeff / np.linalg.norm(coeff))</code>.',
        },
        {
          state: '\\sqrt{3}\\ket{0} - i\\ket{1}',
          hint: 'The squared norm is \\(3 + 1 = 4\\), so dividing by <code>np.linalg.norm(coeff)</code> divides by \\(2\\).',
          sol: '<code>coeff = [np.sqrt(3), -1j]; psi = Statevector(coeff / np.linalg.norm(coeff))</code>.',
        },
        {
          state: '(1 + i)\\ket{0} + (1 - 2i)\\ket{1}',
          hint: 'Pack <code>coeff = [1+1j, 1-2j]</code> and normalize with <code>coeff / np.linalg.norm(coeff)</code> (norm \\(\\sqrt{7}\\)).',
          sol: '<code>coeff = [1+1j, 1-2j]; psi = Statevector(coeff / np.linalg.norm(coeff))</code>.',
        },
      ],
    };

    const TAGS = {
      real: 'Real amplitudes',
      complex: 'Complex amplitudes (j)',
      angles: 'Angles (cos / sin / exp)',
      unnorm: 'Normalize first (np.linalg.norm)',
    };

    let category = 'any';
    let lastState = '';

    function loadProblem() {
      const key = category === 'any' ? pick(['real', 'complex', 'angles', 'unnorm']) : category;
      const pool = BANK[key].filter((item) => item.state !== lastState);
      const item = pick(pool.length ? pool : BANK[key]);
      lastState = item.state;

      if (tagEl) tagEl.textContent = TAGS[key];
      if (promptEl) {
        promptEl.innerHTML = key === 'unnorm'
          ? `Normalize and construct the unnormalized state \\(\\ket{\\tilde{\\psi}} = ${item.state}\\) in Qiskit (with <code>import numpy as np</code>).`
          : `Construct the single-qubit state \\(\\ket{\\psi} = ${item.state}\\) in Qiskit (with <code>import numpy as np</code>).`;
      }
      if (qEl) {
        qEl.innerHTML = key === 'unnorm'
          ? 'Write the Python / Qiskit code using <code>np.linalg.norm(...)</code> and <code>Statevector(...)</code>, then check your answer below.'
          : 'Write the Python / Qiskit <code>Statevector([...])</code> code, then check your answer below.';
      }
      if (hintBox) {
        hintBox.hidden = true;
        hintBox.innerHTML = `<p><strong>Hint:</strong> ${item.hint}</p>`;
      }
      if (solBox) {
        solBox.hidden = true;
        solBox.innerHTML = `<p><strong>Solution:</strong> ${item.sol}</p>`;
      }
      if (hintBtn) hintBtn.textContent = 'Show hint';
      if (solBtn) solBtn.textContent = 'Reveal solution';

      whenMathJax(() => {
        if (window.MathJax.typesetClear) window.MathJax.typesetClear([fig]);
        if (window.MathJax.typesetPromise) return window.MathJax.typesetPromise([fig]);
      });
    }

    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        category = btn.dataset.prCat;
        catBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        loadProblem();
      });
    });
    if (newBtn) newBtn.addEventListener('click', loadProblem);
    if (hintBtn && hintBox) {
      hintBtn.addEventListener('click', () => {
        hintBox.hidden = !hintBox.hidden;
        hintBtn.textContent = hintBox.hidden ? 'Show hint' : 'Hide hint';
      });
    }
    if (solBtn && solBox) {
      solBtn.addEventListener('click', () => {
        solBox.hidden = !solBox.hidden;
        solBtn.textContent = solBox.hidden ? 'Reveal solution' : 'Hide solution';
      });
    }
    loadProblem();
  });

  // Interactive clickable-card figures across Chapter 2: clicking any card
  // highlights it and updates the caption with the matching explanation & Qiskit code.
  const CARD_PICKERS = {
    'qiskit-ecosystem': {
      initial: 'circuits',
      captions: {
        circuits: '<strong>1. Circuits &amp; Gates</strong> — define qubits, gates, and measurements with <code>QuantumCircuit</code> (deep dive in Ch. 5–6). Click any pillar above for its starter snippet:' +
          '<code class="qp-caption-code">from qiskit import QuantumCircuit\nqc = QuantumCircuit(2); qc.h(0); qc.cx(0, 1); qc.measure_all()</code>',
        qinfo: '<strong>2. Quantum Info</strong> — inspect exact statevectors, density matrices, unitary operators, and Pauli observables (deep dive in Ch. 3–5):' +
          '<code class="qp-caption-code">from qiskit.quantum_info import Statevector, Operator\nsv = Statevector.from_instruction(bell)</code>',
        transpiler: '<strong>3. Transpiler</strong> — rewrite an ideal circuit into a chip\'s native gate set and qubit wiring while shrinking depth (deep dive in Ch. 15–17):' +
          '<code class="qp-caption-code">from qiskit import transpile\nqc_hw = transpile(qc, basis_gates=["rz", "sx", "cx"], optimization_level=1)</code>',
        primitives: '<strong>4. Primitives &amp; Backends</strong> — execute circuits for bitstring counts (<code>Sampler</code>) or expectation values (<code>Estimator</code>) locally or on IBM hardware (deep dive in Ch. 12–14):' +
          '<code class="qp-caption-code">from qiskit.primitives import StatevectorSampler\ncounts = StatevectorSampler().run([qc], shots=1024).result()[0].data.meas.get_counts()</code>',
      },
    },
    'qiskit-first-circuit': {
      initial: 'empty',
      captions: {
        empty: '<strong>Step 1 — Empty 2-qubit circuit</strong>: <code>QuantumCircuit(2)</code> creates two qubit wires starting in \\(\\ket{00}\\). Click any step above to see its code:' +
          '<code class="qp-caption-code">from qiskit import QuantumCircuit\nqc = QuantumCircuit(2)</code>',
        superpos: '<strong>Step 2 — Superposition</strong>: <code>qc.h(0)</code> applies a Hadamard gate to qubit 0, putting it into an equal 50/50 superposition of \\(\\ket{0}\\) and \\(\\ket{1}\\):' +
          '<code class="qp-caption-code">qc = QuantumCircuit(2)\nqc.h(0)</code>',
        entangle: '<strong>Step 3 — Entanglement &amp; measurement</strong>: <code>qc.cx(0, 1)</code> links qubit 1 to qubit 0 so measuring both always gives matching bits (<code>00</code> or <code>11</code>):' +
          '<code class="qp-caption-code">qc = QuantumCircuit(2)\nqc.h(0); qc.cx(0, 1); qc.measure_all()</code>',
      },
    },
    'qiskit-qi-preview': {
      initial: 'sv',
      captions: {
        sv: '<strong><code>Statevector</code></strong> — evolve a circuit analytically to inspect its exact amplitudes and measurement probabilities before running shots:' +
          '<code class="qp-caption-code">from qiskit.quantum_info import Statevector\nsv = Statevector.from_instruction(bell)\nsv.probabilities_dict()  # {\'00\': 0.5, \'11\': 0.5}</code>',
        op: '<strong><code>Operator</code></strong> — inspect the full \\(2^n \\times 2^n\\) unitary matrix of a gate or circuit (deep dive in Ch. 5):' +
          '<code class="qp-caption-code">from qiskit.quantum_info import Operator\nU = Operator(bell)\nU.draw("latex")</code>',
        pauli: '<strong><code>SparsePauliOp</code></strong> — write multi-qubit observables as weighted sums of Pauli strings for <code>Estimator</code>:' +
          '<code class="qp-caption-code">from qiskit.quantum_info import SparsePauliOp\nobs = SparsePauliOp.from_list([("ZZ", 0.5), ("XX", 0.5)])</code>',
      },
    },
    'qiskit-primitives-preview': {
      initial: 'sampler',
      captions: {
        sampler: '<strong><code>StatevectorSampler</code></strong> — runs a measured circuit for many shots and returns bitstring counts (deep dive in Ch. 12):' +
          '<code class="qp-caption-code">from qiskit.primitives import StatevectorSampler\nresult = StatevectorSampler().run([qc], shots=1024).result()\ncounts = result[0].data.meas.get_counts()</code>',
        estimator: '<strong><code>StatevectorEstimator</code></strong> — estimates the expectation value \\(\\langle\\psi|O|\\psi\\rangle\\) of an observable without manual bitstring post-processing:' +
          '<code class="qp-caption-code">from qiskit.primitives import StatevectorEstimator\nfrom qiskit.quantum_info import SparsePauliOp\nval = StatevectorEstimator().run([(bell, SparsePauliOp("ZZ"))]).result()[0].data.evs</code>',
      },
    },
    'qiskit-transpile-preview': {
      initial: 'layout',
      captions: {
        layout: '<strong>1. Layout &amp; Routing</strong> — maps your virtual qubits onto physical chip qubits and inserts SWAPs if two interacting qubits aren\'t directly wired:' +
          '<code class="qp-caption-code">from qiskit import transpile\nqc_hw = transpile(qc, coupling_map=[[0, 1], [1, 2]], optimization_level=1)</code>',
        basis: '<strong>2. Basis Translation</strong> — rewrites high-level gates like <code>H</code> into the processor\'s native gate set (e.g. <code>rz</code>, <code>sx</code>, <code>cx</code>):' +
          '<code class="qp-caption-code">qc_hw = transpile(qc, basis_gates=["rz", "sx", "cx"])\nprint(qc_hw.count_ops())</code>',
        opt: '<strong>3. Optimization (levels 0–3)</strong> — cancels inverse gates (like <code>X·X = I</code>) and fuses single-qubit rotations to minimize depth and noise:' +
          '<code class="qp-caption-code">from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager\npm = generate_preset_pass_manager(optimization_level=3, basis_gates=["rz", "sx", "cx"])</code>',
      },
    },
    'qiskit-backends-preview': {
      initial: 'ideal',
      captions: {
        ideal: '<strong>Ideal built-in simulator</strong> — uses <code>StatevectorSampler</code> or <code>StatevectorEstimator</code> with zero extra packages or cloud accounts:' +
          '<code class="qp-caption-code">from qiskit.primitives import StatevectorSampler\ncounts = StatevectorSampler().run([qc]).result()[0].data.meas.get_counts()</code>',
        aer: '<strong>Qiskit Aer (noisy local simulator)</strong> — simulates gate errors, readout errors, and decoherence on your own machine (deep dive in Ch. 17):' +
          '<code class="qp-caption-code">from qiskit_aer import AerSimulator\nfrom qiskit_aer.primitives import SamplerV2 as AerSampler\ncounts = AerSampler().run([qc]).result()[0].data.meas.get_counts()</code>',
        runtime: '<strong>IBM Quantum Runtime (real QPU)</strong> — submits transpiled circuits to real superconducting quantum processors in the cloud (deep dive in Ch. 18):' +
          '<code class="qp-caption-code">from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2\nbackend = QiskitRuntimeService().least_busy(simulator=False)</code>',
      },
    },
    'qiskit-visualizers-preview': {
      initial: 'draw',
      captions: {
        draw: '<strong>Circuit diagram</strong> — draw any circuit right in a terminal (<code>"text"</code>) or as a publication graphic (<code>"mpl"</code>):' +
          '<code class="qp-caption-code">print(qc.draw("text"))\nqc.draw("mpl")</code>',
        hist: '<strong>Measurement histogram</strong> — compare shot counts or probabilities across bitstrings:' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_histogram\nplot_histogram(counts)</code>',
        bloch: '<strong>Bloch sphere</strong> — visualize single-qubit (or reduced multi-qubit) state orientation in 3D:' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_bloch_multivector\nplot_bloch_multivector(sv)</code>',
        qsphere: '<strong>Q-sphere</strong> — visualize multi-qubit amplitudes (dot size) and relative phases (color) on one sphere:' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_state_qsphere\nplot_state_qsphere(sv, show_state_phases=True)</code>',
      },
    },
    'special-states': {
      initial: 'z',
      captions: {
        z: '<strong>Z-axis (computational basis, \\(\\ket{0}, \\ket{1}\\))</strong> — click any basis card to switch code:' +
          '<code class="qp-caption-code">display(Statevector.from_label(\'0\').draw("latex"))\ndisplay(Statevector.from_label(\'1\').draw("latex"))</code>',
        x: '<strong>X-axis (Hadamard basis, \\(\\ket{+}, \\ket{-}\\))</strong> — click any basis card to switch code:' +
          '<code class="qp-caption-code">display(Statevector.from_label(\'+\').draw("latex"))\ndisplay(Statevector.from_label(\'-\').draw("latex"))</code>',
        y: '<strong>Y-axis (circular basis, \\(\\ket{r}, \\ket{l}\\))</strong> — click any basis card to switch code:' +
          '<code class="qp-caption-code">display(Statevector.from_label(\'r\').draw("latex"))\ndisplay(Statevector.from_label(\'l\').draw("latex"))</code>',
      },
    },
    'inner-outer-products': {
      initial: 'inner',
      captions: {
        inner: '<strong>Inner product \\(\\langle\\phi|\\psi\\rangle\\)</strong> — row bra times column ket yields a complex scalar (0 when orthogonal, 1 for a normalized state with itself):' +
          '<code class="qp-caption-code">psi = Statevector.from_label(\'0\'); phi = Statevector.from_label(\'+\')\nphi.inner(psi)  # 1/sqrt(2)</code>',
        outer: '<strong>Outer product \\(|\\phi\\rangle\\langle\\psi|\\)</strong> — column ket times row bra yields a linear operator (matrix), the building block of projectors and density operators:' +
          '<code class="qp-caption-code">outer_matrix = np.outer(psi.data, np.conj(phi.data))\nop = Operator(outer_matrix)</code>',
        action: '<strong>Action on kets &amp; bras</strong> — \\((|\\phi\\rangle\\langle\\psi|)|k\\rangle = \\langle\\psi|k\\rangle|\\phi\\rangle\\) scales \\(|\\phi\\rangle\\) by the overlap \\(\\langle\\psi|k\\rangle\\); sandwiching \\(\\langle b|\\phi\\rangle\\langle\\psi|k\\rangle\\) yields a scalar.' +
          '<code class="qp-caption-code">k = Statevector.from_label(\'0\')\nk.evolve(op)  # equals phi.inner(k) * psi</code>',
      },
    },
    'tensor-product-scaling': {
      initial: 'tensor',
      captions: {
        tensor: '<strong>Two-qubit tensor product \\(\\mathbb{C}^2 \\otimes \\mathbb{C}^2 = \\mathbb{C}^4\\)</strong> — four computational basis states \\(\\ket{00}, \\ket{01}, \\ket{10}, \\ket{11}\\) with normalized amplitudes \\(|a|^2+|b|^2+|c|^2+|d|^2=1\\):' +
          '<code class="qp-caption-code">ket = Statevector([1/2, 1/2, 1/2, 1/2])\nket.draw("latex")</code>',
        random: '<strong>Random multi-qubit state</strong> — sample a Haar-random normalized state of dimension \\(2^n\\) (here \\(n=2\\), dimension 4):' +
          '<code class="qp-caption-code">from qiskit.quantum_info import random_statevector\npsi_2 = random_statevector(4)</code>',
        scaling: '<strong>Exponential state-space growth (\\(2^n\\))</strong> — each added qubit doubles the number of amplitudes: 2 qubits → 4, 3 qubits → 8, 10 qubits → 1,024, 50 qubits → \\(>10^{15}\\):' +
          '<code class="qp-caption-code">n = 3\npsi_n = random_statevector(2**n)  # 8 complex amplitudes</code>',
      },
    },
    'two-qubit-measurement': {
      initial: 'full',
      captions: {
        full: '<strong>Full measurement (both qubits)</strong> — collapses \\(\\ket{\\psi}\\) to one of \\(\\ket{00}, \\ket{01}, \\ket{10}, \\ket{11}\\) with probabilities \\(|a|^2, |b|^2, |c|^2, |d|^2\\):' +
          '<code class="qp-caption-code">outcome, collapsed_ket = ket.measure()</code>',
        partial: '<strong>Partial measurement (qubit 0 only)</strong> — groups amplitudes by the rightmost bit (\\(P(0)=|a|^2+|c|^2\\), \\(P(1)=|b|^2+|d|^2\\)) and renormalizes the surviving two-qubit state:' +
          '<code class="qp-caption-code">outcome, measured_ket0 = ket.measure([0])\nprob_q0 = ket.probabilities([0])</code>',
      },
    },
    'trace-visual': {
      initial: 'diag',
      captions: {
        diag: '<strong>Trace as sum of diagonals</strong> — \\(\\mathrm{Tr}(\\rho) = \\langle 0|\\rho|0\\rangle + \\langle 1|\\rho|1\\rangle = a + d\\). Every valid density operator satisfies \\(\\mathrm{Tr}(\\rho) = 1\\):' +
          '<code class="qp-caption-code">np.trace(rho.data)  # 1.0 + 0j</code>',
        pauli: '<strong>Pauli matrices are traceless</strong> — \\(\\mathrm{Tr}(\\sigma_x) = \\mathrm{Tr}(\\sigma_y) = \\mathrm{Tr}(\\sigma_z) = 0\\), while \\(\\mathrm{Tr}(I) = 2\\), so \\(\\mathrm{Tr}(\\tfrac{1}{2}(I + \\vec{r}\\cdot\\vec{\\sigma})) = 1\\):' +
          '<code class="qp-caption-code">from qiskit.quantum_info import Pauli\n[np.trace(Pauli(p).to_matrix()) for p in ("X", "Y", "Z")]  # [0, 0, 0]</code>',
        cyclic: '<strong>Cyclic property</strong> — \\(\\mathrm{Tr}(AB) = \\mathrm{Tr}(BA)\\) (and \\(\\mathrm{Tr}(ABC) = \\mathrm{Tr}(CAB)\\)), used constantly to compute expectation values \\(\\langle A\\rangle = \\mathrm{Tr}(\\rho A)\\):' +
          '<code class="qp-caption-code">np.isclose(np.trace(A @ B), np.trace(B @ A))  # True</code>',
      },
    },
    'qiskit-vis-guide': {
      initial: 'bloch',
      captions: {
        bloch: '<strong>Bloch multivector</strong> — plots one Bloch sphere per qubit from its reduced density matrix \\(\\rho_k\\); entangled qubits shrink toward the sphere center:' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_bloch_multivector\nplot_bloch_multivector(psi)</code>',
        qsphere: '<strong>Q-sphere</strong> — places all \\(2^n\\) basis states on latitude rings by Hamming weight; dot size encodes probability \\(|c_k|^2\\) and color encodes phase \\(\\arg(c_k)\\):' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_state_qsphere\nplot_state_qsphere(psi, show_state_phases=True, use_degrees=True)</code>',
        city: '<strong>City &amp; Hinton plots</strong> — visualize the full \\(2^n \\times 2^n\\) density matrix \\(\\rho\\) as 3D bars (City) or scaled 2D squares (Hinton) for real and imaginary parts:' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_state_city, plot_state_hinton\nplot_state_city(psi); plot_state_hinton(psi)</code>',
        pauli: '<strong>Pauli vector plot</strong> — shows expectation values \\(\\langle P\\rangle = \\mathrm{Tr}(\\rho P)\\) across all multi-qubit Pauli operators \\(I, X, Y, Z\\):' +
          '<code class="qp-caption-code">from qiskit.visualization import plot_state_paulivec\nplot_state_paulivec(psi)</code>',
      },
    },
    'bell-entanglement': {
      initial: 'phi_p',
      captions: {
        phi_p: '<strong>Bell state \\(|\\Phi^+\\rangle = \\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)\\)</strong> — correlated outcomes (00 or 11), maximally entangled with Concurrence \\(C = 1\\) and \\(S(\\rho_0) = 1\\) bit:' +
          '<code class="qp-caption-code">psi = Statevector([1/np.sqrt(2), 0, 0, 1/np.sqrt(2)])\nconcurrence(psi), entropy(partial_trace(psi, [1]), base=2)  # (1.0, 1.0)</code>',
        phi_m: '<strong>Bell state \\(|\\Phi^-\\rangle = \\frac{1}{\\sqrt{2}}(|00\\rangle - |11\\rangle)\\)</strong> — correlated outcomes with a relative \\(\\pi\\) phase; maximally entangled (\\(C = 1, S(\\rho_0) = 1\\) bit):' +
          '<code class="qp-caption-code">psi = Statevector([1/np.sqrt(2), 0, 0, -1/np.sqrt(2)])\nconcurrence(psi), entropy(partial_trace(psi, [1]), base=2)  # (1.0, 1.0)</code>',
        psi_p: '<strong>Bell state \\(|\\Psi^+\\rangle = \\frac{1}{\\sqrt{2}}(|01\\rangle + |10\\rangle)\\)</strong> — anti-correlated outcomes (01 or 10); maximally entangled (\\(C = 1, S(\\rho_0) = 1\\) bit):' +
          '<code class="qp-caption-code">psi = Statevector([0, 1/np.sqrt(2), 1/np.sqrt(2), 0])\nconcurrence(psi), entropy(partial_trace(psi, [1]), base=2)  # (1.0, 1.0)</code>',
        psi_m: '<strong>Bell state \\(|\\Psi^-\\rangle = \\frac{1}{\\sqrt{2}}(|01\\rangle - |10\\rangle)\\)</strong> — the singlet state, anti-correlated in every basis; maximally entangled (\\(C = 1, S(\\rho_0) = 1\\) bit):' +
          '<code class="qp-caption-code">psi = Statevector([0, 1/np.sqrt(2), -1/np.sqrt(2), 0])\nconcurrence(psi), entropy(partial_trace(psi, [1]), base=2)  # (1.0, 1.0)</code>',
      },
    },
  };

  Object.entries(CARD_PICKERS).forEach(([animName, cfg]) => {
    document.querySelectorAll(`[data-qp-anim="${animName}"]`).forEach((fig) => {
      const cards = [...fig.querySelectorAll('.qp-basis-card[data-basis]')];
      const statusEl = fig.querySelector('[data-qp-status]');
      if (!cards.length || !statusEl) return;

      function selectCard(key) {
        cards.forEach((card) => {
          const on = card.dataset.basis === key;
          card.classList.toggle('is-active', on);
          card.setAttribute('aria-pressed', String(on));
        });
        if (cfg.captions[key]) typesetStatusHtml(statusEl, cfg.captions[key]);
      }

      fig.classList.add('is-interactive');
      typesetVisibleSvgMath(fig);
      cards.forEach((card) => {
        card.addEventListener('click', () => selectCard(card.dataset.basis));
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectCard(card.dataset.basis);
          }
        });
      });
      selectCard(cfg.initial);
    });
  });

  // Typeset any static SVG math labels (e.g. Chapter 19 confusion matrix).
  document.querySelectorAll('figure.book-drawing').forEach((fig) => {
    if (!fig.hasAttribute('data-qp-anim')) typesetVisibleSvgMath(fig);
  });
})();
