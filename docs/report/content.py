# -*- coding: utf-8 -*-
"""All report text for Phase 4. Text inside [[...]] is a placeholder the team must fill (rendered with yellow highlight)."""

FIGMA_FILE = 'https://www.figma.com/design/1jF6HKEY5xqmPONDcW3s7K'
FIGMA_PROTO = 'https://www.figma.com/proto/1jF6HKEY5xqmPONDcW3s7K/CoFound?node-id=2-425&starting-point-node-id=2%3A425'

MEMBERS = [
    ('24F-0815', 'Muhammad Jawad ul Hassan', 'BSCS-5F', 'Group leader. Front end (React screens, PixiJS Team Floor), Figma prototype flows, coordination'),
    ('24F-0763', 'Tahir Hussain', 'BSCS-5F', 'Agent workflow and Gemini integration, back end, database, testing'),
    ('24F-0701', 'Irza Batool', 'BSCS-5F', 'Design system and hi-fi screens, A/B alternatives and critique, report'),
]

CHANGES = (
    'The 14 screens, IDs, labels, personas and the three core tasks are the same as Phase 3. Changes, each made for a reason we can name: '
    '(1) CoFound is a Windows desktop app (Electron) as planned in Phase 1: a native 1440 × 900 window with a built-in local server and database, so plans are saved on the founder’s laptop; the same code also runs as a web version. Signing in stays optional (a local guest account is created automatically). '
    '(2) The AI provider is now the Google Gemini API, so the AI Consent screen names Google instead of OpenAI. '
    '(3) “Continue last plan” was removed from Home and a plan row now opens at its stage (Phase 3 user check). '
    '(4) One stepper now shows both steps and approvals, replacing the two counters that confused P3. '
    '(5) “Edit Assumptions” moved from the Approval Gate to the Team Floor, Report and Sources screens, because prices and costs only exist after the Financial Projections Agent runs. '
    '(6) “Download Word” was added next to “Download PDF” (asked for by P11, P2 and P3). '
    '(7) In the Assumption Editor, Save moved into the side panel so it stays visible while scrolling. '
    '(8) The Team Floor became one living open-plan office: the agents walk, type, fetch research and present their work. Phase 1 had ruled out walking characters to keep scope small; once the build was stable we added them because the static desks did not show “who is doing what” clearly enough. Reduce motion turns all movement off. '
    '(9) A new visual theme (midnight navy sidebar, electric-indigo gradient actions, teal and amber accents) replaced the first hi-fi colours after team review; every pair was re-checked for contrast. '
    '(10) Testing showed demo-mode answers that did not match the idea; demo mode is now clearly labelled with a Connect Gemini button, and live agents re-check that every answer is about the founder’s own idea.'
)

AI_DECLARATION = (
    'Tool: Claude (Anthropic), used through Claude Code with the Figma connector. '
    'Code: Claude wrote the first version of the React/TypeScript front end, the Node/Express back end, the Gemini agent prompts and JSON schemas, the finance model and its tests, and the browser test that captures every screen state. '
    'Design: Claude built the Figma file through Figma’s plugin API (variables, text and effect styles, components with variants, screen frames, 148 prototype hotspots and 5 flows) and placed the exported hi-fi screens in it. The design decisions come from our Phase 1–3 reports, personas, sitemap and the Phase 3 critique and user check. '
    'Report: Claude drafted this document from our earlier reports and the working app. '
    'Prompt (summary): “Complete Phase 4 of our CoFound project from the Phase 1–3 reports and the Phase 4 template, using the Gemini API.” '
    'Inside the product, the Google Gemini API generates the market research, business plan, cost estimates and summary. '
    'Later prompts (summary): “Make the colours more attractive and professional”, “The app gives results that do not match the idea — fix it.” '
    'We reviewed, ran and tested all code and text, and every member can explain it.'
)

# ---------------- Section 2 ----------------
COLOURS = [
    ('Primary (electric indigo)', '#5B4CF0', 'Primary buttons (gradient to #7C3AED), links, active nav', 'White', '5.62:1', 'Yes'),
    ('Primary pressed', '#4338CA', 'Hover / pressed state', 'White', '7.90:1', 'Yes (AAA)'),
    ('Secondary (teal)', '#0B7A76', 'Source badges, Market Research agent', 'White', '5.1:1', 'Yes'),
    ('Midnight (brand dark)', '#0E1430', 'Sidebar, Home hero, toasts', 'Text #E6E9F5', '14.93:1', 'Yes (AAA)'),
    ('Background', '#F5F7FB', 'App background', 'Text #0B1020', '17.65:1', 'Yes (AAA)'),
    ('Text', '#0B1020', 'Body text and headings', 'on White', '18.9:1', 'Yes (AAA)'),
    ('Text muted', '#586179', 'Hints, captions, meta', 'on Background', '5.76:1', 'Yes'),
    ('Error', '#C0263B', 'Error text and borders — always with an icon and words', 'on #FFF1F3 tint', '5.34:1', 'Yes'),
    ('Success', '#08805A', 'Complete, saved', 'on #E9FBF3 tint', '4.61:1', 'Yes'),
    ('Warning', '#B4530A', 'Waiting for you, low confidence', 'on #FFF7E8 tint', '4.72:1', 'Yes'),
    ('Info', '#1D62D6', 'Agent working, moderate confidence', 'on #EEF5FF tint', '5.08:1', 'Yes'),
    ('Disabled', '#ECEEF4', 'Disabled controls (text #6B7186)', '#6B7186', '4.18:1', 'Exempt¹ (still ≥ 3:1)'),
    ('Input border', '#8A92AD', 'Field outlines (non-text UI)', 'vs White', '3.09:1', 'Yes (≥ 3:1)'),
]
TYPE = [
    ('Heading 1', 'Inter', '28 / Bold', 'Screen titles'),
    ('Heading 2', 'Inter', '20 / Semi Bold', 'Card and section titles'),
    ('Heading 3', 'Inter', '17 / Semi Bold', 'Sub-headings, claim headings'),
    ('Body', 'Inter', '16 / Regular, line height 24', 'All reading text, inputs'),
    ('Caption', 'Inter', '14 / Medium', 'Hints, dates, confidence reasons'),
    ('Button', 'Inter', '16 / Semi Bold', 'Buttons and links'),
    ('Micro', 'Inter', '13 / Semi Bold', 'Status chips and badges only (never reading text)'),
]
COMPONENTS = [
    ('Button', 'Style = Primary, Secondary, Text × State = Default, Pressed, Disabled, Loading (12 variants). Min height 44 px. One Primary per screen.'),
    ('Input field', 'Default, Focused (2 px primary border + glow), Filled, Error (red border, icon and message under the field), Disabled (with reason). Label always above; “Required”/“Optional” tag.'),
    ('Navigation', 'Sidebar item: Default, Active (tint + bold + left bar), Disabled (explains itself when clicked). Composed “Sidebar navigation” component with five items.'),
    ('Card / list item', 'State = Default, Pressed × Image = With, Without (4 variants); plan rows in the Home table share the same pressed state.'),
    ('Feedback', 'Toast (Success with Undo, Error, Info), Dialog (confirmation), Empty state block, Loading indicator (spinner + skeleton), Status chip (Working, Waiting for you, Complete, Stopped, Not started).'),
]

