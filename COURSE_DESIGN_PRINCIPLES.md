# Quantum Research Center — Unified Course Design & Maintenance Principles

This document is the single source of truth for designing, writing, styling, verifying, and maintaining every course in `education/`. Every new course, redesign, or chapter revision must adhere to these principles.

---

## 1. Pedagogical Philosophy & AI-Era Relevance

Modern learners have frontier AI models open in the next tab. Information retrieval and routine textbook derivations are commodities; **mental models, intuition, critical judgment, and verification skill** are not.

1. **Strategy & deep structure first, mechanics second:**
   - Lead every topic with *what problem structure is being exploited* and *what strategy resolves it*, before writing formal step-by-step derivations.
   - Never use unexplained slogans or mysterious labels (e.g., *"the wall"*, *"the trick"*). Name mechanisms by their actual mathematical or physical structure.
2. **Mathematical & physical honesty (zero hype):**
   - Always state input/access models, output requirements, allowed error $\epsilon$, confidence $1 - \delta$, and full end-to-end resources (including data loading, ancillas, inverse/controlled access, shot budgets, and classical post-processing).
   - Explicitly identify limitations: dequantization, barren plateaus, noise/leakage, finite-size effects, and where proofs lie beyond the course.
   - Where a principle is introduced, pair it with a concrete **foil** or counterexample showing what breaks without it.
3. **Never reference future chapter numbers:**
   - Chapters may be renumbered or reorganized. Refer to downstream material **by concept name** (e.g., *"Fourier methods"*, *"operator embedding"*) rather than *"Chapter 7"*.
4. **AI-proof learning design:**
   - Pair explanations with **interactive manipulables** (visual intuition that text-only LLMs cannot replicate).
   - Include **infinite randomized practice drills** (freshly generated parameters on every click) so learners test mastery rather than memorizing static answers.
   - Include **"Audit & Falsify" / Misconception exercises** where learners inspect a plausible-looking circuit, proof, or claim and diagnose hidden errors (missing uncomputation, endianness mismatch, uncounted $O(N)$ data loading, invalid density matrix, etc.).

---

## 2. Course Architecture & File Layout

Every course lives in `<course>/` and is built from source files—**never edit generated HTML pages** at `<course>/NN-*.html` or `<course>/index.html`.

