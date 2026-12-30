#!/usr/bin/env python3
"""Build the Interpretations of Quantum Mechanics course."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import METHOD_GUIDE, Course, build
sys.path.insert(0, str(ROOT / "tools"))
from make_circuits import main as make_circuits

COURSE_TITLE = 'Interpretations of Quantum Mechanics'
COURSE_SUBTITLE = 'Four parts from the measurement problem and constraints to competing accounts, ontology, and quantum observers'
COURSE_ABOUT = 'Ten chapters organized into four parts: The Problem & Mathematical Constraints, Unitary, Operational & Histories Accounts, Hidden Variables, Collapse & Relational Views, and Ontology, Quantum Observers & Synthesis. Every chapter pairs shared mathematical benchmarks and explicit assumption ledgers with worked checks and solved exercises.'
COURSE_PREREQUISITES = 'Complete <a href="../foundations/index.html">Quantum Foundations</a>, or bring equivalent knowledge of state vectors, density operators, tensor products, projective measurement, and probability. <a href="../information-theory/index.html">Quantum Information Theory</a> is useful preparation for channels and distinguishability, but is not required throughout. Chapter 6 also uses elementary gradients and continuity equations.'
COURSE_EXTRA = '<p>Part 1 (Chapters 1–3) develops the measurement problem, decoherence, and Bell/contextuality constraints; Part 2 (Chapters 4–5) examines operational accounts, consistent histories, and Everett; Part 3 (Chapters 6–8) analyzes Bohmian mechanics, objective collapse, relational quantum mechanics, and QBism; and Part 4 (Chapters 9–10) tests all accounts against the PBR theorem and Wigner’s friend. This is a parallel advanced path after Quantum Foundations; Quantum Error Correction is not a prerequisite.</p><p>Each chapter has three worked checks, ten exercises with hints and reasoned solutions, a summary, and linked primary-source or research-review readings. Explanations are conversational, but claims are tied to equations and explicit assumptions. No interpretation is presented as an experimentally selected winner. Modified collapse dynamics is distinguished from empirically equivalent readings of the usual formalism.</p><p>Conventions: finite-dimensional examples use normalized kets and left-to-right tensor order; |±⟩=(|0⟩±|1⟩)/√2; X, Y, and Z are the usual Pauli matrices; logarithms are natural unless specified. Conditional states require nonzero conditioning probability. Ideal coherent-control thought experiments are distinguished from practical macroscopic experiments. Continuous-variable models state their restricted physical scope.</p><p>Read with an assumption ledger: identify the calculation, the physical postulates, the theorem assumptions, and the interpretive conclusion. The final chapter offers a comparative research practicum.</p>'

COURSE = Course(
    root=ROOT,
    title=COURSE_TITLE,
    tagline='Four parts from the measurement problem to quantum observers',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='Interpretations of Quantum Mechanics: a 10-chapter, four-part course comparing operational, histories, Everettian, Bohmian, collapse, relational, and QBist accounts on shared mathematical benchmarks.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../information-theory/index.html">Quantum Information Theory</a><a href="../foundations/index.html">Quantum Foundations</a></nav>',
    search_example='decoherence, Everett, or contextuality',
    guide=METHOD_GUIDE,
    styles=('assets/interpretations.css',),
    scripts=('assets/interpretations.js',),
    landing_map=dict(
        parts=[
            dict(
                id='problem-constraints',
                title='Part 1 · The Problem & Mathematical Constraints',
                colour='--blue',
                chapters=['01-measurement-problem', '02-decoherence', '03-bell-and-contextuality'],
            ),
            dict(
                id='unitary-histories',
                title='Part 2 · Unitary, Operational & Histories Accounts',
                colour='--violet',
                chapters=['04-operational-and-histories', '05-everett'],
            ),
            dict(
                id='hidden-collapse-relational',
                title='Part 3 · Hidden Variables, Collapse & Relational Views',
                colour='--topic-information',
                chapters=['06-bohmian-mechanics', '07-collapse-models', '08-relational-and-qbism'],
            ),
            dict(
                id='ontology-observers',
                title='Part 4 · Ontology, Quantum Observers & Synthesis',
                colour='--section-heading',
                chapters=['09-quantum-state-ontology', '10-quantum-observers'],
            ),
        ],
        links=[
            ('02-decoherence', '05-everett'),
            ('03-bell-and-contextuality', '06-bohmian-mechanics'),
            ('03-bell-and-contextuality', '09-quantum-state-ontology'),
            ('05-everett', '10-quantum-observers'),
            ('08-relational-and-qbism', '10-quantum-observers'),
        ],
    ),
    prepare=make_circuits,
)

if __name__ == '__main__':
    build(COURSE)