# ---------------- Section 3 ----------------
P3_FEEDBACK = [
    ('Peer critique: desk said “Found 8 competitors” while other screens said 6.', 'Every desk line is generated from the same saved agent output as the Approval Gate, so the numbers can no longer disagree.', 'S-07, S-08, S-09'),
    ('Peer critique: the Low-confidence Demand claim looked the same as High ones.', 'Low claims get a warning icon, an amber left bar and the line “Low confidence — check this before approving”; the decision panel and confirmation name them (“1 claim has low confidence: Demand”).', 'S-09'),
    ('Peer critique + user check: “Continue last plan” repeats the first row (2 of 3 users used the row).', 'Card removed. Each plan row opens the plan at its stage: Awaiting approval → Approval Gate, Needs decision → Assumption Editor, Complete → Report, Draft → Idea Input.', 'S-04'),
    ('User check (P1, P2, P3): a Complete plan opened the Team Floor, not the report.', 'Complete plans open the Report; Download PDF is now one tap from Home.', 'S-04, S-12'),
    ('P1 did not understand “confidence” and “Model estimate”.', 'One-line meanings next to both on the Approval Gate, a full explanation on the Sources screen, onboarding step 4 and a glossary in Help.', 'S-02, S-09, S-10, S-14'),
    ('P1 and P3 asked who receives the idea; P3 said “a hosted AI service” is too vague.', 'AI Consent names the Google Gemini API, explains Google’s paid/free-tier data use in plain words and links the terms.', 'S-06'),
    ('P3: the confirmation did not say what can change afterwards; P2 wanted a note for the next agent.', 'Confirmation now says changes are still possible in the Assumption Editor and has an optional note field that is passed to the next agent.', 'S-09'),
    ('P3: “Step 1 of 3” and “Approval 1 of 2” are two counters.', 'One stepper shows all five steps and both approvals on Team Floor and Approval Gate.', 'S-07, S-09'),
    ('P2: greyed sidebar items give no reason.', 'Clicking a disabled item shows “Open a plan first: choose one from My Plans, or start a New Plan.” The group label reads “Open a plan to use”.', 'Sidebar'),
    ('P1: required fields not marked; P1: “Can I write my area?”; P2: “1.5 lakh or 150000?”; P3 pressed Enter to continue.', '“Required”/“Optional” tags, a new Area field, money fields accept “1.5 lakh” and show “= PKR 150,000 (1.5 lakh)”, and Enter moves to the next question.', 'S-05'),
    ('P2 and P3 (and P11 in Phase 2) wanted a Word file.', '“Download Word” added as a secondary button.', 'S-12, S-13'),
    ('P1: “Do I have to wait here, or can I close it?”', 'The Next step card says “You can close this page — work continues and your plan is saved”; optional desktop notifications when a stage needs the founder.', 'S-07, S-14'),
]

AB = [
    ('Home (S-04)', 'S-04-default', 'ALT-home-b',
     'Layout and grouping. A: one searchable list sorted by last edit, with stage and status columns and one New Plan button. B: a board with four status columns (Needs you, In progress, Drafts, Complete) and a quick-action grid including “Continue last plan”.'),
    ('Idea Input (S-05, task T1)', 'S-05-filled', 'ALT-idea-b',
     'Input method and order. A: all five questions on one guided form with a “What happens next” panel. B: a one-question-at-a-time wizard with a progress bar.'),
    ('Review and Approve (S-09, task T2)', 'S-09-default', 'ALT-review-b',
     'How approval is earned. A: summary, labelled claims and a decision panel; Approve opens a confirmation. B: a claim checklist; Approve unlocks only when every claim is ticked, in a sticky bottom bar.'),
]

SELECTION = [
    ('Home',
     'Peer group 24F-0760/0798/0605: “I like that New Plan is the only dark button and is easy to find.” Users P2 and P3 went straight to the plan row.',
     'Peer group: “I wonder if ‘Continue last plan’ is needed, since the first row already shows the same plan” — B brings that card back. P1 hesitated between two similar plans, which a board split into four columns makes harder to compare.',
     'A (list) + B’s status-first wording in the stats row',
     'With 3–10 plans one scannable list with a status chip is faster than choosing a column first (Hick’s Law); status uses icon + words (Nielsen #1, visibility of system status).'),
    ('Idea Input (T1)',
     'P2 filled the whole form “fast”, without needing the example text; P3 pressed Enter expecting to move on (now supported). Peer group: “I like that the table shows exactly what will be sent” — all answers are visible together.',
     'One question at a time suits Hira but hides earlier answers and adds four extra Next taps; peer group already worried the start of a plan “slows down users who make many plans”.',
     'A',
     'All answers stay visible for checking before AI Consent (Golden Rule 8, reduce short-term memory load); fewer taps keep T1 at 3 taps (NFR-01).'),
    ('Review and Approve (T2)',
     'Peer group: “I like the one-line confidence reason under each claim.” P1 said the confirmation was “good, it checks with me”; P3 pressed Esc to test it and nothing was approved.',
     'Peer group: “I wonder if the Low-confidence Demand claim gets noticed… What if Low claims had a warning icon and the confirmation named them?” — B forces attention but P2 found even one confirmation “annoying if I approve a lot”.',
     'Mix: A’s decision panel + B’s highlighted low-confidence row',
     'Low claims are highlighted and named in the confirmation so they cannot be missed (Golden Rule 5, prevent errors) without adding a tap per claim (Fitts’s Law / efficiency, NFR-01).'),
]

CRITIQUE_PLAN = [
    ('Peer group (“I like…, I wonder…, What if…”)', '24F-0760, 24F-0798, 24F-0605 (same group as Phase 3)',
     'Home, Idea Input and Approval Gate. Their notes on the same screens were applied to Versions A and B.',
     'Home: liked New Plan as the only main button; wondered if “Continue last plan” is needed (B reintroduces it). Idea/consent: liked seeing exactly what is sent; wondered if extra steps slow repeat users. Approval: liked the one-line confidence reason; asked for a warning icon on Low claims and naming them in the confirmation.'),
    ('Three target users (quick check)', 'P1 first-time founder (20–22), P2 home-business owner (28–32), P3 software engineer (25–28)',
     '“Start a plan for a lunch service”, “Approve the bakery research”, “Download the catering plan.”',
     'P2 and P3 used the plan row, not a shortcut card (A). P2 filled the form fast; P3 pressed Enter to move on (A + Enter). P1 found the confirmation reassuring; P2 found it “annoying if I approve a lot”, so B’s per-claim ticking would be worse (Mix).'),
]

