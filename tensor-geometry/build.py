#!/usr/bin/env python3
"""Build the Tensor Geometry and Entanglement course."""
from dataclasses import replace
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from asset_versions import version_pages
from course_builder import METHOD_GUIDE, Course, build, shell
from course_explore import build_explore
from geometry_figures import comparison, draw_figures

COURSE_TITLE = 'Tensor Geometry and Entanglement'
COURSE_SUBTITLE = 'Euclidean and arithmetic tensor geometry'
COURSE_ABOUT = (
    comparison(cover=True)
    + r'This course develops <em>Euclidean and arithmetic tensor geometry</em>—a new mathematical framework that assigns tensors geometric <em>prices</em> that local linear maps can never increase—and applies it to multipartite quantum entanglement. '
    r'In the three diagrams above, three tensor factors sit at the corners of a unit equilateral triangle: a single edge is a pairwise wire (quantum reading: one EPR pair) of price \(1\), a shaded triangle is a three-way shared bit (one GHZ bit) of price \(\tfrac32\), and three independent edges form the matrix-multiplication tensor (three EPR pairs) of price \(3\). '
    r'Comparing these prices bounds how many copies of one tensor are needed to build another. The course builds the tensor theory from scratch, derives where these geometric prices come from, and examines how much of them survives approximate conversions.'
)
COURSE_PREREQUISITES = 'Start with bases, linear maps, matrix rank and determinants. Cut-width averaging uses a definite integral; quantum functionals use reduced density matrices (introduced in <a href="../information/index.html">Quantum Information</a>); arithmetic tensor geometry develops the number theory it uses.'
COURSE_EXTRA = (
    r'<p><strong>Reading path.</strong> Part 1 develops tensors, local linear restrictions, and asymptotic conversion rates, interpreting them as local transformations of entangled states. '
    r'Part 2 builds Strassen’s asymptotic spectrum, tests <a href="05-cuts-widths.html">cut-width averaging</a>, and derives <a href="06-euclidean-prices.html">Euclidean triangle prices</a>. '
    r'Part 3 compares those prices with quantum functionals, follows <a href="08-arithmetic.html">arithmetic two-error bounds</a>, and returns to multipartite entanglement conversion rates.</p>'
    r'<p><strong>Sources and status.</strong> The course distinguishes its own derivations, cited results and claims from OpenAI’s unreviewed manuscripts. '
    '<a href="https://github.com/openai/math/blob/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf">Euclidean geometry in the asymptotic spectrum of tensors</a>, '
    '<a href="https://github.com/openai/math/blob/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf">The matrix multiplication exponent is nine fourths</a>, and '
    '<a href="https://github.com/openai/math/blob/main/preprints/Arithmetic-tensor-geometry-December-11-2026/paper.pdf">Arithmetic tensor geometry</a>. '
    'The <a href="../../news/articles/matrix-multiplication-exponent-nine-fourths/index.html">news article on matrix multiplication</a> discusses the separate claim about the exponent.</p>'
    r'<p>All logarithms use base two. We keep tensors unnormalized until interpreting them as quantum states. The <a href="explore.html">map and slides</a> follow the same examples.</p>'
)

COURSE = Course(book_key='tg',
    root=ROOT,
    title=COURSE_TITLE,
    tagline='Euclidean and arithmetic tensor geometry',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='The new Euclidean and arithmetic geometry of tensors and its application to multipartite entanglement: diagonal tensors as GHZ states, wires as EPR pairs, prices as bounds on entanglement conversion.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="explore.html">Map and slides</a><a href="../information-theory/index.html">Quantum Information Theory</a><a href="../information/index.html">Quantum Information</a></nav>',
    search_example='wire, restriction, or border rank',
    guide=METHOD_GUIDE,
    styles=('assets/tensors.css',),
    scripts=('assets/tensors.js', 'assets/tg-labs.js'),
    landing_map=dict(
        colour='--topic-information',
        actions=[('Map and slides', 'explore.html')],
        parts=[
            dict(
                id='tensors-copies',
                title='Part 1 · Tensors, Restrictions & Many Copies',
                colour='--blue',
                chapters=['01-shared-labels', '02-local-maps', '03-many-copies'],
            ),
            dict(
                id='spectrum-euclidean',
                title='Part 2 · Spectral Points & Euclidean Prices',
                colour='--violet',
                chapters=['04-asymptotic-spectrum', '05-cuts-widths', '06-euclidean-prices'],
            ),
            dict(
                id='quantum-arithmetic',
                title='Part 3 · Quantum Functionals, Arithmetic & Entanglement',
                colour='--warm',
                chapters=['07-quantum-functionals', '08-arithmetic', '09-entanglement-transformations'],
            ),
        ],
        links=[
            ('01-shared-labels', '06-euclidean-prices'),
            ('02-local-maps', '04-asymptotic-spectrum'),
            ('03-many-copies', '09-entanglement-transformations'),
            ('04-asymptotic-spectrum', '07-quantum-functionals'),
            ('05-cuts-widths', '08-arithmetic'),
            ('06-euclidean-prices', '08-arithmetic'),
            ('06-euclidean-prices', '09-entanglement-transformations'),
        ],
    ),
)



def write_explore(body):
    page = replace(COURSE, styles=COURSE.styles + ('../shared/explore.css',), scripts=COURSE.scripts + ('../shared/explore.js',))
    page.chapters = CHAPTERS  # navigation() reads the manifest that build() attaches
    (ROOT / 'explore.html').write_text(shell(page, 'explore', 'Map and slides', body))
    version_pages(ROOT)


CHAPTERS = json.loads((ROOT / 'chapters.json').read_text())

if __name__ == '__main__':
    build(COURSE, prepare_manuscript=draw_figures)
    build_explore(ROOT, COURSE_TITLE, CHAPTERS, [], write_explore, prepare=draw_figures)
