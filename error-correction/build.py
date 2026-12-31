#!/usr/bin/env python3
"""Build the Quantum Error Correction course."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import METHOD_GUIDE, Course, build
sys.path.insert(0, str(ROOT / "tools"))
from make_circuits import main as make_circuits

COURSE_TITLE = 'Quantum Error Correction'
COURSE_SUBTITLE = 'How to protect an unknown state and compute when operations can fail'
COURSE_ABOUT = 'You have stored an unknown qubit. An interaction with its environment may have changed it. How could you discover what went wrong without discovering the state you wanted to preserve? Starting with this question, we construct quantum codes, extract error syndromes, build logical operations, and account for the resources needed to make a computation reliable.'
COURSE_PREREQUISITES = 'Complete <a href="../information-theory/index.html">Quantum Information Theory</a> and the basic <a href="../computing/index.html">Quantum Computing</a> course, or bring equivalent knowledge of states, channels, reference systems, Pauli operators, and elementary circuits. Binary linear algebra and classical codes are developed as needed. Hardware knowledge is helpful but not required.'
COURSE_EXTRA = '<p>The ten chapters form a cumulative four-part argument: Recovery Foundations establish what recovery must preserve; Stabilizer &amp; CSS Codes construct and analyze algebraic codes; Decoding &amp; Surface Codes turn noisy syndromes into local geometric codes; and Fault Tolerance &amp; Resources confront faulty recovery, universal logical gates, and full hardware budgets.</p><p>Work through the small cases and interactive causal labs before reading the general statement. Each chapter includes three worked checks, randomized audit drills, and ten exercises with hints and reasoned solutions. Deep no-go and threshold theorems are stated with scope and references; numerical models are labeled as models.</p><p>Conventions: qubits are ordered left to right; Pauli subscripts label physical positions; binary arithmetic is modulo two; stabilizer syndromes use 0 for eigenvalue +1 and 1 for −1. Code parameters are [[n,k,d]]. Gate conjugations use UPU†, and fidelity means squared fidelity. Unless specified otherwise, syndrome measurements and recovery are ideal prior to fault-tolerant circuit analysis.</p><p>Reference reading: <a href="https://arxiv.org/abs/0904.2557">Daniel Gottesman, An Introduction to Quantum Error Correction and Fault-Tolerant Quantum Computation</a>, and <a href="https://arxiv.org/abs/1302.3428">Barbara Terhal, Quantum Error Correction for Quantum Memories</a>. The resource-estimation capstone links a reproducible numerical verifier and project rubric.</p>'

COURSE = Course(book_key='qec',
    root=ROOT,
    title=COURSE_TITLE,
    tagline='Protecting information and computation',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='Quantum error correction and fault-tolerant computing: codes, syndromes, decoding, logical gates, and resource estimates.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../information-theory/index.html">Quantum Information Theory</a><a href="../computing/index.html">Quantum Computing</a></nav>',
    search_example='stabilizer, syndrome, or threshold',
    guide=METHOD_GUIDE,
    styles=('../shared/minimal-reader.css',),
    scripts=('assets/qec-labs.js',),
    landing_map=dict(
        parts=[
            dict(
                id='foundations',
                title='Part 1 · Recovery Foundations',
                colour='--blue',
                chapters=['01-protecting-a-qubit', '02-correctable-errors'],
            ),
            dict(
                id='codes-stabilizers',
                title='Part 2 · Stabilizer & CSS Codes',
                colour='--violet',
                chapters=['03-stabilizer-codes', '04-css-codes', '05-logical-operators'],
            ),
            dict(
                id='decoding-surface',
                title='Part 3 · Decoding & Surface Codes',
                colour='--topic-information',
                chapters=['06-syndromes-and-decoding', '07-surface-codes'],
            ),
            dict(
                id='fault-tolerance',
                title='Part 4 · Fault Tolerance & Resources',
                colour='--warm',
                chapters=['08-fault-tolerant-operations', '09-universal-logical-computation', '10-thresholds-and-resources'],
            ),
        ],
        links=[
            ('02-correctable-errors', '05-logical-operators'),
            ('03-stabilizer-codes', '06-syndromes-and-decoding'),
            ('04-css-codes', '07-surface-codes'),
            ('04-css-codes', '08-fault-tolerant-operations'),
            ('05-logical-operators', '07-surface-codes'),
            ('06-syndromes-and-decoding', '08-fault-tolerant-operations'),
            ('07-surface-codes', '09-universal-logical-computation'),
            ('07-surface-codes', '10-thresholds-and-resources'),
        ],
    ),
    prepare=make_circuits,
)

if __name__ == '__main__':
    build(COURSE)