# ---------------- Section 4: screens ----------------
# key: (id, name, figures(list of (shotkey, caption)), profile dict, elements list)
SCREENS = [
 ('S-01', 'Splash and start-up status', [('S-01-default', 'default (ready)'), ('S-01-error', 'error: server not responding')],
  dict(purpose='Checks that saved plans and the AI service can be reached, then opens Home (returning user) or Onboarding (first launch).',
       persona='Hira and Sana · FR-15 (saved plans), NFR-08',
       arrives='Opening the app URL.',
       goes='S-02 Onboarding on first launch; S-04 Home afterwards (automatic after 0.7 s, or Continue).',
       primary='“Continue” — large primary button, centred.',
       states='Default (checks ticking), Ready, Error.',
       messages='“Saved plans found (n)” · “AI service reachable (Google Gemini)” or “Demo mode: sample AI results” · “Couldn’t start. Try again.” · “CoFound’s server is not responding. Your saved plans are safe.”',
       access='Each check shows icon + words, announced with aria-live; Continue is keyboard-focusable; colour never the only signal.',
       rationale='Showing what is being checked builds trust before any AI work (Nielsen #1, visibility of system status).',
       critique='No critique on this screen in Phase 3.',
       lofi='Same layout; the three checks are now live, and an error state with Try again was added.',
       built='Yes — all states.'),
  [('Continue', 'Primary button', 'Opens Onboarding or Home', 'Disabled until all checks pass', 'Page changes'),
   ('Try again', 'Primary button', 'Repeats the start-up checks', 'Shown only in the error state', 'Checks restart with spinners')]),

 ('S-02', 'Onboarding (meet the four AI teammates)', [('S-02-step1', 'step 1 of 4'), ('S-02-step2', 'step 2 of 4: the four agents')],
  dict(purpose='Explains in four short steps what CoFound does, the four agent roles, the two approvals and how sources and confidence work (FR-01).',
       persona='Hira (has never heard of an “AI agent”) · US-01',
       arrives='First launch after Splash; “Replay onboarding” in Settings and Help.',
       goes='S-04 Home after step 4 or Skip.',
       primary='“Next”, bottom right; “Start planning” on step 4.',
       states='Steps 1–4; skipped.',
       messages='“You approve each stage before the next one starts. Nothing is final until you say so.” · “Your idea is only sent to the AI service after you press Allow and Start.”',
       access='Arrow keys move between steps; focus moves to each step title so screen readers read it; dots are decorative; contrast ≥ 4.5:1.',
       rationale='Phase 2 card sort: nobody used the word “Team Floor”, and C1 did not understand “confidence”, so the roles and trust labels are explained once before use (Nielsen #10, help and documentation).',
       critique='Phase 3: P1 asked what “Model estimate” means → step 4 now explains Source, Model estimate and confidence.',
       lofi='Steps grew from 4 placeholder cards to illustrated steps; step 4 (trust labels and privacy) is new.',
       built='Yes.'),
  [('Back', 'Secondary button', 'Previous step', 'Disabled on step 1', 'Step changes'),
   ('Next / Start planning', 'Primary button', 'Next step; on step 4 marks onboarding done and opens Home', '—', 'Step changes; Home'),
   ('Skip the tour', 'Text button', 'Marks onboarding done, opens Home', 'Hidden on the last step', 'Home opens')]),

 ('S-03', 'Login / Sign Up (optional)', [('S-03-default', 'default'), ('S-03-error', 'validation error'), ('S-03-wrong-password', 'wrong password'), ('S-03-locked', 'locked after 5 wrong attempts')],
  dict(purpose='Optional account so plans can be opened on another computer. CoFound works fully without it.',
       persona='Sana (wants a record she can come back to) · US-08',
       arrives='“Sign in” in the top bar or on Home; Profile tab in Settings; “Sign in again” after a session ends.',
       goes='S-04 Home on success; “Continue without signing in” → S-04.',
       primary='“Sign in” / “Create account” — full width under the form.',
       states='Default, field errors, loading, wrong password, locked, forgot-password info, session ended.',
       messages='“Enter an email like name@example.com.” · “Use at least 8 characters for your password.” · “Email or password is wrong. Check both and try again.” · “Too many wrong attempts. For your safety, sign-in is paused for 5 minutes. Your plans are safe.” · “An account with this email already exists. Sign in instead.”',
       access='Labels above fields; password show/hide with aria-pressed; errors under the field with icon and role=alert; 44 px targets; tab order follows the form.',
       rationale='Login stays optional (Phase 2 sitemap); a guest account is upgraded on sign-up so no plan is lost (Golden Rule 6, permit easy reversal).',
       critique='No Phase 3 critique on this screen.',
       lofi='Tabs for Sign in / Create account added; locked and session-ended states added.',
       built='Yes — all states. Password reset by email is not built (the screen says so).'),
  [('Email', 'Input (email keyboard)', 'Takes the email', 'Required; must look like name@example.com', 'Message under field'),
   ('Password', 'Input + eye button', 'Takes the password; eye shows or hides it', 'Sign up: ≥ 8 chars, a letter and a number', 'Message under field'),
   ('Sign in / Create account', 'Primary button', 'Submits; server validates again', 'Disabled while loading', 'Spinner “Signing in…”; Home or error'),
   ('Forgot password?', 'Text button', 'Shows how to continue without reset', '—', 'Info banner'),
   ('Continue without signing in', 'Link', 'Returns to Home as guest', '—', 'Page changes')]),

 ('S-04', 'Home / My Plans', [('S-04-default', 'default'), ('S-04-empty', 'empty'), ('S-04-loading', 'loading'), ('S-04-error', 'error'), ('S-04-no-results', 'no search results'), ('S-04-delete-confirm', 'delete confirmation'), ('S-04-undo-toast', 'deleted, with Undo')],
  dict(purpose='Lists every plan with its stage and status, starts a new plan, and reopens a plan at the step that needs the founder.',
       persona='Sana (returning, busy) and Hira (first visit) · US-08',
       arrives='After Splash/Onboarding; logo or “My Plans” from any screen.',
       goes='S-05 New Plan; a row opens S-09, S-11, S-12, S-05 or S-07 by status; S-03 Sign in; S-14.',
       primary='“New Plan” — the only primary button on Home.',
       states='Default, empty, loading, error, no search results, delete confirmation, deleted with Undo.',
       messages='“No plans yet — Start your first plan…” · “Loading your plans…” · “Couldn’t load your plans. Your saved plans are not deleted.” · “No plans match ‘pizza’. Check the spelling or start a new plan.” · “Delete ‘Weekend Baking Classes’?” · “‘Weekend Baking Classes’ was deleted. Undo”',
       access='Table with caption and headers; rows are links reachable by Tab; menu closes with Esc; status chips use icon + words; search has a label.',
       rationale='Rows open where the work is waiting, so T2 and T3 take 2–3 taps (Golden Rule 2 — shortcuts for frequent users). Delete asks first and can be undone (Golden Rule 6).',
       critique='Phase 3: “Continue last plan” redundant (peer + 2 of 3 users) → removed. P1 opened the ⋯ menu looking for Download → menu now has “Download PDF” for complete plans.',
       lofi='Quick-action card removed; status chips coloured with icons; Help card added.',
       built='Yes — all states.'),
  [('New Plan', 'Primary button', 'Opens S-05', '—', 'Page changes'),
   ('Search plans', 'Search input', 'Filters by name, city, stage or status as you type', 'Max 80 characters', 'List updates; no-results state'),
   ('Plan row', 'Table row / link', 'Opens the plan at its stage', '—', 'Page changes'),
   ('⋯ More actions', 'Menu button', 'Open, Download PDF (complete only), Rename, Delete', 'Esc closes', 'Menu opens'),
   ('Rename', 'Dialog + input', 'Renames the plan', '3–70 characters', 'Toast “Plan renamed.”'),
   ('Delete', 'Danger action + dialog', 'Soft-deletes the plan', 'Confirmation required', 'Toast with Undo (8 s)'),
   ('Sign in to keep plans on every device', 'Link', 'Opens S-03', 'Guests only', 'Page changes')]),

 ('S-05', 'Idea Input', [('S-05-default', 'default'), ('S-05-error', 'validation errors'), ('S-05-filled', 'filled, with lakh helper')],
  dict(purpose='Captures the idea in a guided form with examples, without any AI set-up (FR-02).',
       persona='Hira · US-01',
       arrives='“New Plan” on Home; a Draft row; “Change answers” on AI Consent.',
       goes='S-06 AI Consent (Continue); S-04 (Cancel / Save draft). If the consent screen is turned off in Settings, Continue starts the agents directly.',
       primary='“Continue” — bottom right of the form.',
       states='Default, focused, validation errors, filled, saving, draft saved (autosave).',
       messages='“Describe your idea in at least 15 characters, for example ‘A tiffin service for students’.” · “Tell us who your customers are, for example ‘university students’.” · “Choose the city where you will start.” · “Write the budget in PKR, for example 150000 or 1.5 lakh.” · “Draft saved. It’s on My Plans whenever you want to continue.”',
       access='Labels above fields with Required/Optional tags; errors under the field with icon; focus moves to the first error; Enter moves to the next question; counters for long text.',
       rationale='One form with example text removes the blank page that stopped 18 of 24 survey respondents finishing a plan (Phase 2, Q7) and shows every answer for checking (Golden Rule 8).',
       critique='P1: required fields not marked → tags; P1: area → Area field; P2: lakh or digits → both accepted; P3: Enter → moves on.',
       lofi='Area field and money helper added; required tags; autosave indicator in the top bar.',
       built='Yes — all states.'),
  [('1 Business idea', 'Text area', 'Takes the idea', 'Required, 15–600 characters', 'Message under field; counter'),
   ('2 Customers', 'Input', 'Takes the customer group', 'Required, 5–300 characters', 'Message under field'),
   ('3 City', 'Select', 'Starting city (13 options)', 'Required', 'Message under field'),
   ('Area or neighbourhood', 'Input', 'Optional area (Gulberg, near GCUF…)', '≤ 80 characters', '—'),
   ('4 Starting budget', 'Input (PKR prefix)', 'Budget in PKR; accepts “1.5 lakh”', 'Optional, whole rupees, not negative', 'Shows “= PKR 150,000 (1.5 lakh)”'),
   ('5 Price in mind + unit', 'Input + input', 'Price and what it is per', 'Optional, > 0', 'Shows “= PKR 250 per lunch box”'),
   ('Save draft', 'Secondary button', 'Saves without validation of required fields', 'Shape still validated', 'Toast; top bar “Draft saved”'),
   ('Continue', 'Primary button', 'Validates and opens S-06', 'All required fields valid', 'Spinner, then page changes'),
   ('Cancel', 'Link', 'Back to Home', '—', 'Page changes')]),

 ('S-06', 'AI Consent', [('S-06-default', 'default'), ('S-06-loading', 'loading: starting agents'), ('S-06-error', 'error: cannot connect')],
  dict(purpose='Shows exactly what will be sent, who receives it and what is not sent, before anything leaves CoFound (FR-03).',
       persona='Hira (worried about idea privacy) · US-02',
       arrives='Continue on S-05.',
       goes='S-07 Team Floor (Allow and Start); S-05 (Back / Change answers); S-04 (Cancel and keep draft).',
       primary='“Allow and Start” — bottom right.',
       states='Default, loading, error (offline / server), demo-mode note.',
       messages='“Before we send your idea to AI” · “Google Gemini API (Google)…” · “Can’t start your AI teammates. No internet… Nothing was sent, and your answers are saved as a draft.” · “Nothing was sent. Your idea is saved as a draft on My Plans.”',
       access='What-is-sent table uses row headers; loading text replaces the button label (“Starting your AI teammates…”); 44 px targets.',
       rationale='Phase 3 peer group voted this the strongest screen; we kept it and made the provider explicit (Nielsen #2, match with the real world; trust and consent, Phase 1 §7.4).',
       critique='P1 and P3 asked who gets the data → names Google Gemini and its data terms. Peer: consent every time is slow → kept by default; can be turned off in Settings > Privacy.',
       lofi='Provider named; terms link; error state added.',
       built='Yes — all states.'),
  [('Change answers / Back to New Plan', 'Link', 'Returns to S-05 with answers kept', '—', 'Page changes'),
   ('Cancel and keep draft', 'Secondary button', 'Leaves without sending', '—', 'Toast “Nothing was sent…”'),
   ('Allow and Start', 'Primary button', 'Records consent; server checks the idea again and starts the Market Research Agent', 'Server refuses if the idea is incomplete', 'Spinner; Team Floor or error banner with Try again'),
   ('Read the Gemini API terms', 'External link', 'Opens Google’s terms', '—', 'New tab')]),

 ('S-07', 'Team Floor (AI team progress)', [('S-07-working', 'Market Research Agent working'), ('S-07-waiting', 'waiting for approval 1'), ('S-07-business-working', 'after approval: Business Plan Agent working'), ('S-07-disagreement', 'disagreement found'), ('S-07-error', 'agent stopped'), ('S-07-complete', 'all complete')],
  dict(purpose='Shows the four agents in one animated open-plan office (PixiJS) with live state, progress and the one thing to do next (FR-11). Working agents type at a live screen and walk to the bookshelf, whiteboard or printer; an agent waiting for approval stands holding the report; finished agents relax; a stopped agent scratches their head under a red alert; the Project Manager patrols the desks and stands between two agents who disagree. A document flies from desk to desk at every hand-off, and the windows follow the real time of day.',
       persona='Hira and Sana · US-04',
       arrives='After AI Consent; plan rows in working state; sidebar “Team Floor”; after approving.',
       goes='S-08 (desk); S-09 (Review); S-11 (Fix disagreement); S-12 (Open report).',
       primary='The button in the “Next step” card (Review / Fix disagreement / Try again / Open report).',
       states='Working, waiting for approval, disagreement, agent stopped, complete, not started.',
       messages='“Nothing to do right now — You can close this page; work continues and your plan is saved.” · “Market research is ready for your review.” · “Your teammates disagree: price of one lunch box.” · “Market Research Agent stopped. Your approved work is safe.” · “Searching the web for competitors and prices in Faisalabad (2 of 4 steps)”',
       access='Four agent cards under the office are real buttons with full aria-labels (status, current activity) and are keyboard-reachable; the canvas is decorative (aria-hidden); hovering or focusing a card highlights that desk; status chip = icon + words; activity list is aria-live; Reduce motion freezes every character in place.',
       rationale='Survey: 46% wanted live progress and 19 of 24 found a progress dashboard useful (Phase 2). Behaviour that matches the state (typing = working, holding the report = waiting for you) makes system status visible at a glance (Nielsen #1) and uses a real-world metaphor of a team at work (Nielsen #2). One Next-step card answers “what do I do now?”.',
       critique='Peer: desk count mismatch → single data source. P3: two counters → one stepper. P1: “Do I have to wait?” → card text. Team review of the first hi-fi build: the boxed desks felt static and hid the characters behind labels → redesigned as one living office with the labels moved into cards below.',
       lofi='Four boxed desk placeholders became one animated open-plan office with behaviour per state, plus agent cards underneath; stepper merged; banners for disagreement and errors.',
       built='Yes — all states.'),
  [('Agent card (×4)', 'Button under the office', 'Opens S-08 for that agent; hover/focus highlights the desk', '—', 'Page changes'),
   ('Desk in the office (×4)', 'Click area over the PixiJS canvas', 'Opens S-08 for that agent', 'Mouse only (cards cover keyboard use)', 'Desk highlight on hover'),
   ('Next step button', 'Primary button', 'Review / Fix disagreement / Try again / Open report', 'Shown only when there is an action', 'Page changes or agent restarts'),
   ('Try again (banner)', 'Primary button', 'Restarts a stopped agent', 'Only for stopped agents', 'Toast; desk shows Working'),
   ('Fix disagreement (banner)', 'Primary button', 'Opens S-11', 'Only with an open disagreement', 'Page changes'),
   ('Stepper', 'Status display', 'Shows steps and approvals', '—', 'Current step highlighted')]),

 ('S-08', 'Agent Office View', [('S-08-default', 'Market Research Agent, finished'), ('S-08-working', 'working'), ('S-08-not-started', 'not started')],
  dict(purpose='Shows one agent’s work in a readable panel: findings, what it did, confidence and sources.',
       persona='Sana · US-03, US-04',
       arrives='Selecting a desk on S-07.',
       goes='S-09 (Review and Approve); S-10 (a Source/Model estimate badge); S-11 (Change the numbers); back to S-07.',
       primary='“Review and Approve” when the stage is waiting; otherwise none.',
       states='Working (progress), finished, waiting, not started, stopped.',
       messages='“You can leave this page. The work continues and is saved.” · “Not started yet — Starts after you approve the market research.”',
       access='Headings for each block; tables with headers; progress has text equivalent (“2 of 4 steps”).',
       rationale='Detail stays behind a desk so the Team Floor stays simple (aesthetic and minimalist design, Nielsen #8).',
       critique='No Phase 3 critique.',
       lofi='Findings now include competitors table, offerings cards and finance figures.',
       built='Yes.'),
  [('Back to Team Floor', 'Link', 'Returns to S-07', '—', 'Page changes'),
   ('Review and Approve', 'Primary button', 'Opens S-09', 'Only when waiting', 'Page changes'),
   ('Source / Model estimate badge', 'Badge link', 'Opens S-10 for the claim', '—', 'Page changes'),
   ('Change the numbers', 'Secondary button', 'Opens S-11', 'Finance agent only', 'Page changes')]),

 ('S-09', 'Review and Approve (Approval Gate)', [('S-09-default', 'default (approval 1)'), ('S-09-confirm', 'confirmation dialog'), ('S-09-error', 'error: approval not saved'), ('S-09-empty', 'empty: nothing waiting'), ('S-09-business-gate', 'approval 2: business plan')],
  dict(purpose='Lets the founder read a finished stage, check claims and approve it so the next agent may start (FR-07, FR-09).',
       persona='Sana · US-06',
       arrives='Plan row “Awaiting approval”; Review on S-07; S-08; sidebar.',
       goes='S-07 after approving; S-10 from a badge; Request revision (dialog) → S-07.',
       primary='“Approve” in the decision panel → confirmation “Approve and start business plan”.',
       states='Default, confirmation, revision dialog (with validation), saving, error, empty, approval 2.',
       messages='“1 claim has low confidence: Demand.” · “Low confidence — check this before approving.” · “Approve market research? The Business Plan Agent will start with these findings.” · “Couldn’t save your approval. Nothing was approved.” · “No stage is waiting for approval.” · “Tell the agent what to change, in at least 5 characters.”',
       access='Dialog traps focus, Esc cancels, focus returns; low claims use icon + text + bar, not colour alone; badges have descriptive labels.',
       rationale='A gate stops a wrong early assumption spreading (Golden Rule 5); the confirmation names the next stage and the low claims (Golden Rule 4, closure).',
       critique='Peer: Low claim unnoticed → highlighted and named. P3: what can change after? → text. P2: note for next agent → note field.',
       lofi='Edit Assumptions moved out (numbers do not exist yet); note field and stepper added.',
       built='Yes — all states. The server also refuses an approval that skips a gate.'),
  [('Claim badge (Source / Model estimate)', 'Badge link', 'Opens S-10', '—', 'Page changes'),
   ('Approve', 'Primary button', 'Opens the confirmation dialog', '—', 'Dialog'),
   ('Note for the next agent', 'Text area (dialog)', 'Passed to the next agent', 'Optional, ≤ 400 characters', '—'),
   ('Approve and start …', 'Primary button (dialog)', 'Locks the stage and starts the next agent', 'Server checks the stage is waiting', 'Toast; Team Floor'),
   ('Request revision', 'Secondary button + dialog', 'Sends a note; the agent redoes the stage', 'Required, 5–400 characters', 'Error under field; toast'),
   ('Back to Team Floor', 'Link', 'Returns to S-07', '—', 'Page changes')]),

 ('S-10', 'Sources and Confidence Inspector', [('S-10-default', 'claim with a source'), ('S-10-estimate', 'model estimate')],
  dict(purpose='Explains where one claim comes from and how sure the agent is, with a one-line reason (FR-06, FR-12, UC-04).',
       persona='Hira (wants to check before showing a mentor) · US-03, US-05',
       arrives='A Source or Model estimate badge on S-08, S-09 or S-12.',
       goes='Back to the screen it came from; the source page in a new tab; S-11.',
       primary='“Open source” (when a source exists).',
       states='Sourced claim, model estimate, invalid link, flagged.',
       messages='“No source was found for this claim. It is the AI’s best guess, based on similar businesses.” · “Confidence shows how much evidence supports a claim — it is not a promise that the claim is true.” · “This source link is unavailable. The claim stays labelled so you can flag it.”',
       access='Scale High/Moderate/Low shown as a list with the current level marked in words for screen readers; icons + words.',
       rationale='Half of respondents worried about unreliable sources (Phase 2, Q13); explaining the evidence supports appropriate reliance on AI [6].',
       critique='P1 did not understand “confidence” → meaning of each level shown.',
       lofi='Unavailable-link and flagged states added; Back returns to the screen the user came from.',
       built='Yes.'),
  [('Open source', 'Primary link button', 'Opens the source page in a new tab', 'Only http/https links', 'New tab'),
   ('Flag this claim / Remove flag', 'Secondary toggle', 'Marks the claim for revision', '—', 'Toast; “Flagged” tag on the claim'),
   ('Edit related assumption', 'Secondary button', 'Opens S-11', 'Only after finance has run', 'Page changes'),
   ('Back to …', 'Link', 'Returns to S-09, S-08 or S-12', '—', 'Page changes')]),

 ('S-11', 'Assumption Editor', [('S-11-default', 'disagreement to settle'), ('S-11-choice-error', 'error: no choice made'), ('S-11-preview', 'preview of what changes'), ('S-11-unsaved', 'unsaved-changes warning')],
  dict(purpose='Settles a disagreement between agents and lets the founder change price and cost assumptions, previewing the affected sections before saving (FR-13, US-07, UC-05).',
       persona='Sana (pricing is her hardest part) · US-07',
       arrives='Fix disagreement on S-07 or S-12; Change the numbers on S-08 or S-12; Edit related assumption on S-10.',
       goes='S-07 after settling; S-12 after saving; Cancel → S-07.',
       primary='“Save and settle” / “Save” in the side panel (always visible).',
       states='Disagreement, no choice made, field validation error, live preview, saving, unsaved-changes dialog, restore confirmation, no numbers yet.',
       messages='“Your teammates disagree: price of one lunch box.” · “Choose one of the three options to settle the disagreement.” · “Orders per week can’t be lower than 0.” · “Discard your changes?” · “Restore the original numbers?” · “The report and download stay locked until you settle this.”',
       access='Radio cards are real radio inputs with visible focus; each number field has a label and error with role=alert; before → after uses an arrow with a text label.',
       rationale='CoFound computes the projection itself, so every edit is previewed exactly (Golden Rule 3, informative feedback); leaving with unsaved edits asks first (Golden Rule 6).',
       critique='Phase 3 open question “may they postpone?” → yes: the report is readable but download stays locked until settled.',
       lofi='Before → after figures and a sticky Save panel added.',
       built='Yes — all states.'),
  [('Disagreement option (×3)', 'Radio card', 'Picks the Business Plan price, the Finance price or your own', 'One required', 'Error above options'),
   ('Use my own price', 'Input (PKR)', 'Your own price', '> 0, whole rupees', 'Error under field'),
   ('Number fields (orders, growth, costs, budget)', 'Inputs', 'Change an assumption', 'Not empty; ≥ 0 (growth −50…100%); server re-checks', 'Error under field; preview updates'),
   ('Save and settle / Save', 'Primary button', 'Saves; the PM Agent rebuilds the summary', 'No field errors', 'Spinner “Recalculating…”; toast'),
   ('Cancel', 'Secondary button', 'Leaves without saving', 'Asks if there are unsaved edits', 'Dialog'),
   ('Restore original', 'Text button + dialog', 'Puts back the agents’ numbers', 'Confirmation', 'Toast')]),

 ('S-12', 'Final Report Preview (Report and Download)', [('S-12-default', 'default'), ('S-12-not-ready', 'not ready (download disabled)'), ('S-12-loading', 'building the report')],
  dict(purpose='Shows the assembled, editable report with key figures, a 12-month chart and table, and downloads it (FR-14, FR-15).',
       persona='Sana · US-09',
       arrives='Complete plan row on Home; sidebar; Open report on S-07; after saving S-11.',
       goes='S-13 (Download PDF / Word); S-11; S-10 from a badge.',
       primary='“Download PDF” — top right.',
       states='Default, not ready (with reason), building, section editing, edited (restore), chart tooltip.',
       messages='“Your report is not ready yet. 1 approval is still waiting.” · “Available when every stage is approved.” · “Building your report…” · “A section can’t be empty. Use Restore original to bring back the agents’ text.” · “This plan is decision support, not financial advice.”',
       access='Section list with aria-current; chart has a text alternative and the full table below; bars are focusable with tooltips; loss shown with a minus sign and red text.',
       rationale='Break-even and funding are at the top in PKR because finance was the top challenge (Phase 2, Q8); download is disabled with the reason shown (Golden Rule 5).',
       critique='P2/P3/P11: Word file → Download Word. User check: Complete opens Report directly.',
       lofi='Chart, month-by-month table and edit-in-place added.',
       built='Yes.'),
  [('Section list', 'Anchor links', 'Jumps to a section', '—', 'Current section highlighted'),
   ('Edit section', 'Text button → text area', 'Edits the section text', 'Not empty, ≤ 6000 characters', '“Edited by you” tag; toast'),
   ('Restore original', 'Text button', 'Removes the founder’s edit', '—', 'Toast'),
   ('Change the numbers', 'Text button', 'Opens S-11', '—', 'Page changes'),
   ('Download Word', 'Secondary button', 'Opens S-13 for a .docx', 'Plan must be complete (server checks)', 'Page changes'),
   ('Download PDF', 'Primary button', 'Opens S-13 for a PDF', 'Disabled with reason until complete', 'Page changes')]),

 ('S-13', 'Download and Success', [('S-13-default', 'PDF saved'), ('S-13-loading', 'creating the PDF'), ('S-13-error', 'error')],
  dict(purpose='Creates the file, saves it and confirms where it went.',
       persona='Sana · US-09',
       arrives='Download PDF / Word on S-12 or the ⋯ menu on Home.',
       goes='Open PDF (new tab); S-12; S-04.',
       primary='“Open PDF”.',
       states='Creating, saved, error.',
       messages='“Creating your PDF…” · “Your PDF is saved — Student-Tiffin-Service-Plan.pdf · 4 pages · 11 KB · saved to your browser’s Downloads folder” · “Couldn’t create the PDF. Your report is safe.”',
       access='Result announced with aria-live; focus moves to the result heading.',
       rationale='Shown only after the file really exists, with its name and size (Golden Rule 4, closure).',
       critique='P1 and P3 wanted to choose the folder → the browser decides; the screen says where the file went and offers “Save again”.',
       lofi='Same layout; page count and size added; Word variant.',
       built='Yes.'),
  [('Open PDF', 'Primary link', 'Opens the saved PDF', 'PDF only', 'New tab'),
   ('Save again', 'Secondary button', 'Downloads the file again', '—', 'Browser download'),
   ('Try again', 'Primary button', 'Repeats the export', 'Error state only', 'Spinner'),
   ('Back to My Plans / Back to Report', 'Links', 'Navigation', '—', 'Page changes')]),

 ('S-14', 'Settings and Help', [('S-14-default', 'Privacy tab'), ('S-14-delete-confirm', 'delete all data confirmation'), ('S-14-help', 'Help tab')],
  dict(purpose='Privacy controls, preferences (reduce motion, notifications), help glossary, replay onboarding and profile.',
       persona='Hira and Sana',
       arrives='Sidebar “Settings and Help”; Help card on Home; avatar.',
       goes='S-02 (Replay); S-03 (Sign in); S-04.',
       primary='“Save changes”.',
       states='Default, changed (Save enabled), delete confirmation, notifications blocked, guest / signed-in profile.',
       messages='“Delete all your data? … This can’t be undone.” (Type DELETE to confirm) · “Notifications are blocked by your browser… You’ll still see every update on the Team Floor.” · “Settings saved.”',
       access='Tabs use role=tab/aria-selected; switches are real checkboxes with role=switch and On/Off text; keyboard help listed.',
       rationale='Card sort (Phase 2): Settings, Help and privacy belong together; deleting everything needs typed confirmation (Golden Rule 5).',
       critique='P3 did not notice the consent toggle → it is first on the Privacy tab with a plain description.',
       lofi='Preferences tab added (reduce motion, notifications).',
       built='Yes.'),
  [('Show AI Consent for every new plan', 'Switch', 'Turns the consent screen on/off', '—', 'Save enabled'),
   ('Delete all my data', 'Danger button + dialog', 'Deletes every plan', 'Type DELETE', 'Toast with count'),
   ('Reduce motion', 'Switch', 'Stops animations', '—', 'Applies at once after Save'),
   ('Notify me when a stage needs me', 'Switch', 'Asks browser permission', 'Permission must be granted', 'Blocked banner if denied'),
   ('Replay the tour', 'Secondary button', 'Opens S-02', '—', 'Page changes'),
   ('Save changes', 'Primary button', 'Saves settings', 'Disabled until something changed', 'Toast')]),
]

