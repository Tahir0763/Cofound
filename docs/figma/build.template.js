// CoFound Phase 4 — builds the whole Figma file in one run (use_figma). Data injected by scripts/figma_build.py.
const D = __DATA__;
for (const s of ['Regular', 'Medium', 'Semi Bold', 'Bold']) await figma.loadFontAsync({ family: 'Inter', style: s });
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const ids = { pages: {}, sets: {}, frames: {}, imageTargets: [] };

/* ---------------- pages ---------------- */
const scr = figma.root.children[0];
scr.name = '2 · Hi-fi Screens & Prototype';
const cover = figma.createPage(); cover.name = '0 · Cover';
const ds = figma.createPage(); ds.name = '1 · Design System';
const ab = figma.createPage(); ab.name = '3 · Design Alternatives (A/B)';
figma.root.insertChild(0, cover); figma.root.insertChild(1, ds);
Object.assign(ids.pages, { cover: cover.id, ds: ds.id, screens: scr.id, ab: ab.id });

/* ---------------- variables ---------------- */
const col = figma.variables.createVariableCollection('CoFound tokens');
const M = col.modes[0].modeId; col.renameMode(M, 'Light');
const V = {};
const FILL = ['FRAME_FILL', 'SHAPE_FILL'], TXT = ['TEXT_FILL'], STK = ['STROKE_COLOR'];
for (const [n, h, css, sc] of D.colors) {
  const v = figma.variables.createVariable('color/' + n, col, 'COLOR');
  v.setValueForMode(M, hex(h)); v.scopes = sc === 'f' ? FILL : sc === 't' ? TXT : sc === 's' ? STK : [...FILL, ...TXT, ...STK];
  v.setVariableCodeSyntax('WEB', `var(${css})`); V[n] = v;
}
for (const [n, val, sc] of D.numbers) {
  const v = figma.variables.createVariable(n, col, 'FLOAT');
  v.setValueForMode(M, val); v.scopes = sc === 'r' ? ['CORNER_RADIUS'] : ['GAP'];
  v.setVariableCodeSyntax('WEB', `var(--${n.replace('/', '-')})`); V[n] = v;
}
const P = (n) => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', V[n]);
const R = (node, n) => { for (const k of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) node.setBoundVariable(k, V[n]); };
const PAD = (node, x, y) => { for (const k of ['paddingLeft', 'paddingRight']) node.setBoundVariable(k, V[x]); for (const k of ['paddingTop', 'paddingBottom']) node.setBoundVariable(k, V[y]); };

/* ---------------- text + effect styles ---------------- */
const TS = {};
for (const [n, st, size, lh] of D.type) {
  const s = figma.createTextStyle(); s.name = n; s.fontName = { family: 'Inter', style: st }; s.fontSize = size; s.lineHeight = { unit: 'PIXELS', value: lh }; TS[n] = s;
}
const shadow = figma.createEffectStyle(); shadow.name = 'Elevation/Card';
shadow.effects = [{ type: 'DROP_SHADOW', color: { r: 0.06, g: 0.09, b: 0.16, a: 0.08 }, offset: { x: 0, y: 4 }, radius: 12, spread: -2, visible: true, blendMode: 'NORMAL' }];
const shadowHi = figma.createEffectStyle(); shadowHi.name = 'Elevation/Dialog';
shadowHi.effects = [{ type: 'DROP_SHADOW', color: { r: 0.06, g: 0.09, b: 0.16, a: 0.18 }, offset: { x: 0, y: 20 }, radius: 40, spread: -8, visible: true, blendMode: 'NORMAL' }];

