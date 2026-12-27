"""The Education page as a map of learning paths.

Each course is a node coloured by its field (the quantum-map continent its chapters are placed in, as on
the homepage). An arrow runs from a course to every course whose prerequisite names it; a dashed arrow
means the prerequisite calls it helpful rather than required. Columns are the length of the longest
chain of required courses before a course. Selecting a course shows its panel beside the map: what the course
covers, a link to open it, its chapters and the courses around it. Below, every course is listed by the same
columns; on a phone, where the map is wider than the screen, that list comes first (catalog.css)."""

import html
import json
import re

import frame

ROW = 66          # vertical spacing of courses, SVG units
WIDTH = 848
TOP = 58
FONT = 14
CHAR = 0.57       # average glyph width in ems
WRAP = 18         # characters per title line
HEADINGS = ('Entry courses', 'Second courses', 'Third courses', 'Fourth courses')


def esc(s):
    return html.escape(str(s), quote=True)


def level_of(course):
    return 'Foundational' if course['level'] == 'basics' else 'Advanced'


def slug(course):
    return course['path'].split('/')[1]


def prerequisites(courses):
    """(source path, target path, required) for each course title named in a prerequisite."""
    titles = sorted(((c['title'], c['path']) for c in courses), key=lambda t: -len(t[0]))
    edges = []
    for c in courses:
        for sentence in re.split(r'(?<=\.)\s+', c['prerequisite']):
            text = sentence
            for title, path in titles:
                if title in text and path != c['path']:
                    edges.append((path, c['path'], 'helpful' not in sentence))
                    text = text.replace(title, '')
    return edges


def chapters_of(root, course):
    """[(number, title, href)] of a course's numbered chapters, from its chapters.json; appendices and exams are left out."""
    listed = root / slug(course) / 'chapters.json'
    rows = json.loads(listed.read_text()) if listed.is_file() else []
    pairs = [(r['stem'], r['title']) if isinstance(r, dict) else (r[0], r[1]) for r in rows]
    return [(int(stem[:2]), title, f'{slug(course)}/{stem}.html') for stem, title in pairs if re.match(r'\d\d-', stem)]


def wrap(title):
    words, lines = title.split(), ['']
    for w in words:
        if lines[-1] and len(lines[-1]) + 1 + len(w) > WRAP:
            lines.append(w)
        else:
            lines[-1] = (lines[-1] + ' ' + w).strip()
    return lines


def layout(courses, edges):
    parents = {c['path']: [s for s, t, req in edges if t == c['path'] and req] for c in courses}
    depth = {}

    def d(p):
        if p not in depth:
            depth[p] = 1 + max((d(q) for q in parents[p]), default=-1)
        return depth[p]
    for c in courses:
        d(c['path'])
    columns = {}
    for c in courses:
        columns.setdefault(depth[c['path']], []).append(c)
    children = {c['path']: [t for s, t, req in edges if s == c['path'] and req] for c in courses}

    def spread(col, want):
        """Order a column by the wanted rows and keep consecutive courses at least one row apart."""
        col.sort(key=lambda c: want[c['path']])
        placed = []
        for c in col:
            placed.append(max(want[c['path']], placed[-1] + 1) if placed else want[c['path']])
        return dict(zip((c['path'] for c in col), placed))

    row = {c['path']: i for i, c in enumerate(columns[0])}
    for sweep in range(3):   # barycentre ordering: place each column by its neighbours, down then up
        for k in sorted(columns)[1:]:
            row.update(spread(columns[k], {c['path']: sum(row[q] for q in parents[c['path']]) / len(parents[c['path']]) for c in columns[k]}))
        want = {}
        for c in columns[0]:
            kids = children[c['path']]
            want[c['path']] = sum(row[q] for q in kids) / len(kids) if kids else 100 + row[c['path']]
        row.update({p: i for i, p in enumerate(sorted(want, key=want.get))})
    for k in sorted(columns)[1:]:
        row.update(spread(columns[k], {c['path']: sum(row[q] for q in parents[c['path']]) / len(parents[c['path']]) for c in columns[k]}))
    lowest = min(row.values())
    row = {p: r - lowest for p, r in row.items()}
    return columns, depth, row


def course_fields(root, courses):
    """course path -> its field of the quantum map: the field most of its pages' places (places.json) lie in."""
    from collections import Counter
    fields = {f['id']: f for f in frame.shell()['fields']}
    known = frame.places()
    field = lambda pid: pid if pid in fields else known.get(pid, {}).get('field')
    walk = json.loads((root / 'places.json').read_text())
    out = {}
    for c in courses:
        folder = c['path'].split('/')[1] + '/'
        tally = Counter(field(pid) for page, ids in walk.items() if page.startswith(folder) for pid in ids)
        tally.pop(None, None)
        if tally:
            out[c['path']] = fields[tally.most_common(1)[0][0]]
    return out