STATE_MATRIX = [
    # screen, default, empty, loading, error, success, disabled, offline
    ('S-01 Splash', 'S-01-default', 'N/A — no data', 'S-01-default*', 'S-01-error', '→ Home', 'Continue disabled until ready', 'S-01-error'),
    ('S-02 Onboarding', 'S-02-step1', 'N/A — static', 'N/A', 'N/A — no data', '→ Home', 'Back disabled on step 1', 'Works offline'),
    ('S-03 Login', 'S-03-default', 'N/A — form', 'Spinner in button', 'S-03-error, S-03-wrong-password', '→ Home + toast', 'S-03-locked', 'APP-offline'),
    ('S-04 Home', 'S-04-default', 'S-04-empty, S-04-no-results', 'S-04-loading', 'S-04-error', 'S-04-undo-toast', 'N/A', 'APP-offline'),
    ('S-05 Idea Input', 'S-05-default', 'N/A — form', 'Saving spinner', 'S-05-error', 'Draft-saved toast', 'Locked after start', 'Error banner'),
    ('S-06 AI Consent', 'S-06-default', 'N/A', 'S-06-loading', 'S-06-error', '→ S-07 + toast', 'Buttons disabled while starting', 'S-06-error'),
    ('S-07 Team Floor', 'S-07-waiting', '“Teammates haven’t started”', 'S-07-working', 'S-07-error, S-07-disagreement', 'S-07-complete', 'N/A', 'APP-offline'),
    ('S-08 Agent Office', 'S-08-default', 'S-08-not-started', 'S-08-working', 'Stopped banner', 'S-08-default', 'N/A', 'APP-offline'),
    ('S-09 Approval Gate', 'S-09-default', 'S-09-empty', 'Spinner in dialog', 'S-09-error', '→ S-07 + toast', 'N/A', 'S-09-error'),
    ('S-10 Sources', 'S-10-default', 'S-10-estimate', 'Layout skeleton', '“Claim is no longer here”', 'Flag toast', 'Edit disabled before finance', 'APP-offline'),
    ('S-11 Assumption Editor', 'S-11-default', '“No numbers to edit yet”', 'Recalculating spinner', 'S-11-choice-error', '→ S-07 + toast', 'Save disabled until changed', 'Error toast'),
    ('S-12 Report', 'S-12-default', 'S-12-not-ready', 'S-12-loading', 'Section save error', 'Edited tag', 'Download disabled (S-12-not-ready)', 'APP-offline'),
    ('S-13 Download', 'S-13-default', 'N/A', 'S-13-loading', 'S-13-error', 'S-13-default', 'N/A', 'S-13-error'),
    ('S-14 Settings', 'S-14-default', 'Delete disabled with 0 plans', 'Spinner in button', 'Error toast', '“Settings saved.” toast', 'Save disabled until changed', 'APP-offline'),
]

