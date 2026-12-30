"""Reusable Course -> Part -> Chapter -> Section Learning Objectives matrix renderer.

If a course has content/objectives.json, render_course_objectives() outputs an
interactive visualization placed below #course-map on the course landing page.

Supports two schemas:
  1. Target curriculum blueprint (`parts`): renders a 3-layer visual dashboard:
       - Top: proportional 6-stage Pipeline ribbon with clickable chapter pips
       - Middle: multi-column Swimlane Board showing every chapter card at a glance
       - Bottom: focused Chapter Inspector panel (with Prev/Next stepping)
       - Toggle: switch to "Full list" view for printing or Ctrl+F scanning
  2. Chapter-linked schema (`chapters`): maps objectives to existing chapters.json stems.

Courses without content/objectives.json return '' and remain unchanged.
"""
from html import escape as esc
import json


def load_objectives(root):
    path = root / 'content' / 'objectives.json'
    if not path.is_file():
        return None
    return json.loads(path.read_text())


def _level_slug(level):
    return (level or 'Recognize').strip().lower()


def _render_parts_blueprint(data, chapters=None):
    c_info = data.get('course', {})
    parts = data.get('parts', [])
    ch_href_by_idx = {}
    ch_num_by_idx = {}
    if chapters:
        total_bp = sum(len(p.get('modules', [])) for p in parts)
        if len(chapters) == total_bp:
            ch_href_by_idx = {i: f'{c["stem"]}.html' for i, c in enumerate(chapters, 1)}
            ch_num_by_idx = {
                i: int(c['stem'][:2]) if c['stem'][:2].isdigit() else i
                for i, c in enumerate(chapters, 1)
            }

    total_chapters = sum(len(p.get('modules', [])) for p in parts)
    total_sections = sum(
        len(m.get('sections', []))
        for p in parts
        for m in p.get('modules', [])
    )

    timeline_groups = []
    full_list_groups = []
    inspector_data = []
    ch_idx = 0

    for p_num, p in enumerate(parts, 1):
        pid = p['id']
        colour = p.get('colour', '--blue')
        mods = p.get('modules', [])
        p_label = f'Part {p_num} · {p["title"]}'

        tl_items = []
        part_sec_rows = []

        for mod in mods:
            ch_idx += 1
            disp_num = ch_num_by_idx.get(ch_idx, ch_idx)
            m_code = f'{disp_num:02}'
            m_lvl = mod.get('level', 'Recognize')
            m_slug = _level_slug(m_lvl)
            secs = mod.get('sections', [])
            is_first = ch_idx == 1

            tl_items.append(
                f'<li>'
                f'<button type="button" class="obj-tl-item{" is-selected" if is_first else ""}" '
                f'data-obj-select="ch:{ch_idx}" aria-pressed="{"true" if is_first else "false"}" '
                f'style="--swatch:var({esc(colour)})">'
                f'<span class="obj-tl-node" aria-hidden="true"></span>'
                f'<span class="obj-tl-num">{esc(m_code)}</span>'
                f'<span class="obj-tl-title">{esc(mod["title"])}</span>'
                f'</button>'
                f'</li>'
            )

            sec_payload = []
            for s_num, sec in enumerate(secs, 1):
                s_code = f'{disp_num}.{s_num}'
                s_lvl = sec.get('level', 'Recognize')
                s_deliv = sec.get('deliverable', '')
                sec_payload.append({
                    'code': s_code,
                    'title': sec['title'],
                    'objective': sec.get('objective', ''),
                    'level': s_lvl,
                    'levelSlug': _level_slug(s_lvl),
                    'deliverable': s_deliv,
                })
                deliv_html = f'<small class="obj-deliverable">Try it: {esc(s_deliv)}</small>' if s_deliv else ''
                part_sec_rows.append(
                    f'<tr>'
                    f'<td class="obj-sec-name"><span>{esc(s_code)}</span> {esc(sec["title"])}'
                    f'<small class="obj-parent-ch">Ch. {esc(m_code)} · {esc(mod["title"])}</small></td>'
                    f'<td class="obj-sec-text">{esc(sec.get("objective", ""))}{deliv_html}</td>'
                    f'<td class="obj-sec-meta">'
                    f'<span class="obj-level is-{esc(_level_slug(s_lvl))}">{esc(s_lvl)}</span>'
                    f'</td></tr>'
                )

            inspector_data.append({
                'index': ch_idx,
                'code': m_code,
                'title': mod['title'],
                'href': ch_href_by_idx.get(ch_idx, ''),
                'objective': mod.get('objective', ''),
                'level': m_lvl,
                'levelSlug': m_slug,
                'partId': pid,
                'partNum': p_num,
                'partTitle': p['title'],
                'partLabel': p_label,
                'colour': colour,
                'sections': sec_payload,
            })

        timeline_groups.append(
            f'<div class="obj-tl-group" style="--swatch:var({esc(colour)})">'
            f'<button type="button" class="obj-tl-part" data-obj-select="part:{esc(pid)}" '
            f'aria-pressed="false" style="--swatch:var({esc(colour)})">'
            f'<span class="obj-dot" style="--swatch:var({esc(colour)})" aria-hidden="true"></span>'
            f'<span class="obj-tl-part-label">{p_num}. {esc(p["title"])}</span>'
            f'<span class="obj-tl-part-count">{len(mods)}</span>'
            f'</button>'
            f'<ol class="obj-tl-list">{"".join(tl_items)}</ol>'
            f'</div>'
        )

        full_list_groups.append(
            f'<section class="obj-pillar-group" data-pillar-group="{esc(pid)}" style="--swatch:var({esc(colour)})">'
            f'<header><h3><i class="obj-dot" style="--swatch:var({esc(colour)})"></i> {esc(p_label)}</h3>'
            f'<p>{esc(p.get("outcome", ""))}</p></header>'
            f'<div class="obj-sec-wrap"><table class="obj-sec-table"><tbody>{"".join(part_sec_rows)}</tbody></table></div>'
            f'</section>'
        )

    # Pre-render Chapter 01 inside the right-hand detail panel
    first = inspector_data[0]
    first_rows = ''.join(
        f'<tr>'
        f'<td class="obj-sec-name"><span>{esc(s["code"])}</span> {esc(s["title"])}</td>'
        f'<td class="obj-sec-text">{esc(s["objective"])}'
        + (f'<small class="obj-deliverable">Try it: {esc(s["deliverable"])}</small>' if s['deliverable'] else '')
        + f'</td>'
        f'<td class="obj-sec-meta"><span class="obj-level is-{esc(s["levelSlug"])}">{esc(s["level"])}</span></td>'
        f'</tr>'
        for s in first['sections']
    )
    inspector_initial = (
        f'<div class="obj-insp-head" style="--swatch:var({esc(first["colour"])})">'
        f'<div class="obj-insp-meta">'
        f'<span class="obj-insp-code">Chapter {esc(first["code"])} of {total_chapters}</span>'
        f'<span class="obj-part-tag" style="--swatch:var({esc(first["colour"])})">'
        f'<i class="obj-dot" style="--swatch:var({esc(first["colour"])})"></i>{esc(first["partLabel"])}</span>'
        f'<span class="obj-level is-{esc(first["levelSlug"])}">{esc(first["level"])}</span>'
        f'</div>'
        f'<div class="obj-insp-nav">'
        f'<button type="button" class="obj-chip-btn" data-obj-prev disabled>← Previous</button>'
        f'<button type="button" class="obj-chip-btn" data-obj-next>Next →</button>'
        f'</div>'
        f'</div>'
        f'<h3 class="obj-insp-title">{esc(first["title"])}</h3>'
        f'<p class="obj-insp-goal">{esc(first["objective"])}</p>'
        f'<div class="obj-sec-wrap"><table class="obj-sec-table"><tbody>{first_rows}</tbody></table></div>'
    )

    parts_payload = [
        {
            'id': p['id'],
            'num': p_num,
            'title': p['title'],
            'label': f'Part {p_num} · {p["title"]}',
            'outcome': p.get('outcome', ''),
            'colour': p.get('colour', '--blue'),
            'chapters': [
                {
                    'index': it['index'],
                    'code': it['code'],
                    'title': it['title'],
                    'objective': it['objective'],
                    'level': it['level'],
                    'levelSlug': it['levelSlug'],
                    'sectionCount': len(it['sections']),
                }
                for it in inspector_data
                if it['partId'] == p['id']
            ],
        }
        for p_num, p in enumerate(parts, 1)
    ]

    arc_note = c_info.get('note', '')
    note_html = f'<p class="obj-blueprint-note">{esc(arc_note)}</p>' if arc_note else ''
    payload_json = json.dumps(
        {'parts': parts_payload, 'chapters': inspector_data},
        ensure_ascii=False,
    ).replace('</', '<\\/')

    return (
        '<section id="learning-objectives" class="obj-band obj-is-blueprint" aria-labelledby="obj-heading">'
        '<div class="obj-inner obj-inner-wide">'
        '<header class="obj-head">'
        '<p class="obj-kicker">Course Learning Objectives</p>'
        '<h2 id="obj-heading">What you will be able to do</h2>'
        f'<p class="obj-north-star">{esc(c_info.get("statement", ""))}</p>'
        f'{note_html}'
        '</header>'
        '<div class="obj-toolbar">'
        '<div class="obj-view-toggle" role="tablist" aria-label="Blueprint layout">'
        '<button type="button" role="tab" aria-selected="true" class="is-active" data-bp-view="timeline">Timeline</button>'
        '<button type="button" role="tab" aria-selected="false" data-bp-view="list">Full list</button>'
        '</div>'
        f'<p class="obj-summary" data-obj-status aria-live="polite">{len(parts)} parts · {total_chapters} chapters · {total_sections} section objectives</p>'
        '</div>'
        '<div class="obj-split" data-bp-panel="timeline">'
        f'<nav class="obj-tl" aria-label="Course chapters timeline">{"".join(timeline_groups)}</nav>'
        f'<article class="obj-detail" data-obj-inspector aria-live="polite">{inspector_initial}</article>'
        '</div>'
        f'<div class="obj-pillar-groups" data-bp-panel="list" hidden>{"".join(full_list_groups)}</div>'
        f'<script type="application/json" id="obj-blueprint-data">{payload_json}</script>'
        '</div></section>'
    )


