#!/usr/bin/env python3
"""Build the courses of the Quantum Research Center, served at <site>/education/.

    python3 build_all.py                  every course, the catalogue (index.html) and the manifest (qrc.json)
    python3 build_all.py --publish _site  then copy what is served to _site
    python3 build_all.py --course NAME    one course only (and the catalogue and manifest)

Each course has its own build.py. The pages are built inside the site's frame (frame.py: the site's
assets/shell.json) and are not committed. qrc.json is this repository's manifest for the site: every page it serves,
the places of the quantum map each page is about (places.json), and each course's outline as the map draws it.
"""
import argparse
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
import frame  # noqa: E402
from frame import MOUNT  # noqa: E402
import course_outline  # noqa: E402
from course_catalog import education_map  # noqa: E402
from asset_versions import version_pages  # noqa: E402

# Never served (the rule the site applied when it held the courses): manuscripts (a course's content/, built into its
# pages), templates, build scripts and the shared build modules at the top, the checks, and this repository's own files.
PRIVATE = {'__pycache__', 'content', 'templates', 'build.py'}
PRIVATE_TOP = {'checks', 'tests', '_site', 'requirements.txt', 'LICENSE', 'README.md'}


def courses():
    return json.loads((ROOT / 'courses.json').read_text())


def slug(course):
    return course['path'].split('/')[1]


def build_courses(names):
    for builder in sorted(ROOT.glob('*/build.py')):
        if names and builder.parent.name not in names:
            continue
        result = subprocess.run([sys.executable, str(builder)], cwd=ROOT, capture_output=True, text=True)
        if result.returncode:
            sys.exit(f'{builder.relative_to(ROOT)} failed:\n{result.stdout}{result.stderr}')
        print(f'{builder.parent.name}: {(result.stdout.strip().splitlines() or ["built"])[-1]}')


def build_catalogue():
    body = education_map(ROOT, courses())
    (ROOT / 'index.html').write_text(frame.page(
        'index.html', 'Courses', 'Courses in quantum science and computing, arranged by the order in which they can be taken.', body))
    # The old address of the plain list forwards to the catalogue.
    (ROOT / 'list.html').write_text(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Courses | Quantum Research Center</title>'
        '<meta name="robots" content="noindex"><link rel="canonical" href="https://quantumresearch.center/education/">'
        '<meta http-equiv="refresh" content="0;url=index.html"></head><body><main><h1>Courses</h1>'
        '<p><a href="index.html">All courses →</a></p></main></body></html>')
    version_pages(ROOT)  # catalog.css and the shared files get content stamps, as every course page's do


def public(path):
    rel = path.relative_to(ROOT)
    return (path.is_file() and not PRIVATE.intersection(rel.parts) and rel.parts[0] not in PRIVATE_TOP
            and not any(p.startswith('.') for p in rel.parts) and path.suffix not in ('.in', '.pyc')
            and not (len(rel.parts) == 1 and path.suffix == '.py'))


def title_of(path):
    match = re.search(r'<title>(.*?)</title>', path.read_text(errors='ignore'), re.S)
    text = html.unescape(match.group(1)).strip() if match else path.stem
    return re.split(r' \| | · ', text)[0].strip()


def manifest():
    """qrc.json, contract 1: the pages served here (paths inside this repository), their places, and the courses."""
    walk = json.loads((ROOT / 'places.json').read_text())
    catalogue = courses()
    chapters = {}
    for c in catalogue:
        listed = ROOT / slug(c) / 'chapters.json'
        stems = json.loads(listed.read_text()) if listed.is_file() else []
        chapters[slug(c)] = {s['stem']: s.get('title') for s in stems if isinstance(s, dict) and s.get('stem')}
    pages = []
    for path in sorted(ROOT.rglob('*.html')):
        if not public(path) or re.search(r'http-equiv="refresh"', path.read_text(errors='ignore')[:2000]):
            continue
        href = path.relative_to(ROOT).as_posix()
        parts = href.split('/')
        kind = ('list' if len(parts) == 1 else 'course' if parts[1] == 'index.html'
                else 'chapter' if len(parts) == 2 and path.stem in chapters.get(parts[0], ()) else 'page')
        named = {'course': next((c['title'] for c in catalogue if c['path'] == f'{MOUNT}/{href}'), None),
                 'chapter': chapters.get(parts[0], {}).get(path.stem)}.get(kind)
        entry = {'href': href, 'title': named or title_of(path), 'kind': kind}
        if walk.get(href):
            entry['places'] = walk[href]
        pages.append(entry)
    served = {p['href'] for p in pages}
    missing = sorted(set(walk) - served)
    if missing:
        sys.exit('places.json names pages that are not built: ' + ', '.join(missing))
    out = []
    for c in catalogue:
        name, path = slug(c), c['path'].split('/', 1)[1]
        stops = course_outline.stops(name)
        if stops is None:  # no outline yet: a stop per chapter, with the places places.json gives it
            rows = sorted(h for h in walk if h.startswith(name + '/') and h != path)
            stops = [[next(p['title'] for p in pages if p['href'] == h), h, walk[h]] for h in rows]
        out.append({'id': name, 'title': c['title'], 'path': path, 'level': c.get('level'), 'stops': stops,
                    'tree': course_outline.tree(name)})
    return {'contract': 1, 'component': 'education', 'mount': frame.MOUNT, 'title': 'Courses', 'front': 'index.html',
            'pages': pages, 'courses': out}