APP_WIDE = [
    ('First use / onboarding', 'Splash checks, then a 4-step tour of the agents, approvals and trust labels.', 'Next / Back / Skip; Replay later in Help.', 'S-02-step1'),
    ('No internet', 'A dark bar: “You’re offline. Your saved plans are still here; new AI work will wait until you reconnect.” Actions show “No internet. Check your connection and try again. Your saved work is safe.”', 'Reconnect, then Try again; nothing is lost.', 'APP-offline'),
    ('Server error', '“Couldn’t start. CoFound’s server is not responding. Your saved plans are safe.” or “Something went wrong on our side… Try again in a moment.”', 'Try again button on the same screen.', 'S-01-error'),
    ('Session expired', 'Dialog: “Your session has ended… Nothing you saved has been lost.”', 'Sign in again (returns to S-03) or Continue as guest.', 'APP-session-expired'),
    ('Permission denied (notifications)', 'Banner: “Notifications are blocked by your browser. You’ll still see every update on the Team Floor.” with how to allow them.', 'Allow in the browser, then switch on again; app works without it.', 'APP-permission-denied'),
]

FEEDBACK_LIST = [
    ('Approve a stage', 'Confirmation names the next agent and any low-confidence claims; toast “Market research approved. The Business Plan Agent has started.”', 'Request a revision before approving; prices and costs stay editable after.'),
    ('Start AI work', 'Consent screen first; “Starting your AI teammates…”; toast on success.', '“Cancel and keep draft” sends nothing.'),
    ('Delete a plan', 'Dialog naming the plan; toast “… was deleted.”', 'Undo in the toast for 8 seconds (soft delete).'),
    ('Delete all data', 'Dialog; must type DELETE; toast with the number deleted.', 'Cannot be undone — the dialog says so in bold.'),
    ('Change assumptions', 'Live preview of affected sections and before → after; toast after saving.', 'Cancel (asks if unsaved), Restore original.'),
    ('Edit a report section', '“Edited by you” tag; toast.', 'Restore original.'),
    ('Download', 'Success screen with file name, pages and size.', 'Save again / Try again.'),
    ('Sign out', 'Toast “Signed out. Your plans are safe in your account.”', 'Sign in again.'),
]

