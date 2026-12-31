"""Regression guards for MathJax TeX quality across all course source files."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COURSES = [
    p.parent
    for p in sorted(ROOT.glob('*/chapters.json'))
    if p.parent.name not in {'_site', 'tests', 'templates'}
]
SINGLE_ARG_BRAKET = re.compile(r'\\braket\{[^{}|]+\|[^{}|]+\}')


def _iter_strings(obj, path=''):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from _iter_strings(v, f'{path}.{k}')
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from _iter_strings(v, f'{path}[{i}]')
    elif isinstance(obj, str):
        yield path, obj


class MathJaxTexTests(unittest.TestCase):
    def test_no_corrupted_control_chars_in_course_json(self):
        """Catch unescaped \\b or \\f in JSON strings (which break MathJax with 'Math input error')."""
        bad = []
        for course in COURSES:
            json_files = [course / 'chapters.json'] + sorted((course / 'content').glob('*.json'))
            for jf in json_files:
                if not jf.is_file():
                    continue
                data = json.loads(jf.read_text())
                for loc, text in _iter_strings(data, str(jf.relative_to(ROOT))):
                    if '\x08' in text or '\x0c' in text:
                        bad.append(f'{loc}: contains control char (\\b or \\f)')
        self.assertEqual(bad, [])

    def test_no_unsupported_mathjax_macros_in_course_sources(self):
        """Catch \\boldsymbol (not loaded in mathjax-config.js) and single-arg \\braket{a|b}."""
        bad = []
        for course in COURSES:
            sources = sorted((course / 'content').glob('*.html')) + sorted((course / 'content').glob('*.json'))
            for src in sources:
                txt = src.read_text()
                rel = src.relative_to(ROOT)
                if '\\boldsymbol' in txt:
                    bad.append(f'{rel}: uses undefined \\boldsymbol (use \\vec or \\mathbf instead)')
                if SINGLE_ARG_BRAKET.search(txt):
                    bad.append(f'{rel}: uses 1-arg \\braket{{a|b}} (use 2-arg \\braket{{a}}{{b}})')
        self.assertEqual(bad, [])

    def test_objectives_blueprints_match_chapters(self):
        """Ensure every content/objectives.json part blueprint matches chapters.json chapter count 1-to-1."""
        bad = []
        for course in COURSES:
            obj_path = course / 'content' / 'objectives.json'
            if not obj_path.is_file():
                continue
            data = json.loads(obj_path.read_text())
            if 'parts' not in data:
                continue
            chapters = json.loads((course / 'chapters.json').read_text())
            numbered = [c for c in chapters if (c['stem'] if isinstance(c, dict) else c[0])[:2].isdigit()]
            modules = [m for p in data['parts'] for m in p.get('modules', [])]
            if len(modules) not in (len(chapters), len(numbered)):
                bad.append(f'{course.name}: objectives has {len(modules)} modules vs {len(numbered)} numbered chapters ({len(chapters)} total)')
        self.assertEqual(bad, [])


if __name__ == '__main__':
    unittest.main()
