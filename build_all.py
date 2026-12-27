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
    # The old address of the plain list forwards to the catalogue, which lists every course below its map.
    (ROOT / 'list.html').write_text(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Courses | Quantum Research Center</title>'
        '<meta name="robots" content="noindex"><link rel="canonical" href="https://quantumresearch.center/education/">'
        '<meta http-equiv="refresh" content="0;url=index.html"></head><body><main><h1>Courses</h1>'
        '<p><a href="index.html">All courses →</a></p></main></body></html>')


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
    (ROOT / 'qrc.json').write_text(json.dumps(manifest(), indent=1, ensure_ascii=False) + '\n')
    print('Built the catalogue and qrc.json.')
    if args.publish:
        publish(args.publish)
        print(f'Published to {args.publish}.')


if __name__ == '__main__':
    main()