async function T(chars, style = 'Body', color = 'text', w) {
  const t = figma.createText(); await t.setTextStyleIdAsync(TS[style].id); t.characters = chars; t.fills = [P(color)];
  if (w) { t.resize(w, t.height); t.textAutoResize = 'HEIGHT'; }
  return t;
}
const AL = (dir, o = {}) => { const f = figma.createAutoLayout(dir); f.fills = []; return f.set(o); };
const comp = (name, dir) => { const c = figma.createComponent(); c.name = name; c.layoutMode = dir; c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'AUTO'; c.fills = []; return c; };
const set = (comps, name, parent, width, desc) => {
  for (const c of comps) parent.appendChild(c);
  const s = figma.combineAsVariants(comps, parent); s.name = name; s.description = desc;
  s.layoutMode = 'HORIZONTAL'; s.layoutWrap = 'WRAP'; s.itemSpacing = 20; s.counterAxisSpacing = 20; s.paddingLeft = s.paddingRight = s.paddingTop = s.paddingBottom = 24;
  s.primaryAxisSizingMode = 'FIXED'; s.counterAxisSizingMode = 'AUTO'; s.resize(width, 100); s.counterAxisSizingMode = 'AUTO';
  s.fills = [P('surface')]; s.strokes = [P('border')]; s.cornerRadius = 16; ids.sets[name] = s.id; return s;
};
const dot = (size, color) => { const e = figma.createEllipse(); e.resize(size, size); e.fills = [P(color)]; return e; };
const spinner = (size, color) => { const e = figma.createEllipse(); e.resize(size, size); e.arcData = { startingAngle: 0, endingAngle: 4.7, innerRadius: 0.76 }; e.fills = [P(color)]; return e; };

/* ---------------- Design System page ---------------- */
const root = AL('VERTICAL', { name: 'Design System — CoFound v1.0', itemSpacing: 32, x: 0, y: 0 });
PAD(root, 'space/8', 'space/8'); root.fills = [P('bg')];
ds.appendChild(root);
const section = async (title, note) => {
  const s = AL('VERTICAL', { name: title, itemSpacing: 16 }); root.appendChild(s);
  s.appendChild(await T(title, 'Heading 1')); if (note) s.appendChild(await T(note, 'Caption', 'text-muted', 1500)); return s;
};
const head = AL('HORIZONTAL', { name: 'Header', itemSpacing: 16, counterAxisAlignItems: 'CENTER' }); root.appendChild(head);
const logo = figma.createFrame(); logo.resize(48, 48); logo.cornerRadius = 14; logo.fills = [P('primary')]; logo.name = 'Logo';
for (const [x, y, c, o] of [[11, 11, 'surface', 1], [25, 11, 'surface', 0.55], [11, 25, 'surface', 0.55], [25, 25, 'accent', 1]]) { const r = figma.createRectangle(); r.resize(12, 12); r.x = x; r.y = y; r.cornerRadius = 3; r.fills = [P(c)]; r.opacity = o; logo.appendChild(r); }
head.appendChild(logo); head.appendChild(await T('CoFound Design System', 'Display'));
head.appendChild(await T('Own colours, type and components · Inter (Google Fonts) · Lucide icons (ISC) · 8-pt grid', 'Caption', 'text-muted'));

// Colours
const sc = await section('Colours', 'Every colour has a role. Contrast checked with the WCAG formula: normal text ≥ 4.5:1, large text and UI ≥ 3:1. Status is never colour alone — always icon + words.');
const grid = AL('HORIZONTAL', { name: 'Swatches', itemSpacing: 16, counterAxisSpacing: 16, layoutWrap: 'WRAP' }); sc.appendChild(grid); grid.resize(1500, 100); grid.primaryAxisSizingMode = 'FIXED'; grid.counterAxisSizingMode = 'AUTO';
for (const [n, h, , , role, on, ratio] of D.colors.filter((c) => c[4])) {
  const card = AL('VERTICAL', { name: 'Swatch/' + n, itemSpacing: 6 }); grid.appendChild(card);
  const sw = figma.createRectangle(); sw.resize(240, 72); sw.cornerRadius = 12; sw.fills = [P(n)]; sw.strokes = [P('border')]; card.appendChild(sw);
  card.appendChild(await T(`${n}  ${h}`, 'Heading 3')); card.appendChild(await T(role, 'Caption', 'text-muted', 240)); card.appendChild(await T(`${ratio} · ${on}`, 'Micro', 'success'));
}
// Typography + spacing
const st = await section('Typography, spacing and radius', 'Body text is 16 px (never smaller for reading text). Spacing uses multiples of 8 (4 for fine steps). Touch targets are at least 44 px. Layout: 248 px sidebar + content max 1280 px, 12-column grid, 1440 × 900 frame.');
const typeRow = AL('HORIZONTAL', { itemSpacing: 64, name: 'Type & spacing' }); st.appendChild(typeRow);
const tcol = AL('VERTICAL', { itemSpacing: 12, name: 'Type ramp' }); typeRow.appendChild(tcol);
for (const [n, s, size, lh, use] of D.type) tcol.appendChild(await T(`${n} — Inter ${s} ${size}/${lh} — ${use}`, n));
const scol = AL('HORIZONTAL', { itemSpacing: 16, counterAxisAlignItems: 'MAX', name: 'Spacing scale' }); typeRow.appendChild(scol);
for (const [n, val] of D.numbers.filter((x) => x[0].startsWith('space'))) {
  const c = AL('VERTICAL', { itemSpacing: 6, counterAxisAlignItems: 'CENTER' }); scol.appendChild(c);
  const r = figma.createRectangle(); r.resize(val, val); r.cornerRadius = 3; r.fills = [P('primary')]; c.appendChild(r); c.appendChild(await T(String(val), 'Micro', 'text-muted'));
}

