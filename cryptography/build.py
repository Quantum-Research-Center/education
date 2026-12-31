#!/usr/bin/env python3
"""Build the Quantum Cryptography course."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import METHOD_GUIDE, Course, build

COURSE_TITLE = 'Quantum Cryptography'
COURSE_SUBTITLE = 'From quantum signals to secret keys'
COURSE_ABOUT = 'Alice and Bob want a shared secret even when Eve controls their communication channel. Learn what quantum mechanics contributes, how a protocol turns observations into a security bound, and where implementation assumptions enter.'
COURSE_PREREQUISITES = 'Complete <a href="../information/index.html">Quantum Information</a> or bring equivalent knowledge of qubits, measurement, tensor products, and elementary probability. Density operators and binary entropy are reviewed as needed. No prior cryptography course is required.'
COURSE_EXTRA = '<p>This six-chapter course develops security definitions, quantum attacks, entanglement-based proof ideas, reconciliation, extraction, optical implementations, and cryptographic limitations through 54 linked subsections. Each chapter pairs interactive causal labs and randomized practice drills with mathematical derivations, worked calculations, and ten exercises with hints and reasoned solutions.</p><p><strong>Suggested pace:</strong> twelve study sessions, two per chapter—first deriving the equations and testing the interactive labs, then solving the problems and reproducing the numerical budgets. Part 1 builds the protocol and security definitions; Part 2 builds the entanglement proof and key extraction; Part 3 tests physical device assumptions and explores tasks beyond QKD.</p><p>All logarithms are base two unless marked ln. Bits are column vectors over the binary field when used with parity matrices. Quantum systems are ordered Alice, Bob, then Eve unless stated otherwise. Trace distance includes the factor one half. Examples specify whether a result is derived, a theorem is invoked, or a numerical model is assumed.</p><p><a href="examples/bb84_lab.py">Download the Python laboratory</a> to simulate BB84 attacks, inspect sampling bounds, reconcile short strings, apply Toeplitz hashes, and calculate decoy yields and key budgets (standard library only), paired with the <a href="tools/check_examples.py">verification companion</a>. See also the <a href="03-entanglement.html#rate-explorer">interactive rate explorer</a> and the <a href="06-beyond-qkd.html#section-6-3">final project rubric</a>.</p>'

COURSE = Course(
    root=ROOT,
    title=COURSE_TITLE,
    tagline='From quantum signals to secret keys',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='Quantum cryptography: BB84, entanglement, security definitions, privacy amplification, practical devices, and cryptographic limits.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../information-theory/index.html">Quantum Information Theory</a><a href="../foundations/index.html">Quantum Foundations</a></nav>',
    search_example='BB84, entropy, or decoy states',
    guide=METHOD_GUIDE,
    credit='Quantum Research Center',
    styles=('../shared/minimal-reader.css', 'assets/course.css'),
    scripts=('assets/explorer.js', 'assets/crypto-labs.js'),
    landing_map=dict(
        parts=[
            dict(
                id='protocol-foundations',
                title='Part 1 · Protocols & Signals',
                colour='--blue',
                chapters=['01-security-foundations', '02-bb84'],
            ),
            dict(
                id='security-extraction',
                title='Part 2 · Security Proofs & Key Extraction',
                colour='--violet',
                chapters=['03-entanglement', '04-key-extraction'],
            ),
            dict(
                id='devices-beyond',
                title='Part 3 · Practical Devices & Beyond QKD',
                colour='--warm',
                chapters=['05-practical-devices', '06-beyond-qkd'],
            ),
        ],
        links=[
            ('01-security-foundations', '03-entanglement'),
            ('01-security-foundations', '04-key-extraction'),
            ('01-security-foundations', '06-beyond-qkd'),
            ('02-bb84', '04-key-extraction'),
            ('02-bb84', '05-practical-devices'),
            ('03-entanglement', '05-practical-devices'),
            ('03-entanglement', '06-beyond-qkd'),
        ],
    ),
)

if __name__ == '__main__':
    build(COURSE)
