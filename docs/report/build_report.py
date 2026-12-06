# -*- coding: utf-8 -*-
"""Builds the Phase 4 Word report: python build_report.py  ->  ../../../24F-0815_24F-0763_24F-0701_P4.docx"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_COLOR_INDEX
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, Inches, RGBColor, Cm

sys.path.insert(0, os.path.dirname(__file__))
import content as C

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SHOTS = os.path.join(ROOT, 'docs', 'screenshots')
LOFI = os.path.join(HERE, 'lofi')
GEN = os.path.join(HERE, 'generated')
OUT = os.path.abspath(os.path.join(ROOT, '..', '24F-0815_24F-0763_24F-0701_P4.docx'))
LOGO = os.path.join(HERE, 'fast_logo.png')
os.makedirs(GEN, exist_ok=True)

FONT = 'Cambria'
GREY = 'D9D9D9'
fig_no = 0
tab_no = 0
FIG = {}  # shot key -> figure number

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
for m in ('left_margin', 'right_margin'):
    setattr(sec, m, Inches(1))
sec.top_margin, sec.bottom_margin = Inches(0.9), Inches(0.9)
WIDTH = Inches(6.27)

st = doc.styles['Normal']
st.font.name = FONT
st.font.size = Pt(11)
st.element.rPr.rFonts.set(qn('w:eastAsia'), FONT)
pf = st.paragraph_format
pf.line_spacing = 1.0
pf.space_after = Pt(6)
pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
for name, size in [('Heading 1', 15), ('Heading 2', 13), ('Heading 3', 11.5)]:
    h = doc.styles[name]
    h.font.name = FONT
    h.font.size = Pt(size)
    h.font.bold = True
    h.font.color.rgb = RGBColor(0x1F, 0x1F, 0x1F)
    h.element.rPr.rFonts.set(qn('w:eastAsia'), FONT)
    h.paragraph_format.space_before = Pt(12)
    h.paragraph_format.space_after = Pt(6)
    h.paragraph_format.keep_with_next = True


# ---------------------------------------------------------------- helpers
def runs(p, text, bold=False, italic=False, size=None):
    """Adds text; [[...]] becomes a yellow-highlighted placeholder; **x** bold."""
    for part in re.split(r'(\[\[.*?\]\]|\*\*.*?\*\*)', text):
        if not part:
            continue
        if part.startswith('[['):
            r = p.add_run(part[2:-2])
            r.font.highlight_color = WD_COLOR_INDEX.YELLOW
            r.bold = True
        elif part.startswith('**'):
            r = p.add_run(part[2:-2])
            r.bold = True
        else:
            r = p.add_run(part)
            r.bold = bold
        r.italic = italic
        if size:
            r.font.size = Pt(size)
    return p


def para(text='', bold=False, align=None, size=None, italic=False, after=None):
    p = doc.add_paragraph()
    runs(p, text, bold=bold, italic=italic, size=size)
    if align is not None:
        p.alignment = align
    if after is not None:
        p.paragraph_format.space_after = Pt(after)
    return p


def bullet(text):
    p = doc.add_paragraph(style='List Bullet')
    runs(p, text)
    return p


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill)
    tcPr.append(shd)


def cell_text(cell, text, bold=False, size=9.5, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ''
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_after = Pt(0)
    runs(p, str(text), bold=bold, size=size)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def caption(kind, text):
    global fig_no, tab_no
    if kind == 'Figure':
        fig_no += 1
        n = fig_no
    else:
        tab_no += 1
        n = tab_no
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(10)
    r = p.add_run(f'{kind} {n}. ')
    r.bold = True
    r.font.size = Pt(10)
    runs(p, text, size=10)
    p.runs[-1].bold = True if False else p.runs[-1].bold
    for rr in p.runs:
        rr.bold = True
        rr.font.size = Pt(10)
    return n


def table(headers, rows, widths=None, cap=None, size=9.5, header_fill=GREY, first_col_bold=False):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        cell_text(t.rows[0].cells[i], h, bold=True, size=size)
        shade(t.rows[0].cells[i], header_fill)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cell_text(cells[i], v, bold=(first_col_bold and i == 0), size=size)
    # repeat header row
    trPr = t.rows[0]._tr.get_or_add_trPr()
    th = OxmlElement('w:tblHeader')
    th.set(qn('w:val'), 'true')
    trPr.append(th)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Inches(w)
    if cap:
        caption('Table', cap)
    else:
        doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def kv_table(rows, cap=None, widths=(1.75, 4.5)):
    t = doc.add_table(rows=0, cols=2)
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for k, v in rows:
        c = t.add_row().cells
        cell_text(c[0], k, bold=True)
        shade(c[0], 'F2F2F2')
        cell_text(c[1], v)
        c[0].width, c[1].width = Inches(widths[0]), Inches(widths[1])
    if cap:
        caption('Table', cap)
    return t


def section_box(title, marks):
    if not title.startswith('Section 1 '):
        page_break()
    t = doc.add_table(rows=1, cols=2)
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    a, b = t.rows[0].cells
    cell_text(a, title, bold=True, size=12)
    a.paragraphs[0].style = doc.styles['Heading 1']
    a.paragraphs[0].paragraph_format.space_before = Pt(6)
    cell_text(b, marks, bold=True, size=12, align=WD_ALIGN_PARAGRAPH.CENTER)
    a.width, b.width = Inches(5.5), Inches(0.75)
    for c in (a, b):
        c.paragraphs[0].paragraph_format.space_before = Pt(6)
        c.paragraphs[0].paragraph_format.keep_with_next = True
        c.paragraphs[0].paragraph_format.space_after = Pt(6)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def image(path, cap, width=WIDTH, key=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(path, width=width)
    n = caption('Figure', cap)
    if key:
        FIG[key] = n
    return n


def image_pair(items):
    """items: [(path, caption, key)] two per row with own captions."""
    for i in range(0, len(items), 2):
        pair = items[i:i + 2]
        t = doc.add_table(rows=2, cols=2)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        for j, (path, cap, key) in enumerate(pair):
            c = t.rows[0].cells[j]
            c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
            c.paragraphs[0].add_run().add_picture(path, width=Inches(3.05))
            global fig_no
            fig_no += 1
            FIG[key] = fig_no
            cp = t.rows[1].cells[j].paragraphs[0]
            cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = cp.add_run(f'Figure {fig_no}. ')
            r.bold = True
            r.font.size = Pt(9.5)
            r2 = cp.add_run(cap)
            r2.bold = True
            r2.font.size = Pt(9.5)
        for row in t.rows:  # never split an image from its caption
            trPr = row._tr.get_or_add_trPr()
            cs = OxmlElement('w:cantSplit')
            cs.set(qn('w:val'), 'true')
            trPr.append(cs)
        for c in t.rows[0].cells:
            c.paragraphs[0].paragraph_format.keep_with_next = True
        doc.add_paragraph().paragraph_format.space_after = Pt(2)


def shot(key):
    return os.path.join(SHOTS, f'{key}.png')


def page_break():
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def font(size, bold=False):
    for f in (['C:/Windows/Fonts/segoeuib.ttf'] if bold else ['C:/Windows/Fonts/segoeui.ttf']) + ['C:/Windows/Fonts/arial.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def side_by_side(left, right, l_label, r_label, out, hotspots=None):
    a = Image.open(left).convert('RGB')
    b = Image.open(right).convert('RGB')
    h = 900
    a = a.resize((int(a.width * h / a.height), h))
    b = b.resize((int(b.width * h / b.height), h))
    if hotspots:
        d = ImageDraw.Draw(a, 'RGBA')
        for x, y, w, hh in hotspots:
            d.rectangle([x * a.width / 1440, y * h / 900, (x + w) * a.width / 1440, (y + hh) * h / 900], outline=(24, 160, 251, 255), width=4, fill=(24, 160, 251, 40))
    pad, top = 40, 90
    W = a.width + b.width + pad * 3
    img = Image.new('RGB', (W, h + top + pad), (255, 255, 255))
    img.paste(a, (pad, top))
    img.paste(b, (pad * 2 + a.width, top))
    d = ImageDraw.Draw(img)
    f = font(44, True)
    d.text((pad, 22), l_label, fill=(27, 29, 46), font=f)
    d.text((pad * 2 + a.width, 22), r_label, fill=(27, 29, 46), font=f)
    for x0, im in ((pad, a), (pad * 2 + a.width, b)):
        d.rectangle([x0 - 1, top - 1, x0 + im.width, top + h], outline=(200, 202, 214), width=2)
    img.save(out, optimize=True)
    return out


def split_tall(path, parts, out_prefix):
    im = Image.open(path).convert('RGB')
    step = im.height // parts
    outs = []
    for i in range(parts):
        box = (0, i * step, im.width, im.height if i == parts - 1 else (i + 1) * step)
        o = f'{out_prefix}-{i + 1}.png'
        im.crop(box).save(o, optimize=True)
        outs.append(o)
    return outs


boxes = json.load(open(os.path.join(SHOTS, 'boxes.json'), encoding='utf-8'))

# ================================================================ COVER
p = para('National University of Computer and Emerging Sciences', bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
if os.path.exists(LOGO):
    lp = doc.add_paragraph()
    lp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    lp.add_run().add_picture(LOGO, width=Inches(1.3))
para('')
para('Project Phase 04', bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=28, after=2)
para('High-Fidelity Figma Design and Working Application', align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
para('Applied Human Computer Interaction — CS3014 — Fall 2026', bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
para('')
para('OUR IDEA', bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=12, after=2)
para('CoFound — Multi-Agent Workspace for Startup Planning', bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=16)
para('')
table(['Sr.', 'Roll Number', 'Name', 'Section'], [(str(i + 1), r, n, s) for i, (r, n, s, _) in enumerate(C.MEMBERS)], widths=(0.5, 1.4, 3.0, 1.2), size=11)
para('Group leader: Muhammad Jawad ul Hassan (24F-0815)', align=WD_ALIGN_PARAGRAPH.CENTER)
para('')
para('Department of Computer Science · Submitted 6 December 2026', bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)

# header / footer
for s in doc.sections:
    hp = s.header.paragraphs[0]
    hp.text = 'CS3014 - Applied HCI - Project Phase 04 - CoFound'
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for r in hp.runs:
        r.italic = True
        r.font.size = Pt(9)
    fp = s.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run('Page ')
    r.font.size = Pt(9)
    for code in ('begin', None, 'end'):
        if code:
            fc = OxmlElement('w:fldChar')
            fc.set(qn('w:fldCharType'), code)
            rr = fp.add_run()
            rr._r.append(fc)
        else:
            it = OxmlElement('w:instrText')
            it.set(qn('xml:space'), 'preserve')
            it.text = 'PAGE'
            rr = fp.add_run()
            rr._r.append(it)
page_break()

# ================================================================ SECTION 1
section_box('Section 1 — Group Details and Links', '05')
table(['Sr.', 'Roll Number', 'Name', 'Section', 'Main Contribution in Phase 4'], [(str(i + 1), r, n, s, c) for i, (r, n, s, c) in enumerate(C.MEMBERS)], widths=(0.35, 0.9, 1.5, 0.75, 2.8), cap='Group members and Phase 4 contributions')
kv_table([
    ('Project Title', 'CoFound — Multi-Agent Workspace for Startup Planning'),
    ('Platform and frame size', 'Windows desktop app (Electron), window and Figma frame 1440 × 900 (the same frame as Phase 3) with a 256 px left sidebar. The same code also runs as a web version.'),
    ('Changes since Phase 3', C.CHANGES),
    ('Figma design file (view-only)', f'{C.FIGMA_FILE}  (shared as “Anyone with the link can view”)'),
    ('Figma prototype (view-only)', f'{C.FIGMA_PROTO}  (page “2 · Hi-fi Screens & Prototype”, flows T1, T2, T3, T3b and Onboarding)'),
    ('GitHub repository', 'https://github.com/Tahir0763/Cofound (public; README explains install, run, test login and who built what)'),
    ('App link (installer)', 'Windows installer and portable app: https://github.com/Tahir0763/Cofound/releases/latest (CoFound-Setup-1.0.0.exe, CoFound-1.0.0-portable.exe). The web version runs from the repository (npm run build, npm start). Test login: demo@cofound.app / Demo2026. AI: AI → Set Gemini API key… (free key from aistudio.google.com/apikey).'),
    ('Demo video (3–5 min)', '[[Unlisted YouTube or Google Drive link — every member speaks]]'),
    ('Generative AI declaration', C.AI_DECLARATION),
], cap='Project details and links')

# ================================================================ SECTION 2
section_box('Section 2 — Design System and Style Guide', '10')
para('The design system lives on page “1 · Cover & Design System” of the Figma file and in the code as one token file (client/src/styles/tokens.css), so the Figma file and the app use the same values (Golden Rule 1, strive for consistency [1]). In Figma the 41 tokens are variables with code syntax (for example var(--c-primary)), the type ramp is nine text styles, and every component binds its fills, strokes, padding and radius to those variables.')
doc.add_heading('2.1 Colours', 2)
para('Each colour has a role. Contrast was calculated with the WCAG relative-luminance formula for every text pair (normal text needs 4.5:1, large text and UI parts 3:1 [3]). Status is never shown by colour alone: every state also has an icon and a word (for example an hourglass and “Waiting for you”).')
table(['Colour Name', 'Hex', 'Used For', 'Text on It', 'Contrast Ratio', 'Passes AA?'], C.COLOURS, widths=(1.0, 0.75, 1.9, 1.0, 0.75, 0.9), cap='Colour roles and WCAG 2.2 contrast checks')
para('¹ WCAG does not require contrast for disabled controls; we kept 4.24:1 so the label stays readable.', size=9)
doc.add_heading('2.2 Typography, Spacing and Icons', 2)
table(['Style', 'Font', 'Size / Weight', 'Used For'], C.TYPE, widths=(1.1, 0.8, 1.8, 2.6), cap='Type ramp (Inter, Google Fonts)')
bullet('**Body text** is 16 px everywhere (never smaller for reading text). Urdu is not supported in this release: only 2 of 24 survey respondents asked for it (Phase 2), so it stays future work.')
bullet('**Spacing:** multiples of 8 px (4 px for fine steps): 4, 8, 12, 16, 24, 32, 40, 48, 64. **Radius:** 10 px buttons and fields, 16 px cards, pill for chips. **Touch/click targets:** at least 44 px.')
bullet('**Grid:** 248 px sidebar + content area (max 1280 px) on a 12-column grid with 24 px gutters; the main + side-panel layout uses 8 + 4 columns. Below 1180 px side panels move under the content.')
bullet('**Icons:** Lucide (ISC licence), 20 px, 2 px stroke, always paired with a text label.')
doc.add_heading('2.3 Components', 2)
table(['Component', 'Variants Built (Figma and code)'], C.COMPONENTS, widths=(1.4, 4.9), cap='Components and their state variants')
para('The figures below are the living style guide built from the same tokens (theme v2). In Figma the tokens are 41 variables and the components are bound to them, so the design-system page shows the same colours.')
parts = split_tall(shot('DS-style-guide'), 2, os.path.join(GEN, 'style-guide'))
image(parts[0], 'Design system (theme v2): colour roles with contrast, typography, spacing and buttons in every state', width=Inches(5.4))
image(parts[1], 'Design system (theme v2): input states, navigation states, status chips, cards and feedback components', width=Inches(5.4))

# ================================================================ SECTION 3
section_box('Section 3 — Design Exploration, Critique and Selection', '15')
doc.add_heading('3.1 Phase 3 Feedback Addressed', 2)
table(['Feedback from Phase 3 (Critique, User Check, Instructor)', 'What We Changed in Hi-Fi', 'Screen(s)'], C.P3_FEEDBACK, widths=(2.4, 3.0, 0.9), cap='Phase 3 feedback and the hi-fi changes it caused')
doc.add_heading('3.2 Design Alternatives', 2)
para('For Home and the main screen of two core tasks (T1 Idea Input, T2 Approval Gate) we designed two hi-fi versions with the same design system. The versions differ in a real decision — layout, input method or the way approval is earned — not in colour. Both versions are on Figma page “3 · Design Alternatives (A/B)”.')
for screen, a, b, decision in C.AB:
    para(f'**{screen}.** {decision}')
    out = side_by_side(shot(a), shot(b), 'Version A', 'Version B', os.path.join(GEN, f'ab-{b}.png'))
    image(out, f'{screen}: Version A (left) and Version B (right)')
doc.add_heading('3.3 Critique', 2)
para('Critique came from two sources: the same peer group that reviewed us in Phase 3 (24F-0760, 24F-0798, 24F-0605), using the “I like…, I wonder…, What if…” format, and three target users (P1–P3) from our quick user check. Their notes on Home, Idea Input and the Approval Gate were applied to Versions A and B of those screens. We recorded what each source said and, above all, why.')
table(['Source', 'Who', 'What we asked / showed', 'What they said'], C.CRITIQUE_PLAN, widths=(1.5, 1.2, 2.0, 1.6), cap='Critique sources and results')
para('Users’ reasons mattered more than their votes: for example P2’s comment that even one confirmation is “annoying if I approve a lot” ruled out Version B’s per-claim ticking, while the peer group’s request to make Low-confidence claims visible was kept from B (Table 3.4).')
doc.add_heading('3.4 Selection and Justification', 2)
table(['Screen', 'Critique of A', 'Critique of B', 'Selected (A / B / Mix)', 'Why — Evidence and Principle'], C.SELECTION, widths=(0.8, 1.45, 1.45, 0.95, 1.65), size=9, cap='Selection of the final design for each key screen')

# ================================================================ SECTION 4
section_box('Section 4 — Screen-by-Screen Documentation', '25')
para('Screens follow the Phase 2 sitemap order with the same IDs (S-01 to S-14). For each screen the default state is shown first, then every other state, then the screen profile (4.1) and the elements table (4.2). All figures are 1440 × 900 captures of the working app; the same images are the hi-fi frames in Figma (page 2), where they carry the prototype hotspots. Sample content is realistic (Hira’s tiffin service, Sana’s bakery); the purple “Demo data” chip appears because the screenshots were taken without a Gemini key.')
for sid, name, figs, prof, elements in C.SCREENS:
    page_break()
    doc.add_heading(f'{sid} {name}', 2)
    first_key, first_cap = figs[0]
    image(shot(first_key), f'{sid} {name} — {first_cap}', key=first_key)
    rest = [(shot(k), f'{sid} — {c}', k) for k, c in figs[1:]]
    if rest:
        image_pair(rest)
    if sid in ('S-04', 'S-05', 'S-07', 'S-09', 'S-11', 'S-12'):
        out = side_by_side(os.path.join(LOFI, f'{sid}.png'), shot(first_key), 'Phase 3 lo-fi', 'Phase 4 hi-fi', os.path.join(GEN, f'lofi-{sid}.png'))
        image(out, f'{sid}: Phase 3 wireframe (left) grown into the Phase 4 hi-fi screen (right)')
    figrefs = ', '.join(f'{c} (Figure {FIG[k]})' for k, c in figs)
    doc.add_heading(f'4.1 Screen Profile — {sid}', 3)
    kv_table([
        ('Screen ID and name', f'{sid} {name}'),
        ('Hi-fi design', f'Figure {FIG[first_key]} — default state. Other states: {figrefs}.'),
        ('Purpose', prof['purpose']),
        ('Persona and user story', prof['persona']),
        ('How the user arrives', prof['arrives']),
        ('Where the user can go', prof['goes']),
        ('Primary action', prof['primary']),
        ('States designed', prof['states']),
        ('Exact messages shown', prof['messages']),
        ('Accessibility', prof['access'] + ' Contrast of all text ≥ 4.5:1 (Table 2); targets ≥ 44 px; full keyboard access with visible focus ring.'),
        ('Design rationale', prof['rationale']),
        ('Critique received and response', prof['critique']),
        ('Change from lo-fi (Phase 3)', prof['lofi']),
        ('Built in the app?', prof['built']),
    ], cap=f'{sid} screen profile')
    doc.add_heading(f'4.2 Elements and Functionality — {sid}', 3)
    table(['Element', 'Type', 'What It Does', 'Rules / Validation', 'Feedback to User'], elements, widths=(1.25, 1.0, 1.55, 1.35, 1.15), size=9, cap=f'{sid} elements and functionality')

# ================================================================ SECTION 5
section_box('Section 5 — States, Feedback and Error Handling', '10')
doc.add_heading('5.1 State Coverage Matrix', 2)


def ref(v):
    out = []
    for part in v.split(', '):
        k = part.rstrip('*')
        out.append(f'Fig {FIG[k]}' if k in FIG else part)
    return ', '.join(out)


# App-wide state figures first need numbers: add them in 5.2; pre-register by placing 5.2 figures before matrix rows reference them
app_imgs = [(shot(k), f'App-wide state — {s}', k) for s, _, _, k in C.APP_WIDE if k not in FIG]
para('Every screen has a default state and at least one other state. “N/A” gives the reason. Figures for the app-wide states are in 5.2.')
# register app-wide figures so the matrix can cite them
image_pair(app_imgs)
matrix = [(s, ref(d), ref(e), ref(l), ref(er), ref(su), ref(di), ref(of)) for s, d, e, l, er, su, di, of in C.STATE_MATRIX]
table(['Screen', 'Default', 'Empty', 'Loading', 'Error', 'Success', 'Disabled', 'Offline'], matrix, widths=(1.05, 0.6, 0.85, 0.75, 0.85, 0.75, 0.85, 0.6), size=8.5, cap='State coverage matrix (Fig = figure number)')
doc.add_heading('5.2 App-Wide States', 2)
table(['Situation', 'What the User Sees', 'Way Forward Offered', 'Figure'], [(s, w, f, f'Figure {FIG[k]}') for s, w, f, k in C.APP_WIDE], widths=(1.2, 2.6, 1.8, 0.7), cap='App-wide states')
doc.add_heading('5.3 Feedback and Confirmation', 2)
para('Every important action ends with clear feedback (Golden Rule 3) and closure (Golden Rule 4). Risky or irreversible actions ask first, and Undo is offered wherever the action can be reversed (Golden Rule 6) [1]. Error messages say what went wrong and how to fix it, in plain words — never “Error 500” or “Invalid input”; the server sends the same wording, so even an unexpected failure reads “Something went wrong on our side. Your saved work is safe. Try again in a moment.”')
table(['Action', 'Feedback and confirmation', 'Reversal'], C.FEEDBACK_LIST, widths=(1.3, 3.2, 1.8), cap='Feedback, confirmation and undo for important actions')

# ================================================================ SECTION 6
section_box('Section 6 — Interactive Figma Prototype', '10')
para(f'The prototype is on page “2 · Hi-fi Screens & Prototype” of {C.FIGMA_FILE}. It links 54 hi-fi frames with 148 hotspots. Each core task from Phase 3 is a named flow with its own starting point; dialogs (approve, delete, unsaved changes, delete all data) open as overlays and close with Cancel/Keep; “Back to …” links use Back so the user is never stuck, and the sidebar’s My Plans and Settings and Help work on every frame. Loading frames continue automatically after 1.5 s.')
table(['Flow Name', 'Start Screen', 'End Screen', 'Taps Needed', 'Error / Empty Path Included', 'Interactions Used'], C.FLOWS, widths=(1.2, 1.0, 1.1, 0.6, 1.3, 1.1), size=9, cap='Named prototype flows')
hs = [(b['x'], b['y'], b['w'], b['h']) for b in boxes['S-09-default'] if b['t'] in ('Approve', 'Request revision', 'Back to Team Floor') or b['t'].startswith('Source:') or b['t'].startswith('Model estimate')]
out = side_by_side(shot('S-09-default'), shot('S-09-confirm'), 'S-09 frame with hotspots (blue)', 'Overlay after “Approve”', os.path.join(GEN, 'proto-s09.png'), hotspots=hs)
image(out, 'Prototype detail for flow T2: hotspots on the Approval Gate frame and the confirmation overlay they open')

# ================================================================ SECTION 7
section_box('Section 7 — Working Application', '20')
para('CoFound is a full-stack Windows desktop app (Electron) with a built-in local server and database, and the same code runs as a web version: every screen of the three core tasks is built and matches the Figma design, with the real navigation, back behaviour, validation rules, messages and loading, empty and error states from Section 5. The agents run on the Google Gemini API (verified live, see below); without a key the server switches to a demo mode with realistic sample output (clearly labelled) so the interface can always be shown.')
doc.add_heading('7.1 What Was Built', 2)
bullet('**Screens and navigation:** all 14 screens (S-01 to S-14) including the three core tasks, a sidebar with five sections, breadcrumbs and “Back to …” links, browser back/forward, and deep links to any plan screen.')
bullet('**Agents:** Market Research (Gemini + Google Search grounding, so claims can cite the pages Gemini really used), Business Plan, Financial Projections (Gemini estimates the assumptions; CoFound computes the 12-month PKR projection exactly) and Project Manager (finds price disagreements, writes the summary). Gemini replies are forced into JSON schemas and checked on the server; a claim without a real source becomes “Model estimate” and can never be “High” confidence.')
bullet('**Validation and states:** the same rules and messages on the client and on the server (zod); loading, empty, error, offline and session-expired states all work.')
bullet('**Data:** SQLite on the server; plans survive restarts (an agent interrupted by a restart is shown as stopped with Try again).')
bullet('**Desktop app:** a Windows installer (CoFound-Setup-1.0.0.exe) and a portable CoFound.exe. The app starts its own server on a private 127.0.0.1 port, keeps plans in %APPDATA%\\CoFound, stores the Gemini key encrypted with Windows protected storage (menu AI → Set Gemini API key…, NFR-09), saves downloads straight to the Downloads folder and shows native Windows notifications.')
image(shot('DESKTOP-window'), 'CoFound running as a Windows desktop app (packaged CoFound.exe, Team Floor waiting for approval 1)')
bullet('**Quality:** 4 unit tests (finance model), 37 end-to-end API checks (gates, validation, auth, export, undo, error recovery) and a browser walkthrough that drives all 77 screen states, plus a smoke test of the packaged CoFound.exe — all passing.')
para('**Live Gemini run.** With our Gemini key the whole workflow ran end to end in about 33 seconds for one plan: research specific to the founder’s city and customers (for the tiffin plan it named university canteens at PKR 100–200, hostel messes and Foodpanda), priced offerings, a 12-month PKR projection, a real price disagreement (PKR 250 vs 280) and a summary ending with a concrete next step. Google’s newest models were returning “high demand” (503) and quota (429) errors that day; CoFound switched automatically to the next model in its chain, so the founder only saw progress.')
image_pair([(shot('LIVE-S-09-market'), 'Live Gemini — market research at approval 1 (no Demo data chip)', 'LIVE-S-09-market'), (shot('LIVE-S-08-market'), 'Live Gemini — Market Research Agent desk', 'LIVE-S-08-market'), (shot('LIVE-S-09-business'), 'Live Gemini — business plan at approval 2', 'LIVE-S-09-business'), (shot('LIVE-S-12-report'), 'Live Gemini — finished report', 'LIVE-S-12-report')])
doc.add_heading('7.2 Technology Stack', 2)
kv_table(C.STACK, cap='Technology stack')
doc.add_heading('7.3 Feature Status', 2)
table(['Feature / User Story', 'Screen(s)', 'Status', 'Front End Only or With Back End', 'Notes'], C.FEATURES, widths=(2.0, 0.85, 1.25, 0.95, 1.25), size=9, cap='Feature status (honest)')
doc.add_heading('7.4 Figma vs App Comparison', 2)
para('The hi-fi frames in Figma were exported from the build after each design iteration, so the screens match pixel for pixel; the differences are in behaviour that a static frame cannot show. Figures below put the Figma frame (with its prototype hotspots) next to the running app.')
for k_fig, k_app, label in [('S-04-default', 'S-04-signed-in', 'S-04 Home'), ('S-07-waiting', 'S-07-business-working', 'S-07 Team Floor'), ('S-09-default', 'S-09-business-gate', 'S-09 Review and Approve'), ('S-11-preview', 'S-11-default', 'S-11 Assumption Editor'), ('S-12-default', 'S-12-chart', 'S-12 Report')]:
    hs = [(b['x'], b['y'], b['w'], b['h']) for b in boxes.get(k_fig, []) if b['x'] > 248 and b['t']][:12]
    out = side_by_side(shot(k_fig), shot(k_app), f'Figma — {label}', 'Running app', os.path.join(GEN, f'cmp-{k_fig}.png'), hotspots=hs)
    image(out, f'{label}: Figma frame with hotspots (left) and the running app (right)')
table(['Screen', 'Difference Between Figma and App', 'Reason', 'Will Be Fixed by Phase 5?'], C.COMPARE, widths=(1.0, 2.6, 1.7, 1.0), cap='Figma vs app differences')
doc.add_heading('7.5 Repository and Demo', 2)
bullet('The GitHub README explains installing (one command), the .env settings (Gemini key, JWT secret), running in development or production, the tests, deploying to Render, the test login (demo@cofound.app / Demo2026) and who built what.')
bullet('[[Demo video link]] — 3–5 minutes: T1 start a plan (with a validation error and the empty Home), T2 approve research (open a source, confirm), T3 settle the disagreement and download the PDF, plus the agent-stopped state (idea containing “[test-error]”). Every member speaks.')
doc.add_heading('7.6 Back End (Bonus)', 2)
para('A real back end stores data, signs users up and in, and validates every request on the server. Approval gates are enforced by the server (a request that skips a gate is refused), passwords are hashed with bcrypt, sign-in is rate-limited, and the Gemini key and JWT secret come only from environment variables — server/.env is in .gitignore and only .env.example is committed.')
table(['Endpoint / Function', 'Method', 'Purpose', 'Screen That Uses It'], C.ENDPOINTS, widths=(2.1, 0.8, 2.4, 1.0), size=9, cap='API endpoints')
table(['Database Table', 'Main Fields', 'Purpose'], C.TABLES_DB, widths=(1.0, 3.2, 2.1), size=9, cap='Database tables')

# ================================================================ SECTION 8
section_box('Section 8 — Requirements Coverage and Readiness for Phase 5', '05')
doc.add_heading('8.1 Requirements Coverage', 2)
table(['FR-ID', 'Requirement', 'Screen(s)', 'In Figma?', 'In App?'], C.FRS, widths=(0.6, 3.0, 1.3, 0.65, 0.75), size=9, cap='Functional requirements coverage (FR-01 to FR-15, Phase 1/2)')
doc.add_heading('8.2 Usability Targets for Phase 5', 2)
table(['Usability Target (Phase 1, §11.2)', 'Design Decision That Supports It', 'How It Will Be Measured in Phase 5'], C.USABILITY, widths=(2.1, 2.3, 1.9), cap='Usability targets and how Phase 5 will test them')

# ================================================================ REFERENCES
doc.add_heading('References — IEEE Style', 1)
for i, r in enumerate(C.REFERENCES, 1):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Inches(0.4)
    p.paragraph_format.first_line_indent = Inches(-0.4)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    runs(p, f'[{i}]\t{r}')
para('Credits: fonts — Inter (SIL OFL) [8]; icons — Lucide (ISC) [9]; 2D office — PixiJS (MIT) [10]. No stock photos were used; all illustrations (Team Floor office, logo) were drawn by us in code.', size=10)

doc.save(OUT)
print('saved', OUT, 'figures', fig_no, 'tables', tab_no)