def part(built):
    """part.json, contract 1: what the site reads from the courses in the reader's browser, so that a new build of the
    courses reaches the site's landing page, search and bar menu without a build of the site.

        pages:   [[title, site path, kind, context, [place ids]]]  every course, chapter, page and section, for the search
        menu:    [[label, site path, note]]                       the bar's menu for the courses, the front page last
        courses: [[title, site path, level, [[number, title, site path, [place ids]]]]]  each course by its chapters,
                 each chapter with the places it and its sections teach
    """
    site = lambda href: f'{MOUNT}/{href}'
    titles = {c['id']: c['title'] for c in built['courses']}
    kinds = {'course': 'Course', 'chapter': 'Chapter', 'list': 'Courses', 'page': 'Courses'}
    pages = [[p['title'], site(p['href']), kinds[p['kind']], titles.get(p['href'].split('/')[0], '') if p['kind'] != 'course' else '',
              p.get('places', [])] for p in built['pages']]

    def walk(course, nodes, depth):
        for n, title, href, ids, kids in nodes:
            if depth and href:
                pages.append([title.rstrip(' §'), site(href), 'Course section', f'{course["title"]} {n}', list(ids)])
            walk(course, kids, depth + 1)

    def places(node):
        return list(node[3]) + [p for kid in node[4] for p in places(kid)]

    for c in built['courses']:
        walk(c, c.get('tree') or [], 0)
    menu = [[c['title'], site(c['path']), 'entry course' if c.get('level') == 'basics' and i == 0 else '']
            for i, c in enumerate(built['courses'])] + [['All courses', site('index.html'), '']]
    courses = [[c['title'], site(c['path']), c.get('level'),
                [[n[0], n[1], site(n[2]), list(dict.fromkeys(places(n)))] for n in c.get('tree') or []]] for c in built['courses']]
    return {'contract': 1, 'part': 'education', 'pages': pages, 'menu': menu, 'courses': courses, **prerequisite_map(built)}


def prerequisite_map(built):
    """The courses front page's map of learning paths (course_catalog.py), for the site's landing page: the drawing as the
    front page has it, each course linked to its own page instead of its panel, and the stylesheet that draws it.

        figure: the map's SVG        css: the stamped address of catalog.css
    """
    front = (ROOT / 'index.html').read_text()
    drawn = re.search(r'<svg class="course-map-figure".*?</svg>', front, re.S)
    css = re.search(r'href="(catalog\.css\?v=[^"]+)"', front)
    if not drawn or not css:
        return {}
    paths = {c['id']: c['path'] for c in built['courses']}
    figure = re.sub(r'href="#course-([^"]+)"', lambda m: f'href="{MOUNT}/{paths.get(m.group(1), "index.html")}"', drawn.group(0))
    return {'figure': figure, 'css': f'{MOUNT}/{css.group(1)}'}


def sitemap(built):
    """sitemap.xml: the courses' pages, which the site's sitemap index lists with the other parts'."""
    base = frame.shell()['site']['url'].rstrip('/')
    urls = ''.join(f'<url><loc>{html.escape(base)}/{MOUNT}/{html.escape(p["href"].removesuffix("index.html"))}</loc></url>'
                   for p in built['pages'])
    return ('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            + urls + '</urlset>\n')


def publish(target):
    target = Path(target)
    if target.exists():
        shutil.rmtree(target)
    for path in sorted(ROOT.rglob('*')):
        if public(path):
            (target / path.relative_to(ROOT)).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, target / path.relative_to(ROOT))
    shutil.copy2(ROOT / 'qrc.json', target / 'qrc.json')
    (target / '.nojekyll').write_text('')


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--course', action='append', help='build only this course (repeatable)')
    parser.add_argument('--publish', metavar='DIR', help='after building, copy what is served to DIR')
    args = parser.parse_args()
    build_courses(args.course)
    build_catalogue()
    built = manifest()
    (ROOT / 'qrc.json').write_text(json.dumps(built, indent=1, ensure_ascii=False) + '\n')
    (ROOT / 'part.json').write_text(json.dumps(part(built), ensure_ascii=False, separators=(',', ':')) + '\n')
    (ROOT / 'sitemap.xml').write_text(sitemap(built))
    print('Built the catalogue, qrc.json, part.json and sitemap.xml.')
    if args.publish:
        publish(args.publish)
        print(f'Published to {args.publish}.')


if __name__ == '__main__':
    main()
