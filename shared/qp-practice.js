/* Shared MathJax-powered randomized practice drill engine (window.QPPractice). */
(() => {
  'use strict';

  function typeset(nodes) {
    if (window.MathJax && MathJax.typesetPromise) {
      MathJax.typesetPromise(nodes).catch(() => {});
    }
  }

  function init(fig, generateProblem) {
    const promptEl = fig.querySelector('[data-prompt]');
    const choicesEl = fig.querySelector('[data-choices]');
    const scoreEl = fig.querySelector('[data-score]');
    const readout = fig.querySelector('.qa-demo-readout, .qp-anim-status, .qm-lab-readout');
    const modeSel = fig.querySelector('[data-control="pmode"]');
    const nextBtn = fig.querySelector('[data-action="next"]');
    if (!promptEl || !choicesEl) return;

    let total = 0, correct = 0, answered = false, current = null;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    function setReadout(html) {
      if (!readout) return;
      readout.innerHTML = html;
      typeset([readout]);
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
          setReadout((ok ? '<strong>Correct.</strong> ' : '<strong>Not quite.</strong> ') + current.explain);
        });
        choicesEl.appendChild(btn);
      });
      setReadout('Select an answer to check your reasoning and view the worked explanation.');
      typeset([promptEl, choicesEl]);
    }

    if (nextBtn) nextBtn.addEventListener('click', renderProblem);
    if (modeSel) modeSel.addEventListener('change', renderProblem);
    renderProblem();
  }

  window.QPPractice = { init };
})();
