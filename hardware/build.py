#!/usr/bin/env python3
"""Build the Quantum Hardware course."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import BASIC_GUIDE, Course, build

COURSE_TITLE = 'Quantum Hardware'
COURSE_SUBTITLE = 'Five parts from physical qubits, control, and noise to platforms, protected encodings, and fault-tolerant systems'
COURSE_ABOUT = 'Nineteen chapters organized into five parts: Physical Qubit Foundations, Noise, Calibration & Characterization, Matter & Optical Qubit Platforms, Protected & Encoded Qubits, and Systems, Fault Tolerance & Evaluation. Every platform is examined through the same operational questions and paired with worked examples and solved problems.'
COURSE_PREREQUISITES = 'The <a href="../computing/index.html">Quantum Computing course</a> or equivalent familiarity with qubits, gates, and measurement. Atomic, optical, and circuit physics are introduced through the devices that require them.'
COURSE_EXTRA = '<p>Part 1 (Chapters 1–5) develops physical qubits, control, coupling, and readout; Part 2 (Chapters 6–7) covers decoherence, calibration, and benchmarking; Part 3 (Chapters 8–13) examines superconducting, trapped-ion, neutral-atom, spin, defect, and photonic platforms; Part 4 (Chapters 14–15) treats bosonic and topological encodings; and Part 5 (Chapters 16–19) budgets control infrastructure, processor architecture, fault-tolerant hardware, and comparative evaluation. Numerical examples are illustrative models, not claims about a current commercial processor.</p>'

def check_figures():
    for figure in json.loads((ROOT / 'content/figures.json').read_text()):
        if not (ROOT / 'assets/figures' / f'{figure["name"]}.svg').is_file():
            raise ValueError('Missing figure; regenerate using figures.py: ' + figure['name'])

COURSE = Course(book_key='qh',
    root=ROOT,
    title=COURSE_TITLE,
    tagline='Five parts from physical qubits to fault-tolerant processors',
    subtitle=COURSE_SUBTITLE,
    about=COURSE_ABOUT,
    prerequisites=COURSE_PREREQUISITES,
    extra=COURSE_EXTRA,
    description='Quantum Hardware: a 19-chapter, five-part course covering physical qubits, control, noise, six major platforms, bosonic and topological encodings, infrastructure, and fault-tolerant processor evaluation.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../computing/index.html">Quantum Computing</a><a href="../algorithms/index.html">Quantum Algorithms</a><a href="../programming/index.html">Quantum Programming</a><a href="../information/index.html">Quantum Information</a></nav>',
    search_example='transmon, Rabi, or readout',
    guide=BASIC_GUIDE,
    styles=('assets/hardware.css',),
    scripts=('assets/hardware.js',),
    landing_map=dict(
        parts=[
            dict(
                id='physical-foundations',
                title='Part 1 · Physical Qubit Foundations',
                colour='--blue',
                chapters=['01-physical-quantum-computation', '02-physical-qubits', '03-coherent-control', '04-qubit-interactions', '05-initialization-and-readout'],
            ),
            dict(
                id='noise-calibration',
                title='Part 2 · Noise, Calibration & Characterization',
                colour='--violet',
                chapters=['06-noise-and-decoherence', '07-calibration-and-characterization'],
            ),
            dict(
                id='platforms',
                title='Part 3 · Matter & Optical Qubit Platforms',
                colour='--topic-information',
                chapters=['08-superconducting-circuits', '09-trapped-ions', '10-neutral-atoms', '11-semiconductor-spins', '12-defect-centers', '13-photonic-computation'],
            ),
            dict(
                id='protected-encodings',
                title='Part 4 · Protected & Encoded Qubits',
                colour='--section-heading',
                chapters=['14-bosonic-encodings', '15-topological-approaches'],
            ),
            dict(
                id='systems-ftqc',
                title='Part 5 · Systems, Fault Tolerance & Evaluation',
                colour='--warm',
                chapters=['16-control-infrastructure', '17-processor-architecture', '18-fault-tolerant-hardware', '19-hardware-evaluation'],
            ),
        ],
        links=[
            ('03-coherent-control', '08-superconducting-circuits'),
            ('04-qubit-interactions', '09-trapped-ions'),
            ('06-noise-and-decoherence', '14-bosonic-encodings'),
            ('07-calibration-and-characterization', '19-hardware-evaluation'),
            ('08-superconducting-circuits', '16-control-infrastructure'),
            ('13-photonic-computation', '17-processor-architecture'),
            ('17-processor-architecture', '18-fault-tolerant-hardware'),
        ],
    ),
    prepare=check_figures,
)

if __name__ == '__main__':
    build(COURSE)
