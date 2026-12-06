// CoFound Phase 4 — builds the whole Figma file in one run (use_figma). Data injected by scripts/figma_build.py.
const D = {"colors":[["primary","#4338CA","--c-primary","a","Main buttons, active nav, links","White text","7.90:1"],["primary-pressed","#3730A3","--c-primary-hover","a","Pressed / hover state","White text","9.93:1"],["primary-tint","#EEF0FF","--c-primary-tint","f","Selected backgrounds","Primary text","6.98:1"],["secondary","#0F766E","--c-secondary","a","Market desk, Source badges","White text","5.47:1"],["secondary-tint","#E6F4F2","--c-secondary-tint","f","","",""],["bg","#F6F7FB","--c-bg","f","App background","Text #1B1D2E","15.55:1"],["surface","#FFFFFF","--c-surface","a","Cards, sidebar, dialogs","Text #1B1D2E","16.64:1"],["surface-2","#F3F3FA","--c-surface-2","f","","",""],["text","#1B1D2E","--c-text","a","Body text and headings","on Surface","16.64:1"],["text-muted","#52566E","--c-text-muted","t","Hints and captions","on Background","6.73:1"],["border","#E2E4EE","--c-border","s","","",""],["border-strong","#8B8FA8","--c-border-strong","s","Input borders (non-text)","vs White","3.19:1"],["error","#B42318","--c-error","a","Errors — always with icon + words","on Error tint","6.05:1"],["error-bg","#FEF3F2","--c-error-bg","f","","",""],["success","#067647","--c-success","a","Complete, saved","on Success tint","5.40:1"],["success-bg","#ECFDF3","--c-success-bg","f","","",""],["warning","#B54708","--c-warning","a","Waiting for you, low confidence","on Warning tint","5.20:1"],["warning-bg","#FFFAEB","--c-warning-bg","f","","",""],["info","#175CD3","--c-info","a","Working, moderate confidence","on Info tint","5.57:1"],["info-bg","#EFF8FF","--c-info-bg","f","","",""],["disabled-bg","#ECEDF3","--c-disabled-bg","f","Disabled controls","Text #6B6F86","4.24:1"],["disabled-text","#6B6F86","--c-disabled-text","t","","",""],["on-primary","#FFFFFF","--c-on-primary","t","","",""],["inverse","#1B1D2E","--c-inverse","f","","",""],["success-on-dark","#75E0A7","--c-success-on-dark","a","","",""],["error-on-dark","#FDA29B","--c-error-on-dark","a","","",""],["info-on-dark","#C7CBFF","--c-info-on-dark","a","","",""],["accent","#FDB022","--c-accent","f","","",""]],"numbers":[["space/0",0,"g"],["space/1",4,"g"],["space/2",8,"g"],["space/3",12,"g"],["space/4",16,"g"],["space/5",24,"g"],["space/6",32,"g"],["space/7",40,"g"],["space/8",48,"g"],["space/9",64,"g"],["radius/button",10,"r"],["radius/card",16,"r"],["radius/pill",999,"r"]],"type":[["Display","Bold",32,40,"splash, page groups"],["Heading 1","Bold",28,34,"screen titles"],["Heading 2","Semi Bold",20,26,"card titles"],["Heading 3","Semi Bold",17,24,"sub-headings"],["Body","Regular",16,24,"reading text"],["Label","Semi Bold",15,20,"field labels, nav"],["Caption","Medium",14,20,"hints, meta"],["Button","Semi Bold",16,20,"buttons"],["Micro","Semi Bold",13,16,"chips, badges"]],"links":[["S-01-default",650,599,141,52,"S-02-step1","N","Continue"],["S-02-step1",1288,832,112,44,"S-02-step2","N","Next"],["S-02-step2",1288,832,112,44,"S-04-empty","N","Next"],["S-02-step2",40,832,88,44,"S-02-step1","N","Back"],["S-04-empty",762,224,169,52,"S-05-default","N","New Plan"],["S-05-default",848,806,167,52,"S-05-error","N","Continue"],["S-05-error",309,270,706,96,"S-05-filled","N","e.g. A tiffin"],["S-05-filled",848,785,167,52,"S-06-default","N","Continue"],["S-06-default",827,631,217,52,"S-06-loading","N","Allow and Start"],["S-06-default",596,635,219,44,"S-04-default","N","Cancel and keep draft"],["S-06-default",280,645,132,24,"S-05-filled","N","Back to New Plan"],["S-07-working",295,250,360,278,"S-08-working","N","Market Research Agent"],["S-08-working",276,96,558,32,"S-07-working","N","Back to Team Floor"],["S-07-waiting",1093,398,290,44,"S-09-default","N","Review"],["S-07-waiting",295,250,360,278,"S-08-default","N","Market Research Agent"],["S-08-default",1148,213,260,52,"S-09-default","N","Review and Approve"],["S-08-default",276,96,558,32,"S-07-waiting","N","Back to Team Floor"],["S-04-default",281,627,1126,73,"S-09-default","N","Home Bakery Online Orders"],["S-04-default",281,553,1126,74,"S-12-default","N","Student Tiffin Service"],["S-04-default",1023,369,360,46,"S-04-no-results","N","Search plans"],["S-04-default",1351,496,40,40,"S-04-delete-confirm","O","More actions for Weekend"],["S-04-delete-confirm",811,517,137,44,"S-04-undo-toast","N","Delete plan"],["S-04-delete-confirm",673,517,127,44,"CLOSE","C","Keep plan"],["S-04-undo-toast",871,826,65,36,"S-04-default","N","Undo"],["S-04-no-results",690,653,148,44,"S-04-default","N","Clear search"],["S-04-no-results",762,224,169,52,"S-05-default","N","New Plan"],["S-04-error",770,657,148,44,"S-04-default","N","Try again"],["S-09-default",874,847,83,26,"S-10-default","N","Source"],["S-09-default",546,730,119,26,"S-10-estimate","N","Model estimate"],["S-09-default",1093,468,290,52,"S-09-confirm","O","Approve"],["S-09-default",276,96,584,32,"S-07-waiting","N","Back to Team Floor"],["S-09-confirm",649,644,299,44,"S-07-business-working","N","Approve and start business p"],["S-09-confirm",533,644,104,44,"CLOSE","C","Cancel"],["S-09-error",1271,327,120,36,"S-09-confirm","O","Try again"],["S-10-default",276,96,586,32,"BACK","B","Back to Review and Approve"],["S-10-estimate",276,96,586,32,"BACK","B","Back to Review and Approve"],["S-04-signed-in",281,553,1126,74,"S-12-default","N","Student Tiffin Service"],["S-12-default",1196,135,212,52,"S-13-loading","N","Download PDF"],["S-12-default",985,139,199,44,"S-13-loading","N","Download Word"],["S-13-default",779,543,130,24,"S-04-default","N","Back to My Plans"],["S-13-default",276,96,428,32,"S-12-default","N","Back to Report"],["S-13-error",858,455,148,44,"S-13-loading","N","Try again"],["S-13-error",276,96,428,32,"S-12-default","N","Back to Report"],["S-07-disagreement",1240,271,151,36,"S-11-default","N","Fix disagreement"],["S-11-default",1093,274,290,52,"S-11-choice-error","N","Save and settle"],["S-11-choice-error",548,353,227,229,"S-11-preview","N","PKR 300"],["S-11-preview",1093,274,290,52,"S-07-complete","N","Save and settle"],["S-11-preview",12,72,223,48,"S-11-unsaved","O","My Plans"],["S-11-unsaved",610,517,147,44,"CLOSE","C","Keep editing"],["S-11-unsaved",768,517,180,44,"S-04-default","N","Discard changes"],["S-07-complete",1093,374,290,44,"S-12-default","N","Open report"],["S-12-not-ready",752,430,183,44,"S-11-default","N","Fix disagreement"],["S-07-error",1271,259,120,36,"S-07-working","N","Try again"],["S-14-default",806,585,213,44,"S-14-delete-confirm","O","Delete all my data"],["S-14-default",504,211,68,44,"S-14-help","N","Help"],["S-14-delete-confirm",594,562,155,44,"CLOSE","C","Keep my data"],["S-14-help",280,211,90,44,"S-14-default","N","Privacy"],["S-03-error",741,700,206,20,"S-04-default","N","Continue without signing in"],["S-03-default",741,646,206,20,"S-04-default","N","Continue without signing in"],["APP-session-expired",799,517,149,44,"S-03-default","N","Sign in again"],["APP-session-expired",597,517,190,44,"S-04-default","N","Continue as guest"],["APP-offline",12,72,223,48,"S-04-default","N","My Plans"],["APP-offline",12,361,223,48,"S-14-default","N","Settings and Help"],["APP-session-expired",12,72,223,48,"S-04-default","N","My Plans"],["APP-session-expired",12,361,223,48,"S-14-default","N","Settings and Help"],["S-03-default",12,72,223,48,"S-04-default","N","My Plans"],["S-03-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-03-error",12,72,223,48,"S-04-default","N","My Plans"],["S-03-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-03-locked",12,72,223,48,"S-04-default","N","My Plans"],["S-03-locked",12,361,223,48,"S-14-default","N","Settings and Help"],["S-03-wrong-password",12,72,223,48,"S-04-default","N","My Plans"],["S-03-wrong-password",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-empty",12,72,223,48,"S-04-default","N","My Plans"],["S-04-empty",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-error",12,72,223,48,"S-04-default","N","My Plans"],["S-04-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-loading",12,72,223,48,"S-04-default","N","My Plans"],["S-04-loading",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-no-results",12,72,223,48,"S-04-default","N","My Plans"],["S-04-no-results",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-signed-in",12,72,223,48,"S-04-default","N","My Plans"],["S-04-signed-in",12,361,223,48,"S-14-default","N","Settings and Help"],["S-04-undo-toast",12,72,223,48,"S-04-default","N","My Plans"],["S-04-undo-toast",12,361,223,48,"S-14-default","N","Settings and Help"],["S-05-default",12,72,223,48,"S-04-default","N","My Plans"],["S-05-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-05-error",12,72,223,48,"S-04-default","N","My Plans"],["S-05-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-05-filled",12,72,223,48,"S-04-default","N","My Plans"],["S-05-filled",12,361,223,48,"S-14-default","N","Settings and Help"],["S-06-default",12,72,223,48,"S-04-default","N","My Plans"],["S-06-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-06-error",12,72,223,48,"S-04-default","N","My Plans"],["S-06-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-06-loading",12,72,223,48,"S-04-default","N","My Plans"],["S-06-loading",12,361,223,48,"S-14-default","N","Settings and Help"],["S-07-business-working",12,72,223,48,"S-04-default","N","My Plans"],["S-07-business-working",12,361,223,48,"S-14-default","N","Settings and Help"],["S-07-complete",12,72,223,48,"S-04-default","N","My Plans"],["S-07-complete",12,361,223,48,"S-14-default","N","Settings and Help"],["S-07-disagreement",12,72,223,48,"S-04-default","N","My Plans"],["S-07-disagreement",12,361,223,48,"S-14-default","N","Settings and Help"],["S-07-error",12,72,223,48,"S-04-default","N","My Plans"],["S-07-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-07-waiting",12,72,223,48,"S-04-default","N","My Plans"],["S-07-waiting",12,370,223,48,"S-14-default","N","Settings and Help"],["S-07-working",12,72,223,48,"S-04-default","N","My Plans"],["S-07-working",12,361,223,48,"S-14-default","N","Settings and Help"],["S-08-default",12,72,223,48,"S-04-default","N","My Plans"],["S-08-default",12,370,223,48,"S-14-default","N","Settings and Help"],["S-08-not-started",12,72,223,48,"S-04-default","N","My Plans"],["S-08-not-started",12,370,223,48,"S-14-default","N","Settings and Help"],["S-08-working",12,72,223,48,"S-04-default","N","My Plans"],["S-08-working",12,361,223,48,"S-14-default","N","Settings and Help"],["S-09-business-gate",12,72,223,48,"S-04-default","N","My Plans"],["S-09-business-gate",12,370,223,48,"S-14-default","N","Settings and Help"],["S-09-default",12,72,223,48,"S-04-default","N","My Plans"],["S-09-default",12,370,223,48,"S-14-default","N","Settings and Help"],["S-09-empty",12,72,223,48,"S-04-default","N","My Plans"],["S-09-empty",12,361,223,48,"S-14-default","N","Settings and Help"],["S-09-error",12,72,223,48,"S-04-default","N","My Plans"],["S-09-error",12,370,223,48,"S-14-default","N","Settings and Help"],["S-10-default",12,72,223,48,"S-04-default","N","My Plans"],["S-10-default",12,370,223,48,"S-14-default","N","Settings and Help"],["S-10-estimate",12,72,223,48,"S-04-default","N","My Plans"],["S-10-estimate",12,370,223,48,"S-14-default","N","Settings and Help"],["S-11-choice-error",12,72,223,48,"S-04-default","N","My Plans"],["S-11-choice-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-11-default",12,72,223,48,"S-04-default","N","My Plans"],["S-11-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-11-preview",12,361,223,48,"S-14-default","N","Settings and Help"],["S-12-default",12,72,223,48,"S-04-default","N","My Plans"],["S-12-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-12-loading",12,72,223,48,"S-04-default","N","My Plans"],["S-12-loading",12,361,223,48,"S-14-default","N","Settings and Help"],["S-12-not-ready",12,72,223,48,"S-04-default","N","My Plans"],["S-12-not-ready",12,361,223,48,"S-14-default","N","Settings and Help"],["S-13-default",12,72,223,48,"S-04-default","N","My Plans"],["S-13-default",12,361,223,48,"S-14-default","N","Settings and Help"],["S-13-error",12,72,223,48,"S-04-default","N","My Plans"],["S-13-error",12,361,223,48,"S-14-default","N","Settings and Help"],["S-13-loading",12,72,223,48,"S-04-default","N","My Plans"],["S-13-loading",12,361,223,48,"S-14-default","N","Settings and Help"],["S-14-default",12,72,223,48,"S-04-default","N","My Plans"],["S-14-help",12,72,223,48,"S-04-default","N","My Plans"],["S-14-help",12,361,223,48,"S-14-default","N","Settings and Help"]],"timeouts":[["S-06-loading","S-07-working",1.5],["S-13-loading","S-13-default",1.5],["S-04-loading","S-04-default",1.5],["S-12-loading","S-12-default",1.5]],"flows":[["Onboarding (first launch)","S-01-default"],["T1 Start a new plan from my business idea","S-04-empty"],["T2 Approve the market research","S-04-default"],["T3 Download my saved plan as a PDF","S-04-signed-in"],["T3b Settle a disagreement before download","S-07-disagreement"]],"screens":[{"id":"S-01","name":"Splash and start-up status","states":["S-01-default","S-01-error"]},{"id":"S-02","name":"Onboarding","states":["S-02-step1","S-02-step2"]},{"id":"S-03","name":"Login / Sign Up (optional)","states":["S-03-default","S-03-error","S-03-wrong-password","S-03-locked"]},{"id":"S-04","name":"Home / My Plans","states":["S-04-empty","S-04-default","S-04-signed-in","S-04-loading","S-04-error","S-04-no-results","S-04-delete-confirm","S-04-undo-toast"]},{"id":"S-05","name":"Idea Input","states":["S-05-default","S-05-error","S-05-filled"]},{"id":"S-06","name":"AI Consent","states":["S-06-default","S-06-loading","S-06-error"]},{"id":"S-07","name":"Team Floor (AI team progress)","states":["S-07-working","S-07-waiting","S-07-business-working","S-07-disagreement","S-07-error","S-07-complete"]},{"id":"S-08","name":"Agent Office View","states":["S-08-default","S-08-working","S-08-not-started"]},{"id":"S-09","name":"Review and Approve (Approval Gate)","states":["S-09-default","S-09-confirm","S-09-error","S-09-empty","S-09-business-gate"]},{"id":"S-10","name":"Sources and Confidence Inspector","states":["S-10-default","S-10-estimate"]},{"id":"S-11","name":"Assumption Editor","states":["S-11-default","S-11-choice-error","S-11-preview","S-11-unsaved"]},{"id":"S-12","name":"Final Report Preview (Report and Download)","states":["S-12-default","S-12-not-ready","S-12-loading"]},{"id":"S-13","name":"Download and Success","states":["S-13-loading","S-13-default","S-13-error"]},{"id":"S-14","name":"Settings and Help","states":["S-14-default","S-14-delete-confirm","S-14-help"]},{"id":"APP","name":"App-wide states","states":["APP-offline","APP-session-expired","APP-permission-denied"]}],"ab":[["Home (S-04)","S-04-default","ALT-home-b","Real decision: layout and grouping. A = one searchable list (table) sorted by last edit, one New Plan action. B = a board with four status columns and a quick-action grid (New Plan, Continue last plan, Help)."],["Idea Input (S-05, task T1)","S-05-filled","ALT-idea-b","Real decision: input method and order. A = all five questions on one guided form with a “What happens next” panel. B = a one-question-at-a-time wizard with a progress bar."],["Review and Approve (S-09, task T2)","S-09-default","ALT-review-b","Real decision: how approval is earned. A = summary + labelled claims + a decision panel (Approve opens a confirmation). B = a claims checklist; Approve unlocks only after every claim is ticked, in a sticky bottom bar."]]};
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