FLOWS = [
    ('Onboarding (first launch)', 'S-01 Splash', 'S-04 Home (empty)', '3', 'Yes — empty Home', 'On click, Smart animate'),
    ('T1 Start a new plan', 'S-04 Home (empty)', 'S-07 Team Floor (working)', '3 (+1 on error)', 'Yes — empty Home; validation error on S-05', 'On click, Smart animate, After delay (1.5 s)'),
    ('T2 Approve the market research', 'S-04 Home', 'S-07 Team Floor (Business Plan Agent working)', '3', 'Yes — approval error (S-09) reachable via Try again', 'On click, Open overlay (dialog), Close overlay, Back'),
    ('T3 Download my saved plan as a PDF', 'S-04 Home (signed in)', 'S-13 Download and Success', '2', 'Yes — S-13 error path; S-12 not ready', 'On click, After delay, Smart animate'),
    ('T3b Settle a disagreement', 'S-07 Team Floor (disagreement)', 'S-12 Report', '4 (+1 on error)', 'Yes — “choose an option” error; unsaved-changes overlay', 'On click, Open overlay, Close overlay'),
]

STACK = [
    ('Front end', 'React 19 + TypeScript, Vite 8, React Router 7 (data router with navigation blocking), PixiJS 8 for the Team Floor office, hand-written CSS design tokens'),
    ('Back end', 'Node.js 22 + Express 5 + TypeScript (tsx); Google Gemini API through @google/genai (JSON-schema output + Google Search grounding); zod validation; JWT + bcrypt auth; helmet; rate limiting'),
    ('Database', 'SQLite through Node’s built-in node:sqlite (tables: users, settings, plans, stages, activity)'),
    ('Desktop app', 'Electron 45 (Node 24 inside) runs the server on a private 127.0.0.1 port and shows the UI in a native window; electron-builder makes a Windows installer (NSIS) and a portable .exe; the Gemini key is encrypted with OS protected storage (safeStorage, NFR-09); native notifications; downloads go to the Downloads folder'),
    ('Hosting / build', 'Desktop: CoFound-Setup-1.0.0.exe / CoFound-1.0.0-portable.exe. Web version: one Node service serves the API and the built React app (render.yaml for Render)'),
    ('Main libraries', 'pdfkit (PDF), docx (Word), lucide-react (icons), @fontsource-variable/inter (font), Playwright (browser tests), node:test'),
]

