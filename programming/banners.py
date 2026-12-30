"""Chapter banners for the Quantum Programming course. Run: python3 programming/banners.py

Writes assets/banners/<chapter>.svg. Each banner is an original, text-free drawing of the
chapter's anchor motif, 1200x400. Marks use the .cb-* classes in education/shared/book.css, so the
SVG (inlined by course_builder.py) follows the light and dark themes. No ids or scripts.
"""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'assets' / 'banners'
W, H = 1200, 400


def svg(body):
    return (f'<svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
            f'<rect width="{W}" height="{H}" class="cb-bg"/>{body}</svg>\n')


def line(x1, y1, x2, y2, cls='cb-line'):
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" class="{cls}"/>'


def circle(x, y, r, cls):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" class="{cls}"/>'


def rect(x, y, w, h, cls, rx=0):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" class="{cls}"/>'


def path(points, cls, close=False):
    return f'<path d="M{" L".join(f"{x:.1f},{y:.1f}" for x, y in points)}{" Z" if close else ""}" class="{cls}"/>'


def curve(x1, y1, x2, y2, cls, bend=0.5):
    mx = x1 + (x2 - x1) * bend
    return f'<path d="M{x1:.1f},{y1:.1f} C{mx:.1f},{y1:.1f} {mx:.1f},{y2:.1f} {x2:.1f},{y2:.1f}" class="{cls}"/>'


def grid(step=40):
    return ''.join([line(x, 0, x, H, 'cb-grid') for x in range(0, W + 1, step)] +
                   [line(0, y, W, y, 'cb-grid') for y in range(0, H + 1, step)])


def gate(x, y, w=48, h=48, cls='cb-box'):
    return rect(x - w / 2, y - h / 2, w, h, cls, 7)


def oplus(x, y, r=15, cls='cb-1'):
    return circle(x, y, r, cls + ' cb-hollow') + line(x - r, y, x + r, y, cls) + line(x, y - r, x, y + r, cls)


def meter(x, y, cls='cb-1'):
    return (gate(x, y, 56, 48) + f'<path d="M{x-17},{y+9} A18,18 0 0 1 {x+17},{y+9}" class="{cls}"/>'
            + line(x, y + 9, x + 12, y - 10, cls))


def introduction():
    """Classical bit blocks transitioning into a 2-qubit Bell circuit, Bloch sphere, and 5-qubit hardware graph."""
    out = [grid()]

    # Left: six classical building-block slots (3x2 grid) feeding into the quantum circuit
    for row in range(2):
        for col in range(3):
            x = 76 + col * 64
            y = 136 + row * 86
            out.append(rect(x, y, 46, 46, 'cb-box', 6))
            if (row + col) % 2 == 0:
                out.append(rect(x + 13, y + 13, 20, 20, 'cb-f1o', 3))
            else:
                out.append(circle(x + 23, y + 23, 8, 'cb-fm'))
    out.append(curve(262, 159, 344, 148, 'cb-thin', 0.5))
    out.append(curve(262, 245, 344, 252, 'cb-thin', 0.5))

    # Center: 2-qubit Hello World Bell circuit (H -> CNOT -> measurement) with subtle wave interference
    y0, y1 = 148, 252
    out.append(line(344, y0, 744, y0, 'cb-line'))
    out.append(line(344, y1, 744, y1, 'cb-line'))
    # Subtle interference wave behind the circuit
    wave_pts = [(360 + i * 16, 200 + 28 * math.sin(i * 0.55) * math.cos(i * 0.2)) for i in range(24)]
    out.append(path(wave_pts, 'cb-1t'))
    # Hadamard gate on q0 (represented by split path motif inside gate box)
    out.append(gate(430, y0, 52, 52, 'cb-w1s'))
    out.append(path([(414, y0), (444, y0 - 12)], 'cb-1'))
    out.append(path([(414, y0), (444, y0 + 12)], 'cb-1'))
    out.append(circle(414, y0, 3.5, 'cb-f1'))
    # CNOT entanglement link
    out.append(line(546, y0, 546, y1, 'cb-1'))
    out.append(circle(546, y0, 8, 'cb-f1'))
    out.append(oplus(546, y1, 16, 'cb-1'))
    # Measurement meters
    out.append(meter(666, y0, 'cb-2'))
    out.append(meter(666, y1, 'cb-2'))

    # Bridge curves from circuit to Bloch sphere & hardware graph
    out.append(curve(744, y0, 836, 176, 'cb-2d', 0.5))
    out.append(curve(744, y1, 988, 286, 'cb-thin', 0.5))

    # Right-top: Bloch sphere state vector
    bx, by, br = 892, 168, 72
    out.append(circle(bx, by, br, 'cb-w1'))
    out.append(circle(bx, by, br, 'cb-line'))
    out.append(f'<ellipse cx="{bx}" cy="{by}" rx="{br}" ry="22" class="cb-thin"/>')
    out.append(line(bx, by - br - 12, bx, by + br + 12, 'cb-axis'))
    out.append(line(bx, by, bx + 48, by - 46, 'cb-1'))
    out.append(circle(bx + 48, by - 46, 6, 'cb-f1'))
    out.append(circle(bx, by - br, 4, 'cb-fm'))
    out.append(circle(bx, by + br, 4, 'cb-fm'))

    # Right-bottom/far-right: 5-qubit FakeBelemV2 T-shaped coupling graph
    nodes = [(1046, 124), (1046, 200), (1046, 276), (1120, 200), (972, 294)]
    edges = [(0, 1), (1, 2), (1, 3), (2, 4)]
    for a, b in edges:
        cls = 'cb-2' if (a, b) in ((1, 2), (1, 3)) else 'cb-line'
        out.append(line(*nodes[a], *nodes[b], cls))
    for k, (nx, ny) in enumerate(nodes):
        cls = 'cb-hollow2' if k in (1, 2, 3) else 'cb-node'
        out.append(circle(nx, ny, 14, cls))
        if k == 1:
            out.append(circle(nx, ny, 5, 'cb-f2'))

    return svg(''.join(out))