| File | Role |
|---|---|
| `<course>/chapters.json` | Canonical chapter stems, titles, sections, opening/intro prose, and metadata. |
| `<course>/content/objectives.json` | Multi-part Learning Objectives Blueprint (`course` → `parts` → `modules` → `sections` with Bloom's levels and *"Try it"* deliverables). |
| `<course>/content/NN-*.html` | Chapter manuscripts (source of truth; or `notebooks/*.ipynb` for notebook-driven courses). |
| `<course>/content/summary.json` | Per-chapter key takeaway bullets. |
| `<course>/content/exercises.json` or `learning.json` | End-of-chapter exercises with progressive hints, worked solutions, and review-section links. |
| `<course>/outline.md` | Hierarchical outline with Quantum Map `{place-id}` tags; kept strictly in sync via `python3 course_outline.py sync <course>`. |
| `<course>/build.py` | Course configuration (`Course(...)` + `landing_map` parts & conceptual links). |
| `courses.json` | Root catalogue metadata (`title`, `path`, `format`, `description`, `details`, `prerequisite`, `summary`, `level`). |

### Prerequisite Graph Rules
- `course_catalog.py` automatically draws prerequisite arrows on the front page from every course whose exact `title` appears in another course's `prerequisite` field in `courses.json`.
- A sentence containing *"helpful"* or *"useful"* draws a dashed arrow; a direct mention draws a solid required arrow.
- Always keep `courses.json`'s `prerequisite` text aligned with the course's `build.py` `prerequisites` HTML.

### Chapter Numbering
- Standard courses start at `01-`. Foundation/prerequisite chapters may use `00-`.
- Shared renderers (`course_landing_map.py`, `course_objectives.py`, `course_outline.py`, `algorithms/build.py`) derive display numbers from `int(stem[:2])` when `stem[:2].isdigit()`, ensuring `00` renders as `Chapter 00` / `0.1` everywhere.

---

## 3. Multi-Part Blueprint & Learning Objectives (`content/objectives.json`)

Every course must organize its chapters into **3–6 cohesive, color-coded Parts** using the site's semantic color tokens:
- Part 1: `--blue`
- Part 2: `--violet`
- Part 3: `--topic-information`
- Part 4: `--section-heading`
- Part 5: `--warm`
- Part 6 (if needed): `--blue`

### Required Schema
```json
{
  "course": {
    "statement": "By the end of this course, you will be able to ...",
    "note": "N-part, M-chapter progression: Part 1 → Part 2 → ...",
    "pillars": []
  },
  "parts": [
    {
      "id": "part-slug",
      "title": "Part Title",
      "colour": "--blue",
      "outcome": "One-sentence part-level capability outcome.",
      "modules": [
        {
          "title": "Exact Chapter Title",
          "level": "Recognize | Apply | Analyze | Build",
          "objective": "One-sentence chapter learning objective.",
          "sections": [
            {
              "title": "Exact Section Title",
              "objective": "Actionable verb-led section objective.",
              "level": "Recognize | Apply | Analyze | Build",
              "deliverable": "Concrete hands-on 'Try it' verification task."
            }
          ]
        }
      ]
    }
  ]
}
```

### Automatic UI Powered by `objectives.json`
1. **Landing Page Mind Map (`index.html`)**: Color-coded Part branches + dashed conceptual cross-links (`landing_map.links`).
2. **Interactive Learning Objectives Dashboard (`#learning-objectives`)**: Timeline inspector + printable Full List toggle below the landing map.
3. **Part-Grouped Sidebar Navigation (`.nav-part`)**: Color-coded uppercase Part dividers in `#book-navigation`.
4. **Chapter Kicker**: `<Course Title> · Part N · Chapter XX`.
5. **Hairline Chapter Objective Card (`.qp-ch-obj`)**: Rendered automatically at the top of each chapter (skipped if the manuscript already provides one), displaying Part badge, Bloom's level pill, chapter objective, bulleted section objectives with italic *(Try it: ...)* deliverables, and optional **Hands-on companion →** cross-course link.

---

## 4. Minimalist Narrative & Reading Structure

Every chapter must feel **calm, airy, scannable, and pleasurable to read**.

### Chapter Header Flow
1. Top chapter pagination (`Previous chapter` / `Next chapter`)
2. Kicker (`Course · Part N · Chapter XX`) + `<h1>` Title (no redundant `<p class="chapter-subtitle">` question statement when a blueprint card is present)
3. Chapter banner SVG (`assets/banners/<stem>.svg`)
4. **Obsidian-style minimalist interactive left-to-right SVG chapter flowchart tree** (`.chapter-topic-map.is-obsidian`) — hover/focus spotlights ancestor-to-descendant path, click scrolls smoothly, zero black focus outline, print falls back to static HTML list
5. **Tight Chapter Opening**: 1–2 crisp paragraphs (**60–110 words total**) bridging cleanly from the previous concept into this chapter's motivation
6. Hairline Chapter Objective Card (`.qp-ch-obj`)
7. Collapsible `In this chapter` TOC + collapsible `Reading guide`

### Section & Subsection Rhythm (4-Beat Pattern)
1. **Section Lead-In (`.qp-intuition`):** Every major section opens with a single 1–2 sentence serif intuition statement (**20–38 words**) stating *why this section exists*.
2. **Visual Contrast (`.qp-contrast` / `.qp-contrast-card`):** Use clean two-column comparison cards for key dichotomies (e.g., classical vs. quantum, dirty vs. clean oracle, product vs. entangled) rather than dense comparative paragraphs.
3. **Interactive Visual / Explicit Derivation:** Pair intuition with an interactive SVG diagram (or clean static figure) and explicit multiline MathJax derivations (`\begin{aligned}...\end{aligned}`) where algebraic precision matters. Tuck secondary or advanced derivations into collapsible `<details class="qp-deep">`.
4. **Principle / Takeaway (`.principle` or `.qp-takeaway`):** Anchor the key insight with a hairline left-accented callout or top/bottom-ruled takeaway line.

### Typography & Spacing Standards
- **Reading measure:** `max-width: 66ch–68ch` on prose paragraphs, lists, and callouts.
- **Line height:** `1.74–1.76` on body prose; `1.60–1.64` on serif `.qp-intuition` lead-ins.
- **Section dividers:** Hairline `1px solid` top border with generous `2.8rem–3.1rem` top margin between major sections; subtle dashed `1px` hairline between subsections.
- **Concept asides:** Margin `concept-aside` labels must be deduplicated across the entire chapter and never truncated mid-phrase (`concept_asides.py`).
- **Dark mode:** Every custom surface, border, SVG stroke, callout, and badge must explicitly support `html[data-theme="dark"]` using CSS variables with safe fallbacks (`var(--surface, #f7f9fa)`, `var(--line, #dce3ea)`, `var(--ink, #272c30)`, etc.).

---

## 5. Strict MathJax & LaTeX Rules

**Mandatory rule: Every mathematical expression—in prose, equations, buttons, readouts, and inside SVG diagrams—must be rendered with MathJax.** Never use plain-text or Unicode math (`|0>`, `θ`, `√N`, `α²`) inside SVG `<text>` elements when MathJax SVG (`svgMath`) or `\(...\)` can render it.

### Loaded MathJax Configuration (`../../assets/mathjax-config.js`)
- Delimiters: inline `\(...\)`, display `\[...\]`.
- Packages: **ONLY** `['base', 'ams', 'newcommand', 'configmacros']`.
- Custom macros:
  - `\ket{x}` → `\lvert x\rangle`
  - `\bra{x}` → `\langle x\rvert`
  - `\braket{a}{b}` → `\langle a\vert b\rangle` (**TWO arguments**, NEVER `\braket{a|b}`!)
  - `\ketbra{a}{b}` → `\lvert a\rangle\!\langle b\rvert` (**TWO arguments**)
  - `\tr` → `\operatorname{tr}`
  - `\NP`, `\BPP`, `\BQP` → `\mathsf{NP}`, `\mathsf{BPP}`, `\mathsf{BQP}`

### Forbidden / Error-Prone TeX Patterns (Enforced by `tests/test_mathjax_tex.py`)
1. **Never use `\boldsymbol`** (not loaded in `mathjax-config.js`). Use `\vec{...}` or `\mathbf{...}` instead.
2. **Never use 1-argument `\braket{a|b}`**. Always write `\braket{a}{b}`.
3. **Never write raw `<` inside TeX in HTML manuscripts** — escape it as `&lt;` (e.g., `x &lt; 1`). Never put HTML entities (`&lt;`) inside JSON files that `build.py` passes through `esc()`.
4. **Never write unescaped backslashes in Python/JSON strings** — `\frac`, `\bra`, `\braket`, `\bmod`, `\begin`, `\theta`, `\times`, `\neq` become ASCII control characters (`\f` = `0x0c`, `\b` = `0x08`, `\t`, `\n`) and trigger MathJax `"Math input error"` (`Cannot read properties of null (reading '4')`). Always double-escape (`\\frac`) in JSON/JS or use raw strings in Python.
5. **Re-typeset dynamic DOM content:** Whenever JavaScript updates a practice prompt, choice buttons, or readout with `\(...\)`, call `MathJax.typesetPromise([nodes])`.

---

## 6. Interactive Figures & SVG Design Standards

1. **Harmonized scholarly palette** (light & dark compatible):
   - Primary blue `#246593`, Teal `#2b6e6d`, Violet `#6b4c9a`, Emerald `#2f7a5a`, Amber `#a64d26`, Coral `#b43b4e`, Indigo `#3f5185`.
   - Use soft translucent fills (`fill-opacity: 0.04–0.16`) and crisp `1.5–2.6px` strokes.
2. **Legibility & layout:**
   - Minimum SVG text size: `11.5px` (never microscopic `9px` labels; `10.5px` only for dense axis tick numbers).
   - Generous vertical and horizontal padding so nodes, arrows, and MathJax labels never overlap or clip.
   - Standard viewBox width `720` with responsive `width="100%"` scaling inside `.qa-demo-stage` or `.drawing-scroll`.
3. **Clean focus & click ergonomics:**
   - Remove default thick browser black focus rectangles on clicked SVG interactive nodes (`outline: none` on `.qa-clickable:focus`, `.qp-graph-node:focus`), using subtle stroke/fill/scale highlights instead.
   - Keep `aria-pressed` synced on every toggle button and `role="status" aria-live="polite"` on readouts.
   - Respect `@media (prefers-reduced-motion: reduce)` for all animations.
4. **Meaningful static/print fallback:**
   - Every figure must include an informative `<figcaption>` and `aria-label` so it remains understandable in print or without JavaScript.

---

## 7. Randomized Practice Drills & Assessment

Every chapter should combine three layers of practice:
1. **Subsection Problems (`<ol class="problems">`):** 3 short problems per subsection moving from *check → apply → expose limit/misconception*, with folded worked solutions.
2. **Interactive Randomized Practice Drill (`data-demo="chN-practice"`):**
   - At least one randomized generator per chapter with:
     - Topic mode selector (`Mixed` + 2–3 focused subtopics)
     - Live score tracker (`Score: C / T`)
     - Shuffled multiple-choice buttons rendered in MathJax
     - Instant green/red feedback (`is-correct` / `is-wrong`) + concise worked MathJax explanation in the readout
     - `New problem →` button for infinite fresh instances
3. **End-of-Chapter Exercises (`exercises.json` / `learning.json`):** Progressive hints (`Hint 1`, `Hint 2`), full worked solutions, and direct `#topic-...` review links—explicitly including **Misconception / Audit** and **Extension** problems.

---

## 8. Cross-Course Bridges & Consistency

- **Theory ↔ Code ↔ Hardware:** Link matching chapters across courses via subtle `.qa-qiskit-bridge` companion links inside chapter objective cards (e.g., *Quantum Algorithms* Ch. `02`/`03`/`04` → *Quantum Programming* Ch. `08`/`10`–`11`/`09`).
- **Unique `book_key`:** Every course in `build.py` must set a unique `book_key` so browser `localStorage` reading position and text-size preferences never collide across courses.
- **No duplicate objective cards:** `course_builder.py` injects `.qp-ch-obj` automatically from `content/objectives.json` only when the manuscript does not already contain `qp-ch-obj`.

---

## 9. Build, Testing & Pre-Push Maintenance Workflow

Before committing or pushing any change, run and verify every gate:

1. **Sync outlines after any heading/chapter edit:**
   ```sh
   python3 course_outline.py sync <course>
   ```
   *(For `programming`, `python3 programming/notebook_pages.py` runs this automatically.)*
2. **Check JavaScript syntax** after editing any `.js` asset:
   ```sh
   node --check <course>/assets/<script>.js
   ```
3. **Rebuild affected course(s) and root catalogue:**
   ```sh
   python3 build_all.py --course <course>
   ```
4. **Run automated structural, mathematical, and TeX checks:**
   ```sh
   python3 checks/check_courses.py
   python3 -m unittest discover -s tests
   python3 checks/check_mathematics.py
   ```
   - `tests/test_course_outline.py` enforces 100% alignment between `outline.md`, chapter headings, and Quantum Map `places.json`.
   - `tests/test_mathjax_tex.py` enforces zero corrupted JSON control chars (`\b`, `\f`), zero `\boldsymbol`, and zero 1-arg `\braket{a|b}` across all courses.
5. **Verify rendered MathJax in headless Chrome** whenever adding new TeX, JSON exercises, or interactive SVG demos:
   - Confirm `data-mjx-error` count = `0` and `"Math input error"` count = `0` on every modified page.
6. **Pre-push gate:**
   - Ensure `.git/hooks/pre-push -> ../../checks/check_push.sh` is active (or run `sh checks/check_push.sh` manually). Never bypass it with `--no-verify`.

---

## 10. Per-Course Modernization Checklist

When upgrading any course to this standard, verify every item:
- [ ] `content/objectives.json` created (3–6 color-coded Parts matching `chapters.json` 1-to-1, Bloom's levels, concrete *"Try it"* deliverables)
- [ ] `build.py` configured with `landing_map` parts + conceptual `links`, unique `book_key`, and updated `courses.json` entry (including accurate prerequisite links)
- [ ] Chapter openings tightened (~60–110 words) and section lead-ins set as concise `.qp-intuition` statements (~20–38 words) with zero forward chapter-number references
- [ ] Minimalist reading CSS + Obsidian-style interactive chapter flowchart tree enabled with dark-mode support
- [ ] At least 1 randomized MathJax practice drill per chapter (plus flagship interactive visualizers on conceptually central topics)
- [ ] `course_outline.py sync <course>` run with all `{place-id}` tags preserved
- [ ] Zero MathJax errors verified in headless Chrome; `check_courses.py`, `unittest`, and `check_push.sh` all passing

---

## 11. The Continuous Improvement Engine (Never-Stopping Ratchets)

Sections 1–10 define the **structural floor** (compliance). Compliance alone stops improving once checkboxes are ticked and risks converging to a safe, repetitive template. To make every course improve **indefinitely across iterations**, every revision pass must apply three asymmetric ratchets:

### Ratchet 1 · Text Minimality (*Subtract Until Meaning Breaks*)
- **The 20% Compression Test:** On every revision of a subsection, attempt to cut 20–30% of the words without losing a single mathematical condition or physical insight. Keep every cut that sharpens clarity.
- **Zero-Redundancy Rule:** Never describe in prose what an adjacent equation, table, or interactive diagram already shows directly. Prose exists only to state *why*, *what fails*, or *what changes*.
- **Kill Throat-Clearing:** Delete meta-narration (*"In this section we will see that..."*, *"It is important to note that..."*, *"As we learned earlier..."*). Start every paragraph with the active claim.
- **Promote Text into Structure:** Whenever a paragraph compares two things, convert it into a `.qp-contrast` card; whenever it lists 3+ conditional cases, convert it into a compact table or interactive toggle; whenever an algebraic derivation is secondary, tuck it into `details.qp-deep`.

### Ratchet 2 · Visual & Conceptual Insight Maximality (The L0 → L3 Ladder)
Every figure and interactive demo is graded on a 4-level **Insight Ladder**. Each iteration should upgrade the weakest visual in a chapter by at least one level:
- **Level 0 (Decorative):** Static illustration that merely restates a label or box diagram. *(Target for replacement.)*
- **Level 1 (Structural):** Clean static figure showing exact geometry, circuit wiring, or mathematical relationships.
- **Level 2 (Manipulable):** Interactive parameter-scrubbing explorer where changing $N, r, \theta, t, \alpha, d$ updates both the visual geometry and the exact MathJax formula live.
- **Level 3 (Causal / Failure-Mode Lab):** Interactive experiment where the learner can **intentionally break an assumption** (omit uncomputation, overshoot $\pi/2$, violate $\alpha \ge \|A\|$, remove anharmonicity, violate no-signaling) and watch the exact mathematical mechanism collapse in real time.

### Ratchet 3 · Innovative Expression of Core Concepts (*Anti-Cliché Protocol*)
Standard textbooks recycle the same linear derivations and metaphors. Every iteration should challenge conventional framing using three tests:
1. **The "Second-Reader Aha!" Test:** *Would someone who has already read a standard textbook still gain a fresh geometric, operational, or structural insight from this explanation?* If not, rethink the framing.
2. **Multi-Lens Representation:** Express every core concept through at least **two orthogonal lenses**—for example:
   - *Algebraic* (equation / spectrum) + *Geometric* (rotation / projection / polytope)
   - *Operational* (game / protocol / resource ledger) + *Foil* (what breaks if one axiom is dropped)
3. **Invariant-First Exposition:** Instead of walking chronologically through algebra until a result pops out, reveal the **conserved quantity, symmetry, or obstruction** first (e.g., *norm preservation*, *parity*, *spectral gap*, *orthogonality of $H^{\otimes n}$*), so the derivation feels inevitable rather than magical.

### The Iterative Refinement Loop (How Each Pass Runs)
Never polish an entire course uniformly. Every maintenance iteration follows a strict 4-step gradient:
1. **Audit & Rank:** Identify the **3 weakest subsections** in the course (highest word-to-insight ratio, lowest Visual Ladder level, or most conventional framing).
2. **Compress & Reframe:** Apply Ratchet 1 (cut filler), Ratchet 2 (upgrade one visual by $\ge 1$ level toward L3), and Ratchet 3 (introduce a sharper lens, foil, or causal counterexample).
3. **Upgrade Assessment:** Replace at least one passive calculation problem with a randomized drill variant or an **"Audit & Falsify"** problem that tests judgment.
4. **Verify & Lock:** Run `course_outline.py sync`, `build_all.py`, `check_courses.py`, `unittest`, and headless Chrome MathJax verification—ensuring every iteration moves strictly uphill with zero regressions.