// Components
const sc2 = await section('Components', 'Every repeated element is a component with variants for its states. Fills, strokes, padding and radius are bound to the tokens above.');
const row1 = AL('HORIZONTAL', { itemSpacing: 24, name: 'Row 1' }); sc2.appendChild(row1);

// Button
const BTN = { Primary: { Default: ['primary', 'on-primary'], Pressed: ['primary-pressed', 'on-primary'], Disabled: ['disabled-bg', 'disabled-text'], Loading: ['primary', 'on-primary'] }, Secondary: { Default: ['surface', 'text'], Pressed: ['surface-2', 'text'], Disabled: ['disabled-bg', 'disabled-text'], Loading: ['surface', 'text'] }, Text: { Default: [null, 'primary'], Pressed: ['primary-tint', 'primary-pressed'], Disabled: ['disabled-bg', 'disabled-text'], Loading: [null, 'primary'] } };
const btns = [];
for (const style of Object.keys(BTN)) for (const state of Object.keys(BTN[style])) {
  const [bg, fg] = BTN[style][state];
  const c = comp(`Style=${style}, State=${state}`, 'HORIZONTAL'); c.counterAxisSizingMode = 'FIXED'; c.resize(150, 44); c.primaryAxisSizingMode = 'AUTO';
  c.counterAxisAlignItems = 'CENTER'; c.itemSpacing = 8; PAD(c, style === 'Text' ? 'space/3' : 'space/5', 'space/0'); R(c, 'radius/button');
  c.fills = bg ? [P(bg)] : []; if (style === 'Secondary' && state !== 'Disabled') { c.strokes = [P('border-strong')]; c.strokeWeight = 1.5; }
  c.appendChild(state === 'Loading' ? spinner(16, fg) : await T('+', 'Button', fg));
  const label = await T(state === 'Loading' ? 'Saving…' : 'New Plan', 'Button', fg); if (style === 'Text') label.textDecoration = 'UNDERLINE'; c.appendChild(label);
  btns.push(c);
}
const btnSet = set(btns, 'Button', row1, 760, 'Primary = the one main action per screen. Secondary = other actions. Text = low-emphasis links. States: Default, Pressed, Disabled (with reason nearby), Loading (spinner + verb, e.g. "Saving…"). Min height 44 px.');