FEATURES = [
    ('Onboarding explains the four agents (FR-01)', 'S-02', 'Working', 'Front end', '4 steps, replay in Help'),
    ('Guided idea form with validation (US-01, FR-02)', 'S-05', 'Working', 'With back end', 'Same rules on server (zod)'),
    ('AI consent before sending (US-02, FR-03)', 'S-06', 'Working', 'With back end', 'Server refuses start without consent'),
    ('Market research with sources (FR-05, FR-06)', 'S-07–S-10', 'Working — verified with live Gemini on 2 Dec 2026', 'With back end', 'Web-source links need Google Search grounding, which our free-tier key has no quota for; claims are then honestly labelled Model estimate'),
    ('Approval gates (US-06, FR-07, FR-09)', 'S-09', 'Working', 'With back end', 'Enforced on the server; tested'),
    ('Business plan + priced offerings (FR-08)', 'S-08, S-09', 'Working — verified with live Gemini', 'With back end', '≥ 2 offerings checked on server'),
    ('Answers stay on the founder’s idea', 'S-08, S-09', 'Working — verified live with a bridal-makeup service and a textbook app', 'With back end', 'Answers that do not mention the idea are regenerated once; apps price their paid parts (fees, premium plans)'),
    ('Demo mode clearly labelled + Connect Gemini in the app', 'All, S-14', 'Working', 'With back end', 'Banner on every screen until dismissed; key saved encrypted on the desktop'),
    ('Resilient AI calls', 'All agents', 'Working', 'With back end', 'Busy (503), over-quota (429) or withdrawn (404) models switch automatically to the next model; a full live plan took 33 s'),
    ('12-month PKR projection, break-even, funding (FR-10)', 'S-08, S-12', 'Working', 'With back end', 'Deterministic, unit-tested'),
    ('Team Floor with PixiJS desks (US-04, FR-11)', 'S-07, S-08', 'Working', 'With back end', 'Live polling every 1.2 s'),
    ('Confidence + reason on every claim (US-05, FR-12)', 'S-09, S-10, S-12', 'Working', 'With back end', 'Unsourced claims capped at Moderate'),
    ('Disagreement + Assumption Editor (US-07, FR-13)', 'S-07, S-11', 'Working', 'With back end', 'Preview before save'),
    ('Editable report (FR-14)', 'S-12', 'Working', 'With back end', 'Edit / restore per section'),
    ('PDF and Word download (US-09, FR-15)', 'S-12, S-13', 'Working', 'With back end', 'pdfkit / docx'),
    ('Saved plans, search, rename, delete + undo (US-08)', 'S-04', 'Working', 'With back end', ''),
    ('Optional sign-up / sign-in, guest mode', 'S-03', 'Working', 'With back end', 'Password reset by email not built'),
    ('Settings: privacy, delete data, reduce motion, notifications', 'S-14', 'Working', 'With back end', ''),
    ('Windows desktop app (Phase 1 platform): native window, built-in server, encrypted key, notifications', 'All', 'Working', 'With back end', 'Installer + portable .exe; not code-signed'),
]

COMPARE = [
    ('All screens', 'Theme v2 colours in both: the 24 Figma colour variables, the 60 screen frames, the swatch labels and the cover were updated from the app (the CoFound Sync plugin in docs/figma/sync-plugin repeats this after future changes).', 'Colours changed after team review.', 'No — synced'),
    ('S-04 Home', 'Figma frame shows the three example plans; the app shows the founder’s own plans, live statuses and a menu that opens on click.', 'Figma prototype uses fixed example content.', 'No (intended)'),
    ('S-07 Team Floor', 'In the app the desks animate (typing dots, bobbing status bubble) and progress updates every 1.2 s; Figma frames are still images.', 'Animation is code-driven (PixiJS); Figma uses After-delay transitions instead.', 'No (intended)'),
    ('S-09 Approval Gate', 'Same layout and states. App approvals call the server and can really fail; Figma shows the error frame from a Try-again link.', 'Server behaviour cannot be prototyped.', 'No'),
    ('S-11 Assumption Editor', 'App recalculates the preview as you type; Figma has one preview frame for the PKR 300 choice.', 'Live maths only in code.', 'No'),
    ('S-12 Report', 'App chart bars show tooltips on hover/focus and the page scrolls through 6 sections; Figma shows the first viewport (1440 × 900).', 'Figma frames are fixed-height.', 'Possibly — add a scrolling frame'),
    ('All screens', 'The app adapts below 1180 px (side panels move under the content); Figma has only the 1440 × 900 frame.', 'Desktop is the target platform (Phase 1).', 'No'),
    ('All screens', 'Most report figures were captured in demo mode (purple “Demo data” chip); with the Gemini key the same screens show live research (Figures in 7.1).', 'Demo mode makes the screenshot run repeatable.', 'No — live screens shown in 7.1'),
]

