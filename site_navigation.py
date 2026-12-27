"""The site bar's links and a page's breadcrumb, for the pages of this repository.

The links come from the site's frame (frame.py): Map, Courses, News, Research and Tools, with Courses marked as the
section every page here belongs to. The breadcrumb leads from the map: Map › Courses › the course › the chapter.
"""
from html import escape

from frame import shell
from site_logo import site_logo

SECTIONS = [tuple(s) for s in shell()['sections']]


def site_navigation(source):
    """The bar's links for a page at `source` (a path inside this repository), with Courses marked."""
    root = '../' * (source.count('/') + 1)
    return shell()['nav'].replace('{root}', root).replace('data-section="courses"', 'data-section="courses" aria-current="location"')


COURSE_NAV = site_navigation('course/index.html')


def crumbs(source, title, middle=()):
    """Map › Courses › the steps in `middle` ((path inside this repository, label)) › the page."""
    depth = source.count('/')
    root, here = '../' * (depth + 1), '../' * depth
    items = [(root + 'map/index.html', 'Map')] + ([] if source == 'index.html' else [(here + 'index.html', 'Courses')])
    items += [(here + path, label) for path, label in middle]
    links = ''.join(f'<li><a href="{escape(h, quote=True)}">{escape(label)}</a></li>' for h, label in items)
    return f'<nav class="breadcrumbs site-crumbs" aria-label="Breadcrumb"><ol>{links}<li><span aria-current="page">{escape(title)}</span></li></ol></nav>'


def course_bits(slug, course_title, stem, title):
    """A course page's header logo and its breadcrumb: Map › Courses › the course › the chapter."""
    source = f'{slug}/{stem}.html' if stem != 'index' else f'{slug}/index.html'
    middle = [] if stem == 'index' else [(f'{slug}/index.html', course_title)]
    return site_logo('editorial-brand', '../../index.html'), crumbs(source, course_title if stem == 'index' else title, middle)