// Input
const INP = ['Default', 'Focused', 'Filled', 'Error', 'Disabled'];
const inputs = [];
for (const s of INP) {
  const c = comp(`State=${s}`, 'VERTICAL'); c.itemSpacing = 6;
  const lab = AL('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); lab.appendChild(await T('Who are your customers?', 'Label')); const req = AL('HORIZONTAL'); req.fills = [P('surface-2')]; req.cornerRadius = 99; req.paddingLeft = req.paddingRight = 8; req.appendChild(await T('Required', 'Micro', 'text-muted')); lab.appendChild(req); c.appendChild(lab);
  const box = AL('HORIZONTAL', { counterAxisAlignItems: 'CENTER', name: 'Field' }); box.counterAxisSizingMode = 'FIXED'; box.primaryAxisSizingMode = 'FIXED'; box.resize(300, 44); PAD(box, 'space/4', 'space/0'); R(box, 'radius/button');
  box.fills = [P(s === 'Disabled' ? 'disabled-bg' : s === 'Error' ? 'error-bg' : 'surface')]; box.strokes = [P(s === 'Focused' ? 'primary' : s === 'Error' ? 'error' : s === 'Disabled' ? 'border' : 'border-strong')]; box.strokeWeight = s === 'Focused' ? 2 : 1.5;
  if (s === 'Focused') box.effects = [{ type: 'DROP_SHADOW', color: { r: 0.26, g: 0.22, b: 0.79, a: 0.2 }, offset: { x: 0, y: 0 }, radius: 0, spread: 4, visible: true, blendMode: 'NORMAL' }];
  box.appendChild(await T(s === 'Filled' ? 'Students near GCUF' : s === 'Error' ? 'abc' : s === 'Disabled' ? 'Locked after start' : 'e.g. university students', 'Body', s === 'Filled' || s === 'Error' ? 'text' : s === 'Disabled' ? 'disabled-text' : 'text-muted'));
  c.appendChild(box);
  if (s === 'Error') { const m = AL('HORIZONTAL', { itemSpacing: 6, counterAxisAlignItems: 'CENTER' }); m.appendChild(dot(12, 'error')); m.appendChild(await T('Tell us who your customers are, e.g. "university students".', 'Caption', 'error', 280)); c.appendChild(m); }
  else c.appendChild(await T(s === 'Disabled' ? 'Locked once agents start.' : 'Hint text sits under the field.', 'Caption', 'text-muted'));
  inputs.push(c);
}
set(inputs, 'Input field', row1, 700, 'Label above the field (never placeholder-only). Error = red border + icon + plain message under the field. Disabled explains why.');

const row2 = AL('HORIZONTAL', { itemSpacing: 24, name: 'Row 2' }); sc2.appendChild(row2);
// Navigation item
const navs = [];
for (const [s, bg, fg, w] of [['Default', null, 'text', 'Label'], ['Active', 'primary-tint', 'primary', 'Heading 3'], ['Disabled', null, 'disabled-text', 'Label']]) {
  const c = comp(`State=${s}`, 'HORIZONTAL'); c.counterAxisSizingMode = 'FIXED'; c.primaryAxisSizingMode = 'FIXED'; c.resize(224, 48); c.counterAxisAlignItems = 'CENTER'; c.itemSpacing = 12; PAD(c, 'space/3', 'space/0'); R(c, 'radius/button');
  c.fills = bg ? [P(bg)] : [];
  const ic = figma.createRectangle(); ic.resize(18, 18); ic.cornerRadius = 4; ic.fills = []; ic.strokes = [P(fg)]; ic.strokeWeight = 2; c.appendChild(ic);
  c.appendChild(await T(s === 'Active' ? 'Team Floor' : s === 'Disabled' ? 'Report and Download' : 'My Plans', w, fg)); navs.push(c);
}
const navSet = set(navs, 'Navigation item', row2, 300, 'Left sidebar item. Active = tint + bold + bar (not colour alone). Disabled until a plan is open; clicking explains why.');
// Status chip
const CH = { Working: ['info-bg', 'info'], 'Waiting for you': ['warning-bg', 'warning'], Complete: ['success-bg', 'success'], Stopped: ['error-bg', 'error'], 'Not started': ['surface-2', 'text-muted'] };
const chips = [];
for (const k of Object.keys(CH)) {
  const c = comp(`Status=${k}`, 'HORIZONTAL'); c.counterAxisAlignItems = 'CENTER'; c.itemSpacing = 6; c.paddingLeft = c.paddingRight = 10; c.paddingTop = c.paddingBottom = 5; c.cornerRadius = 99; c.fills = [P(CH[k][0])];
  c.appendChild(k === 'Working' ? spinner(13, CH[k][1]) : dot(11, CH[k][1])); c.appendChild(await T(k, 'Micro', CH[k][1])); chips.push(c);
}
const chipSet = set(chips, 'Status chip', row2, 520, 'Agent and plan states. Always icon + words.');
// Card / list item
const cards = [];
for (const st of ['Default', 'Pressed']) for (const img of ['With', 'Without']) {
  const c = comp(`State=${st}, Image=${img}`, 'VERTICAL'); c.counterAxisSizingMode = 'FIXED'; c.resize(240, 100); c.primaryAxisSizingMode = 'AUTO'; R(c, 'radius/card'); c.clipsContent = true;
  c.fills = [P(st === 'Pressed' ? 'surface-2' : 'surface')]; c.strokes = [P(st === 'Pressed' ? 'border-strong' : 'border')]; if (st === 'Default') await c.setEffectStyleIdAsync(shadow.id);
  if (img === 'With') { const r = figma.createRectangle(); r.resize(240, 80); r.fills = [P('secondary-tint')]; r.name = 'Image'; c.appendChild(r); r.layoutSizingHorizontal = 'FILL'; }
  const body = AL('VERTICAL', { itemSpacing: 6 }); PAD(body, 'space/4', 'space/4'); c.appendChild(body); body.layoutSizingHorizontal = 'FILL';
  body.appendChild(await T('Student Tiffin Service', 'Heading 3')); body.appendChild(await T('Faisalabad · Report ready', 'Caption', 'text-muted'));
  body.appendChild(chips[2].createInstance()); cards.push(c);
}
set(cards, 'Card / list item', row2, 560, 'Plan card. Pressed = darker surface + strong border. Image optional (desk preview).');

const row3 = AL('HORIZONTAL', { itemSpacing: 24, name: 'Row 3 — Feedback' }); sc2.appendChild(row3);
const toasts = [];
for (const [tone, ic, msg] of [['Success', 'success-on-dark', '“Weekend Baking Classes” was deleted.'], ['Error', 'error-on-dark', 'Couldn’t save. Nothing was approved.'], ['Info', 'info-on-dark', 'Open a plan first: choose one from My Plans.']]) {
  const c = comp(`Tone=${tone}`, 'HORIZONTAL'); c.counterAxisAlignItems = 'CENTER'; c.itemSpacing = 12; c.paddingLeft = 16; c.paddingRight = 12; c.paddingTop = c.paddingBottom = 12; c.cornerRadius = 14; c.fills = [P('inverse')]; await c.setEffectStyleIdAsync(shadowHi.id);
  c.appendChild(dot(18, ic)); c.appendChild(await T(msg, 'Body', 'on-primary', 300)); if (tone === 'Success') c.appendChild(await T('Undo', 'Button', 'info-on-dark')); c.appendChild(await T('×', 'Heading 2', 'on-primary')); toasts.push(c);
}
set(toasts, 'Toast', row3, 480, 'Snackbar at the bottom centre; success toasts offer Undo where possible (Golden Rule 6).');
const dlg = comp('Dialog', 'VERTICAL'); dlg.counterAxisSizingMode = 'FIXED'; dlg.resize(440, 100); dlg.itemSpacing = 10; PAD(dlg, 'space/6', 'space/6'); dlg.primaryAxisSizingMode = 'AUTO'; dlg.cornerRadius = 20; dlg.fills = [P('surface')]; await dlg.setEffectStyleIdAsync(shadowHi.id);
dlg.description = 'Confirmation for risky or irreversible actions (approve, delete). Names the consequence; Esc or Cancel closes without change.';
const di = figma.createFrame(); di.resize(48, 48); di.cornerRadius = 14; di.fills = [P('primary-tint')]; dlg.appendChild(di);
dlg.appendChild(await T('Approve market research?', 'Heading 2')); dlg.appendChild(await T('The Business Plan Agent will start with these findings. 1 claim has low confidence: Demand.', 'Body', 'text-muted', 392));
const acts = AL('HORIZONTAL', { itemSpacing: 12 }); acts.primaryAxisAlignItems = 'MAX'; dlg.appendChild(acts); acts.layoutSizingHorizontal = 'FILL';
acts.appendChild(btns[4].createInstance()); acts.appendChild(btns[0].createInstance()); row3.appendChild(dlg);
const emp = comp('Empty state', 'VERTICAL'); emp.counterAxisSizingMode = 'FIXED'; emp.resize(320, 100); emp.itemSpacing = 10; emp.counterAxisAlignItems = 'CENTER'; emp.primaryAxisSizingMode = 'AUTO'; PAD(emp, 'space/6', 'space/6'); emp.cornerRadius = 16; emp.fills = [P('surface')]; emp.strokes = [P('border')];
emp.description = 'Empty block: icon, plain title, one sentence on why, one action.';
const ei = figma.createFrame(); ei.resize(64, 64); ei.cornerRadius = 20; ei.fills = [P('primary-tint')]; emp.appendChild(ei);
emp.appendChild(await T('No plans yet', 'Heading 2')); const et = await T('Start your first plan — it takes about a minute.', 'Body', 'text-muted', 260); et.textAlignHorizontal = 'CENTER'; emp.appendChild(et); emp.appendChild(btns[0].createInstance()); row3.appendChild(emp);
const ld = comp('Loading indicator', 'VERTICAL'); ld.itemSpacing = 12; ld.counterAxisAlignItems = 'CENTER'; PAD(ld, 'space/6', 'space/6'); ld.cornerRadius = 16; ld.fills = [P('surface')]; ld.strokes = [P('border')];
ld.description = 'Spinner + message naming what is happening; skeleton blocks in the shape of coming content.';
ld.appendChild(spinner(36, 'primary')); ld.appendChild(await T('Loading your plans…', 'Caption', 'text-muted'));
for (const w of [240, 180]) { const r = figma.createRectangle(); r.resize(w, 12); r.cornerRadius = 6; r.fills = [P('surface-2')]; ld.appendChild(r); }
row3.appendChild(ld);
// Sidebar composed from nav instances
const side = comp('Sidebar navigation', 'VERTICAL'); side.counterAxisSizingMode = 'FIXED'; side.resize(248, 100); side.primaryAxisSizingMode = 'AUTO'; side.itemSpacing = 2; PAD(side, 'space/3', 'space/4'); side.fills = [P('surface')]; side.strokes = [P('border')];
side.description = 'Left sidebar with five sections (Phase 2 sitemap). Active item shown with tint, bold label and bar.';
const lg = logo.clone(); lg.resize(32, 32); side.appendChild(lg);
for (const v of [0, 1, 2, 2, 0]) side.appendChild(navs[v].createInstance());
row3.appendChild(side);
root.primaryAxisSizingMode = 'AUTO';

/* ---------------- Cover ---------------- */
const cv = AL('VERTICAL', { name: 'Cover', itemSpacing: 20 }); cover.appendChild(cv); cv.resize(1600, 900); cv.primaryAxisSizingMode = 'FIXED'; cv.counterAxisSizingMode = 'FIXED'; cv.primaryAxisAlignItems = 'CENTER'; PAD(cv, 'space/9', 'space/9'); cv.fills = [P('primary')];
cv.appendChild(logo.clone()); cv.appendChild(await T('CoFound — Multi-Agent Workspace for Startup Planning', 'Display', 'on-primary'));
cv.appendChild(await T('CS3014 Applied HCI · Phase 4: High-fidelity design and working application · Fall 2026', 'Heading 2', 'on-primary'));
cv.appendChild(await T('Muhammad Jawad ul Hassan (24F-0815) · Tahir Hussain (24F-0763) · Irza Batool (24F-0701) — BSCS-5F', 'Body', 'on-primary'));
cv.appendChild(await T('Pages: 1 Design System · 2 Hi-fi Screens & Prototype (flows T1, T2, T3) · 3 Design Alternatives A/B. Desktop web frame 1440 × 900.', 'Caption', 'on-primary', 1200));

/* ---------------- Screens + prototype ---------------- */
const FR = {};
let gy = 0;
for (const g of D.screens) {
  const title = await T(`${g.id}  ${g.name}`, 'Display'); title.x = 0; title.y = gy; scr.appendChild(title);
  let gx = 0;
  for (const st of g.states) {
    const cap = await T(st.replace(/^(S-\d\d|APP)-/, '').replace(/-/g, ' '), 'Heading 2', 'text-muted'); cap.x = gx; cap.y = gy + 64; scr.appendChild(cap);
    const f = figma.createFrame(); f.resize(1440, 900); f.x = gx; f.y = gy + 104; f.name = `${g.id} ${g.name} — ${st}`; f.fills = [P('bg')]; f.clipsContent = true; scr.appendChild(f);
    const img = figma.createRectangle(); img.resize(1440, 900); img.name = 'Screen (hi-fi export)'; img.fills = [{ type: 'SOLID', color: hex('#E2E4EE') }]; f.appendChild(img);
    img.locked = true; FR[st] = f; ids.frames[st] = f.id; ids.imageTargets.push([st, img.id]);
    gx += 1540;
  }
  gy += 104 + 900 + 220;
}
const tr = { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.25 };
const ov = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
let hs = 0;
const byFrame = {};
for (const l of D.links) (byFrame[l[0]] ??= []).push(l);
for (const [from, list] of Object.entries(byFrame)) {
  const f = FR[from]; if (!f) continue;
  for (const [, x, y, w, h, to, k, name] of list) {
    const r = figma.createRectangle(); r.name = `Hotspot · ${name}`; r.x = Math.max(0, x - 2); r.y = Math.max(0, y - 2); r.resize(Math.max(8, w + 4), Math.max(8, h + 4)); r.fills = []; f.appendChild(r);
    const action = k === 'B' ? { type: 'BACK' } : k === 'C' ? { type: 'CLOSE' } : FR[to] ? { type: 'NODE', destinationId: FR[to].id, navigation: k === 'O' ? 'OVERLAY' : 'NAVIGATE', transition: k === 'O' ? ov : tr, resetScrollPosition: true } : null;
    if (action) { await r.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [action] }]); hs++; }
  }
}
for (const [from, to, s] of D.timeouts) if (FR[from] && FR[to]) await FR[from].setReactionsAsync([{ trigger: { type: 'AFTER_TIMEOUT', timeout: s }, actions: [{ type: 'NODE', destinationId: FR[to].id, navigation: 'NAVIGATE', transition: ov, resetScrollPosition: true }] }]);
scr.flowStartingPoints = D.flows.filter((f) => FR[f[1]]).map(([name, start]) => ({ nodeId: FR[start].id, name }));