def render_course_objectives(course, chapters):
    data = load_objectives(course.root)
    if not data:
        return ''
    if 'parts' in data:
        return _render_parts_blueprint(data, chapters)

    c_info = data.get('course', {})
    pillars = c_info.get('pillars', [])
    pillar_by_id = {p['id']: p for p in pillars}
    ch_map = data.get('chapters', {})

    pillar_counts = {p['id']: 0 for p in pillars}
    chapter_rows_html = []
    by_pillar_sections = {p['id']: [] for p in pillars}

    for i, ch in enumerate(chapters, 1):
        stem = ch['stem']
        cd = ch_map.get(stem, {})
        c_obj = cd.get('objective', '')
        c_lvl = cd.get('level', '')
        c_pils = [pid for pid in cd.get('pillars', []) if pid in pillar_by_id]
        sec_map = cd.get('sections', {})

        dots_html = ''.join(
            f'<i class="obj-dot" style="--swatch:var({esc(pillar_by_id[pid]["colour"])})" '
            f'title="{esc(pillar_by_id[pid]["label"])}"></i>'
            for pid in c_pils
        )
        sec_rows = []
        for s in ch.get('sections', []):
            sid = s['id']
            sd = sec_map.get(sid, {})
            s_obj = sd.get('objective', '')
            s_lvl = sd.get('level', '')
            s_pil = sd.get('pillar', c_pils[0] if c_pils else '')
            if s_pil in pillar_counts:
                pillar_counts[s_pil] += 1
            pil_obj = pillar_by_id.get(s_pil)
            pil_colour = pil_obj['colour'] if pil_obj else '--blue'
            pil_label = pil_obj['label'] if pil_obj else ''
            href = f'{esc(stem)}.html#{esc(sid)}'

            sec_rows.append(
                f'<tr data-pillar="{esc(s_pil)}">'
                f'<td class="obj-sec-name"><a href="{href}"><span>{esc(s["number"])}</span> {esc(s["title"])}</a></td>'
                f'<td class="obj-sec-text">{esc(s_obj)}</td>'
                f'<td class="obj-sec-meta">'
                f'<span class="obj-level is-{esc(_level_slug(s_lvl))}">{esc(s_lvl)}</span>'
                + (f'<i class="obj-dot" style="--swatch:var({esc(pil_colour)})" title="{esc(pil_label)}"></i>' if pil_obj else '')
                + f'</td></tr>'
            )
            if s_pil in by_pillar_sections:
                by_pillar_sections[s_pil].append({
                    'ch_num': f'{i:02}',
                    'ch_title': ch['title'],
                    'sec_num': s['number'],
                    'sec_title': s['title'],
                    'href': href,
                    'objective': s_obj,
                    'level': s_lvl,
                })

        pil_attr = ' '.join(c_pils)
        open_attr = ' open' if i <= 2 else ''
        sec_count = len(ch.get('sections', []))
        chapter_rows_html.append(
            f'<details class="obj-chapter" data-pillars="{esc(pil_attr)}"{open_attr}>'
            f'<summary>'
            f'<span class="obj-ch-num">{i:02}</span>'
            f'<span class="obj-ch-main">'
            f'<span class="obj-ch-title-row">'
            f'<span class="obj-ch-title">{esc(ch["title"])}</span>'
            f'<span class="obj-ch-count">{sec_count} sec</span>'
            f'<span class="obj-level is-{esc(_level_slug(c_lvl))}">{esc(c_lvl)}</span>'
            f'<span class="obj-dots" aria-hidden="true">{dots_html}</span>'
            f'</span>'
            f'<span class="obj-ch-goal">{esc(c_obj)}</span>'
            f'</span>'
            f'<a class="obj-ch-jump" href="{esc(stem)}.html" aria-label="Open Chapter {i}: {esc(ch["title"])}">Open →</a>'
            f'</summary>'
            f'<div class="obj-sec-wrap">'
            f'<table class="obj-sec-table"><tbody>{"".join(sec_rows)}</tbody></table>'
            f'</div>'
            f'</details>'
        )

    pillar_cards = ''.join(
        f'<button type="button" class="obj-pillar-card" data-pillar-filter="{esc(p["id"])}" '
        f'aria-pressed="false" style="--swatch:var({esc(p["colour"])})">'
        f'<span class="obj-pillar-top">'
        f'<i class="obj-dot" style="--swatch:var({esc(p["colour"])})"></i>'
        f'<strong>{esc(p["label"])}</strong>'
        f'<span class="obj-pillar-count">{pillar_counts.get(p["id"], 0)}</span>'
        f'</span>'
        f'<span class="obj-pillar-outcome">{esc(p["outcome"])}</span>'
        f'</button>'
        for p in pillars
    )

    pillar_groups_html = []
    for p in pillars:
        items = by_pillar_sections.get(p['id'], [])
        rows = ''.join(
            f'<tr>'
            f'<td class="obj-sec-name"><a href="{it["href"]}"><span>{esc(it["sec_num"])}</span> {esc(it["sec_title"])}</a>'
            f'<small class="obj-parent-ch">Ch. {esc(it["ch_num"])} · {esc(it["ch_title"])}</small></td>'
            f'<td class="obj-sec-text">{esc(it["objective"])}</td>'
            f'<td class="obj-sec-meta"><span class="obj-level is-{esc(_level_slug(it["level"]))}">{esc(it["level"])}</span></td>'
            f'</tr>'
            for it in items
        )
        pillar_groups_html.append(
            f'<section class="obj-pillar-group" data-pillar-group="{esc(p["id"])}" style="--swatch:var({esc(p["colour"])})">'
            f'<header><h3><i class="obj-dot" style="--swatch:var({esc(p["colour"])})"></i> {esc(p["label"])}</h3>'
            f'<p>{esc(p["outcome"])}</p></header>'
            f'<div class="obj-sec-wrap"><table class="obj-sec-table"><tbody>{rows}</tbody></table></div>'
            f'</section>'
        )

    total_sections = sum(len(c.get('sections', [])) for c in chapters)
    return (
        '<section id="learning-objectives" class="obj-band" aria-labelledby="obj-heading">'
        '<div class="obj-inner">'
        '<header class="obj-head">'
        '<p class="obj-kicker">Course Learning Objectives</p>'
        '<h2 id="obj-heading">What you will be able to do</h2>'
        f'<p class="obj-north-star">{esc(c_info.get("statement", ""))}</p>'
        '</header>'
        f'<div class="obj-pillars" role="group" aria-label="Filter objectives by learning pillar">{pillar_cards}</div>'
        '<div class="obj-toolbar">'
        '<div class="obj-view-toggle" role="tablist" aria-label="Objectives layout">'
        '<button type="button" role="tab" aria-selected="true" class="is-active" data-obj-view="chapter">By chapter</button>'
        '<button type="button" role="tab" aria-selected="false" data-obj-view="pillar">By pillar</button>'
        '</div>'
        '<div class="obj-actions">'
        '<button type="button" class="obj-chip-btn" data-obj-clear hidden>Clear filter</button>'
        '<button type="button" class="obj-chip-btn" data-obj-expand>Expand all</button>'
        '<button type="button" class="obj-chip-btn" data-obj-collapse>Collapse all</button>'
        '</div>'
        f'<p class="obj-summary" data-obj-status aria-live="polite">{len(chapters)} chapters · {total_sections} section objectives</p>'
        '</div>'
        f'<div class="obj-list" data-obj-panel="chapter">{"".join(chapter_rows_html)}</div>'
        f'<div class="obj-pillar-groups" data-obj-panel="pillar" hidden>{"".join(pillar_groups_html)}</div>'
        '</div></section>'
    )
