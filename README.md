# Courses

The courses of the [Quantum Research Center](https://quantumresearch.center), served at
[quantumresearch.center/education/](https://quantumresearch.center/education/), the address they have always had.

Qubit Mechanics is the entry course; the others build on it. The front page arranges them by the order in which they can be
taken, each coloured by the field of the quantum map it belongs to.

## Layout

| Path | What it holds |
|---|---|
| `<course>/` | one course: its manuscripts in `content/`, its `outline.md`, its `build.py`, figures and scripts |
| `<course>/outline.md` | the course's chapters, sections and subsections, each heading that teaches a topic ending with that place's `{id}`; course changes start here |
| `courses.json` | the catalogue: title, level, prerequisites, summary |
| `places.json` | the places of the quantum map each page is about, for pages whose outline does not say |
| `course_builder.py`, `chapter_*.py`, `course_*.py`, `concept_asides.py` | the shared reader machinery the course builds use |
| `shared/`, `templates/`, `course.css`, `catalog.css` | shared scripts, styles and the reader template |
| `course_catalog.py` | the front page: the prerequisite map of the courses |
| `course_outline.py` | `draft COURSE` writes a first outline from the chapter headings; `check` keeps outlines, chapters and the map in step |
| `frame.py`, `site_navigation.py`, `site_logo.py`, `asset_versions.py` | the site's frame round every page (see below) |
| `build_all.py` | builds every course, the front page and `qrc.json`; `--publish _site` copies what is served |
| `checks/`, `tests/` | `python3 checks/check_courses.py`, `python3 -m unittest discover -s tests` |

## How this repository joins the site

The site and this repository share a few published files and nothing else.

- **From the site.**
  - The frame, `assets/shell.json`: the bar, its logo and links, the footer, MathJax, the six fields and their colours, and the
    versions of the site's shared scripts and stylesheets.
  - The quantum map's places, `quantum-map/data/places.json`.
  
  `frame.py` reads both from a checkout of the site beside this one (`../quantumresearchcenter`), else from the live site. The
  pages link the site's styles by path, so a change to them reaches the courses at once; a change to the bar reaches them at the
  next build.
- **To the site.** `build_all.py` writes `qrc.json`: every page served here, the places each page is about, and each course's
  outline as the map draws it. The site keeps a copy (`content/components/education.json`, refreshed by
  `python3 scripts/components.py fetch education`). It uses that copy for:
  - the map's courses layer and learning paths;
  - the course sections listed on place pages;
  - its link checks.
- **Read live by the site.** The build also writes `part.json` and `sitemap.xml`, which the site reads in the reader's browser: the courses figure on the site's landing page (each course by its chapters), the course sections on the sky, and the course entries in the bar's search and menu. A deploy of this repository reaches them at once, without a build of the site. The format is described in the site's `MAINTAINING.md` ("How the parts join").

## Building and previewing

```sh
python3 build_all.py                 # every course, the front page and qrc.json
python3 build_all.py --course computing
python3 checks/check_courses.py
python3 -m unittest discover -s tests
```

Install the check that runs before every push once per checkout. It does what the deploy does, on the commit being pushed, and
stops a push that would fail to publish:

```sh
ln -s ../../checks/check_push.sh .git/hooks/pre-push
```

The Quantum Computing course packs the site's static files into its offline edition. They come from the checkout of the site
beside this one, or the folder named by `QRC_SITE`.

To see the courses inside the site, run `python3 scripts/components.py link education` in the site's checkout. That links this
repository in as the site's `education/`, so a local server at the site's root serves both.

Code is under the Apache License 2.0 (`LICENSE`).
