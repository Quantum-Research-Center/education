#!/usr/bin/env python3
"""Build the Quantum Programming with Qiskit course.

Structured into six parts and 22 chapters following content/objectives.json:
Basics -> Ideal Circuits -> Execution -> Hardware Optimization -> Errors -> Projects & Next Steps.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from course_builder import Course, build

COURSE = Course(book_key='qp', search_prompt='Search the course.',
    root=ROOT,
    title='Quantum Programming with Qiskit',
    tagline='From first principles to real hardware',
    subtitle='Six parts from qubit basics and ideal circuits to execution, optimization, noise, and capstone projects',
    about='Twenty-two chapters organized into six parts: Basics, Ideal Circuits, Execution, Hardware Optimization, Errors, and Projects & Next Steps. Every chapter pairs clear visual intuition with runnable Qiskit code and concrete hands-on artifacts.',
    prerequisites='Continues <a href="../computing/index.html">Quantum Computing</a> and basic Python (or equivalent knowledge of qubits and circuits). Part 1 (Chapters 1–4) introduces the quantum programming model, a beginner tour of Qiskit, and pure-state Dirac notation.',
    extra='<p><a href="TESTING.md">Tested environment</a> · <a href="requirements.txt">Pinned dependencies</a></p>',
    description='Quantum Programming with Qiskit: a 22-chapter course covering basics, ideal circuits, execution, hardware optimization, errors, and capstone projects, by Mithilesh Kumar.',
    resources='<nav class="book-resources" aria-label="Related courses"><a href="../computing/index.html">Quantum Computing</a><a href="../algorithms/index.html">Quantum Algorithms</a></nav>',
    search_example='Qiskit, Grover, Sampler, or transpilation',
    guide=(),
    lesson_note='Every code cell in this chapter runs with the pinned versions in TESTING.md, and the companion Jupyter notebook is available for download at the top of the page.',
    draft_note=' follow the six-part blueprint with runnable Qiskit code and outputs.',
    styles=('assets/notebook.css',),
    scripts=('assets/animations.js',),
    landing_map=dict(
        parts=[
            dict(
                id='basics',
                title='Part 1 · Basics',
                colour='--blue',
                chapters=['01-introduction', '02-qiskit', '03-statevector', '04-multi-qubit-states'],
            ),
            dict(
                id='ideal-circuits',
                title='Part 2 · Ideal Circuits',
                colour='--violet',
                chapters=['05-gates', '06-circuits', '07-no-cloning-teleportation', '08-deutsch-jozsa', '09-grover', '10-qft-phase-estimation', '11-order-finding'],
            ),
            dict(
                id='execution',
                title='Part 3 · Execution',
                colour='--topic-information',
                chapters=['12-primitives', '13-aer', '14-runtime'],
            ),
            dict(
                id='hardware-optimization',
                title='Part 4 · Hardware Optimization',
                colour='--section-heading',
                chapters=['15-target-backends', '16-transpilation', '17-optimization-passes'],
            ),
            dict(
                id='errors',
                title='Part 5 · Errors',
                colour='--warm',
                chapters=['18-density-matrices-noise', '19-readout-calibration', '20-error-mitigation'],
            ),
            dict(
                id='projects',
                title='Part 6 · Projects & Next Steps',
                colour='--blue',
                chapters=['21-algorithmic-capstone', '22-hardware-capstone'],
            ),
        ],
        links=[
            ('02-qiskit', '05-gates'),
            ('04-multi-qubit-states', '07-no-cloning-teleportation'),
            ('06-circuits', '12-primitives'),
            ('09-grover', '21-algorithmic-capstone'),
            ('11-order-finding', '21-algorithmic-capstone'),
            ('13-aer', '18-density-matrices-noise'),
            ('14-runtime', '15-target-backends'),
            ('17-optimization-passes', '22-hardware-capstone'),
            ('18-density-matrices-noise', '19-readout-calibration'),
            ('20-error-mitigation', '22-hardware-capstone'),
        ],
    ),
)

if __name__ == '__main__':
    build(COURSE)