def statevector():
    """Bloch sphere with state vector, 2x2 density matrix with probability bars, and entangled Q-sphere."""
    out = [grid()]

    # Left: Bloch sphere with meridians, equatorial ellipse, and state vector
    bx, by, br = 210, 200, 118
    out.append(circle(bx, by, br, 'cb-w1'))
    out.append(circle(bx, by, br, 'cb-line'))
    out.append(f'<ellipse cx="{bx}" cy="{by}" rx="{br}" ry="34" class="cb-thin"/>')
    out.append(f'<ellipse cx="{bx}" cy="{by}" rx="46" ry="{br}" class="cb-1t"/>')
    out.append(line(bx, by - br - 24, bx, by + br + 24, 'cb-axis'))
    out.append(line(bx - br - 20, by, bx + br + 20, by, 'cb-axis'))
    # State vector tip and dashed projection onto equator
    tx, ty = bx + 74, by - 76
    out.append(line(tx, ty, tx, by + 16, 'cb-2d'))
    out.append(line(bx, by, tx, by + 16, 'cb-1t'))
    out.append(line(bx, by, tx, ty, 'cb-1'))
    out.append(circle(tx, ty, 8, 'cb-f1'))
    out.append(circle(bx, by - br, 5, 'cb-fm'))
    out.append(circle(bx, by + br, 5, 'cb-fm'))

    # Bridge curve from Bloch sphere to 2x2 density matrix
    out.append(curve(bx + br + 14, by - 16, 470, 146, 'cb-thin', 0.5))
    out.append(curve(bx + br + 14, by + 16, 470, 254, 'cb-thin', 0.5))

    # Center: 2x2 density matrix grid + probability bars
    mx, my, cell = 476, 118, 78
    for r in range(2):
        for c in range(2):
            cx_cell = mx + c * (cell + 8)
            cy_cell = my + r * (cell + 8)
            out.append(rect(cx_cell, cy_cell, cell, cell, 'cb-box' if r == c else 'cb-box2', 8))
            if r == c:
                fill_h = 52 if r == 0 else 24
                out.append(rect(cx_cell + 16, cy_cell + cell - 12 - fill_h, cell - 32, fill_h, 'cb-f1o', 4))
            else:
                out.append(circle(cx_cell + cell / 2, cy_cell + cell / 2, 14, 'cb-hollow2'))
                out.append(circle(cx_cell + cell / 2, cy_cell + cell / 2, 4, 'cb-f2'))

    # Bridge curves from density matrix to two-qubit entangled Q-sphere
    out.append(curve(650, 156, 790, 156, 'cb-1t', 0.5))
    out.append(curve(650, 244, 790, 244, 'cb-2d', 0.5))

    # Right: Two-qubit Q-sphere / partial trace motif
    qx, qy, qr = 960, 200, 114
    out.append(circle(qx, qy, qr, 'cb-w2'))
    out.append(circle(qx, qy, qr, 'cb-line'))
    out.append(f'<ellipse cx="{qx}" cy="{qy}" rx="{qr}" ry="30" class="cb-thin"/>')
    out.append(f'<ellipse cx="{qx}" cy="{qy - 52}" rx="86" ry="20" class="cb-thin"/>')
    out.append(f'<ellipse cx="{qx}" cy="{qy + 52}" rx="86" ry="20" class="cb-thin"/>')
    # Entangled Bell poles (|00> north, |11> south) + equatorial nodes
    out.append(line(qx, qy - qr, qx, qy + qr, 'cb-2'))
    out.append(circle(qx, qy - qr, 10, 'cb-f2'))
    out.append(circle(qx, qy + qr, 10, 'cb-f2'))
    for dx in (-qr, qr):
        out.append(circle(qx + dx, qy, 7, 'cb-hollow1'))
    out.append(circle(qx, qy, 12, 'cb-node'))
    out.append(circle(qx, qy, 4, 'cb-f1'))

    return svg(''.join(out))