ENDPOINTS = [
    ('/api/health', 'GET', 'Database and AI mode check', 'S-01'),
    ('/api/auth/guest', 'POST', 'Creates a guest account (login optional)', 'S-01'),
    ('/api/auth/signup · /login · /logout', 'POST', 'Create account (upgrades guest), sign in (moves guest plans), sign out (revokes tokens)', 'S-03, S-14'),
    ('/api/plans', 'GET / POST', 'List and search plans / create a draft', 'S-04, S-05'),
    ('/api/plans/:id', 'GET / PATCH / DELETE', 'Full plan with stages and activity / rename / soft delete', 'S-07–S-12, S-04'),
    ('/api/plans/:id/restore', 'POST', 'Undo delete', 'S-04'),
    ('/api/plans/:id/idea', 'PATCH', 'Update a draft (autosave)', 'S-05'),
    ('/api/plans/:id/start', 'POST', 'Consent + start the agents (validates idea)', 'S-06'),
    ('/api/plans/:id/stages/:agent/approve · /revise · /retry', 'POST', 'Approval gate, revision with note, retry a stopped agent', 'S-07, S-09'),
    ('/api/plans/:id/claims/:claimId/flag', 'POST', 'Flag / unflag a claim', 'S-10'),
    ('/api/plans/:id/assumptions (+ /preview, /restore)', 'PUT / POST', 'Save (and settle a disagreement), preview without saving, restore originals', 'S-11'),
    ('/api/plans/:id/report/:section', 'PATCH', 'Edit or restore a report section', 'S-12'),
    ('/api/plans/:id/export/pdf · /export/docx', 'GET', 'Generate PDF / Word (only when complete)', 'S-13'),
    ('/api/me/settings · /api/me/data', 'GET / PUT / DELETE', 'Settings; delete all data', 'S-14'),
]

TABLES_DB = [
    ('users', 'id, name, email (unique), password_hash (bcrypt), is_guest, token_version', 'Accounts and guest sessions; token_version revokes sessions on sign-out'),
    ('settings', 'user_id, consent_every_plan, reduced_motion, notifications, onboarding_done', 'Preferences per user'),
    ('plans', 'id, user_id, title, idea_json, consent_at, assumptions_json, assumptions_orig, disagreements_json, report_edits_json, deleted_at', 'One plan; soft delete for Undo'),
    ('stages', 'plan_id, agent, status, output_json, activity, progress_step/total, error, revision_note, approval_note, approved_at', 'State and output of each of the four agents'),
    ('activity', 'plan_id, agent, message, created_at', '“Latest activity” list on the Team Floor'),
]

FRS = [
    ('FR-01', 'Explain the four agent roles before the first plan', 'S-02', 'Yes', 'Yes'),
    ('FR-02', 'Accept a business idea through a guided form', 'S-05', 'Yes', 'Yes'),
    ('FR-03', 'Obtain explicit consent before sending idea data to a hosted LLM', 'S-06', 'Yes', 'Yes'),
    ('FR-04', 'Select all three working agents automatically', 'S-06 → S-07', 'Yes', 'Yes'),
    ('FR-05', 'Generate competitor and target-audience findings', 'S-08, S-09', 'Yes', 'Yes'),
    ('FR-06', 'Attach a source or model-estimate label to every claim', 'S-09, S-10, S-12', 'Yes', 'Yes'),
    ('FR-07', 'Block the Business Plan Agent until research is approved', 'S-09 (server)', 'Yes', 'Yes'),
    ('FR-08', 'Value proposition, ≥ 2 priced offerings, go-to-market plan', 'S-08, S-09, S-12', 'Yes', 'Yes'),
    ('FR-09', 'Block Financial Projections until the plan is approved', 'S-09 (server)', 'Yes', 'Yes'),
    ('FR-10', 'Twelve-month costs, break-even and funding in PKR', 'S-08, S-11, S-12', 'Yes', 'Yes'),
    ('FR-11', 'Show four agents at labelled PixiJS desks; open a detail panel', 'S-07, S-08', 'Yes', 'Yes'),
    ('FR-12', 'Confidence band and short reason for every generated section', 'S-08, S-09, S-10, S-12', 'Yes', 'Yes'),
    ('FR-13', 'Show contradictions; let the founder select or edit an assumption', 'S-07, S-11', 'Yes', 'Yes'),
    ('FR-14', 'Assemble approved outputs into one editable report', 'S-12', 'Yes', 'Yes'),
    ('FR-15', 'Export the report as PDF and reopen saved plans', 'S-04, S-12, S-13', 'Yes', 'Yes (plus Word)'),
]

USABILITY = [
    ('Learnability: ≥ 80% of new users start a plan within 60 s without help', 'No agent set-up; one guided form with examples; T1 = 3 taps; consent screen repeats answers.', 'Timed task T1 with 5 first-time users; count starts under 60 s.'),
    ('Efficiency: reopen the latest plan at its pending stage in ≤ 3 actions', 'Plan rows open at the waiting stage (Review, Settle, Report).', 'Count actions for T2 and T3 with 5 returning users.'),
    ('Memorability: ≥ 4 of 5 returning users identify working, waiting and complete states', 'Every state uses the same icon + word + colour on desks, chips and Home.', 'Show S-07 after one week; ask users to name each desk state.'),
    ('Error rate: zero downstream starts without approval in 20 runs', 'Approval gates enforced on the server; confirmation dialog; automated e2e test.', 'Run 20 scripted and user runs; check stage logs.'),
    ('Satisfaction: mean SUS ≥ 75', 'Plain language, visible progress, Undo and clear recovery messages.', 'SUS questionnaire after the end-to-end task.'),
]

REFERENCES = [
    'B. Shneiderman, C. Plaisant, M. Cohen, S. Jacobs, and N. Elmqvist, Designing the User Interface: Strategies for Effective Human-Computer Interaction, 6th ed. Boston, MA, USA: Pearson, 2016.',
    'J. Nielsen, “10 Usability Heuristics for User Interface Design,” Nielsen Norman Group, 1994, updated 2024. [Online]. Available: https://www.nngroup.com/articles/ten-usability-heuristics/. [Accessed: Dec. 2, 2026].',
    'World Wide Web Consortium, “Web Content Accessibility Guidelines (WCAG) 2.2,” W3C Recommendation, Oct. 2023. [Online]. Available: https://www.w3.org/TR/WCAG22/. [Accessed: Dec. 2, 2026].',
    'S. Krug, Don’t Make Me Think, Revisited: A Common Sense Approach to Web Usability, 3rd ed. Berkeley, CA, USA: New Riders, 2014.',
    'E. Horvitz, “Principles of mixed-initiative user interfaces,” in Proc. SIGCHI Conf. Human Factors in Computing Systems, 1999, pp. 159–166, doi: 10.1145/302979.303030.',
    'J. D. Lee and K. A. See, “Trust in automation: Designing for appropriate reliance,” Human Factors, vol. 46, no. 1, pp. 50–80, 2004, doi: 10.1518/hfes.46.1.50_30392.',
    'Google, “Gemini API documentation” and “Gemini API Additional Terms of Service.” [Online]. Available: https://ai.google.dev/gemini-api/docs and https://ai.google.dev/gemini-api/terms. [Accessed: Dec. 2, 2026].',
    'R. Andersson, “Inter typeface family,” SIL Open Font License 1.1. [Online]. Available: https://fonts.google.com/specimen/Inter. [Accessed: Dec. 2, 2026].',
    'Lucide Contributors, “Lucide icons,” ISC License. [Online]. Available: https://lucide.dev. [Accessed: Dec. 2, 2026].',
    'PixiJS Contributors, “PixiJS,” MIT License. [Online]. Available: https://github.com/pixijs/pixijs. [Accessed: Dec. 2, 2026].',
]
