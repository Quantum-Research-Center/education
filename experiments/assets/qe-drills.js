/* Quantum Experiments: Randomized MathJax Audit & Falsify Practice Drills */
(() => {
  'use strict';
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function genCh01() {
    const kind = pick(['se', 'swap', 'audit']);
    if (kind === 'se') {
      const N = pick([100, 400, 900, 1600]);
      const p = pick([0.5, 0.2]);
      const se = Math.sqrt((p * (1 - p)) / N).toFixed(4);
      return {
        prompt: `In a heralded two-outcome experiment with true channel probability \\(p = ${p}\\) and \\(N = ${N}\\) independent trials, compute the binomial standard error \\(\\mathrm{SE}(\\hat{p}) = \\sqrt{p(1-p)/N}\\).`,
        hint: `Compute \\(\\sqrt{${p} \\cdot ${(1 - p).toFixed(1)} / ${N}}\\). Notice that quadrupling \\(N\\) halves \\(\\mathrm{SE}\\).`,
        answer: `\\(\\mathrm{SE}(\\hat{p}) = \\sqrt{\\frac{${(p * (1 - p)).toFixed(2)}}{${N}}} = ${se}\\).`
      };
    }
    if (kind === 'swap') {
      const r = pick([0.5, 0.6, 0.8]);
      const f1 = (0.5 / (0.5 + 0.5 * r));
      return {
        prompt: `A symmetric source (\\(p = 0.50\\)) feeds two detectors with efficiency ratio \\(\\eta_B / \\eta_A = ${r}\\). What postselected click fraction \\(f_A\\) is recorded at detector \\(A\\) before port-swap calibration?`,
        hint: `Use \\(f_A = \\frac{p\\eta_A}{p\\eta_A + (1-p)\\eta_B} = \\frac{1}{1 + \\eta_B/\\eta_A}\\).`,
        answer: `\\(f_A = \\frac{1}{1 + ${r}} \\approx ${f1.toFixed(3)}\\). Even with \\(N \\to \\infty\\) clicks, raw frequency converges to \\(${f1.toFixed(3)}\\) instead of \\(0.50\\) unless detector asymmetry is cancelled by port-swapping.`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> An experimenter observes \\(f_A = 0.58\\) over \\(N = 10{,}000\\) clicks (\\(\\mathrm{SE} \\approx 0.005\\)) and claims a \\(16\\sigma\\) discovery of source asymmetry without checking detector efficiencies. Diagnose the flaw.`,
      hint: `Compare random statistical uncertainty (\\(1/\\sqrt{N}\\)) with systematic efficiency bias (\\(\\eta_A \\neq \\eta_B\\)).`,
      answer: `<strong>Systematic bias masquerading as significance:</strong> large \\(N\\) shrinks only <em>statistical</em> noise; it does not remove an uncalibrated efficiency imbalance \\(\\eta_A / \\eta_B \\approx 1.38\\). A port-swap calibration (swapping \\(D_1 \\leftrightarrow D_2\\)) is required before claiming source asymmetry.`
    };
  }

  function genCh07() {
    const kind = pick(['mzi', 'vis', 'audit']);
    if (kind === 'mzi') {
      const pair = pick([
        { phi: '0', p0: '1', p1: '0' },
        { phi: '\\pi/2', p0: '1/2', p1: '1/2' },
        { phi: '\\pi/3', p0: '3/4', p1: '1/4' },
        { phi: '\\pi', p0: '0', p1: '1' },
      ]);
      return {
        prompt: `In an ideal balanced Mach–Zehnder interferometer with relative arm phase \\(\\phi = ${pair.phi}\\), compute the output port probabilities \\(P_0(\\phi) = \\cos^2(\\phi/2)\\) and \\(P_1(\\phi) = \\sin^2(\\phi/2)\\).`,
        hint: `Evaluate \\(\\cos^2(\\phi/2)\\) and \\(\\sin^2(\\phi/2)\\) at \\(\\phi = ${pair.phi}\\).`,
        answer: `\\(P_0 = ${pair.p0}\\) and \\(P_1 = ${pair.p1}\\).`
      };
    }
    if (kind === 'vis') {
      const pair = pick([
        { ta: 1.0, tb: 0.25 },
        { ta: 0.8, tb: 0.2 },
        { ta: 0.9, tb: 0.1 },
      ]);
      const v = (2 * Math.sqrt(pair.ta * pair.tb) / (pair.ta + pair.tb)).toFixed(3);
      return {
        prompt: `An interferometer has unequal arm power transmissions \\(T_a = ${pair.ta}\\) and \\(T_b = ${pair.tb}\\). What is the maximum achievable fringe visibility \\(V = \\frac{2\\sqrt{T_a T_b}}{T_a + T_b}\\)?`,
        hint: `Substitute \\(T_a\\) and \\(T_b\\) directly into \\(V = \\frac{2\\sqrt{T_a T_b}}{T_a + T_b}\\).`,
        answer: `\\(V = \\frac{2\\sqrt{${pair.ta} \\cdot ${pair.tb}}}{${pair.ta} + ${pair.tb}} = ${v}\\).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A student observes that Mach–Zehnder fringe visibility drops from \\(V = 0.98\\) to \\(V = 0.05\\) and immediately concludes: <em>“Something must have measured which path the photon took.”</em> Falsify this inference.`,
      hint: `Recall what else destroys ensemble fringe contrast besides path-record entanglement.`,
      answer: `<strong>Incomplete diagnosis:</strong> classical phase drift (thermal/acoustic mirror jitter averaging \\(\\cos\\phi\\) to zero over the scan) or strong arm-loss mismatch reduces visibility identically to which-path marking. Fast phase scans or coincidence-sorted controls are needed to distinguish classical drift from path entanglement.`
    };
  }

  function genCh17() {
    const kind = pick(['chsh', 'vis', 'audit']);
    if (kind === 'chsh') {
      const v = pick([0.65, 0.75, 0.85, 0.95]);
      const S = (2 * Math.SQRT2 * v).toFixed(3);
      const viol = (2 * Math.SQRT2 * v) > 2;
      return {
        prompt: `A noisy Bell-pair source produces Werner state \\(\\rho_v = v\\ket{\\Phi^+}\\bra{\\Phi^+} + (1-v)\\frac{I}{4}\\) with visibility \\(v = ${v}\\). Compute the optimal CHSH value \\(S = 2\\sqrt{2}\\,v\\) and state whether it violates the local bound \\(S \\le 2\\).`,
        hint: `Compare \\(2\\sqrt{2}\\,v\\) against \\(2\\) (threshold \\(v > 1/\\sqrt{2} \\approx 0.707\\)).`,
        answer: `\\(S = 2\\sqrt{2}(${v}) \\approx ${S}\\), which ${viol ? '<strong>violates</strong>' : '<strong>does not violate</strong>'} the local hidden-variable bound \\(S \\le 2\\).`
      };
    }
    if (kind === 'vis') {
      return {
        prompt: `What minimum visibility \\(v_{\\min}\\) of a Werner state \\(\\rho_v\\) is required to violate the CHSH inequality \\(S \\le 2\\), and what is the corresponding maximum isotropic depolarizing error rate?`,
        hint: `Set \\(2\\sqrt{2}\\,v_{\\min} = 2\\).`,
        answer: `\\(v_{\\min} = \\frac{1}{\\sqrt{2}} \\approx 0.7071\\), so the white-noise fraction \\(1 - v\\) must remain below \\(1 - 1/\\sqrt{2} \\approx 29.3\\%\\).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A headline claims: <em>“Because Alice and Bob violate CHSH with \\(S = 2.65\\), Alice’s measurement choice instantaneously sends a signal to Bob.”</em> Identify the error.`,
      hint: `Compute Bob’s marginal probability \\(P(b\\mid y)\\) summed over Alice’s outcomes \\(a\\).`,
      answer: `<strong>False (no-signalling):</strong> Bob’s local marginal statistics \\(P(b\\mid y) = \\sum_a P(a,b\\mid x,y)\\) are strictly independent of Alice’s setting \\(x\\) (uniform 50/50 for a Bell state). The violation appears only in the <em>joint</em> correlations after Alice and Bob compare records classically.`
    };
  }

  function genCh23() {
    const kind = pick(['sql', 'ramsey', 'audit']);
    if (kind === 'sql') {
      const N = pick([16, 25, 100, 400]);
      const sql = (1 / Math.sqrt(N)).toFixed(4);
      const heis = (1 / N).toFixed(4);
      return {
        prompt: `Compare the phase uncertainty at the Standard Quantum Limit \\(\\Delta\\phi_{\\mathrm{SQL}} = 1/\\sqrt{N}\\) versus the ideal Heisenberg limit \\(\\Delta\\phi_{\\mathrm{HL}} = 1/N\\) for \\(N = ${N}\\) probes.`,
        hint: `Evaluate \\(1/\\sqrt{${N}}\\) and \\(1/${N}\\); their improvement ratio is \\(\\sqrt{N}\\).`,
        answer: `\\(\\Delta\\phi_{\\mathrm{SQL}} = ${sql}\\,\\text{rad}\\) vs. \\(\\Delta\\phi_{\\mathrm{HL}} = ${heis}\\,\\text{rad}\\) — a factor of \\(\\sqrt{${N}} = ${Math.sqrt(N)}\\) sensitivity gain in the noiseless limit.`
      };
    }
    if (kind === 'ramsey') {
      const T = pick([10, 50, 100]);
      return {
        prompt: `In an ideal Ramsey interferometer with interrogation time \\(T = ${T}\\,\\mu\\text{s}\\) and frequency detuning \\(\\delta\\omega\\), how does doubling \\(T\\) affect the fringe spacing in frequency, and what physical effect limits increasing \\(T\\) indefinitely?`,
        hint: `The Ramsey phase is \\(\\phi = \\delta\\omega\\,T\\); compare this with the coherence time \\(T_2^*\\).`,
        answer: `Doubling \\(T\\) halves the frequency fringe period (doubling ideal sensitivity), until dephasing (\\(T \\gtrsim T_2^*\\)) exponentially damps fringe visibility \\(V \\propto e^{-(T/T_2^*)^\\alpha}\\).`
      };
    }
    return {
      prompt: `<strong>Audit & falsify:</strong> A proposal uses an \\(N = 50\\)-qubit GHZ state in a noisy environment with per-qubit dephasing rate \\(\\gamma\\) to beat the Standard Quantum Limit by a factor of \\(\\sqrt{50}\\). What goes wrong?`,
      hint: `How fast does an \\(N\\)-qubit GHZ state’s phase coherence decay compared to a single qubit?`,
      answer: `<strong>Accelerated decoherence:</strong> an \\(N\\)-qubit GHZ state accumulates phase \\(N\\) times faster, but under independent Markovian dephasing its coherence also decays \\(N\\) times faster (\\(e^{-N\\gamma T}\\)). Optimising \\(T \\sim 1/(N\\gamma)\\) cancels the Heisenberg advantage, leaving at best a constant-factor gain over unentangled probes.`
    };
  }

  function boot() {
    if (!window.QPPractice) return;
    const map = [
      ['qe-practice-ch01', genCh01],
      ['qe-practice-ch07', genCh07],
      ['qe-practice-ch17', genCh17],
      ['qe-practice-ch23', genCh23],
    ];
    map.forEach(([id, fn]) => {
      const fig = document.getElementById(id);
      if (fig) window.QPPractice.init(fig, fn);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