def qiskit():
    """Four-stage Qiskit workflow: QuantumCircuit -> Transpiler pass -> Primitives (Sampler/Estimator) -> Visualization bars."""
    out = [grid()]

    # Stage 1 (left): 2-qubit circuit block (H -> CX -> measure)
    y0, y1 = 152, 248
    out.append(rect(64, 96, 260, 208, 'cb-box', 12))
    out.append(line(96, y0, 296, y0, 'cb-line'))
    out.append(line(96, y1, 296, y1, 'cb-line'))
    out.append(gate(148, y0, 44, 44, 'cb-w1s'))
    out.append(path([(134, y0), (160, y0 - 10)], 'cb-1'))
    out.append(path([(134, y0), (160, y0 + 10)], 'cb-1'))
    out.append(line(214, y0, 214, y1, 'cb-1'))
    out.append(circle(214, y0, 7, 'cb-f1'))
    out.append(oplus(214, y1, 14, 'cb-1'))
    out.append(meter(268, y0, 'cb-2'))

    # Bridge 1 -> 2
    out.append(curve(324, 200, 404, 200, 'cb-1d', 0.5))

    # Stage 2 (center-left): Transpiler coupling graph + native gate blocks
    out.append(rect(404, 96, 236, 208, 'cb-box', 12))
    pts = [(460, 156), (522, 156), (584, 156), (491, 238), (553, 238)]
    for a, b in [(0, 1), (1, 2), (0, 3), (1, 3), (1, 4), (2, 4), (3, 4)]:
        out.append(line(pts[a][0], pts[a][1], pts[b][0], pts[b][1], 'cb-thin'))
    for i, (px, py) in enumerate(pts):
        out.append(circle(px, py, 12, 'cb-f1o' if i in (1, 3) else 'cb-node'))
        out.append(circle(px, py, 4.5, 'cb-f2' if i in (1, 3) else 'cb-f1'))

    # Bridge 2 -> 3
    out.append(curve(640, 200, 720, 200, 'cb-2d', 0.5))

    # Stage 3 (center-right): Primitives (Sampler histogram + Estimator gauge)
    out.append(rect(720, 96, 200, 208, 'cb-box', 12))
    bars = [(754, 154, 30, 114, 'cb-f1o'), (794, 250, 30, 18, 'cb-fm'),
            (834, 250, 30, 18, 'cb-fm'), (874, 158, 30, 110, 'cb-f1o')]
    for bx, by, bw, bh, cls in bars:
        out.append(rect(bx, by, bw, bh, cls, 4))
    out.append(line(744, 268, 912, 268, 'cb-line'))

    # Bridge 3 -> 4
    out.append(curve(920, 200, 984, 200, 'cb-thin', 0.5))

    # Stage 4 (right): Compact Bloch / Q-sphere visualization orb
    ox, oy, orad = 1068, 200, 84
    out.append(circle(ox, oy, orad, 'cb-w2'))
    out.append(circle(ox, oy, orad, 'cb-line'))
    out.append(f'<ellipse cx="{ox}" cy="{oy}" rx="{orad}" ry="26" class="cb-thin"/>')
    out.append(line(ox, oy - orad, ox, oy + orad, 'cb-thin'))
    out.append(line(ox, oy, ox + 52, oy - 48, 'cb-2'))
    out.append(circle(ox + 52, oy - 48, 8, 'cb-f2'))
    out.append(circle(ox, oy, 5, 'cb-f1'))

    return svg(''.join(out))


BANNERS = {
    '01-introduction': (
        introduction,
        'Classical programming building blocks feeding into a two-qubit Bell circuit with Hadamard, CNOT, and measurement gates, connected to a Bloch sphere and a five-qubit processor coupling graph.',
    ),
    '02-qiskit': (
        qiskit,
        'A four-stage Qiskit workflow showing a two-qubit Bell circuit feeding into a five-qubit hardware coupling graph, a Sampler measurement histogram, and a Bloch sphere visualizer.',
    ),
    '03-statevector': (
        statevector,
        'A Bloch sphere with a qubit state vector and equatorial projection, a two-by-two density matrix showing populations and coherences, and a two-qubit Q-sphere highlighting entangled poles.',
    ),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for stem, (draw, _) in BANNERS.items():
        (OUT / f'{stem}.svg').write_text(draw())
    print(f'Wrote {len(BANNERS)} banners to {OUT}')


if __name__ == '__main__':
    main()
