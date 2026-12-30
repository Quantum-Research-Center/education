#!/usr/bin/env python3
"""Build the Foundations of Quantum Mechanics course."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import FOIL_GUIDE, Course, build

COURSE_TITLE = 'Quantum Foundations'
COURSE_SUBTITLE = 'Four parts from operational principles and foils to Hilbert space, contextuality, entanglement, and open systems'
COURSE_ABOUT = 'Seventeen chapters organized into four parts: The Operational Framework, Principles & Reconstruction of Quantum Theory, Structure, Contextuality & Open Systems, and Infinite Dimensions & Critical Review. Every principle is paired with a foil theory that breaks it, so you can see exactly what each assumption rules out.'
COURSE_PREREQUISITES = 'Continues <a href="../qubit-mechanics/index.html">Qubit Mechanics</a>, or comfort with vectors, matrices, and probability at the level of a first university course. Complex numbers, density matrices, and Hilbert space are constructed when the argument needs them.'
COURSE_EXTRA = '<p>The course works in finite dimensions, where every step can be stated precisely. Chapter 16 explains what changes for position and momentum, which need infinite-dimensional spaces. Part 1 (Chapters 1–4) sets up the operational space of theories, Part 2 (Chapters 5–9) introduces the principles and derives the formalism, Part 3 (Chapters 10–15) develops its structural consequences, and Part 4 (Chapters 16–17) treats infinite dimensions and audits what was assumed.</p><p>Experiments such as Stern–Gerlach appear as illustrations and tests of principles, never as their justification: a finite table of outcomes is consistent with many theories. Where a derivation rests on a theorem whose full proof lies beyond the course, the text states it, says what it assumes, and cites the source.</p>'

COURSE_EXTRA += '<p><strong>Continue the advanced sequence:</strong> <a href="../information-theory/index.html">Quantum Information Theory</a> develops distinguishability, entropy inequalities, communication limits, and recovery. Take the introductory Quantum Information course first if entropy and information-processing protocols are new to you.</p>'

COURSE = Course(book_key='qf',
    root=ROOT,
    title=COURSE_TITLE,
    tagline='Four parts from operational principles to quantum theory',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='Quantum Foundations: a 17-chapter, four-part course deriving quantum theory from physical principles and foils, by Mithilesh Kumar.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../qubit-mechanics/index.html">Qubit Mechanics</a><a href="../information/index.html">Quantum Information</a><a href="../computing/index.html">Quantum Computing</a></nav>',
    search_example='local tomography, Bloch ball, or Gleason',
    guide=FOIL_GUIDE,
    styles=('assets/foundations.css',),
    scripts=('assets/foundations.js',),
    landing_map=dict(
        parts=[
            dict(
                id='operational-framework',
                title='Part 1 · The Operational Framework',
                colour='--blue',
                chapters=['01-physical-theories', '02-states', '03-effects', '04-composition'],
            ),
            dict(
                id='reconstruction',
                title='Part 2 · Principles & Reconstruction of Quantum Theory',
                colour='--violet',
                chapters=['05-classical-theory', '06-continuous-reversibility', '07-the-qubit', '08-larger-systems', '09-symmetry-and-dynamics'],
            ),
            dict(
                id='consequences',
                title='Part 3 · Structure, Contextuality & Open Systems',
                colour='--topic-information',
                chapters=['10-observables', '11-state-update', '12-contextuality', '13-entanglement', '14-identical-particles', '15-open-systems'],
            ),
            dict(
                id='limits-review',
                title='Part 4 · Infinite Dimensions & Critical Review',
                colour='--section-heading',
                chapters=['16-infinite-dimensions', '17-assumptions-and-alternatives'],
            ),
        ],
        links=[
            ('04-composition', '13-entanglement'),
            ('07-the-qubit', '08-larger-systems'),
            ('08-larger-systems', '12-contextuality'),
            ('09-symmetry-and-dynamics', '16-infinite-dimensions'),
            ('11-state-update', '15-open-systems'),
            ('15-open-systems', '17-assumptions-and-alternatives'),
        ],
    ),
)

if __name__ == '__main__':
    build(COURSE)