def education_map(root, courses):
    field_of = course_fields(root, courses)
    edges = prerequisites(courses)
    columns, depth, row = layout(courses, edges)
    ncol = max(columns) + 1
    colw = WIDTH / ncol
    pos = {c['path']: (8 + depth[c['path']] * colw, TOP + row[c['path']] * ROW) for c in courses}
    height = TOP + max(row.values()) * ROW + 40
    text_w = {c['path']: max(len(l) for l in wrap(c['title'])) * FONT * CHAR for c in courses}

    heads = ''.join(
        f'<line class="cm-col-rule" x1="{8 + k * colw:.0f}" y1="26" x2="{8 + k * colw + colw - 28:.0f}" y2="26"/>'
        f'<text class="cm-head" x="{8 + k * colw:.0f}" y="18">{HEADINGS[k]}</text>'
        for k in range(ncol)
    )
    lines = ''
    for s, t, req in edges:
        (sx, sy), (tx, ty) = pos[s], pos[t]
        if depth[t] == depth[s]:   # within a column
            lo, hi = min(row[s], row[t]), max(row[s], row[t])
            blocked = any(lo < row[c['path']] < hi for c in columns[depth[s]])
            if not blocked:
                step = -1 if ty < sy else 1
                d = f'M{sx:.0f} {sy + step * 9:.0f}L{tx:.0f} {ty - step * 15:.0f}'
            else:
                bend = sx - 28
                d = f'M{sx - 9:.0f} {sy:.0f}C{bend:.0f} {sy:.0f} {bend:.0f} {ty:.0f} {tx - 15:.0f} {ty:.0f}'
        else:
            x0, x1 = sx + 14 + text_w[s] + 10, tx - 15
            if depth[t] - depth[s] > 1:   # skip a column through the gap between its rows nearest the straight line
                taken = [row[c['path']] for k in range(depth[s] + 1, depth[t]) for c in columns[k]]
                gaps = [r + 0.5 for r in range(0, int(max(taken)) + 1)]
                gap = min(gaps, key=lambda g: (min(abs(g - r) for r in taken) < 0.5, abs(TOP + g * ROW - (sy + ty) / 2)))
                gy = TOP + gap * ROW
                a = max(x0 + 18, 8 + (depth[s] + 1) * colw - 22)
                b = min(x1 - 18, 8 + (depth[t]) * colw - 26)
                m0, m1 = (x0 + a) / 2, (b + x1) / 2
                d = (f'M{x0:.0f} {sy:.0f}C{m0:.0f} {sy:.0f} {m0:.0f} {gy:.0f} {a:.0f} {gy:.0f}L{b:.0f} {gy:.0f}'
                     f'C{m1:.0f} {gy:.0f} {m1:.0f} {ty:.0f} {x1:.0f} {ty:.0f}')
            else:
                mid = (x0 + x1) / 2
                d = f'M{x0:.0f} {sy:.0f}C{mid:.0f} {sy:.0f} {mid:.0f} {ty:.0f} {x1:.0f} {ty:.0f}'
        lines += (f'<path class="cm-edge{"" if req else " is-helpful"}" data-touches="{slug_of(s)} {slug_of(t)}" '
                  f'd="{d}"/>')
    nodes = ''
    first = min(columns[0], key=lambda c: row[c['path']])
    for c in courses:
        x, y = pos[c['path']]
        f = field_of.get(c['path'])
        colour = f'var({f["colour"]})' if f else 'var(--muted)'
        title = wrap(c['title'])
        spans = ''.join(f'<tspan x="{x + 14:.0f}" dy="{0 if i == 0 else 1.2}em">{esc(l)}</tspan>' for i, l in enumerate(title))
        y_text = y + FONT * 0.35 - (len(title) - 1) * FONT * 0.6
        on = ' is-selected' if c is first else ''
        nodes += (f'<a class="cm-node{on}" href="#course-{slug(c)}" data-select="{slug(c)}" style="--field:{colour}">'
                  f'<circle class="cm-halo" cx="{x:.0f}" cy="{y:.0f}" r="12"/><circle class="cm-dot" cx="{x:.0f}" cy="{y:.0f}" r="6"/>'
                  f'<text x="{x + 14:.0f}" y="{y_text:.0f}">{spans}</text></a>')
    svg = (f'<svg class="course-map-figure" viewBox="-6 0 {WIDTH} {height:.0f}" role="img" aria-labelledby="course-map-title course-map-desc">'
           '<defs>'
           '<marker id="cm-arrow" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">'
           '<path class="cm-arrow-head" d="M0 1.5L8.5 5L0 8.5L2 5Z"/></marker>'
           '<marker id="cm-arrow-near" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">'
           '<path class="cm-arrow-head is-near" d="M0 1.5L8.5 5L0 8.5L2 5Z"/></marker>'
           '</defs>'
           f'{heads}<g class="cm-edges">{lines}</g>{nodes}</svg>')

    used = {f['id'] for f in field_of.values()}
    used_fields = [w for w in frame.shell()['fields'] if w['id'] in used]  # in the map's order of fields
    legend = (
        '<div class="cm-legend" aria-label="Map key">'
        '<span class="cm-legend-group">'
        + ''.join(
            f'<span class="cm-swatch"><i style="--field:var({w["colour"]})"></i>{esc(w["name"])}</span>'
            for w in used_fields
        )
        + '</span>'
        '<span class="cm-legend-group cm-legend-edges">'
        '<span class="cm-line-key"><i class="is-solid"></i>Required</span>'
        '<span class="cm-line-key"><i class="is-dashed"></i>Helpful</span>'
        '</span></div>'
    )

    rel = lambda p: p.removeprefix('education/')
    title_of = {x['path']: x['title'] for x in courses}
    panels = ''
    for c in sorted(courses, key=lambda c: (depth[c['path']], row[c['path']])):
        f = field_of.get(c['path'])
        needs = [x for x, t, req in edges if t == c['path']]
        leads = [t for s, t, req in edges if s == c['path']]
        nav = ''
        for heading, linked in (('Comes after', needs), ('Leads to', leads)):
            if linked:
                nav += f'<h3>{heading}</h3><ul class="course-chips">' + ''.join(
                    f'<li><a class="course-chip" href="#course-{slug_of(p)}" data-select="{slug_of(p)}">{esc(title_of[p])}</a></li>' for p in linked) + '</ul>'
        chapters = chapters_of(root, c)
        contents = ''
        if chapters:
            contents = ('<details class="course-chapters"><summary>Chapters</summary><ol>' + ''.join(
                f'<li value="{n}"><a class="course-chapter" href="{esc(href)}">{esc(title)}</a></li>' for n, title, href in chapters) + '</ol></details>')
        meta = ' · '.join(part for part in (f['name'] if f else '', level_of(c), c.get('format', '').split(' · ')[-1]) if part)
        panels += (f'<section class="course-panel" id="course-{slug(c)}" data-panel="{slug(c)}" style="--field:var({f["colour"] if f else "--muted"})" aria-labelledby="ch-{slug(c)}">'
                   f'<p class="course-panel-field">{esc(meta)}</p>'
                   f'<h2 id="ch-{slug(c)}">{esc(c["title"])}</h2><p class="course-panel-desc">{esc(c["description"])}</p>'
                   f'<p class="course-open"><a class="course-open-link" href="{esc(rel(c["path"]))}" aria-label="Open the course: {esc(c["title"])}">Open the course <span aria-hidden="true">→</span></a></p>'
                   f'{contents}<p class="course-panel-details">{esc(c["details"])}</p>'
                   f'<h3>Prerequisites</h3><p class="course-panel-needs">{esc(c["prerequisite"])}</p>{nav}</section>')

    directory_groups = ''
    for k in range(ncol):
        cards = ''
        for c in sorted(columns[k], key=lambda c: row[c['path']]):
            f = field_of.get(c['path'])
            colour = f'var({f["colour"]})' if f else 'var(--muted)'
            meta = ' · '.join(part for part in (f['name'] if f else '', level_of(c)) if part)
            after = [title_of[x] for x, t, req in edges if t == c['path'] and req]
            foot = f'<span>{esc(c["details"].split(" · ")[0])}</span>'
            if after:
                foot += f'<span>After {esc(" and ".join(after))}</span>'
            cards += (
                f'<li class="course-card" style="--field:{colour}">'
                f'<p class="course-card-meta"><i aria-hidden="true"></i>{esc(meta)}</p>'
                f'<h4><a class="course-card-link" href="{esc(rel(c["path"]))}">{esc(c["title"])}</a></h4>'
                f'<p class="course-card-summary">{esc(c.get("summary", c["description"]))}</p>'
                f'<p class="course-card-details">{foot}</p>'
                '</li>'
            )
        directory_groups += f'<div class="course-dir-group"><h3>{HEADINGS[k]}</h3><ul class="course-grid">{cards}</ul></div>'

    directory = (
        '<section id="all-courses" class="course-directory" aria-labelledby="all-courses-heading">'
        '<h2 id="all-courses-heading">All courses</h2>'
        + directory_groups
        + '</section>'
    )

    return ('<link rel="stylesheet" href="catalog.css"><script defer src="../figure-panels.js"></script>'
            '<div class="course-catalog course-map" data-panels="course-" data-stack="1180"><header class="title-page">'
            '<h1 id="course-map-title">Courses in quantum science</h1>'
            f'<p class="lead">{esc(" and ".join(c["title"] for c in columns[0]))} is the entry course; the others build on it. '
            'The map shows the order in which they can be taken. <a class="course-jump" href="#all-courses">List of all courses</a></p></header>'
            '<p id="course-map-desc" class="visually-hidden">Courses arranged by the order in which they can be taken: an arrow runs from a course to the courses that require it, dashed where it is only helpful. Colour shows the field of quantum science each course belongs to.</p>'
            '<div class="course-explorer"><section id="course-map" class="course-map-wrap" aria-label="Course map">' + svg + legend + '</section>'
            '<div id="course-panels" class="course-panels">' + panels + '</div></div>'
            + directory + '</div>')


def slug_of(path):
    return path.split('/')[1]