/* ---------------- A/B alternatives ---------------- */
let ay = 0;
for (const [screen, a, b, decision] of D.ab) {
  const t = await T(`${screen} — Version A (selected) vs Version B`, 'Display'); t.y = ay; ab.appendChild(t);
  const d = await T(decision, 'Body', 'text-muted', 2980); d.y = ay + 56; ab.appendChild(d);
  for (const [i, key, label] of [[0, a, 'A — ' + a], [1, b, 'B — ' + b]]) {
    const cap = await T(label, 'Heading 2', 'text-muted'); cap.x = i * 1540; cap.y = ay + 110; ab.appendChild(cap);
    const f = figma.createFrame(); f.resize(1440, 900); f.x = i * 1540; f.y = ay + 150; f.name = `${screen} — Version ${i ? 'B' : 'A'}`; f.fills = [P('bg')]; ab.appendChild(f);
    const img = figma.createRectangle(); img.resize(1440, 900); img.name = 'Screen (hi-fi export)'; img.fills = [{ type: 'SOLID', color: hex('#E2E4EE') }]; f.appendChild(img);
    ids.imageTargets.push([`${i ? 'B' : 'A'}:${key}`, img.id]);
  }
  ay += 150 + 900 + 240;
}

return { pages: ids.pages, sets: ids.sets, hotspots: hs, flows: scr.flowStartingPoints.length, frames: Object.keys(FR).length, imageTargets: ids.imageTargets, vars: Object.keys(V).length, textStyles: Object.keys(TS).length };
