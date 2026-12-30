#!/usr/bin/env python3
"""Build the Quantum Mechanics, Consciousness, and Intelligence course."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import METHOD_GUIDE, Course, build

COURSE_TITLE = 'Quantum Mechanics, Consciousness, and Intelligence'
COURSE_SUBTITLE = 'Four parts from decoherence and thermodynamic memory to physical intelligence, consciousness, and quantum agents'
COURSE_ABOUT = 'Ten chapters organized into four parts: Physical Records, Decoherence & Memory, Physical Intelligence & Quantum Observers, Consciousness Under Quantum Constraints, and Substrates, AI & Quantum Agents. Every chapter pairs explicit equations and physical bounds with worked checks and reasoned exercises.'
COURSE_PREREQUISITES = 'Complete <a href="../foundations/index.html">Quantum Foundations</a> and <a href="../interpretations/index.html">Interpretations of Quantum Mechanics</a>, or bring equivalent knowledge of density operators, tensor products, partial traces, decoherence, and projective/POVM measurement. <a href="../information-theory/index.html">Quantum Information Theory</a> is helpful for entropy and channel bounds.'
COURSE_EXTRA = '<p>Part 1 (Chapters 1–3) builds records, decoherence, and Landauer memory; Part 2 (Chapters 4–6) formalizes physical intelligence, quantum learning bounds, and self-referential observers; Part 3 (Chapters 7–9) separates intelligence from consciousness, audits biological/collapse constraints, and defines a conscious quantum subsystem; and Part 4 (Chapter 10) compares biological brains, classical AI, and engineered quantum agents.</p><p>Each chapter includes worked checks, exercises with hints and reasoned solutions, a summary, and primary-source readings. Explanations stay conversational while tying every claim to explicit equations, operational assumptions, and physical bounds.</p><p>Conventions: finite-dimensional examples use normalized kets and left-to-right tensor order; \\(\\ket{\\pm}=(\\ket{0}\\pm\\ket{1})/\\sqrt{2}\\); \\(X, Y, Z\\) denote the Pauli operators; \\(\\operatorname{Tr}\\) denotes the trace; logarithms in entropy are base 2 for bits or natural when noted alongside \\(k_B T\\).</p><p>Read with an assumption ledger: separate what follows from unitary quantum mechanics and thermodynamics from what is a proposed definition or an empirical hypothesis about biological or engineered substrates.</p>'

COURSE = Course(book_key='consciousness',
    root=ROOT,
    title=COURSE_TITLE,
    tagline='Four parts from physical records to conscious quantum agents',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='Quantum Mechanics, Consciousness, and Intelligence: a 10-chapter, four-part course defining intelligence and consciousness strictly compatible with unitarity, decoherence, and thermodynamics.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../interpretations/index.html">Interpretations of Quantum Mechanics</a><a href="../information-theory/index.html">Quantum Information Theory</a><a href="../foundations/index.html">Quantum Foundations</a></nav>',
    search_example='decoherence, Landauer, intelligence, or consciousness',
    guide=METHOD_GUIDE,
    styles=('assets/consciousness.css',),
    scripts=('assets/consciousness.js',),
    landing_map=dict(
        parts=[
            dict(
                id='records-memory',
                title='Part 1 · Physical Records, Decoherence & Memory',
                colour='--blue',
                chapters=['01-observer-gap', '02-subsystems-decoherence', '03-memory-entropy'],
            ),
            dict(
                id='intelligence-observers',
                title='Part 2 · Physical Intelligence & Quantum Observers',
                colour='--violet',
                chapters=['04-defining-intelligence', '05-quantum-limits-intelligence', '06-quantum-observers'],
            ),
            dict(
                id='consciousness-constraints',
                title='Part 3 · Consciousness Under Quantum Constraints',
                colour='--topic-information',
                chapters=['07-intelligence-vs-consciousness', '08-quantum-constraints-consciousness', '09-defining-consciousness'],
            ),
            dict(
                id='substrates-agents',
                title='Part 4 · Substrates, AI & Quantum Agents',
                colour='--section-heading',
                chapters=['10-minds-machines-quantum-agents'],
            ),
        ],
        links=[
            ('02-subsystems-decoherence', '08-quantum-constraints-consciousness'),
            ('03-memory-entropy', '04-defining-intelligence'),
            ('04-defining-intelligence', '07-intelligence-vs-consciousness'),
            ('06-quantum-observers', '09-defining-consciousness'),
            ('09-defining-consciousness', '10-minds-machines-quantum-agents'),
        ],
    ),
)

if __name__ == '__main__':
    build(COURSE)
